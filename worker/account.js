import {makeBackup,readBackup} from '../src/personal-data.js';
const MAX_BYTES=20*1024*1024;
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
function identity(request){const id=request.headers.get('oai-authenticated-user-id');if(!id)return null;let name=request.headers.get('oai-authenticated-user-full-name')||'ChatGPT 계정';if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8')try{name=decodeURIComponent(name)}catch{}return {id,name:name.slice(0,100)}}
async function objectKey(id){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));return 'accounts/'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')+'/studio.json'}
export async function handleAccount(request,env){
 const user=identity(request),url=new URL(request.url);
 if(url.pathname==='/api/account'&&request.method==='GET')return json({signedIn:!!user,user,configured:!!env.BUCKET,maxBytes:MAX_BYTES});
 if(!user)return json({error:'ChatGPT 로그인이 필요해요.',code:'SIGN_IN_REQUIRED'},401);
 if(!env.BUCKET)return json({error:'자동 저장을 연결하는 중이에요. 기기의 데이터는 유지됩니다.',code:'NOT_CONFIGURED'},503);
 if(!['GET','PUT'].includes(request.method))return json({error:'지원하지 않는 요청이에요.'},405);
 try{
  const key=await objectKey(user.id);
  if(request.method==='GET'){const object=await env.BUCKET.get(key);if(!object)return json({empty:true},404);return new Response(object.body,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',ETag:object.httpEtag,'X-Saved-At':object.uploaded.toISOString()}})}
  if(request.headers.get('origin')!==url.origin||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'다른 사이트의 저장 요청은 허용하지 않아요.'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON 데이터가 필요해요.'},415);
  const match=request.headers.get('if-match'),create=request.headers.get('if-none-match');if(!match&&create!=='*')return json({error:'저장 버전을 확인해주세요.'},428);
  const reader=request.body?.getReader();if(!reader)return json({error:'저장할 내용이 없어요.'},400);let length=0,parts=[];
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX_BYTES){await reader.cancel();return json({error:'자동 저장은 현재 20MB까지 지원해요. 기기 데이터는 유지되며 파일로 백업할 수 있어요.',code:'TOO_LARGE'},413)}parts.push(value)}
  const bytes=new Uint8Array(length);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}parts=[];
  let data;try{data=readBackup(new TextDecoder().decode(bytes),{items:[],models:[],saved:[],outfit:[],ctx:{budget:null,scope:'shop'}})}catch{return json({error:'옷장 데이터 형식을 확인해주세요.'},400)}
  const conditions=new Headers(match?{'If-Match':match}:{'If-None-Match':'*'});
  const object=await env.BUCKET.put(key,JSON.stringify(makeBackup(data)),{onlyIf:conditions,httpMetadata:{contentType:'application/json; charset=utf-8',cacheControl:'private, no-store'}});
  if(!object)return json({error:'다른 기기에서 저장한 내용이 있어요. 사용할 데이터를 골라주세요.',code:'CONFLICT'},409);
  return json({saved:true,savedAt:object.uploaded.toISOString()},200,{ETag:object.httpEtag});
 }catch{return json({error:'클라우드 저장에 연결하지 못했어요. 기기에 저장한 데이터는 유지됩니다.'},503)}
}
