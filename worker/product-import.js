import {normalizeKoreanProduct} from '../src/korean-catalog.js';
const stores={mahagrid:{hosts:['mahagrid.com','www.mahagrid.com','m.mahagrid.com'],base:'https://www.mahagrid.com',path:'/product/detail.html',key:'product_no',images:['mahagrid.com','www.mahagrid.com','ikkorea.i.hhosting.kr']},mmlg:{hosts:['87mm.co.kr','www.87mm.co.kr','m.87mm.co.kr'],base:'https://www.87mm.co.kr',path:'/product/detail.html',key:'product_no',images:['www.87mm.co.kr','87mm.co.kr']},akiii:{hosts:['akiii.co.kr','www.akiii.co.kr','m.akiii.co.kr'],base:'https://www.akiii.co.kr',path:'/shop/shopdetail.html',key:'branduid',images:['www.akiii.co.kr','akiii.co.kr','akiiikr.img6.kr']}};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export function officialSource(value){
 let url;try{url=new URL(value)}catch{throw Error('공식몰 상품 주소를 입력해주세요.')}
 const entry=Object.entries(stores).find(([,s])=>s.hosts.includes(url.hostname.toLowerCase()));
 if(!entry||!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port)throw Error('마하그리드 · Mmlg · 아키클래식 공식몰 링크를 지원해요.');
 const [store,s]=entry,id=url.searchParams.get(s.key);if(!/^\d{1,12}$/.test(id||''))throw Error('상품 번호가 있는 상품 상세 주소를 넣어주세요.');
 return {store,url:s.base+s.path+'?'+s.key+'='+id};
}
async function bytesOf(response,max){
 if(!response.ok||Number(response.headers.get('content-length'))>max)throw Error('판매처 파일을 읽을 수 없어요.');
 const reader=response.body?.getReader();if(!reader)throw Error('빈 파일이에요.');const chunks=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw Error('파일이 너무 커요.')}chunks.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}return bytes;
}
export async function handleProductImport(request,fetcher=fetch){
 if(request.method!=='POST')return json({error:'POST 요청이 필요해요.'},405);
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'다른 사이트에서 보낸 요청이에요.'},403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON 요청이 필요해요.'},415);
 try{
  const input=JSON.parse(new TextDecoder().decode(await bytesOf(new Response(request.body),4096))),source=officialSource(input.url);
  const response=await fetcher(source.url,{signal:AbortSignal.timeout(15000),redirect:'error'}),bytes=await bytesOf(response,2000000);let html;try{html=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{html=new TextDecoder('euc-kr').decode(bytes)}
  const item=normalizeKoreanProduct(html,source);if(!item)return json({error:'이 상품의 의류 정보를 찾지 못했어요. 사진으로 직접 등록해주세요.'},422);
  const extras=[];
  for(const match of html.matchAll(/<img\b[^>]*>/gi)){const tag=match[0],src=tag.match(/(?:data-src|src)\s*=\s*["']([^"']+)["']/i)?.[1];if(!src)continue;let url;try{url=new URL(src,source.url)}catch{continue;}const detail=source.store==='mahagrid'&&url.hostname==='ikkorea.i.hhosting.kr'&&/^\/mahagrid\/product\/[a-z]+\/[a-z0-9]{8,}\.(jpg|png|webp)$/i.test(url.pathname);if(detail||/class\s*=\s*["'][^"']*ThumbImage/i.test(tag))extras.push({id:'import-detail-'+extras.length,src:url.href.replace(/^http:/,'https:'),role:'detail'});}
  const references=[...new Map([...item.photos,...extras].map(p=>[p.src,p])).values()].slice(0,8),photos=[];let total=0;
  for(const photo of references){
   try{const url=new URL(photo.src);if(url.protocol!=='https:'||url.username||url.password||url.port||!stores[source.store].images.includes(url.hostname))continue;
    const r=await fetcher(url.href,{signal:AbortSignal.timeout(10000),redirect:'error'}),type=r.headers.get('content-type')?.split(';')[0].toLowerCase();if(!['image/jpeg','image/png','image/webp'].includes(type))continue;
    const bytes=await bytesOf(r,2200000);if(!bytes.length||total+bytes.length>7500000)continue;total+=bytes.length;let binary='';for(let n=0;n<bytes.length;n+=16384)binary+=String.fromCharCode(...bytes.subarray(n,n+16384));photos.push({...photo,src:'data:'+type+';base64,'+btoa(binary)});
   }catch{/* A missing secondary photo must not discard the remaining detail references. */}
  }
  if(!photos.length)return json({error:'판매처 사진을 가져오지 못했어요. 사진을 직접 추가해주세요.'},422);
  return json({item:{name:item.name,category:item.category,color:item.color,warmth:item.warmth,style:item.style,formality:item.formality,season:item.season,productUrl:source.url,photos},photoCount:photos.length,skippedPhotos:references.length-photos.length});
 }catch(error){return json({error:error instanceof SyntaxError?'상품 링크를 확인해주세요.':error.message.startsWith('공식몰')||error.message.startsWith('마하그리드')||error.message.startsWith('상품 번호')?error.message:'판매처에 연결하지 못했어요. 사진으로 직접 등록하거나 잠시 후 시도해주세요.'},400)}
}
