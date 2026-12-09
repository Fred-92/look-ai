export const PHOTO_ROLES={front:'앞면',back:'뒷면',side:'옆면',detail:'디테일',label:'소재·라벨'};
export function localDate(date=new Date()) {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
export function addDays(date,days){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
export function seasonForDate(date,latitude=37){const m=+date.slice(5,7);let n=m>=3&&m<=5?0:m>=6&&m<=8?1:m>=9&&m<=11?2:3;if(latitude<0)n=(n+2)%4;return ['spring','summer','autumn','winter'][n]}
export function conditionForCode(code){return [71,73,75,77,85,86].includes(code)?'snow':code>=51?'rain':code>0?'cloudy':'clear'}
export function forecastContext(data,date,today,latitude){
  const index=data.daily?.time?.indexOf(date)??-1;
  if(index<0)throw Error('선택한 날짜의 예보가 없어요.');
  const current=date===today&&data.current;
  const h=data.hourly?.time?.findIndex(t=>t===date+'T13:00')??-1;
  const temp=current?data.current.temperature_2m:data.hourly?.temperature_2m?.[h];
  const humidity=current?data.current.relative_humidity_2m:data.hourly?.relative_humidity_2m?.[h];
  if(!Number.isFinite(temp)||!Number.isFinite(humidity))throw Error('날씨 데이터가 비어 있어요.');
  const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
  return {date,temp,humidity:Math.max(0,Math.min(100,humidity)),feelsLike:finite(current?data.current.apparent_temperature:data.hourly.apparent_temperature?.[h],temp),condition:conditionForCode(current?data.current.weather_code:data.daily.weather_code?.[index]),season:seasonForDate(date,latitude),low:finite(data.daily.temperature_2m_min?.[index],temp),high:finite(data.daily.temperature_2m_max?.[index],temp),rain:Math.max(0,Math.min(100,finite(data.daily.precipitation_probability_max?.[index],0))),observed:current?data.current.time:date+'T13:00',source:current?'live':'forecast'};
}
export function openMeteoWeather(raw,today,latitude){
 const valid=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max?value:null,days=[];let current=null;
 for(const [index,date] of (raw.daily?.time||[]).entries()){try{const h=raw.hourly?.time?.indexOf(date+'T13:00')??-1,ctx=forecastContext({...raw,current:null},date,today,latitude);days.push({...ctx,provider:'OpenMeteo',source:'forecast',wind:valid(raw.hourly?.wind_speed_10m?.[h],0,100),feelsLikeProvided:true,feelsLikeCalculated:false,low:valid(raw.daily.temperature_2m_min?.[index],-60,60),high:valid(raw.daily.temperature_2m_max?.[index],-60,60),rain:valid(raw.daily.precipitation_probability_max?.[index],0,100),issuedAt:null});}catch{}}
 try{current={...forecastContext(raw,today,today,latitude),provider:'OpenMeteo',source:'current',wind:valid(raw.current?.wind_speed_10m,0,100),feelsLikeProvided:true,feelsLikeCalculated:false,issuedAt:null};}catch{}
 if(!days.length&&!current)throw Error('날씨 자료가 비어 있어요. 다시 시도해주세요.');return {provider:'OpenMeteo',current,days,availableDates:[...new Set([...(current?[today]:[]),...days.map(d=>d.date)])].sort(),partial:false};
}
export function migrateState(saved,defaults){
  if(!saved||!Array.isArray(saved.items)||!Array.isArray(saved.models)||!saved.models.length)return structuredClone(defaults);
  const result={...structuredClone(defaults),...saved,ctx:{...defaults.ctx,...saved.ctx}};
  result.items=result.items.map(i=>({...i,photos:Array.isArray(i.photos)?i.photos:i.photo?[{id:'legacy-'+i.id,src:i.photo,role:'front'}]:[],coverId:i.coverId||(i.photo?'legacy-'+i.id:null)}));
  result.outfit=Array.isArray(result.outfit)?result.outfit.filter(id=>typeof id==='string').slice(0,5):[];
  if(!result.models.some(m=>m.id===result.activeModel))result.activeModel=result.models[0].id;
  result.saved=Array.isArray(result.saved)?result.saved.map(l=>({...l,ctx:{...defaults.ctx,...l.ctx}})):[];
  return result;
}
export async function openStorage(){
  try{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('wearly-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('다른 창을 닫고 다시 시도해주세요.'))});
    return {kind:'indexedDB',read:(key='current')=>new Promise((resolve,reject)=>{const r=db.transaction('state').objectStore('state').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}),write:(value,key='current')=>new Promise((resolve,reject)=>{const t=db.transaction('state','readwrite');t.objectStore('state').put(structuredClone(value),key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('저장 실패'))})};
  }catch{
    const name=key=>key==='current'?'wearly-studio-v2':'wearly-studio-v2-'+key;
    return {kind:'localStorage',read:async(key='current')=>JSON.parse(localStorage.getItem(name(key))||'null'),write:async(value,key='current')=>localStorage.setItem(name(key),JSON.stringify(value))};
  }
}
