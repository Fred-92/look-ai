import {seasonForDate} from '../src/data.js';

const HOUR=3600000,KST=9*HOUR,cache=new Map(),pending=new Map();
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
function fail(message,code='KMA_UNAVAILABLE',status=502){const error=new Error(message);Object.assign(error,{code,status});throw error;}
export function kstDate(now=new Date()){return new Date(+now+KST).toISOString().slice(0,10);}
export function gridFor(latitude,longitude){
 if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<32||latitude>39.5||longitude<124||longitude>132.5)fail('기상청 국내 예보 지역을 선택해주세요.','OUTSIDE_KOREA',400);
 // KMA DFS Lambert conformal conic grid, 5 km, standard parallels 30°/60°.
 const rad=Math.PI/180,re=6371.00877/5,sn=Math.log(Math.cos(30*rad)/Math.cos(60*rad))/Math.log(Math.tan(Math.PI/4+60*rad/2)/Math.tan(Math.PI/4+30*rad/2));
 const sf=Math.pow(Math.tan(Math.PI/4+30*rad/2),sn)*Math.cos(30*rad)/sn,ro=re*sf/Math.pow(Math.tan(Math.PI/4+38*rad/2),sn),ra=re*sf/Math.pow(Math.tan(Math.PI/4+latitude*rad/2),sn),theta=(longitude-126)*rad*sn;
 const nx=Math.floor(ra*Math.sin(theta)+43+.5),ny=Math.floor(ro-ra*Math.cos(theta)+136+.5);
 if(nx<1||nx>149||ny<1||ny>253)fail('기상청 예보 격자 밖의 지역이에요.','OUTSIDE_KOREA',400);return {nx,ny};
}
export function issueTimes(now,kind){
 const lag=kind==='observation'?40:kind==='ultra'?45:15,shifted=new Date(+now+KST-lag*60000);let hour=shifted.getUTCHours();
 if(kind==='forecast'){hour=[23,20,17,14,11,8,5,2].find(h=>h<=hour);if(hour===undefined){shifted.setUTCDate(shifted.getUTCDate()-1);hour=23;}}
 shifted.setUTCHours(hour,kind==='ultra'?30:0,0,0);
 const step=kind==='forecast'?3:1;
 return [shifted,new Date(+shifted-step*HOUR)].map(d=>({base_date:d.toISOString().slice(0,10).replaceAll('-',''),base_time:String(d.getUTCHours()).padStart(2,'0')+(kind==='ultra'?'30':'00')}));
}
function number(value,min,max){if(value===undefined||value===null||String(value).trim()==='')return null;const n=Number(value);return Number.isFinite(n)&&n>=min&&n<=max?n:null;}
function condition(values){const p=number(values.PTY,0,7);return [3,7].includes(p)?'snow':[1,2,4,5,6].includes(p)?'rain':number(values.SKY,1,4)===null?'unknown':number(values.SKY,1,4)>1?'cloudy':'clear';}
function temperatures(temp,wind){const calculated=temp<=10&&wind!==null&&wind>=1.3,v=Math.pow((wind||0)*3.6,.16);return {feelsLike:calculated?Math.round((13.12+.6215*temp-11.37*v+.3965*v*temp)*10)/10:temp,feelsLikeCalculated:calculated};}
function point(values,date,time,source,issuedAt){const temp=number(values.TMP??values.T1H,-60,60),humidity=number(values.REH,0,100),wind=number(values.WSD,0,100);if(temp===null||humidity===null)return null;return {date,temp,humidity,wind,condition:condition(values),...temperatures(temp,wind),source,provider:'KMA',feelsLikeProvided:false,season:seasonForDate(date),observed:date+'T'+time.slice(0,2)+':'+time.slice(2),issuedAt};}
const stamp=(date,time)=>date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8)+'T'+time.slice(0,2)+':'+time.slice(2);
export function normalizeWeather(forecast,observations,ultra,now=new Date()){
 const groups=new Map();for(const row of forecast){if(!/^\d{8}$/.test(row.fcstDate)||!/^\d{4}$/.test(row.fcstTime))continue;const key=row.fcstDate+row.fcstTime;if(!groups.has(key))groups.set(key,{});groups.get(key)[row.category]=row.fcstValue;}
 const today=kstDate(now),issuedAt=forecast[0]?stamp(forecast[0].baseDate,forecast[0].baseTime):null,days=[];
 const dates=[...new Set([...groups.keys()].map(key=>key.slice(0,8)))].sort();
 for(const rawDate of dates){const date=rawDate.slice(0,4)+'-'+rawDate.slice(4,6)+'-'+rawDate.slice(6,8);if(date<today)continue;const points=[...groups].filter(([key])=>key.startsWith(rawDate)),valid=points.map(([key,v])=>point(v,date,key.slice(8),'forecast',issuedAt)).filter(Boolean).sort((a,b)=>Math.abs(+a.observed.slice(-5).replace(':','')-1300)-Math.abs(+b.observed.slice(-5).replace(':','')-1300));if(!valid.length)continue;
  const values=points.map(([,v])=>v),low=values.map(v=>number(v.TMN,-60,60)).find(v=>v!==null)??null,high=values.map(v=>number(v.TMX,-60,60)).find(v=>v!==null)??null,pops=values.map(v=>number(v.POP,0,100)).filter(v=>v!==null);
  days.push({...valid[0],low,high,rain:pops.length?Math.max(...pops):null});
 }
 const observed=Object.fromEntries(observations.map(r=>[r.category,r.obsrValue])),obs=observations[0],obsTime=obs?stamp(obs.baseDate,obs.baseTime):null,age=obsTime?(+now-Date.parse(obsTime+'+09:00'))/60000:Infinity;
 let current=null;
 if(obsTime&&age>=0&&age<=180){const hours=new Map();for(const row of ultra){const key=row.fcstDate+row.fcstTime;if(!/^\d{12}$/.test(key))continue;if(!hours.has(key))hours.set(key,{});hours.get(key)[row.category]=row.fcstValue;}
  const next=[...hours].sort((a,b)=>Math.abs(Date.parse(stamp(a[0].slice(0,8),a[0].slice(8))+'+09:00')-+now)-Math.abs(Date.parse(stamp(b[0].slice(0,8),b[0].slice(8))+'+09:00')-+now))[0];
  const nearest=[...groups].sort((a,b)=>Math.abs(Date.parse(stamp(a[0].slice(0,8),a[0].slice(8))+'+09:00')-+now)-Math.abs(Date.parse(stamp(b[0].slice(0,8),b[0].slice(8))+'+09:00')-+now))[0];
  const values={...(nearest?.[1]||{}),...(next?.[1]||{}),...observed};delete values.TMP;current=point(values,today,obs.baseTime,'live',obsTime);if(current){const day=days.find(d=>d.date===today);Object.assign(current,{observed:obsTime,low:day?.low??null,high:day?.high??null,rain:day?.rain??number(values.POP,0,100),skySource:'forecast'});}
 }
 if(!days.length&&!current)fail('기상청에서 유효한 기온·습도 자료를 받지 못했어요.','KMA_NO_DATA');
 return {provider:'KMA',attribution:'기상청 초단기실황·초단기예보·단기예보',issuedAt,checkedAt:new Date(now).toISOString(),current,days,availableDates:[...new Set([...(current?[today]:[]),...days.map(d=>d.date)])].sort()};
}
async function readJSON(response,label='기상청'){
 const reader=response.body?.getReader();if(!reader)fail(label+' 응답이 비어 있어요.');let length=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>2000000){await reader.cancel();fail(label+' 응답이 너무 커요.')}chunks.push(value)}const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}const text=new TextDecoder().decode(bytes);
 try{return JSON.parse(text)}catch{if(/SERVICE_KEY|AUTH|인증|authKey|LIMITED_NUMBER|quota/i.test(text))fail('기상청 인증키의 사용 권한·호출 한도를 확인해주세요.','KMA_AUTH',503);fail(label+' 응답을 읽지 못했어요. 잠시 후 다시 시도해주세요.');}
}
async function dataset(method,kind,config,grid,now,fetcher){
 for(const issue of issueTimes(now,kind)){
  const url=new URL(config.base+'/'+method);url.search=new URLSearchParams({pageNo:'1',numOfRows:'2000',dataType:'JSON',...issue,nx:String(grid.nx),ny:String(grid.ny),[config.parameter]:config.key}).toString();
  let response;try{response=await fetcher(url.href,{signal:AbortSignal.timeout(13000),redirect:'error'})}catch{fail('기상청 연결이 지연되고 있어요. 잠시 후 다시 시도해주세요.');}
  if([401,403,429].includes(response.status))fail('기상청 인증키의 권한·호출 한도를 확인해주세요.','KMA_AUTH',503);if(!response.ok)fail('기상청 서버에 연결하지 못했어요.');
  const body=await readJSON(response),code=String(body.response?.header?.resultCode??'');if(!['00','0'].includes(code)){if(['03','3'].includes(code))continue;if(['20','21','22','30','31','32','33'].includes(code))fail('기상청 인증키의 권한·활용 신청을 확인해주세요.','KMA_AUTH',503);fail('기상청 자료를 받을 수 없어요.','KMA_UNAVAILABLE');}
  const items=body.response?.body?.items?.item,rows=Array.isArray(items)?items:items?[items]:[];if(rows.length)return rows;
 }
 fail('아직 발표된 기상청 자료가 없어요. 잠시 후 다시 시도해주세요.','KMA_NO_DATA');
}
export async function handleWeather(request,env={},fetcher=fetch,now=new Date()){
 if(request.method!=='GET')return json({error:'GET 요청이 필요해요.'},405);
 try{
  const query=new URL(request.url).searchParams,lat=Number(query.get('lat')),lon=Number(query.get('lon'));if(!query.has('lat')||!query.has('lon'))fail('지역을 선택해주세요.','INVALID_LOCATION',400);const grid=gridFor(lat,lon);
  const config=env.KMA_API_KEY?{base:'https://apihub.kma.go.kr/api/typ02/openApi/VilageFcstInfoService_2.0',parameter:'authKey',key:env.KMA_API_KEY}:env.KMA_SERVICE_KEY?{base:'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0',parameter:'serviceKey',key:decodeURIComponent(env.KMA_SERVICE_KEY)}:null;
  if(!config)return json({provider:'OpenMeteo',direct:true,kmaConfigured:false});
  const key=kstDate(now)+':'+grid.nx+','+grid.ny,useCache=fetcher===fetch,stored=cache.get(key);if(useCache&&stored&&+now-stored.at<600000&&+now>=stored.at)return json({...stored.data,cached:true});
  let job=useCache&&pending.get(key);if(!job){job=(async()=>{const results=await Promise.allSettled([dataset('getVilageFcst','forecast',config,grid,now,fetcher),dataset('getUltraSrtNcst','observation',config,grid,now,fetcher),dataset('getUltraSrtFcst','ultra',config,grid,now,fetcher)]),forecast=results[0].status==='fulfilled'?results[0].value:[],observations=results[1].status==='fulfilled'?results[1].value:[],ultra=results[2].status==='fulfilled'?results[2].value:[];
    if(!forecast.length&&!observations.length)throw results[0].reason;const data={...normalizeWeather(forecast,observations,ultra,now),grid,partial:results.some(r=>r.status==='rejected')};if(useCache){cache.set(key,{at:+now,data});while(cache.size>60)cache.delete(cache.keys().next().value);}return data;})();if(useCache){pending.set(key,job);job.finally(()=>pending.delete(key)).catch(()=>{});}}
  return json(await job);
 }catch(error){return json({error:error.code?error.message:'기상청 날씨를 불러오지 못했어요.',code:error.code||'WEATHER_UNAVAILABLE',provider:env.KMA_API_KEY||env.KMA_SERVICE_KEY?'KMA':'OpenMeteo'},error.status||502);}
}
