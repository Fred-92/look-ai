export const STORES={mahagrid:{name:'마하그리드',base:'https://www.mahagrid.com'},mmlg:{name:'Mmlg',base:'https://www.87mm.co.kr'},akiii:{name:'아키클래식',base:'https://www.akiii.co.kr'},mixxo:{name:'미쏘',base:'https://www.mixxo.com',gender:'women',adapter:'eland'},hotping:{name:'핫핑',base:'https://hotping.co.kr',gender:'women',tier:'budget'},commonunique:{name:'커먼유니크',base:'https://common-unique.com',gender:'women',tier:'budget'},lookple:{name:'룩플',base:'https://lookple.com',gender:'men',tier:'budget'},romanticmove:{name:'로맨틱무브',base:'https://romanticmove.com',shoes:true},chaakan:{name:'착한구두',base:'https://chaakan.co.kr',gender:'women',shoes:true,tier:'budget'}};
export async function fetchProductHTML(url){const r=await fetch(url,{signal:AbortSignal.timeout(14000)});if(!r.ok){const e=Error('판매처 응답 '+r.status);e.status=r.status;throw e}const b=await r.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('euc-kr').decode(b)}}
export function fallbackProduct(item,error){if(!item)return null;return {...item,stale:true,...([404,410].includes(error?.status)?{retired:true,available:false,variants:item.variants.map(v=>({...v,available:false})),sizes:[]}:{} )}}
export function categoryFor(name,store){
 const raw=String(name||'').toLowerCase().replace(/\s+·.*$/,''),t=raw.replace(/\[[^\]]*\]/g,''),core=t.replace(/\([^)]*\)/g,'').replace(/_[a-z0-9-]+$/i,'').trim();
 if(/1\s*\+\s*1|2\s*pack|2팩|키즈|아동|유아|\bkids\b|\bjunior\b|insole|깔창|슈트리|구두약|슈케어|클리너|shoe.?care|shoe.?tree|cleaner|키링|key.?ring|backpack|백팩|wallet|지갑|card.?holder|카드홀더|shoe.?horn|슈혼|구두주걱/.test(raw))return null;
 if(/(?:장갑|글러브|머플러|스카프|목도리|벨트|헤어밴드|머리띠|gloves?|scarf|scarves|muffler|belt|hair[ -]?band|head[ -]?band)\s*$/.test(core))return null;
 if(/\bsocks?\b|양말|\bbags?\b|가방|underwear|수영복|이너웨어|브라렛/.test(t))return null;
 const bottom=/\b(?:pants?|jeans|shorts|trousers?|skirts?)\b|팬츠|바지|조거|슬랙스|스커트|치마/.test(t),upper=/\b(?:blazer|jacket|cardigan|hood(?:ie)?|sweatshirt|shirt|tee)\b|블레이저|자켓|재킷|가디건|후드|맨투맨|티셔츠|블라우스/.test(t);
 // Multi-piece outfits and quantity packs cannot occupy a single outfit slot.
 if(bottom&&/투피스|셋업|세트|\bset(?:[ -]?up)?\b/.test(t)&&(upper||/니트\s*\+/.test(t)))return null;
 if(STORES[store]?.shoes)return 'shoes';
 if(/로퍼|구두|펌프스|더비|슈즈|힐|부츠|샌들|스니커즈|운동화|\b(?:loafers?|derby|shoes|boots|pumps|sneakers?)\b/.test(t))return 'shoes';
 if(/\bdress[ -]?shirt\b/.test(t))return 'top';
 if(/원피스|드레스|\bdress\b|one.?piece/.test(t))return 'dress';
 if(/\b(?:cap|knitcap|ballcap|snapback|beanie|hat)\b|볼캡|모자|비니/.test(t))return 'hat';
 if(/\b(?:pants?|trousers?|skirts?|shorts)\b|팬츠|바지|조거|슬랙스|스커트|치마/.test(t))return 'bottom';
 if(/hood\s+down|jumper|jacket|puffer|coat|parka|vest|blazer|코트|점퍼|자켓|재킷|패딩|베스트|블레이저|가디건/.test(t))return 'outer';
 if(/\bjeans\b|denim|데님/.test(t))return 'bottom';
 if(/tee|shirt|hood|sweat|knit|crew|sweater|blouse|티셔츠|셔츠|후드|니트|맨투맨|블라우스|폴라|카라티/.test(t))return 'top';
 return store==='akiii'?'shoes':null;
}
// Retain IDs/photos/history while keeping unsupported products out of new recommendations.
export function classifyCatalogItem(item){
 if(!item||item.source!=='catalog'||!STORES[item.store])return item;
 const category=categoryFor(item.name,item.store);
 if(!category)return item.catalogEligible===false?item:{...item,catalogEligible:false,classificationIssue:'single-garment-required'};
 if(category===item.category&&item.catalogEligible!==false)return item;
 return {...item,category,...classifyGarment(item.name,category),catalogEligible:true,classificationIssue:null};
}
export function colourInfo(value=''){
 const t=value.toLowerCase(),list=[['black',/black|블랙|검정/,'#252728'],['white',/white|화이트|백색|ivory|아이보리|cream|크림/,'#f3f1e9'],['gray',/gr[ae]y|그레이|회색|멜란지|차콜|charcoal|\bmelange\b|\bheather\b/,'#8c8e8e'],['navy',/navy|네이비|남색/,'#303e50'],['beige',/beige|베이지|오트밀|\boatmeal\b/,'#cab89e'],['brown',/brown|브라운|갈색|모카|카멜|\bcamel\b/,'#85654d'],['green',/green|그린|카키|올리브|khaki/,'#6a7d61'],['blue',/blue|블루|파랑|소라|스카이|청색/,'#728dbd'],['pink',/pink|핑크/,'#d7a7b8'],['red',/red|레드|버건디|빨강/,'#a34e47'],['yellow',/yellow|옐로|노랑|머스타드/,'#d7bf61'],['orange',/orange|오렌지|주황/,'#e5a14d'],['purple',/purple|violet|lavender|퍼플|보라|바이올렛|라벤더/,'#8d72b3']];const matches=list.filter(([,re])=>re.test(t)),found=matches[0],family=matches.length>1?(matches.every(([name])=>['black','white'].includes(name))?'blackwhite':'multi'):found?.[0]||'unknown';return {colorFamily:family,color:found?.[2]||'#818679'};
}
export function classifyGarment(name,category){
 const t=name.replace(/\[[^\]]*\]/g,'').toLowerCase(),casual=/후드|카고|트레이닝|조거|데님|맨투맨|그래픽|로고|hood|cargo|jogger|denim|jeans|sweat|graphic|logo|sherpa|플리스|뽀글|양털|스니커즈|운동화|sneaker|trainer/.test(t);
 const subtype=category==='dress'?'dress':category==='shoes'?/로퍼|loafer/.test(t)?'loafers':/더비|derby|구두|펌프스|힐/.test(t)?'dressShoes':/부츠|boots/.test(t)?'boots':/샌들|슬리퍼|뮬/.test(t)?'sandals':'sneakers':category==='bottom'?/shorts|쇼츠|반바지|숏팬츠|하프팬츠/.test(t)?'shorts':/스커트|치마|skirt/.test(t)?'skirt':/슬랙스|slacks|trouser|정장바지/.test(t)?'slacks':/카고|cargo/.test(t)?'cargo':/데님|jeans|denim/.test(t)?'denim':/shorts|쇼츠|반바지|숏팬츠|하프팬츠/.test(t)?'shorts':'pants':category==='outer'?/블레이저|테일러드|blazer/.test(t)?'blazer':/코트|coat/.test(t)?'coat':/패딩|puffer|down/.test(t)?'puffer':/가디건|cardigan/.test(t)?'cardigan':'jacket':category==='top'?/후드|hood/.test(t)?'hoodie':/맨투맨|sweat/.test(t)?'sweatshirt':/블라우스|blouse/.test(t)?'blouse':/셔츠|shirt/.test(t)&&!/티셔츠|t.?shirt/.test(t)?'shirt':/니트|knit|sweater|폴라|터틀/.test(t)?'knit':'tshirt':'hat';
 const formal=['blazer','slacks','dressShoes','loafers','blouse','shirt'].includes(subtype)?3:['coat','dress','skirt','knit','cardigan'].includes(subtype)?2:1;
 return {subtype,formality:casual?0:formal,style:casual?'casual':formal>=2?'classic':'minimal',warmth:/패딩|puffer|parka|fleece|wool|기모|코트|울혼방|울블렌드|울블렌디드|jumper/.test(t)?3:/tee|티셔츠|shorts|반팔|블라우스|blouse/.test(t)?1:2};
}
const flatten=x=>Array.isArray(x)?x.flatMap(flatten):x&&typeof x==='object'?[x,...flatten(x['@graph']||[])]:[];
const cleanName=s=>String(s||'').replace(/<i\b[^>]*font-size\s*:\s*0[^>]*>[\s\S]*?<\/i>/gi,'').replace(/<[^>]*>/g,' ').replace(/\s*▶.*$/,'').replace(/^에너지 흡수율 31% 발피로 회복\s*/,'').replace(/\s*(전종서|보라끌레르).*$/,'').replace(/\((?:겨울|빅사이즈|롱팬츠|여성|슬랙스)[^)]{20,}\)\s*$/,'').replace(/\s+/g,' ').trim().slice(0,180);
const colourId=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return (n>>>0).toString(36)};
const nodeProducts=html=>[...html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m=>{try{return flatten(JSON.parse(m[1]))}catch{return []}});
function baseItem(source,id,name,colour,variants,photos,fetchedAt){
 const category=categoryFor(name,source.store);if(!category||!variants.length||!photos.length)return null;const active=variants.filter(v=>v.available),price=Math.min(...(active.length?active:variants).map(v=>v.price)),info=classifyGarment(name,category),col=colourInfo(colour||name);
 return {id,name:name+(colour&&!name.toLowerCase().includes(colour.toLowerCase())?' · '+colour:''),category,...info,...col,selectedColor:colour,brand:STORES[source.store].name,store:source.store,source:'catalog',market:'KR',productUrl:source.url,apiUrl:source.url,currency:'KRW',originalPrice:price,priceKrw:price,variants,sizes:[...new Set(active.map(v=>v.size).filter(Boolean))],sizeKnown:active.some(v=>v.size),available:active.length>0,photos,coverId:photos[0].id,season:info.warmth===3?'winter':info.warmth===1?'summer':'all',gender:source.gender||STORES[source.store].gender||(/women|여성/.test(name.toLowerCase())?'women':'unisex'),fetchedAt,classification:'rules',onSale:variants.some(v=>v.listPrice>v.price),priceBasis:'official-selling-price',tier:STORES[source.store].tier||'brand'};
}
export function normalizeKoreanProducts(html,source,fetchedAt=new Date().toISOString()){
 if(STORES[source.store]?.adapter==='eland')return normalizeEland(html,source,fetchedAt);
 const nodes=nodeProducts(html),p=nodes.find(p=>p['@type']==='ProductGroup')||nodes.find(p=>p['@type']==='Product');if(!p)return [];const name=cleanName(p.name),raw=p.hasVariant?.length?p.hasVariant:[p],groups=new Map();
 for(const v of raw){const optionValue=(v.additionalProperty||[]).map(p=>String(p.value||'')).join('-'),rawColour=String(v.color||optionValue||''),inferred=rawColour.match(/[- ](XXXL|XXL|2XL|3XL|XL|XS|S|M|L|FREE|F|[1-4]|2\d{2})$/i),colour=rawColour.replace(/[- ](XXXL|XXL|2XL|3XL|XL|XS|S|M|L|FREE|F|[1-4]|2\d{2})$/i,''),row={...v,size:v.size||inferred?.[1]||null};if(!groups.has(colour))groups.set(colour,[]);groups.get(colour).push(row);}

 let sale=Number(html.match(/var\s+product_sale_price\s*=\s*["']?(\d+)/)?.[1]);if(source.store==='akiii')sale=Number(html.match(/var\s+product_price\s*=\s*['"]([\d,]+)['"]/)?.[1]?.replaceAll(',',''));
 const num=new URL(source.url).searchParams.get(source.store==='akiii'?'branduid':'product_no'),legacy=['mahagrid','mmlg','akiii'].includes(source.store),products=[];
 for(const [colour,rows]of groups){
  const variants=rows.map((v,i)=>{const o=Array.isArray(v.offers)?v.offers[0]:v.offers||p.offers||{},price=Number(o.price);return {id:String(v.sku||v.productID||i),size:v.size?String(v.size):null,color:colour||null,price:sale>0&&sale<price?sale:price,listPrice:price,available:/\/InStock$|\/LimitedAvailability$/.test(o.availability||''),url:String(o.url||source.url).replaceAll('&amp;','&'),optionName:cleanName(v.name).slice(0,220)}}).filter(v=>v.price>0&&Number.isFinite(v.price));
  let images=rows.flatMap(v=>Array.isArray(v.image)?v.image:v.image?[v.image]:[]);if(!images.length)images=Array.isArray(p.image)?p.image:p.image?[p.image]:[];
  const photos=[...new Set(images.map(x=>typeof x==='object'?x.url:x).filter(Boolean))].slice(0,8).map((src,i)=>({id:'official-'+i,src:new URL(src,source.url).href.replace(/^http:/,'https:'),role:i===0?'front':'detail'})),id='kr-'+source.store+'-'+num+(legacy&&!products.length?'':'-c'+colourId(colour)),item=baseItem(source,id,name,colour,variants,photos,fetchedAt);if(item)products.push(item);
 }return products;
}
export function normalizeKoreanProduct(html,source,fetchedAt){return normalizeKoreanProducts(html,source,fetchedAt)[0]||null;}
function normalizeEland(html,source,fetchedAt){
 const p=nodeProducts(html).find(p=>p['@type']==='Product');let data;try{data=JSON.parse(html.match(/_state\.itemDetail\s*=\s*(\{[^\r\n]+)\s*;/)?.[1])}catch{return []}if(!p||!data?.itemMain)return [];
 const options=source.optionData?.data?.options||[],itemNo=data.itemMain.itemNo,price=Number(data.priceInfo?.sellPrice||p.offers?.price),products=[];
 for(const option of data.itemMain.colorOptions||[]){const stock=options.find(o=>String(o.itemOptionNo)===String(option.itemOptionNo));if(!stock)continue;const colour=stock.standardItemOptionName||option.itemOptionName,images=(data.images?.uitemImages||[]).filter(i=>String(i.imageOptionRelNo)===String(option.itemOptionNo));if(!images.length)continue;
  const photos=images.slice(0,5).map((img,i)=>({id:'official-'+i,src:new URL(img.imagePath,'https://'+source.store+'-item.elandrs.com/').href,role:i?'detail':'front'})),variants=[{id:option.itemOptionNo,size:null,color:colour,price,listPrice:Number(data.priceInfo.orgSellPrice)||price,available:stock.sellPossQty>0&&data.condition?.soldoutYn!=='Y',url:source.url+'&colorOptionNo='+option.itemOptionNo}],item=baseItem(source,'kr-'+source.store+'-'+itemNo+'-c'+colourId(colour),cleanName(p.name),colour,variants,photos,fetchedAt);if(item)products.push(item);
 }return products;
}
export async function fetchKoreanProducts(source){const html=await fetchProductHTML(source.url);if(STORES[source.store]?.adapter==='eland'){const u=new URL(source.url),id=u.searchParams.get('itemNo'),vend=u.searchParams.get('lowerVendNo'),r=await fetch(STORES[source.store].base+'/api/i/items/'+id+'/lowervends/'+vend+'/options',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('상품 옵션 조회 실패');return normalizeKoreanProducts(html,{...source,optionData:await r.json()});}return normalizeKoreanProducts(html,source);}
