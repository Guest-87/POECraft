using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Map=System.Collections.Generic.Dictionary<string,object>;

// 台服官方市集的查詢。查詢方式與限流處理參考 henryaa/poe-tw-price（MIT，見 web/third-party-notices.txt）。
// 只接受固定的三種查詢，不登入、不讀寫 Cookie，也不會自行重試或在背景查詢。
sealed class MarketFailure : Exception {
    internal readonly string Kind;
    internal readonly int Seconds;
    internal MarketFailure(string kind,string message,int seconds=0):base(message){Kind=kind;Seconds=seconds;}
}
sealed class MarketClient : IDisposable {
    const string Site="https://pathofexile.tw/api/trade2/";
    internal const int PageSize=10;
    static readonly string[] ItemFields={"name","baseType","rarity","ilvl","identified","corrupted","twiceCorrupted","doubleCorrupted","sanctified","mirrored","duplicated","fractured",
        "desecrated","forgemarked","split","veiled","properties","implicitMods","enchantMods","runeMods","explicitMods","fracturedMods","desecratedMods","craftedMods","veiledMods"};
    readonly HttpClient http;
    readonly Func<DateTime> clock;
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=8000000,RecursionLimit=60};
    readonly Dictionary<string,DateTime> until=new Dictionary<string,DateTime>();
    bool busy;

    internal MarketClient(string version,HttpMessageHandler handler=null,Func<DateTime> now=null){
        clock=now??(()=>DateTime.UtcNow);
        http=new HttpClient(handler??new HttpClientHandler{
            AllowAutoRedirect=false,UseCookies=false,
            AutomaticDecompression=DecompressionMethods.Deflate|DecompressionMethods.GZip
        }){Timeout=TimeSpan.FromSeconds(18),MaxResponseContentBufferSize=8000000};
        http.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/"+version);
        http.DefaultRequestHeaders.Accept.ParseAdd("application/json");
    }
    public void Dispose(){http.Dispose();}

    // 傳入與回傳都是 JSON。失敗也以 JSON 回報，讓介面決定如何提示。
    internal async Task<string> Handle(string message){
        object id=null;
        try{
            var request=json.DeserializeObject(message) as Map;
            if(request==null)throw new MarketFailure("bad","查詢內容不正確。");
            request.TryGetValue("id",out id);
            if(busy)throw new MarketFailure("busy","上一次查詢還在進行。");
            busy=true;
            try{return json.Serialize(new{id,ok=true,data=await Run(request)});}
            finally{busy=false;}
        }catch(MarketFailure e){return Failure(id,e.Kind,e.Message,e.Seconds);}
        catch(HttpRequestException){return Failure(id,"network","無法連線到台服市集。",0);}
        catch(TaskCanceledException){return Failure(id,"network","台服市集回應逾時。",0);}
        catch(Exception){return Failure(id,"bad","台服市集的回應無法辨識。",0);}
    }
    string Failure(object id,string kind,string error,int seconds){return json.Serialize(new{id,ok=false,kind,error,seconds});}

    async Task<object> Run(Map request){
        switch(Text(request,"op")){
            case "leagues":return (await Read("data","data/leagues",null))["result"];
            case "stats":return (await Read("data","data/stats",null))["result"];
            case "search":return await Search(Text(request,"league"),Part(request,"query"));
            default:throw new MarketFailure("bad","不支援的查詢。");
        }
    }
    async Task<object> Search(string league,Map query){
        if(string.IsNullOrWhiteSpace(league)||league.Length>60||Regex.IsMatch(league,@"[\\/?#\x00-\x1F]|^\.+$")||query==null)
            throw new MarketFailure("bad","查詢條件不正確。");
        string body=json.Serialize(query);
        if(body.Length>32000)throw new MarketFailure("bad","查詢條件過多。");
        // 讀取掛單也受限時，不先花掉一次搜尋。
        Check("fetch");
        var found=await Read("search","search/poe2/"+Uri.EscapeDataString(league),body);
        var ids=List(found,"result").OfType<string>().Take(PageSize).ToArray();
        int total=Convert.ToInt32(found["total"],CultureInfo.InvariantCulture);
        var rows=new List<object>();
        if(ids.Length>0){
            string key=Text(found,"id");
            if(!SafeId(key)||!ids.All(SafeId))throw new MarketFailure("bad","台服市集的回應無法辨識。");
            var page=await Read("fetch","fetch/"+string.Join(",",ids)+"?query="+key,null);
            foreach(var entry in List(page,"result").OfType<Map>()){
                var row=Row(entry);
                if(row!=null)rows.Add(row);
            }
        }
        return new{total,rows};
    }
    static bool SafeId(string value){return Regex.IsMatch(value??"",@"^[A-Za-z0-9_\-]{1,4096}$");}

    // 只留下估價需要的欄位。帳號換成代碼，只用來判斷是否為同一位賣家。
    static object Row(Map entry){
        var listing=Part(entry,"listing");
        var price=Part(listing,"price");
        var source=Part(entry,"item");
        if(price==null||source==null||!price.ContainsKey("amount"))return null;
        var item=ItemFields.Where(source.ContainsKey).ToDictionary(k=>k,k=>source[k]);
        item["sockets"]=List(source,"sockets").Count();
        item["socketed"]=List(source,"socketedItems").OfType<Map>().Select(s=>Text(s,"baseType")).ToArray();
        return new{amount=price["amount"],currency=Text(price,"currency"),seller=Seller(Text(Part(listing,"account"),"name")),item};
    }
    static string Seller(string account){
        if(string.IsNullOrWhiteSpace(account))return "";
        using(var hash=SHA256.Create())
            return "市集賣家 "+BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(account.Trim().ToLowerInvariant())),0,5).Replace("-","").ToLowerInvariant();
    }

    async Task<Map> Read(string key,string path,string body){
        Check("*");Check(key);
        using(var request=new HttpRequestMessage(body==null?HttpMethod.Get:HttpMethod.Post,Site+path)){
            if(body!=null)request.Content=new StringContent(body,Encoding.UTF8,"application/json");
            using(var response=await http.SendAsync(request)){
                Limits(key,response);
                int code=(int)response.StatusCode;
                if(code==429){
                    Check("*");
                    throw new MarketFailure("wait","台服市集限制查詢次數。",60);
                }
                if(code==401||code==403||code==503){
                    Cooldown("*",30);
                    throw new MarketFailure("refused","台服市集拒絕這次查詢（HTTP "+code+"）。");
                }
                var type=response.Content.Headers.ContentType;
                bool isJson=type!=null&&type.MediaType=="application/json";
                Map data=null;
                if(isJson){
                    try{data=json.DeserializeObject(await response.Content.ReadAsStringAsync()) as Map;}
                    catch(ArgumentException){}
                    catch(InvalidOperationException){}
                }
                if(!response.IsSuccessStatusCode){
                    string reason=Text(Part(data,"error"),"message");
                    throw new MarketFailure("refused","台服市集不接受這次查詢（HTTP "+code+"）。"+(reason.Length>200?"":Regex.Replace(reason,@"\s+"," ")));
                }
                if(data==null||!data.ContainsKey("result"))throw new MarketFailure("refused","台服市集的回應無法辨識。");
                return data;
            }
        }
    }
    // 依官方回傳的規則停下來等：已受罰時等到解除，用完次數時等到該時段結束。
    void Limits(string key,HttpResponseMessage response){
        foreach(string name in Header(response,"X-Rate-Limit-Rules").Split(',')){
            if(name.Trim().Length==0)continue;
            string field="X-Rate-Limit-"+name.Trim();
            var caps=Header(response,field).Split(',');
            var states=Header(response,field+"-State").Split(',');
            for(int i=0;i<Math.Min(caps.Length,states.Length);i++){
                var cap=caps[i].Split(':');
                var state=states[i].Split(':');
                int limit,used,period,penalty;
                if(cap.Length!=3||state.Length!=3||!int.TryParse(cap[0],out limit)||!int.TryParse(state[0],out used)||
                    !int.TryParse(state[1],out period)||!int.TryParse(state[2],out penalty))continue;
                if(penalty>0)Cooldown(key,penalty+1);
                if(used>=limit)Cooldown(key,period+1);
            }
        }
        var retry=response.Headers.RetryAfter;
        double seconds=retry==null?0:retry.Delta.HasValue?retry.Delta.Value.TotalSeconds:retry.Date.HasValue?(retry.Date.Value.UtcDateTime-clock()).TotalSeconds:0;
        if(seconds>0)Cooldown("*",(int)Math.Min(864000,Math.Ceiling(seconds)+1));
        else if((int)response.StatusCode==429)Cooldown("*",60);
    }
    void Cooldown(string key,int seconds){
        DateTime time=clock().AddSeconds(seconds),old;
        if(!until.TryGetValue(key,out old)||time>old)until[key]=time;
    }
    void Check(string key){
        DateTime time;
        if(!until.TryGetValue(key,out time)||clock()>=time)return;
        throw new MarketFailure("wait","台服市集限制查詢次數。",Math.Max(1,(int)Math.Ceiling((time-clock()).TotalSeconds)));
    }
    static string Header(HttpResponseMessage response,string name){
        IEnumerable<string> values;
        return response.Headers.TryGetValues(name,out values)?string.Join(",",values):"";
    }
    static string Text(Map map,string key){
        object value;
        return map!=null&&map.TryGetValue(key,out value)?Convert.ToString(value,CultureInfo.InvariantCulture):"";
    }
    static Map Part(Map map,string key){
        object value;
        return map!=null&&map.TryGetValue(key,out value)?value as Map:null;
    }
    static IEnumerable<object> List(Map map,string key){
        object value;
        return map!=null&&map.TryGetValue(key,out value)&&value is object[]?(object[])value:new object[0];
    }
}
