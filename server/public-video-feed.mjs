/** Public, read-only channel contract shared by the app and the feed worker. */
export const youtubeChannelId = "UCQPgIwJr1F-8Ky0J69z1qzQ";
export const youtubeChannelTitle = "Цивилизация Хамилия";
export const youtubeChannelUrl = "https://www.youtube.com/@Hamiliya369";
export const youtubeFeedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${youtubeChannelId}`;
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
function dateValue(value) {
    return typeof value === "string" && isoDatePattern.test(value) && Number.isFinite(Date.parse(value))
        ? new Date(value).toISOString()
        : undefined;
}
function cleanTitle(value) {
    if (typeof value !== "string")
        return undefined;
    const title = value.replace(/\s+/g, " ").trim();
    return title.length > 0 && title.length <= 500 && !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(title)
        ? title
        : undefined;
}
function normalizeVideo(input) {
    if (!input || typeof input !== "object")
        return undefined;
    const value = input;
    const publishedAt = dateValue(value.publishedAt);
    const updatedAt = dateValue(value.updatedAt) ?? publishedAt;
    const title = cleanTitle(value.fullTitle ?? value.title);
    if (typeof value.id !== "string" || !videoIdPattern.test(value.id) || !publishedAt || !updatedAt || !title)
        return undefined;
    return {
        id: value.id,
        title,
        fullTitle: title,
        channel: youtubeChannelTitle,
        duration: typeof value.duration === "string" && /^\d{1,3}:\d{2}(?::\d{2})?$/.test(value.duration) ? value.duration : "",
        poster: `https://i.ytimg.com/vi/${value.id}/hqdefault.jpg`,
        source: youtubeChannelUrl,
        url: `https://www.youtube.com/watch?v=${value.id}`,
        publishedAt,
        updatedAt,
    };
}
/** Only known-channel data and canonical YouTube URLs cross the network boundary. */
export function normalizeYouTubeFeed(input) {
    if (!input || typeof input !== "object")
        return undefined;
    const value = input;
    const syncedAt = dateValue(value.syncedAt);
    if (value.schemaVersion !== 1 || value.channelId !== youtubeChannelId || !syncedAt || !Array.isArray(value.videos) || value.videos.length > 100)
        return undefined;
    const seen = new Set();
    const videos = value.videos.flatMap((item) => {
        const video = normalizeVideo(item);
        if (!video || seen.has(video.id))
            return [];
        seen.add(video.id);
        return [video];
    }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
    if (!videos.length)
        return undefined;
    return { schemaVersion: 1, channelId: youtubeChannelId, channelTitle: youtubeChannelTitle, source: youtubeChannelUrl, feedUrl: youtubeFeedUrl, syncedAt, videos };
}
function xmlText(xml, name) {
    const match = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
    if (!match)
        return undefined;
    return match[1].replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, key) => {
        const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
        if (key.toLowerCase() in named)
            return named[key.toLowerCase()];
        const point = key[1]?.toLowerCase() === "x" ? Number.parseInt(key.slice(2), 16) : Number.parseInt(key.slice(1), 10);
        return Number.isInteger(point) && point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : entity;
    });
}
/** Bounded parser for YouTube's public Atom feed; never resolves XML entities. */
export function parseYouTubeRss(xml, syncedAt = new Date().toISOString()) {
    if (xml.length > 1_000_000 || !/<feed\b/.test(xml) || /<!DOCTYPE|<!ENTITY/i.test(xml))
        throw new Error("Invalid YouTube feed document");
    const header = xml.split(/<entry>/, 1)[0];
    const rootId = xmlText(header, "yt:channelId");
    // YouTube currently omits the leading UC in the feed-level channelId.
    if (rootId !== youtubeChannelId && rootId !== youtubeChannelId.slice(2))
        throw new Error("Unexpected YouTube channel");
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
    if (!entries.length || entries.length > 100)
        throw new Error("Empty or oversized YouTube feed");
    const videos = entries.flatMap((match) => {
        const entry = match[1];
        if (xmlText(entry, "yt:channelId") !== youtubeChannelId)
            throw new Error("Unexpected entry channel");
        const video = normalizeVideo({ id: xmlText(entry, "yt:videoId"), title: xmlText(entry, "title"), publishedAt: xmlText(entry, "published"), updatedAt: xmlText(entry, "updated") });
        return video ? [video] : [];
    });
    const result = normalizeYouTubeFeed({ schemaVersion: 1, channelId: youtubeChannelId, syncedAt, videos });
    if (!result)
        throw new Error("No valid YouTube videos");
    return result;
}
export function videoMoscowDateKey(date = new Date()) {
    return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
/** Fresh uploads lead on their Moscow publication date; archive rotates thereafter. */
export function selectDayVideo(date, input) {
    const dayKey = videoMoscowDateKey(date);
    const videos = [...input].filter((video) => Date.parse(video.publishedAt) <= date.getTime())
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
    if (!videos.length)
        return undefined;
    if (videoMoscowDateKey(new Date(videos[0].publishedAt)) === dayKey)
        return videos[0];
    // Count calendar days after the latest publication: consecutive dates choose
    // consecutive archive entries, without a chance of repeating the same item.
    const latestKey = videoMoscowDateKey(new Date(videos[0].publishedAt));
    const days = Math.floor((Date.parse(`${dayKey}T00:00:00Z`) - Date.parse(`${latestKey}T00:00:00Z`)) / 86_400_000);
    return videos[((days % videos.length) + videos.length) % videos.length];
}

// One hardcoded public channel; no visitor data or arbitrary target URLs.
const fallbackFeed = {"schemaVersion":1,"channelId":"UCQPgIwJr1F-8Ky0J69z1qzQ","channelTitle":"Цивилизация Хамилия","source":"https://www.youtube.com/@Hamiliya369","feedUrl":"https://www.youtube.com/feeds/videos.xml?channel_id=UCQPgIwJr1F-8Ky0J69z1qzQ","syncedAt":"2026-10-23T11:31:09.781Z","videos":[{"id":"chqXlsgPlwE","title":"ПСИХОЛОГИЯ ТЕЛА: как наши состояния влияют на организм","fullTitle":"ПСИХОЛОГИЯ ТЕЛА: как наши состояния влияют на организм","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/chqXlsgPlwE/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=chqXlsgPlwE","publishedAt":"2026-10-18T10:15:37.000Z","updatedAt":"2026-10-22T15:06:10.000Z"},{"id":"qYKFHlxgG3o","title":"ХВАТИТ ВИНИТЬ СЕБЯ: как освободиться от прошлого и начать новую жизнь","fullTitle":"ХВАТИТ ВИНИТЬ СЕБЯ: как освободиться от прошлого и начать новую жизнь","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/qYKFHlxgG3o/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=qYKFHlxgG3o","publishedAt":"2026-10-15T11:14:24.000Z","updatedAt":"2026-10-18T21:47:09.000Z"},{"id":"eYWbvTBOgZI","title":"ВСТРЕЧИ НЕ СЛУЧАЙНЫ: как новые люди меняют нашу реальность","fullTitle":"ВСТРЕЧИ НЕ СЛУЧАЙНЫ: как новые люди меняют нашу реальность","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/eYWbvTBOgZI/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=eYWbvTBOgZI","publishedAt":"2026-10-13T04:51:53.000Z","updatedAt":"2026-10-18T12:54:47.000Z"},{"id":"Q1OypoM7FHY","title":"ЖИЗНЬ В МАТРИЦЕ: как ЦИФРОВЫЕ КОДЫ влияют на нашу реальность? | Часть 2","fullTitle":"ЖИЗНЬ В МАТРИЦЕ: как ЦИФРОВЫЕ КОДЫ влияют на нашу реальность? | Часть 2","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/Q1OypoM7FHY/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=Q1OypoM7FHY","publishedAt":"2026-10-11T09:08:38.000Z","updatedAt":"2026-10-16T17:18:49.000Z"},{"id":"Fai63D58DYQ","title":"ПОТЕРЯ КОНЦЕНТРАЦИИ и туман в голове: почему это происходит сейчас?","fullTitle":"ПОТЕРЯ КОНЦЕНТРАЦИИ и туман в голове: почему это происходит сейчас?","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/Fai63D58DYQ/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=Fai63D58DYQ","publishedAt":"2026-10-10T12:51:31.000Z","updatedAt":"2026-10-10T18:33:31.000Z"},{"id":"Ap9xKZuOtTk","title":"Что такое СОЛНЦЕ на самом деле? ВТОРАЯ ЗЕМЛЯ ГАЙЯ и другие цивилизации","fullTitle":"Что такое СОЛНЦЕ на самом деле? ВТОРАЯ ЗЕМЛЯ ГАЙЯ и другие цивилизации","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/Ap9xKZuOtTk/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=Ap9xKZuOtTk","publishedAt":"2026-10-09T05:54:51.000Z","updatedAt":"2026-10-12T03:36:31.000Z"},{"id":"ztm24PZv2mM","title":"НОВОЕ СОЗНАНИЕ: как жить в потоке и получать РЕЗУЛЬТАТ здесь и сейчас","fullTitle":"НОВОЕ СОЗНАНИЕ: как жить в потоке и получать РЕЗУЛЬТАТ здесь и сейчас","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/ztm24PZv2mM/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=ztm24PZv2mM","publishedAt":"2026-10-06T05:50:07.000Z","updatedAt":"2026-10-09T09:26:46.000Z"},{"id":"gyXTIkdx3MA","title":"ЭНЕРГИИ ОКТЯБРЯ: месяц МАТЕРИАЛЬНЫХ РЕЗУЛЬТАТОВ и новой жизни","fullTitle":"ЭНЕРГИИ ОКТЯБРЯ: месяц МАТЕРИАЛЬНЫХ РЕЗУЛЬТАТОВ и новой жизни","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/gyXTIkdx3MA/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=gyXTIkdx3MA","publishedAt":"2026-10-02T06:35:11.000Z","updatedAt":"2026-10-04T23:42:47.000Z"},{"id":"PC1eEtSBKvc","title":"МАТЕРИЯ — ГОЛОГРАММА? Как внимание создаёт вашу реальность. ТАЙНА МАТРИЦЫ. КОРТИЗОЛ, ПЕПТИДЫ.","fullTitle":"МАТЕРИЯ — ГОЛОГРАММА? Как внимание создаёт вашу реальность. ТАЙНА МАТРИЦЫ. КОРТИЗОЛ, ПЕПТИДЫ.","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/PC1eEtSBKvc/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=PC1eEtSBKvc","publishedAt":"2026-09-30T15:45:18.000Z","updatedAt":"2026-10-04T23:37:23.000Z"},{"id":"Xu0e3VTc_N8","title":"Почему ЩЕДРОСТЬ И ЧЕСТНОСТЬ ОТКРЫВАЕТ ДЕНЬГИ и меняет финансовые программы","fullTitle":"Почему ЩЕДРОСТЬ И ЧЕСТНОСТЬ ОТКРЫВАЕТ ДЕНЬГИ и меняет финансовые программы","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/Xu0e3VTc_N8/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=Xu0e3VTc_N8","publishedAt":"2026-09-26T08:37:45.000Z","updatedAt":"2026-10-13T01:15:54.000Z"},{"id":"VODC9HFZEIQ","title":"ОТЁКИ НЕ СЛУЧАЙНЫ: что пытается сказать наше тело","fullTitle":"ОТЁКИ НЕ СЛУЧАЙНЫ: что пытается сказать наше тело","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/VODC9HFZEIQ/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=VODC9HFZEIQ","publishedAt":"2026-09-24T02:41:00.000Z","updatedAt":"2026-10-19T00:32:47.000Z"},{"id":"pxHPc_JQPV0","title":"ПИТАНИЕ НОВОГО ВРЕМЕНИ: почему меняется вкус и как поддержать ресурсное тело","fullTitle":"ПИТАНИЕ НОВОГО ВРЕМЕНИ: почему меняется вкус и как поддержать ресурсное тело","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/pxHPc_JQPV0/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=pxHPc_JQPV0","publishedAt":"2026-09-22T17:52:31.000Z","updatedAt":"2026-10-15T18:02:06.000Z"},{"id":"25bTjVDBkg4","title":"ОБИДА И СТРАХ: что мешает войти в новую жизнь? | Микробиом и практики","fullTitle":"ОБИДА И СТРАХ: что мешает войти в новую жизнь? | Микробиом и практики","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/25bTjVDBkg4/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=25bTjVDBkg4","publishedAt":"2026-09-21T05:30:27.000Z","updatedAt":"2026-10-19T03:32:05.000Z"},{"id":"4z4Cj0N_BGM","title":"НУМЕРОЛОГИЯ НОВОГО ВРЕМЕНИ: как коды собирают события и управляют реальностью","fullTitle":"НУМЕРОЛОГИЯ НОВОГО ВРЕМЕНИ: как коды собирают события и управляют реальностью","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/4z4Cj0N_BGM/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=4z4Cj0N_BGM","publishedAt":"2026-09-19T09:21:44.000Z","updatedAt":"2026-10-18T00:26:43.000Z"},{"id":"nOZOVK_FplA","title":"ПАНИЧЕСКИЕ АТАКИ И СТРЕСС: как вернуть спокойствие и внутреннюю опору","fullTitle":"ПАНИЧЕСКИЕ АТАКИ И СТРЕСС: как вернуть спокойствие и внутреннюю опору","channel":"Цивилизация Хамилия","duration":"","poster":"https://i.ytimg.com/vi/nOZOVK_FplA/hqdefault.jpg","source":"https://www.youtube.com/@Hamiliya369","url":"https://www.youtube.com/watch?v=nOZOVK_FplA","publishedAt":"2026-09-18T19:22:55.000Z","updatedAt":"2026-10-18T17:00:32.000Z"}]};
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
