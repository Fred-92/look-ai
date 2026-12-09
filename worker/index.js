import {handleAccount} from './account.js';
import campaignImage from '../assets/look-ai-campaign.jpg';
import html from '../dist/index.html';
import brandLogo from '../assets/logo-look-ai.svg';
import brandIcon from '../assets/icon-look-ai.svg';
import {handleWeather} from './weather.js';
import {handleLocation} from './location.js';
import snapshot from '../assets/catalog-snapshot.json';
import modelImage from '../assets/model-studio.png';
import femaleImage from '../assets/model-studio-female.png';
import preparedImage from '../assets/look-korean-winter.png';
import winterImage from '../assets/look-korean-winter-v2.png';
import greyImage from '../assets/look-korean-grey.png';
import {aiStatus,handleTryOn} from './try-on.js';
import {handleRecommendation} from './recommend.js';
import {handleProductImport} from './product-import.js';
import {fetchKoreanProducts,fallbackProduct} from '../src/korean-catalog.js';
let cached=null,inflight=null,refreshOffset=0;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
async function refreshCatalog(){
 if(inflight)return inflight;
 inflight=(async()=>{
  const previous=cached||snapshot,products=[],failures=[],refreshed=new Set(),sources=snapshot.sources.slice(refreshOffset).concat(snapshot.sources.slice(0,refreshOffset)).slice(0,40);refreshOffset=(refreshOffset+40)%snapshot.sources.length;let cursor=0;
  await Promise.all(Array.from({length:4},async()=>{while(cursor<sources.length){const source=sources[cursor++];try{const items=await fetchKoreanProducts(source);if(!items.length)throw Error('상품 정보 없음');products.push(...items);refreshed.add(source.url)}catch(error){failures.push(source.url);for(const old of previous.products.filter(p=>p.apiUrl===source.url)){const item=fallbackProduct(old,error);if(item)products.push(item)}}}}));
  const updated=new Set(products.map(p=>p.id));for(const old of previous.products)if(!updated.has(old.id))products.push(refreshed.has(old.apiUrl)?fallbackProduct(old,{status:410}):{...old,stale:true});
  cached={...snapshot,products,checkedAt:new Date().toISOString(),mode:products.some(p=>p.stale)?'partial':'live',failedSources:failures.length};return cached;
 })().finally(()=>inflight=null);return inflight;
}
const images={'/assets/look-ai-campaign.jpg':campaignImage,'/assets/model-studio.png':modelImage,'/assets/model-studio-female.png':femaleImage,'/assets/look-korean-winter.png':preparedImage,'/assets/look-korean-grey.png':greyImage,'/assets/look-korean-winter-v2.png':winterImage};
export default {async fetch(request,env={},ctx={}){
 const url=new URL(request.url);
 if(['/api/account','/api/account/state'].includes(url.pathname))return handleAccount(request,env);
 if(url.pathname==='/api/location')return handleLocation(request);
 if(url.pathname==='/api/weather')return handleWeather(request,env);
 if(url.pathname==='/api/ai/status')return json(aiStatus(env));
 if(url.pathname==='/api/recommend')return handleRecommendation(request,env,(cached||snapshot).products);
 if(url.pathname==='/api/product-import')return handleProductImport(request);
 if(url.pathname==='/api/try-on')return handleTryOn(request,env,(cached||snapshot).products,{default:modelImage,'ai-female':femaleImage});
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(url.pathname==='/api/catalog'){
  try{if(url.searchParams.get('refresh')==='1')return json(await refreshCatalog());if(cached&&Date.now()-Date.parse(cached.checkedAt)<600000)return json(cached);ctx.waitUntil?.(refreshCatalog().catch(()=>{}));return json({...snapshot,mode:'cached'})}catch{return json({...snapshot,mode:'cached',error:'공식몰 조회에 실패해 최근 조회 상품을 표시합니다.'})}
 }
 if(url.pathname==='/api/health')return json({brand:'LOOK aɪ',weatherProvider:env.KMA_API_KEY||env.KMA_SERVICE_KEY?'KMA':'OpenMeteo',weatherConfigured:!!(env.KMA_API_KEY||env.KMA_SERVICE_KEY),catalog:true,market:'KR',currency:'KRW',preparedTryOn:true,liveTryOn:!!env.OPENAI_API_KEY});
 if(['/assets/logo-look-ai.svg','/assets/icon-look-ai.svg','/favicon.ico'].includes(url.pathname))return new Response(url.pathname==='/assets/logo-look-ai.svg'?brandLogo:brandIcon,{headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'public, max-age=3600'}});
 if(images[url.pathname]){const data=images[url.pathname],b64=data.slice(data.indexOf(',')+1);return new Response(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),{headers:{'Content-Type':data.startsWith('data:image/jpeg')?'image/jpeg':'image/png','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}})}

 if(url.pathname!=='/')return new Response('Not found',{status:404});
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
}};
