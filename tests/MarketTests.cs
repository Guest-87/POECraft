// 以假的回應檢查市集查詢，不連線。
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Map=System.Collections.Generic.Dictionary<string,object>;

class MarketTests {
    class Fake : HttpMessageHandler {
        internal readonly List<HttpRequestMessage> Sent=new List<HttpRequestMessage>();
        internal Func<HttpRequestMessage,HttpResponseMessage> Reply;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,CancellationToken cancel){
            Sent.Add(request);
            return Task.FromResult(Reply(request));
        }
    }
    static readonly JavaScriptSerializer Json=new JavaScriptSerializer();
    static HttpResponseMessage Response(object body,int code=200){
        return new HttpResponseMessage((HttpStatusCode)code){Content=new StringContent(Json.Serialize(body),Encoding.UTF8,"application/json")};
    }
    static HttpResponseMessage Limited(HttpResponseMessage response,string cap,string state){
        response.Headers.Add("X-Rate-Limit-Rules","Ip");
        response.Headers.Add("X-Rate-Limit-Ip",cap);
        response.Headers.Add("X-Rate-Limit-Ip-State",state);
        return response;
    }
    static void Check(bool ok,string message){
        if(!ok)throw new Exception(message);
        Console.WriteLine("PASS "+message);
    }
    static Map Ask(MarketClient client,object request){return (Map)Json.DeserializeObject(client.Handle(Json.Serialize(request)).GetAwaiter().GetResult());}
    static object SearchRequest(string league="測試聯盟"){return new{id=7,op="search",league,query=new{query=new{type="鐵鍛脛甲"},sort=new{price="asc"}}};}
    static HttpResponseMessage Market(HttpRequestMessage request){
        if(request.Method==HttpMethod.Post)return Response(new{id="query1",total=42,result=Enumerable.Range(0,30).Select(n=>"item"+n).ToArray()});
        return Response(new{result=new object[]{null,new{id="item0",listing=new{price=new{amount=2.5,currency="divine"},account=new{name="Private#1234"},whisper="secret"},
            item=new{id="raw-id",icon="https://example.invalid/x.png",baseType="鐵鍛脛甲",rarity="Rare",ilvl=82,note="private note",sockets=new[]{new{group=0}},socketedItems=new[]{new{baseType="符文甲",id="z"}},explicitMods=new[]{new{description="+150最大生命"}}}}}});
    }
    static void Main(){
        Console.OutputEncoding=Encoding.UTF8;
        var time=new DateTime(2026,12,31,0,0,0,DateTimeKind.Utc);
        var fake=new Fake{Reply=Market};
        var client=new MarketClient("1.2.3",fake,()=>time);

        var reply=Ask(client,SearchRequest());
        var data=(Map)reply["data"];
        var row=(Map)((object[])data["rows"])[0];
        var item=(Map)row["item"];
        Check((bool)reply["ok"]&&(int)reply["id"]==7&&(int)data["total"]==42&&fake.Sent.Count==2,"one search and one page of listings");
        Check(fake.Sent[0].RequestUri.AbsoluteUri=="https://pathofexile.tw/api/trade2/search/poe2/"+Uri.EscapeDataString("測試聯盟")&&
            fake.Sent[1].RequestUri.AbsolutePath.Split(',').Length==MarketClient.PageSize,"fixed official address and ten listings at most");
        Check(fake.Sent.All(r=>r.Headers.UserAgent.ToString()=="POECraft/1.2.3"&&!r.Headers.Contains("Cookie")&&r.Headers.Authorization==null),"application name only, no sign-in data");
        string text=Json.Serialize(reply);
        Check(!text.Contains("Private")&&!text.Contains("secret")&&!text.Contains("private note")&&!text.Contains("raw-id")&&!text.Contains("example.invalid"),"no account name, whisper, note or item id");
        Check(((string)row["seller"]).StartsWith("市集賣家 ")&&(int)item["sockets"]==1&&(string)((object[])item["socketed"])[0]=="符文甲","seller code, sockets and socketed items");

        foreach(var league in new[]{"","..","a/b","a?b"})Check((string)Ask(client,SearchRequest(league))["kind"]=="bad","rejected league \""+league+"\"");
        Check((string)Ask(client,new{id=1,op="https://example.invalid"})["kind"]=="bad"&&fake.Sent.Count==2,"no other address can be requested");

        // 用完次數後停止，時間到才恢復。
        fake.Reply=r=>r.Method==HttpMethod.Post?Limited(Market(r),"5:10:60,15:60:300","5:10:0,6:60:0"):Market(r);
        Check((bool)Ask(client,SearchRequest())["ok"],"last allowed search still answers");
        int sent=fake.Sent.Count;
        reply=Ask(client,SearchRequest());
        Check((string)reply["kind"]=="wait"&&(int)reply["seconds"]==11&&fake.Sent.Count==sent,"stops when the window is used up");
        time=time.AddSeconds(11);
        fake.Reply=Market;
        Check((bool)Ask(client,SearchRequest())["ok"],"resumes after the window");

        // 429 依 Retry-After 停止全部查詢。
        fake.Reply=r=>{var limited=Response(new{error=new{message="rate"}},429);limited.Headers.Add("Retry-After","120");return limited;};
        reply=Ask(client,SearchRequest());
        Check((string)reply["kind"]=="wait"&&(int)reply["seconds"]==121,"Retry-After is reported");
        sent=fake.Sent.Count;
        Check((string)Ask(client,new{id=1,op="stats"})["kind"]=="wait"&&fake.Sent.Count==sent,"every query waits after 429");
        time=time.AddSeconds(121);

        fake.Reply=r=>Response(new{error=new{code=2,message="排序過於複雜"}},400);
        reply=Ask(client,SearchRequest());
        Check((string)reply["kind"]=="refused"&&((string)reply["error"]).Contains("排序過於複雜"),"official refusal reason is shown");
        fake.Reply=r=>new HttpResponseMessage(HttpStatusCode.Forbidden){Content=new StringContent("<html>",Encoding.UTF8,"text/html")};
        Check((string)Ask(client,SearchRequest())["kind"]=="refused"&&(string)Ask(client,SearchRequest())["kind"]=="wait","refusal pauses before another try");
        time=time.AddSeconds(31);
        fake.Reply=r=>{throw new HttpRequestException("offline");};
        Check((string)Ask(client,SearchRequest())["kind"]=="network","connection failure");
        fake.Reply=r=>Response(new{id="q",total=0,result=new string[0]});
        sent=fake.Sent.Count;
        reply=Ask(client,SearchRequest());
        Check((bool)reply["ok"]&&fake.Sent.Count==sent+1,"empty result needs no second request");
    }
}
