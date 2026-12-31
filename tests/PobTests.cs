// 以假的回應檢查 POB 連結下載，不連線。
using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Map=System.Collections.Generic.Dictionary<string,object>;

class PobTests {
    class Fake : HttpMessageHandler {
        internal readonly List<HttpRequestMessage> Sent=new List<HttpRequestMessage>();
        internal Func<HttpResponseMessage> Reply;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,CancellationToken cancel){
            Sent.Add(request);
            return Task.FromResult(Reply());
        }
    }
    static readonly JavaScriptSerializer Json=new JavaScriptSerializer();
    static void Check(bool ok,string message){
        if(!ok)throw new Exception(message);
        Console.WriteLine("PASS "+message);
    }
    static Map Ask(PobClient client,object request){return (Map)Json.DeserializeObject(client.Handle(Json.Serialize(request)).GetAwaiter().GetResult());}
    static HttpResponseMessage Text(string body,int code=200){return new HttpResponseMessage((HttpStatusCode)code){Content=new StringContent(body,Encoding.UTF8,"text/plain")};}
    static void Main(){
        Console.OutputEncoding=Encoding.UTF8;
        string code=new string('a',50)+"-_=";
        var fake=new Fake{Reply=()=>Text(code+"\n")};
        var client=new PobClient("1.2.3",fake);
        foreach(var row in new[]{new[]{"pobbin","https://pobb.in/Ab_c-123/raw"},new[]{"poe2db","https://poe2db.tw/pob/Ab_c-123/raw"},new[]{"ninja","https://poe.ninja/poe2/pob/raw/Ab_c-123"},new[]{"pastebin","https://pastebin.com/raw/Ab_c-123"}}){
            var reply=Ask(client,new{id=5,site=row[0],code="Ab_c-123"});
            Check((bool)reply["ok"]&&(int)reply["id"]==5&&(string)reply["data"]==code&&fake.Sent[fake.Sent.Count-1].RequestUri.AbsoluteUri==row[1],"fixed address for "+row[0]);
        }
        Check(fake.Sent.TrueForAll(r=>r.Headers.UserAgent.ToString()=="POECraft/1.2.3"&&!r.Headers.Contains("Cookie")&&r.Headers.Authorization==null),"application name only, no sign-in data");
        int sent=fake.Sent.Count;
        foreach(var bad in new object[]{new{id=1,site="other",code="abcd"},new{id=1,site="pobbin",code="../admin"},new{id=1,site="pobbin",code="abcd\n"},new{id=1,site="pobbin",code="ab/cd?x"},new{id=1,site="pobbin",code=7},new{id=1}})
            Check(!(bool)Ask(client,bad)["ok"],"unexpected link refused");
        Check(fake.Sent.Count==sent,"refused links send nothing");
        fake.Reply=()=>Text("<html><script>alert(1)</script></html>"+code);
        Check(!(bool)Ask(client,new{id=2,site="pobbin",code="abcd"})["ok"],"a web page is not passed on");
        fake.Reply=()=>Text("",404);
        Check(((string)Ask(client,new{id=3,site="pobbin",code="abcd"})["error"]).Contains("找不到"),"missing build reported");
        fake.Reply=()=>Text("<html>challenge</html>",403);
        Check(((string)Ask(client,new{id=8,site="ninja",code="abcd"})["error"]).Contains("改貼 POB 匯出碼"),"a refused download asks for the code");
        fake.Reply=()=>Text(code,302);
        Check(!(bool)Ask(client,new{id=4,site="pobbin",code="abcd"})["ok"],"redirects not followed");
        fake.Reply=()=>{throw new HttpRequestException();};
        Check(!(bool)Ask(client,new{id=6,site="pobbin",code="abcd"})["ok"],"connection failure reported");
        fake.Reply=()=>Text(code);
        Check((bool)Ask(client,new{id=7,site="pobbin",code="abcd"})["ok"],"usable again after a failure");
    }
}
