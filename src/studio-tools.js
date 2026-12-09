import {budgetLimit} from './catalog.js';
import preparedLooks from '../assets/prepared-looks.json';
import {matchedLook} from './try-on.js';
import {retainGenerated,savedItems} from './personal-data.js';
import {costOf,outfitKey,styleNotes,referencePhotos} from './look-tools.js';

export function createStudio({getState,getSelected,getModel,getCatalog,findItem,cover,pic,esc,money,persist,render,renderCatalog,toast,showView,loadPrepared,weatherReady,onManual}){
 const $=s=>document.querySelector(s);let scene='studio',api={configured:false},busy=false,requested=null;
 const state=()=>getState();
 state().outfitHistory=Array.isArray(state().outfitHistory)?state().outfitHistory.slice(-20):[];
 const previous=()=>state().outfitHistory.at(-1);
 state().lockedIds=Array.isArray(state().lockedIds)?state().lockedIds:[];
 state().favourites=Array.isArray(state().favourites)?state().favourites:[];
 state().comparisons=Array.isArray(state().comparisons)?state().comparisons.slice(0,2):[];
 state().generatedLooks=Array.isArray(state().generatedLooks)?state().generatedLooks:[];
 function getImage(items,model){return state().generatedLooks.find(l=>l.key===outfitKey(items,model,l.scene))||(()=>{const p=matchedLook(preparedLooks,items,model.id);return p?{...p,prepared:true}:null})();}
 function renderTryOn(items){
  const look=getImage(items,getModel()),photo=$('#modelPhoto');photo.hidden=!look;if(look){if(photo.getAttribute('src')!==look.image)photo.src=look.image;photo.alt=look.prepared?'선택한 국내 상품을 참조해 미리 만든 AI 착장 예시':'현재 모델과 선택한 상품 사진으로 생성한 AI 착장';}else photo.removeAttribute('src');
  $('#tryOnEmpty').hidden=!!look;$('#photoModelLabel').textContent=look?look.prepared?'AI 착장 예시 · 미리 생성':'내 조합으로 만든 AI 착장':'상품 룩보드';
  $('#photoDisclosure').textContent=look?'디테일·실제 핏은 다를 수 있어요':'아이템 고정으로 취향을 지켜요';$('#renderStatus').textContent=look?look.prepared?'STUDIO SELECT':'YOUR AI LOOK':'YOUR STYLE CANVAS';$('#renderStatus').hidden=!look;
  $('#lookBoard').classList.toggle('board-full',!look);$('#downloadLook').hidden=!look;
  $('#styleNotes').innerHTML=(state().needsRecommendation&&!items.length?['선택한 조건으로 AI 추천을 받아보세요.']:styleNotes(items,state().ctx,weatherReady())).map(t=>`<div class="notes-row"><i aria-hidden="true">✳</i><span>${esc(t)}</span></div>`).join('');
  $('#lockHint').textContent=state().lockedIds.length?state().lockedIds.length+'개 고정 · 이 옷에 어울리는 상품을 추천해요':'마음에 드는 아이템은 고정해 두세요.';
  $('#compareCount').textContent=state().comparisons.length;$('#undoLook').disabled=!previous();$('#undoLook').textContent=state().outfitHistory.length?'이전 코디 · '+state().outfitHistory.length:'이전 코디';$('#undoRemoved').hidden=!previous()?.removed;
  document.querySelectorAll('[data-budget]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.budget==='any'?state().ctx.budget===null:+b.dataset.budget===state().ctx.budget));
  for(const [index,id] of ['editorPriceMale','editorPriceFemale'].entries()){const l=preparedLooks[index];if(l){const items=l.ids.map(findItem).filter(Boolean);$('#'+id).textContent=items.length===l.ids.length&&items.every(i=>i.available)?money(costOf(items)):'일부 상품 판매 종료';}}
 }
 async function checkConnection(){
  try{const r=await fetch('/api/ai/status',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();api=await r.json();}catch{api={configured:false,unavailable:true};}
  $('#connectionStatus').textContent=api.configured?'OpenAI 연결됨 · AI 추천·이미지 생성 가능':api.unavailable?'연결 상태를 확인하지 못했어요':'API 키 연결 전 · 착장 예시는 이용 가능';
  $('#connectionStatus').classList.toggle('connected',!!api.configured);$('#connectionNav').textContent=api.configured?'AI 스튜디오 연결됨':'AI 스튜디오 연결';
  $('#aiRecommend').setAttribute('data-connected',String(!!api.configured));
  $('#connectionHelp').textContent=api.configured?'추천은 상품 정보와 조건을, 착장은 선택한 사진을 참조해요. 각 버튼을 누를 때만 API를 호출합니다.':'OpenAI API 키를 서버의 비밀 환경 변수에 연결하면 사용할 수 있어요. 키는 화면·코드·브라우저 저장소에 보관하지 않습니다.';return api;
 }
 function remember(ids,removed=false){
  if(!ids.length)return;if(!removed)$('#toastUndo').hidden=true;
  const entry={ids:[...ids],lockedIds:[...state().lockedIds],modelId:state().activeModel,meta:structuredClone(state().recommendationMeta||null),removed};
  if(JSON.stringify(previous())!==JSON.stringify(entry))state().outfitHistory=[...state().outfitHistory,entry].slice(-20);
  state().productSnapshots ||= {};for(const item of getSelected())if(item.source==='catalog')state().productSnapshots[item.id]=structuredClone(item);
 }
 function toggleLock(id){if(!state().outfit.includes(id))return;state().lockedIds=state().lockedIds.includes(id)?state().lockedIds.filter(x=>x!==id):[...state().lockedIds,id];persist();render();renderCatalog();}
 function toggleFavourite(id){state().favourites=state().favourites.includes(id)?state().favourites.filter(x=>x!==id):[...state().favourites,id];persist();render();renderCatalog();}
 function compareHTML(look,index){const items=look.ids.map(findItem).filter(Boolean),total=costOf(items);return `<section class="compare-column"><span class="compare-tag">${index===0?'먼저 담은 조합':'함께 비교할 조합'}</span><h3>${esc(look.name)}</h3><small>${esc(look.date)} · ${items.length}개 아이템</small><div class="compare-products">${items.map(i=>`<figure>${cover(i)?pic(cover(i).src,i.name):''}<figcaption>${esc(i.brand||'내 옷')} · ${i.source==='catalog'?money(i.priceKrw):'보유 아이템'}</figcaption></figure>`).join('')}</div><div class="compare-total">${money(total)}</div><button class="primary" data-choose-comparison="${index}">이 조합 입기</button><button class="text-btn" data-remove-comparison="${index}">비교에서 빼기</button></section>`;}
 function openCompare(){const looks=state().comparisons;$('#compareGrid').innerHTML=looks.length?looks.map(compareHTML).join(''):'<div class="empty">마음에 드는 코디에서 ‘비교 담기’를 눌러주세요.</div>';$('#compareSummary').hidden=looks.length<2;if(looks.length===2){const difference=costOf(looks[1].ids.map(findItem).filter(Boolean))-costOf(looks[0].ids.map(findItem).filter(Boolean));$('#compareSummary').textContent=difference===0?'두 조합의 현재 구매 합계가 같아요.':'두 번째 조합이 '+money(Math.abs(difference))+(difference>0?' 더 높아요.':' 더 낮아요.');}if(!$('#compareDialog').open)$('#compareDialog').showModal();}
 $('#compareLook').onclick=()=>{const ids=[...state().outfit];if(!ids.length)return toast('비교할 코디를 먼저 골라주세요.');if(state().comparisons.some(l=>[...l.ids].sort().join('|')===[...ids].sort().join('|')))return toast('이미 비교함에 있는 조합이에요.');const l={ids,name:$('#recTitle').textContent,date:state().ctx.date,modelId:state().activeModel};state().comparisons=[...state().comparisons,l].slice(-2);persist();render();toast(state().comparisons.length===2?'두 조합이 준비됐어요. 조합 비교를 눌러보세요.':'비교함에 담았어요. 다른 조합을 하나 더 골라보세요.');};
 $('#openCompare').onclick=openCompare;
 function restorePrevious(){
  const prior=previous();if(!prior)return;const items=prior.ids.map(findItem).filter(Boolean);
  if(items.length!==prior.ids.length)return toast('이전 코디의 일부 옷이 삭제됐어요. 내 데이터에서 복원해주세요.');
  const currentIds=new Set(state().outfit),pins=prior.removed?[...state().lockedIds,...(prior.lockedIds||[]).filter(id=>!currentIds.has(id))]:prior.lockedIds||[];
  state().outfit=items.map(i=>i.id);state().lockedIds=[...new Set(pins)].filter(id=>state().outfit.includes(id));onManual();
  if(state().models.some(m=>m.id===prior.modelId))state().activeModel=prior.modelId;state().recommendationMeta=structuredClone(prior.meta);state().outfitHistory.pop();persist();render();renderCatalog();toast('이전 코디와 고정 상태를 되돌렸어요.');
 }
 function restoreRemoval(){if(previous()?.removed)restorePrevious();else toast('조합이 바뀌어 삭제 되돌리기를 종료했어요.');}
 $('#undoLook').onclick=restorePrevious;$('#undoRemoved').onclick=restoreRemoval;
 $('#favouritesOnly').onclick=e=>{state().favouritesOnly=!state().favouritesOnly;e.currentTarget.setAttribute('aria-pressed',!!state().favouritesOnly);renderCatalog();persist();};
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.lock)toggleLock(b.dataset.lock);if(b.dataset.favourite)toggleFavourite(b.dataset.favourite);if(b.dataset.editorLook)loadPrepared(b.dataset.editorLook,true);
  if(b.dataset.removeComparison!==undefined){state().comparisons.splice(+b.dataset.removeComparison,1);persist();openCompare();render();}
  if(b.dataset.chooseComparison!==undefined){const l=state().comparisons[+b.dataset.chooseComparison];if(!l)return;const items=l.ids.map(findItem).filter(Boolean);if(items.length!==l.ids.length)return toast('비교한 옷 일부가 삭제됐어요. 내 데이터에서 복원해주세요.');if(costOf(items)>budgetLimit(state().ctx))return toast('현재 예산을 넘는 조합이에요.');if(items.some(i=>i.source==='catalog'&&!i.available))return toast('재고·사이즈를 확인해주세요.');remember(state().outfit);state().outfit=items.map(i=>i.id);state().lockedIds=[];state().activeModel=state().models.some(m=>m.id===l.modelId)?l.modelId:state().models[0].id;onManual();persist();$('#compareDialog').close();showView('studio');render();}
  if(b.dataset.scene&&!busy){scene=b.dataset.scene;document.querySelectorAll('[data-scene]').forEach(x=>x.setAttribute('aria-pressed',x===b));}
 });
 $('#downloadLook').onclick=async()=>{const look=getImage(getSelected(),getModel());if(!look)return;let url;try{const r=await fetch(look.image);const blob=await r.blob();url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='look-ai-'+state().ctx.date+'.'+(blob.type.includes('webp')?'webp':'png');a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}catch{if(url)URL.revokeObjectURL(url);toast('이미지를 저장하지 못했어요.');}};
 $('#recheckConnection').onclick=checkConnection;
 $('#openTryOn').onclick=async()=>{
  if(busy){$('#tryOnDialog').showModal();return;}
  await checkConnection();if(!api.configured){$('#connectionDialog').showModal();return;}
  const items=getSelected(),model=getModel();if(!model.photo)return toast('사진이 등록된 모델을 선택해주세요.');if(!items.length)return toast('입어볼 옷을 먼저 골라주세요.');if(items.some(i=>!i.photos?.length))return toast('사진이 없는 아이템에 사진을 먼저 등록해주세요.');
  requested={items:structuredClone(items),model:structuredClone(model)};$('#aiSelected').innerHTML=pic(model.photo,model.name)+items.map(i=>pic(cover(i).src,i.name)).join('');$('#aiError').textContent='';$('#aiProgress').hidden=true;$('#aiConsent').checked=false;$('#generateTryOn').disabled=true;$('#tryOnDialog').showModal();
 };
 $('#aiConsent').onchange=()=>$('#generateTryOn').disabled=busy||!$('#aiConsent').checked;
 $('#generateTryOn').onclick=async()=>{
  if(busy||!requested||!$('#aiConsent').checked)return;const items=requested.items,model=requested.model,activeScene=scene,key=outfitKey(items,model,activeScene),requestId=crypto.randomUUID();
  const already=state().generatedLooks.find(l=>l.key===key);if(already){$('#tryOnDialog').close();render();return toast('이 조합으로 만든 이미지가 이미 있어요.');}
  busy=true;document.querySelectorAll('[data-scene]').forEach(b=>b.disabled=true);$('#generateTryOn').disabled=true;$('#aiConsent').disabled=true;$('#aiProgress').hidden=false;$('#aiProgress').classList.add('busy');$('#aiProgress').textContent='상품 디테일을 참조해 착장을 만들고 있어요. 창을 닫아도 이 페이지를 열어 두면 계속됩니다.';$('#aiError').textContent='';
  try{
   const payload={requestId,consent:true,scene:activeScene,model:{id:model.id,...(!model.builtin?{photo:model.photo}:{})},items:items.map(i=>i.source==='catalog'?{id:i.id}:{id:i.id,name:i.name,category:i.category,photos:referencePhotos(i).map(p=>({src:p.src}))})};
   const r=await fetch('/api/try-on',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(210000)});let result;try{result=await r.json();}catch{throw Error('응답을 읽지 못했어요. 자동으로 재요청하지 않습니다.');}if(!r.ok)throw Error(result.error||'이미지 생성에 실패했어요.');
   if(typeof result.image!=='string'||!/^data:image\/(png|webp|jpeg);base64,/.test(result.image))throw Error('이미지 결과를 확인하지 못했어요.');
   for(const look of state().saved){const savedModel=look.model||state().models.find(m=>m.id===look.modelId);if(savedModel&&outfitKey(savedItems(look,findItem),savedModel,activeScene)===key)look.imageKey=key;}
   state().generatedLooks=retainGenerated([{...result,key,ids:items.map(i=>i.id)},...state().generatedLooks.filter(l=>l.key!==key)],state().saved);
   const saved=await persist();render();$('#aiProgress').textContent=saved?'착장을 완성했어요. 현재 조합이 같으면 캔버스에 표시됩니다.':'착장은 완성했지만 기기에 저장하지 못했어요. 이미지 저장 버튼으로 내려받아주세요.';
   if(key===outfitKey(getSelected(),getModel(),activeScene)){$('#tryOnDialog').close();toast('내 옷으로 만든 AI 착장이 도착했어요.');}else toast('이전 조합의 생성이 완료됐어요. 같은 조합을 고르면 표시됩니다.');
  }catch(error){$('#aiError').textContent=error.name==='TimeoutError'?'응답이 늦어지고 있어요. 자동 재요청은 하지 않습니다. API 사용 내역을 확인해주세요.':error.message;$('#aiProgress').hidden=true;}
  finally{busy=false;document.querySelectorAll('[data-scene]').forEach(b=>b.disabled=false);$('#aiProgress').classList.remove('busy');$('#aiConsent').disabled=false;$('#generateTryOn').disabled=!$('#aiConsent').checked;}
 };
 $('#favouritesOnly').setAttribute('aria-pressed',!!state().favouritesOnly);checkConnection();
 return {renderTryOn,getImage,remember,restorePrevious,restoreRemoval,checkConnection};
}
