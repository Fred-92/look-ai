import {migrateState} from './data.js';
import {priceForContext,outfitSignature} from './catalog.js';

const fields=['items','models','activeModel','saved','ctx','outfit','market','productSnapshots','recommendationMeta','outfitHistory','lockedIds','favourites','favouritesOnly','comparisons','generatedLooks','recycleBin','stylistBrief'];
export function makeBackup(state){return {format:'look-ai-studio',version:1,exportedAt:new Date().toISOString(),data:Object.fromEntries(fields.filter(k=>state[k]!==undefined).map(k=>[k,structuredClone(state[k])]))};}
export function readBackup(text,defaults){
 let archive;try{archive=JSON.parse(text)}catch{throw Error('JSON 백업 파일을 읽지 못했어요.')}
 if(!['look-ai-studio','wearly-personal-studio'].includes(archive?.format)||archive.version!==1||!archive.data)throw Error('LOOK aɪ에서 내보낸 백업 파일을 선택해주세요.');
 const data=Object.fromEntries(fields.filter(k=>Object.hasOwn(archive.data,k)).map(k=>[k,archive.data[k]]));
 const fail=()=>{throw Error('백업 데이터의 형식이나 사진 주소가 올바르지 않아요.')};
 function walk(value,depth=0,key=''){
  if(depth>25)fail();if(value===null||typeof value==='boolean')return;
  if(typeof value==='number'){if(!Number.isFinite(value))fail();return;}
  if(typeof value==='string'){
   if(value.length>22000000)fail();
   if(['src','photo','image'].includes(key)&&value&&!/^https:\/\/[^\s]+$/i.test(value)&&!/^\/assets\/[a-zA-Z0-9_.-]+$/.test(value)&&!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(value))fail();
   if(['productUrl','selectedVariantUrl','apiUrl','url'].includes(key)&&value&&!/^https?:\/\/[^\s]+$/i.test(value))fail();
   return;
  }
  if(Array.isArray(value)){if(value.length>3000)fail();for(const v of value)walk(v,depth+1,key);return;}
  if(typeof value!=='object')fail();
  for(const [k,v] of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(k))fail();walk(v,depth+1,k);}
 }
 walk(data);
 const list=(value,max)=>{if(!Array.isArray(value)||value.length>max)fail();return value};
 const ids=(value,max=5)=>{list(value,max);if(value.some(id=>typeof id!=='string'||!id.length||id.length>150)||new Set(value).size!==value.length)fail()};
 const record=r=>{if(!r||typeof r.id!=='string'||!r.id||typeof r.name!=='string')fail()};
 const garment=i=>{record(i);if(!['top','bottom','dress','shoes','outer','hat'].includes(i.category)||i.color&&!/^#[a-f0-9]{6}$/i.test(i.color))fail();list(i.photos||[],8).forEach(p=>{if(typeof p.id!=='string'||typeof p.src!=='string'||!['front','back','side','detail','label'].includes(p.role))fail()});if(i.source==='catalog'&&(!Number.isFinite(i.priceKrw)||i.priceKrw<0||!Array.isArray(i.variants)))fail()};
 const model=m=>{record(m);if(m.photo!=null&&typeof m.photo!=='string')fail()};
 list(data.items,2000).forEach(garment);list(data.models,100).forEach(model);if(!data.models.length)fail();
 if(new Set(data.items.map(i=>i.id)).size!==data.items.length||new Set(data.models.map(m=>m.id)).size!==data.models.length)fail();
 const context=c=>{if(!c||typeof c!=='object'||c.budget!==null&&(!Number.isFinite(c.budget)||c.budget<0||c.budget>5000000)||!['shop','mixed','closet'].includes(c.scope))fail()};
 context(data.ctx);ids(data.outfit);
 const look=l=>{record(l);ids(l.ids);l.ctx={...defaults.ctx,...l.ctx};context(l.ctx);if(l.items)list(l.items,5).forEach(garment);if(l.model)model(l.model)};
 list(data.saved,1000).forEach(look);
 for(const k of ['lockedIds','favourites'])if(data[k])ids(data[k],k==='favourites'?1000:5);
 if(data.outfitHistory)list(data.outfitHistory,20).forEach(l=>{ids(l.ids);ids(l.lockedIds||[]);if(typeof l.modelId!=='string'||l.meta!=null&&typeof l.meta!=='object')fail()});
 if(data.comparisons)list(data.comparisons,2).forEach(l=>{record({...l,id:'comparison'});ids(l.ids)});
 if(data.generatedLooks)list(data.generatedLooks,1000).forEach(l=>{if(typeof l.key!=='string'||typeof l.image!=='string'||!l.image.startsWith('data:image/'))fail();ids(l.ids)});
 if(data.productSnapshots)for(const i of Object.values(data.productSnapshots))garment(i);
 if(data.recycleBin)list(data.recycleBin,10).forEach(r=>{if(!['item','model','look'].includes(r.type)||!r.value||typeof r.id!=='string')fail();if(r.type==='item')garment(r.value);else if(r.type==='model')model(r.value);else look(r.value)});
 return migrateState(data,defaults);
}
export function snapshotLook(state,items,model,name,date){return {id:crypto.randomUUID(),name,ids:items.map(i=>i.id),items:structuredClone(items),modelId:model.id,model:structuredClone(model),ctx:structuredClone(state.ctx),date,meta:structuredClone(state.recommendationMeta||null)};}
export function savedItems(look,findCurrent){return look.ids.map(id=>look.items?.find(i=>i.id===id)||findCurrent(id)).filter(Boolean);}
export function restoreLook(look,state,catalog){
 const ids=[],warnings=[];
 for(const id of look.ids){
  const old=look.items?.find(i=>i.id===id),own=state.items.find(i=>i.id===id);
  if(own){ids.push(id);continue;}
  const live=catalog.find(i=>i.id===id);
  if(live){const sized=priceForContext(live,state.ctx);if(sized.available)ids.push(id);else warnings.push((live.name||'상품')+' · 현재 재고·사이즈 확인 필요');continue;}
  if(old&&old.source!=='catalog'){state.items.push(structuredClone(old));ids.push(id);}else warnings.push((old?.name||'상품')+' · 현재 판매 정보를 확인할 수 없어 제외했어요.');
 }
 if(look.model&&!state.models.some(m=>m.id===look.modelId))state.models.push(structuredClone(look.model));
 state.activeModel=state.models.some(m=>m.id===look.modelId)?look.modelId:state.models[0].id;
 state.outfit=ids;state.lockedIds=[];
 state.recommendationMeta=look.meta?.kind==='ai'&&look.meta.signature===outfitSignature(ids)?structuredClone(look.meta):null;
 return warnings;
}
export function retainGenerated(looks,saved){const protectedKeys=new Set(saved.map(l=>l.imageKey).filter(Boolean));let recent=0;return looks.filter(l=>protectedKeys.has(l.key)||recent++<6);}
