import assert from 'node:assert/strict';
import {handleAccount} from './worker/account.js';
import {openAccountStorage} from './src/account-storage.js';
import {makeBackup} from './src/personal-data.js';
const objects=new Map();let counter=0;
const bucket={async get(key){const v=objects.get(key);return v?{...v,body:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(v.text));c.close()}})}:null},async put(key,text,{onlyIf}){const old=objects.get(key);if(onlyIf.get('if-none-match')==='*'&&old||onlyIf.get('if-match')&&old?.httpEtag!==onlyIf.get('if-match'))return null;const entry={text,httpEtag:'"rev-'+(++counter)+'"',uploaded:new Date()};objects.set(key,entry);return entry}};
const defaults={items:[],models:[{id:'default',name:'모델',photo:'/assets/model-studio.png'}],saved:[],outfit:[],ctx:{budget:null,scope:'shop'},market:'KR'};
const data={...structuredClone(defaults),items:[{id:'my-shirt',name:'내 셔츠',category:'top',photos:[{id:'front',role:'front',src:'data:image/png;base64,YQ=='}]}]};
const request=(user,method='GET',body,headers={})=>new Request('https://look.example/api/account/state',{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),...(method==='PUT'?{origin:'https://look.example','content-type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
assert.equal((await handleAccount(request(null),{BUCKET:bucket})).status,401);
assert.equal((await handleAccount(request('alice'),{})).status,503);
const archive=makeBackup(data),saved=await handleAccount(request('alice','PUT',archive,{'if-none-match':'*'}),{BUCKET:bucket});assert.equal(saved.status,200);const etag=saved.headers.get('etag');
assert.equal((await handleAccount(request('bob'),{BUCKET:bucket})).status,404);assert.equal((await handleAccount(request('alice','PUT',archive,{'if-none-match':'*'}),{BUCKET:bucket})).status,409);
assert.equal((await handleAccount(request('alice','PUT',archive,{origin:'https://evil.example','if-match':etag}),{BUCKET:bucket})).status,403);
assert.equal((await handleAccount(request('alice','PUT',archive),{BUCKET:bucket})).status,428);
assert.equal((await handleAccount(request('alice','PUT',{...archive,data:{...archive.data,items:[{id:'bad',name:'bad',category:'top',photos:[{id:'bad',role:'front',src:'javascript:evil()'}]}]}},{'if-match':etag}),{BUCKET:bucket})).status,400);
const read=await handleAccount(request('alice'),{BUCKET:bucket});assert.equal(read.headers.get('cache-control'),'private, no-store');assert.equal((await read.json()).data.items[0].photos[0].src,data.items[0].photos[0].src);
const localStore=initial=>{const m=new Map(initial?[['current',structuredClone(initial)]]:[]);return {read:async(k='current')=>structuredClone(m.get(k)),write:async(v,k='current')=>m.set(k,structuredClone(v)),m}};
const api=user=>async(url,options={})=>{const path=new URL(url,'https://look.example').pathname;return handleAccount(new Request('https://look.example'+path,{...options,headers:{...options.headers,'oai-authenticated-user-id':user,...(options.method==='PUT'?{origin:'https://look.example'}:{})}}),{BUCKET:bucket})};
const statuses=[],device=localStore();let cloud=await openAccountStorage(device,defaults,s=>statuses.push(s.kind),{fetcher:api('alice'),delay:1e6});assert.equal((await cloud.read()).items[0].id,'my-shirt');
const changed={...await cloud.read(),stylistBrief:'학교 끝나고 산책'};await cloud.write(changed);await cloud.flush();assert.equal(statuses.at(-1),'ready');
// Two devices cannot silently overwrite one another.
const other=localStore();let second=await openAccountStorage(other,defaults,()=>{},{fetcher:api('alice'),delay:1e6});await cloud.write({...changed,stylistBrief:'먼저 저장'});await cloud.flush();await second.write({...changed,stylistBrief:'다른 기기 수정'});await second.flush();assert.equal((await other.read('account-sync')).pending,true);await second.useCloud();assert.equal((await other.read()).stylistBrief,'먼저 저장');assert.equal((await other.read('before-cloud-restore')).stylistBrief,'다른 기기 수정');
// First migration and offline edits survive reconnection.
const fresh=localStore(data);const freshCloud=await openAccountStorage(fresh,defaults,()=>{},{fetcher:api('charlie'),delay:1e6});await freshCloud.write(data);await freshCloud.flush();assert.equal((await fresh.read('account-sync')).pending,false);
const offline=await openAccountStorage(fresh,defaults,()=>{},{fetcher:async()=>{throw Error('offline')},delay:1e6});await offline.write({...data,stylistBrief:'오프라인 수정'});assert.equal((await fresh.read('account-sync')).pending,true);
const resumed=await openAccountStorage(fresh,defaults,()=>{},{fetcher:api('charlie'),delay:1e6});assert.equal((await resumed.read()).stylistBrief,'오프라인 수정');await resumed.flush();assert.equal((await fresh.read('account-sync')).pending,false);
// Switching accounts does not upload the previous person's wardrobe.
const switched=await openAccountStorage(fresh,defaults,()=>{},{fetcher:api('dana'),delay:1e6});assert.equal((await switched.read()).items.length,0);assert.equal((await fresh.read('before-account-change')).items[0].id,'my-shirt');
console.log('PASS: authenticated account isolation, conditional writes/conflicts, CSRF, private responses, data validation, photo persistence, migration, offline recovery and account switching');
