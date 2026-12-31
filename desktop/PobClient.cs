using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

// 下載 POB 分享連結的匯出碼。網址由固定清單組成，網頁只能傳網站代號與分享代碼。
// 不登入、不讀寫 Cookie、不跟隨轉址，也不解讀內容。
sealed class PobClient : IDisposable {
    static readonly Dictionary<string,string> Sites=new Dictionary<string,string>{
        {"pobbin","https://pobb.in/{0}/raw"},
        {"poe2db","https://poe2db.tw/pob/{0}/raw"},
        {"ninja","https://poe.ninja/poe2/pob/raw/{0}"},
        {"pastebin","https://pastebin.com/raw/{0}"}
    };
    readonly HttpClient http;
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=8000000,RecursionLimit=8};
    bool busy;

    internal PobClient(string version,HttpMessageHandler handler=null){
        http=new HttpClient(handler??new HttpClientHandler{
            AllowAutoRedirect=false,UseCookies=false,
            AutomaticDecompression=DecompressionMethods.Deflate|DecompressionMethods.GZip
        }){Timeout=TimeSpan.FromSeconds(20),MaxResponseContentBufferSize=2000000};
        http.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/"+version);
    }
    public void Dispose(){http.Dispose();}

    internal async Task<string> Handle(string message){
        object id=null;
        try{
            var request=json.DeserializeObject(message) as Dictionary<string,object>;
            object site=null,code=null;
            if(request!=null){request.TryGetValue("id",out id);request.TryGetValue("site",out site);request.TryGetValue("code",out code);}
            string format;
            if(!(site is string)||!(code is string)||!Sites.TryGetValue((string)site,out format)||!Regex.IsMatch((string)code,@"\A[A-Za-z0-9_-]{4,40}\z"))
                return Failure(id,"連結不正確。");
            if(busy)return Failure(id,"上一次下載還在進行。");
            busy=true;
            try{
                using(var response=await http.GetAsync(string.Format(format,code))){
                    if(response.StatusCode==HttpStatusCode.NotFound)return Failure(id,"找不到這份 POB，連結可能已失效。");
                    if(!response.IsSuccessStatusCode)return Failure(id,"網站沒有提供內容（"+(int)response.StatusCode+"），請改貼 POB 匯出碼。");
                    // 有些網站的 Content-Type 不合規格，直接以位元組讀取；匯出碼只有 ASCII。
                    string text=System.Text.Encoding.ASCII.GetString(await response.Content.ReadAsByteArrayAsync()).Trim();
                    if(!Regex.IsMatch(text,@"\A[A-Za-z0-9+/_=\s-]{40,}\z"))return Failure(id,"網站回應的不是 POB 匯出碼，請改貼 POB 匯出碼。");
                    return json.Serialize(new{id,ok=true,data=text});
                }
            }finally{busy=false;}
        }catch(HttpRequestException){return Failure(id,"無法下載這份 POB，請改貼 POB 匯出碼。");}
        catch(TaskCanceledException){return Failure(id,"下載逾時，請改貼 POB 匯出碼。");}
        catch(Exception){return Failure(id,"無法讀取這份 POB。");}
    }
    string Failure(object id,string error){return json.Serialize(new{id,ok=false,error});}
}
