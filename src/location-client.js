import {placeOf} from './places.js';
const cache=new Map();let nextAt=0,busy=false;
// The private Site's browser supplies its normal identifying Referer. No autocomplete or background polling.
export async function lookupLocation({q,lat,lon},fetcher=fetch,now=Date.now()){
 const search=typeof q==='string'?q.trim():'',params={format:'jsonv2',addressdetails:'1','accept-language':'ko'};
 if(search){if(search.length>60||! /^[\p{L}\p{N}\s·.,()-]+$/u.test(search))throw Error('시·구·동 이름으로 검색해주세요.');Object.assign(params,{q:search,countrycodes:'kr',limit:'5'});}
 else{if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat<32||lat>39.5||lon<124||lon>132.5)throw Error('국내 지역을 선택해주세요.');Object.assign(params,{lat:String(Math.round(lat*1000)/1000),lon:String(Math.round(lon*1000)/1000),zoom:'16'});}
 const url='https://nominatim.openstreetmap.org/'+(search?'search':'reverse')+'?'+new URLSearchParams(params),stored=cache.get(url);
 if(stored&&now-stored.at<3600000)return stored.data;
 if(busy||now<nextAt)throw Error('잠시 후 다시 검색해주세요.');busy=true;nextAt=now+1100;
 try{const response=await fetcher(url,{signal:AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});if(!response.ok)throw Error();const raw=await response.json(),results=(search?raw:[raw]).filter(r=>r.address?.country_code==='kr').map(placeOf).filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)).filter((p,index,all)=>all.findIndex(other=>other.label===p.label)===index),data={results,attribution:'© OpenStreetMap contributors'};cache.set(url,{at:now,data});while(cache.size>256)cache.delete(cache.keys().next().value);return data;}
 catch{throw Error('동네 이름을 확인하지 못했어요. 도시를 직접 선택할 수 있습니다.');}finally{busy=false;}
}
