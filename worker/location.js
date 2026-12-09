const cache=new Map();let nextRequestAt=0;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store'}});
import {placeOf} from '../src/places.js';
export {placeOf} from '../src/places.js';
export async function handleLocation(request,fetcher=fetch,now=Date.now()){
 if(request.method!=='GET')return json({error:'GET 요청이 필요해요.'},405);const input=new URL(request.url).searchParams,q=input.get('q')?.trim(),lat=Number(input.get('lat')),lon=Number(input.get('lon'));let key,url;
 if(q){if(q.length>60||!/^[\p{L}\p{N}\s·.,()-]+$/u.test(q))return json({error:'시·구·동 이름으로 검색해주세요.'},400);key='q:'+q;url=new URL('https://nominatim.openstreetmap.org/search');url.search=new URLSearchParams({q,countrycodes:'kr',format:'jsonv2',addressdetails:'1',limit:'5','accept-language':'ko'}).toString();}
 else{if(!input.has('lat')||!input.has('lon')||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<32||lat>39.5||lon<124||lon>132.5)return json({error:'국내 지역을 선택해주세요.'},400);const y=Math.round(lat*1000)/1000,x=Math.round(lon*1000)/1000;key=y+','+x;url=new URL('https://nominatim.openstreetmap.org/reverse');url.search=new URLSearchParams({lat:String(y),lon:String(x),format:'jsonv2',addressdetails:'1',zoom:'16','accept-language':'ko'}).toString();}
 const stored=cache.get(key);if(stored&&now-stored.at<3600000)return json(stored.data);
 // Owner-private service: one request/second per isolate and bounded caching. Use a hosted geocoder before expanding to a shared audience.
 if(now<nextRequestAt)return json({error:'잠시 후 다시 검색해주세요.'},429);nextRequestAt=now+1100;
 try{const response=await fetcher(url.href,{headers:{'User-Agent':'LOOK-ai-style-studio/1.0 (https://wearly-personal-studio-1125.snowy-sugar-3883.chatgpt.site/)','Accept-Language':'ko'},signal:AbortSignal.timeout(10000),redirect:'error'});if(!response.ok)throw Error();const raw=await response.json(),results=(q?raw:[raw]).filter(r=>r.address?.country_code==='kr').map(placeOf).filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)).filter((p,index,all)=>all.findIndex(other=>other.label===p.label)===index),data={results,attribution:'© OpenStreetMap contributors'};cache.set(key,{at:now,data});while(cache.size>256)cache.delete(cache.keys().next().value);return json(data);}catch{return json({error:'동네 이름을 확인하지 못했어요. 도시를 직접 선택할 수 있습니다.'},503);}
}
