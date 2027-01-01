// One hardcoded public channel; no visitor data or arbitrary target URLs.
const fallbackFeed = __FALLBACK_JSON__;
let lastGood = fallbackFeed, lastRefresh = 0, refreshing;
let upstreamStatus = null;
const headers = {"content-type":"application/json; charset=utf-8", "access-control-allow-origin":"*", "access-control-allow-methods":"GET, HEAD, OPTIONS", "x-content-type-options":"nosniff", "cache-control":"public, max-age=300, stale-while-revalidate=600"};
// Read the public RSS with a byte cap before decoding or accumulating a full body.
async function readPublicRss(response) {
 const limit=1000000, reader=response.body?.getReader();
 if(!reader)throw Error("Streaming RSS unavailable");
 const bytes=new Uint8Array(limit);let size=0;
 try {
  const length=response.headers.get("content-length");
  if(length!==null && (!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length))||Number(length)>limit))throw Error("RSS length rejected");
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   if(!(value instanceof Uint8Array)||value.byteLength>limit-size)throw Error("RSS size rejected");
   bytes.set(value,size);size+=value.byteLength;
  }
  return new TextDecoder().decode(bytes.subarray(0,size));
 } finally {void reader.cancel().catch(()=>{});reader.releaseLock();}
}
async function refresh() {
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),5000);
 try {
  const response=await fetch(youtubeFeedUrl,{signal:controller.signal,redirect:"manual",headers:{accept:"application/atom+xml,application/xml,text/xml"}});
  upstreamStatus=response.status;
  if(!response.ok) throw Error("Feed unavailable");
  lastGood=parseYouTubeRss(await readPublicRss(response)); lastRefresh=Date.now();
  return {...lastGood,live:true};
 } catch {return {...lastGood,live:false,upstreamStatus,refreshFailure:upstreamStatus===null?"network":upstreamStatus!==200?"http":"parse"};}
 finally {controller.abort();clearTimeout(timer); refreshing=undefined;}
}
export default {async fetch(request){
 const url=new URL(request.url);
 if(!["/","/youtube"].includes(url.pathname))return new Response("Not found",{status:404});
 if(request.method==="OPTIONS")return new Response(null,{headers});
 if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers});
 const feed=Date.now()-lastRefresh<900000?{...lastGood,live:true}:await(refreshing??=refresh());
 return new Response(request.method==="HEAD"?null:JSON.stringify(feed),{headers});
}};
