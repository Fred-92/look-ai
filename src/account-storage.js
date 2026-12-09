import {makeBackup,readBackup} from './personal-data.js';
const messages={checking:'계정 확인 중',local:'이 기기에 저장됨',signedOut:'로그인하면 다른 기기에서도 이어서 사용할 수 있어요.',unavailable:'기기에 저장됨 · 클라우드 연결 확인 필요',ready:'계정에 자동 저장됨',pending:'기기에 저장됨 · 업로드 대기',saving:'계정에 저장 중…',conflict:'다른 기기에서 수정했어요. 사용할 데이터를 골라주세요.'};
export async function openAccountStorage(local,defaults,onStatus=()=>{},{fetcher=fetch,delay=1000}={}){
 let initial=await local.read(),meta=await local.read('account-sync')||{},account=null,configured=false,revision=null,blocked=false,busy=false,timer=null,latest=null,sequence=0,lastData=null;
 function status(kind,extra={}){onStatus({kind,message:messages[kind],user:account,configured,...extra})}
 async function mark(){await local.write({...meta,revision,pending:!!latest},'account-sync')}
 function payload(value){return JSON.stringify(makeBackup(value))}
 async function load(){const r=await fetcher('/api/account/state',{cache:'no-store',signal:AbortSignal.timeout(20000)});if(r.status===404)return {value:null,revision:null};if(!r.ok)throw Error('계정 데이터를 읽지 못했어요.');const data=readBackup(await r.text(),defaults);return {value:data,revision:r.headers.get('etag')}}
 function schedule(){clearTimeout(timer);if(configured&&account&&!blocked)timer=setTimeout(()=>flush(),delay)}
 async function flush(){
  clearTimeout(timer);if(busy||!latest||!configured||!account||blocked)return;
  busy=true;status('saving');const sent=latest,version=sequence;
  try{const r=await fetcher('/api/account/state',{method:'PUT',headers:{'Content-Type':'application/json',...(revision?{'If-Match':revision}:{'If-None-Match':'*'})},body:sent,signal:AbortSignal.timeout(45000)});
   if(r.status===409){blocked=true;status('conflict');return}if(!r.ok){let error;try{error=await r.json()}catch{}throw Error(error?.error||'기기에 저장됨 · 다시 연결해주세요.')}
   const next=r.headers.get('etag');if(!next)throw Error('저장 확인을 받지 못했어요.');revision=next;if(version===sequence)latest=null;await mark();status(latest?'pending':'ready');
  }catch(error){status('unavailable',{message:error.message})}finally{busy=false;if(latest&&!blocked&&version!==sequence)schedule()}
 }
 status('checking');
 try{
  const r=await fetcher('/api/account',{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const info=await r.json();account=info.user;configured=info.configured;
  if(!account)status('signedOut');else if(!configured)status('unavailable');else{
   const remote=await load(),same=!meta.accountId||meta.accountId===account.id;
   if(!same&&initial)await local.write(initial,'before-account-change');
   if(remote.value&&same&&((meta.accountId&&meta.pending)||(!meta.accountId&&initial&&(initial.items?.length||initial.saved?.length||initial.models?.some(m=>!['default','ai-female'].includes(m.id)))))){revision=meta.revision||null;latest=payload(initial);if(revision!==remote.revision){blocked=true;status('conflict')}else status('pending')}
   else{initial=remote.value||(same?initial:structuredClone(defaults));revision=remote.revision;lastData=remote.value&&initial?JSON.stringify(makeBackup(initial).data):null;if(initial)await local.write(initial);status(remote.value?'ready':'pending')}
   meta={accountId:account.id};await mark();
  }
 }catch{status('unavailable');if(meta.accountId){revision=meta.revision||null;account=null}}
 async function write(value,key='current'){
  await local.write(value,key);if(key!=='current')return;initial=structuredClone(value);
  const data=JSON.stringify(makeBackup(value).data);if(data===lastData&&!latest)return;lastData=data;latest=payload(value);sequence++;
  if(account&&configured)meta={accountId:account.id};await mark();if(!blocked)status(account&&configured?'pending':'local');schedule();
 }
 async function useCloud(){const remote=await load();if(!remote.value)throw Error('저장된 계정 데이터가 없어요.');await local.write(await local.read(),'before-cloud-restore');await local.write(remote.value);revision=remote.revision;latest=null;blocked=false;meta={accountId:account.id};await mark();return remote.value}
 async function keepDevice(){const remote=await load();if(remote.value)await local.write(remote.value,'before-cloud-overwrite');revision=remote.revision;blocked=false;latest=payload(await local.read());sequence++;await mark();await flush()}
 if(latest&&!blocked)schedule();
 return {kind:'account',read:async(key='current')=>key==='current'?initial:local.read(key),write,flush,useCloud,keepDevice,hasAccount:()=>!!account&&configured};
}
