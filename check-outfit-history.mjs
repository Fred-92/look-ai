import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/studio-tools.js'],bundle:true,write:false,platform:'node',format:'esm'});
const {createStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
import {makeBackup,readBackup} from './src/personal-data.js';
const nodes=new Map();globalThis.document={querySelector:s=>{if(!nodes.has(s))nodes.set(s,{hidden:false,setAttribute(){},classList:{toggle(){},remove(){}}});return nodes.get(s)},querySelectorAll:()=>[],addEventListener(){}};
globalThis.fetch=async()=>new Response(JSON.stringify({configured:false}));
const garments=['top','bottom','shoes','outer'].map((category,n)=>({id:'item-'+n,name:category,category,source:'catalog',market:'KR',priceKrw:10000,available:true,variants:[],photos:[]}));
let state={items:[],models:[{id:'model-a',name:'모델'}],activeModel:'model-a',saved:[],ctx:{scope:'shop',budget:null},outfit:['item-0','item-1','item-2'],lockedIds:['item-1'],recommendationMeta:{kind:'ai',title:'원래 AI 추천',reason:'원래 추천 이유',signature:'ai-original'}};
const bind=()=>createStudio({getState:()=>state,getSelected:()=>state.outfit.map(findItem),getModel:()=>state.models[0],getCatalog:()=>garments,findItem,cover:()=>null,pic:()=>'',esc:String,money:String,persist:()=>{},render:()=>{},renderCatalog:()=>{},toast:()=>{},showView:()=>{},loadPrepared:()=>{},weatherReady:()=>false,onManual:()=>{state.needsRecommendation=false;state.recommendationMeta=null}});
function findItem(id){return garments.find(i=>i.id===id)||state.productSnapshots?.[id]}
let studio=bind();const original=structuredClone(state);studio.remember(state.outfit);state.outfit=['item-3','item-1','item-2'];state.recommendationMeta=null;studio.remember(state.outfit);state.outfit=['item-3','item-0','item-2'];
assert.equal(state.outfitHistory.length,2);assert.equal(state.outfitHistory[0].meta.reason,'원래 추천 이유');
// Stored history survives a new Studio instance and a backup round trip.
state=readBackup(JSON.stringify(makeBackup(state)),original);studio=bind();studio.restorePrevious();assert.deepEqual(state.outfit,['item-3','item-1','item-2']);assert.equal(state.outfitHistory.length,1);studio.restorePrevious();assert.deepEqual(state.outfit,original.outfit);assert.deepEqual(state.lockedIds,original.lockedIds);assert.deepEqual(state.recommendationMeta,original.recommendationMeta);assert.equal(state.outfitHistory.length,0);
// Empty/filter states must not erase earlier undo; recorded products survive catalog removal.
studio.remember(state.outfit);studio.remember([]);assert.equal(state.outfitHistory.length,1);garments.splice(0,garments.length);state.outfit=[];studio.restorePrevious();assert.deepEqual(state.outfit,original.outfit);
// History stays bounded and each undo consumes one entry.
for(let n=0;n<25;n++){state.recommendationMeta={kind:'ai',title:String(n)};studio.remember(state.outfit)}assert.equal(state.outfitHistory.length,20);studio.restorePrevious();assert.equal(state.recommendationMeta.title,'24');assert.equal(state.outfitHistory.length,19);
console.log('PASS: multi-step undo, exact AI reason/pin/model recovery, reload/backup persistence, empty-state protection, product snapshots and bounded history');
