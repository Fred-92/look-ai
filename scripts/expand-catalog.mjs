import {garmentDetails} from '../src/filter-rules.js';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {STORES,fetchProductHTML,fetchKoreanProducts} from '../src/korean-catalog.js';
import {groupProducts,productKey} from '../src/product-groups.js';

const snapshotPath='assets/catalog-snapshot.json',before=JSON.parse(await readFile(snapshotPath,'utf8')),products=[...before.products],sources=[...before.sources],knownKeys=new Set(products.map(productKey)),knownIds=new Set(products.map(i=>i.id)),seenSources=new Set(sources.map(s=>s.store+':'+new URL(s.url).search)),baseline=groupProducts(products.filter(i=>i.available&&i.catalogEligible!==false)).length;
const summer=process.argv.includes('--summer');
const target=Number(process.argv.find(a=>a.startsWith('--add='))?.slice(6))||450,limit=Number(process.argv.find(a=>a.startsWith('--per-store='))?.slice(12))||120;
const stats={},failures=[];let added=0;
await mkdir('outputs/catalog-expansion',{recursive:true});
await writeFile('outputs/catalog-expansion/before.json',JSON.stringify({available:baseline,keys:[...knownKeys],sources:before.sources.length}));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function links(html,base){return [...html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].flatMap(m=>{try{const url=new URL(m[1].replaceAll('&amp;','&'),base);if(url.hostname.replace(/^www\./,'')!==new URL(base).hostname.replace(/^www\./,''))return [];return [{url,label:m[2].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()}];}catch{return [];}});}
function productSource(url,store,gender){const base=STORES[store].base;let value;
 if(STORES[store].adapter==='eland'){const id=url.searchParams.get('itemNo'),vend=url.searchParams.get('lowerVendNo');if(url.pathname==='/i/item'&&/^\d+$/.test(id||'')&&/^LV\d+$/.test(vend||''))value=base+'/i/item?itemNo='+id+'&lowerVendNo='+vend;}
 else if(store==='akiii'){const id=url.searchParams.get('branduid');if(/^\d+$/.test(id||'')&&url.pathname.includes('shopdetail'))value=base+'/shop/shopdetail.html?branduid='+id;}
 else{const id=url.searchParams.get('product_no')||url.pathname.match(/^\/product\/[^/]+\/(\d+)\//)?.[1];if(/^\d+$/.test(id||'')&&url.pathname.includes('/product/'))value=base+'/product/detail.html?product_no='+id;}
 return value?{store,url:value,...(gender?{gender}:{})}:null;
}
function listing(link){return !link.url.pathname.startsWith('/board/')&&(/\/product\/list[^/]*\.html$|^\/category\/[^/]+\/\d+\/$|\/shop\/shopbrand\.html$|\/u\/category/.test(link.url.pathname));}
function priority(label,url){if(summer)return /반팔|반바지|쇼츠|숏팬츠|short|t.?shirt|티셔츠|여름|summer/i.test(label)?100:/상의|하의|top|bottom/i.test(label)?20:-10;return /모자|볼캡|비니|\bcap\b|\bhat\b|acc/i.test(label+' '+url.pathname)?30:/스커트|원피스|dress|skirt/i.test(label)?25:/셔츠|블라우스|슬랙스|자켓|블레이저|코트|로퍼|shirt|outer|bottom/i.test(label)?20:/under|kids|이너|보정|애견|dog|세트|set.up|1\+1/i.test(label)?-10:5;}
async function collect(store){const config=STORES[store],queue=[],queued=new Set(),pages=[],visited=new Set(),s={discovered:0,fetched:0,newProducts:0,duplicatePages:0,unavailable:0,errors:0};stats[store]=s;
 function harvest(html,parentGender){for(const link of links(html,config.base)){const source=productSource(link.url,store,parentGender);if(source&&(!summer||/반팔|반바지|쇼츠|숏팬츠|short|t.?shirt|티셔츠/i.test(link.label))){const key=store+':'+new URL(source.url).search;if(!seenSources.has(key)&&!queued.has(key)&&!(store==='romanticmove'&&!source.gender)){queued.add(key);queue.push(source);}}else if(listing(link)){for(const k of ['gf_ref','icid','utm_source','utm_medium','utm_campaign','sort_method'])link.url.searchParams.delete(k);const gender=(/여성|women/i.test(link.label)?'women':/남성|\bmen\b/i.test(link.label)?'men':undefined)||parentGender,url=link.url.href;if(!visited.has(url)&&!pages.some(p=>p.url===url))pages.push({url,label:link.label,gender,priority:priority(link.label,link.url)});}}}
 try{harvest(await fetchProductHTML(config.base+'/'));}catch(error){s.errors++;failures.push({store,stage:'home',error:error.message});return;}
 // Supplement only with previously observed public listing links, rather than guessed page IDs.
 const observed={mahagrid:['https://mahagrid.com/product/list.html?cate_no=70&page=3'],commonunique:['https://common-unique.com/product/list.html?cate_no=29&sort_method=3'],romanticmove:['https://romanticmove.com/category/남성/867/','https://romanticmove.com/category/여성/868/']};
 for(const url of observed[store]||[])if(!pages.some(p=>p.url===url))pages.push({url,label:'',priority:35,gender:url.includes('/867/')?'men':url.includes('/868/')?'women':undefined});
 let pageCount=0;while(pages.length&&pageCount<12&&queue.length<limit*4){pages.sort((a,b)=>b.priority-a.priority);const page=pages.shift();if(visited.has(page.url))continue;visited.add(page.url);pageCount++;try{harvest(await fetchProductHTML(page.url),page.gender);}catch(error){s.errors++;}await sleep(100);}
 s.discovered=queue.length;console.log(store+': '+queue.length+' new page candidates from '+pageCount+' listings');
 // Fetch at most one product page per storefront at a time, retaining all accepted colour options.
 for(const source of queue){if(s.fetched>=limit||added>=target)break;const sourceKey=store+':'+new URL(source.url).search;if(seenSources.has(sourceKey))continue;seenSources.add(sourceKey);s.fetched++;
  try{const items=(await fetchKoreanProducts(source)).filter(i=>!/(?:1\s*\+\s*1|셋업|세트|set[ -]?up)/i.test(i.name));const acceptedItems=summer?items.filter(i=>i.category==='bottom'&&/반바지|쇼츠|숏팬츠|\bshorts\b/i.test(i.name)||i.category==='top'&&garmentDetails(i).sleeves.includes('short')):items;const groups=groupProducts(acceptedItems);if(!groups.length||!items.some(i=>i.available)){s.unavailable++;continue;}let accepted=false;for(const group of groups){const key=productKey(group[0]);if(knownKeys.has(key)){s.duplicatePages++;continue;}if(!group.some(i=>i.available))continue;knownKeys.add(key);for(const item of group)if(!knownIds.has(item.id)){products.push(item);knownIds.add(item.id);}s.newProducts++;added++;accepted=true;}if(accepted)sources.push(source);
  }catch(error){s.errors++;if(s.errors<6)failures.push({store,stage:'product',error:error.message});}
  if(s.fetched%20===0)console.log(store+': '+s.newProducts+' new products / '+s.fetched+' pages; total added '+added);await sleep(150);
 }
 console.log(store+' done: '+s.newProducts+' new products');
}
// Run four stores concurrently, never concurrent page requests to the same storefront.
const stores=(summer?['mahagrid','mmlg','commonunique','lookple','hotping']:['mahagrid','commonunique','lookple','hotping','mmlg','akiii','chaakan','romanticmove','mixxo']);let cursor=0;
await Promise.all(Array.from({length:4},async()=>{while(cursor<stores.length&&added<target)await collect(stores[cursor++]);}));
const current={...before,products,sources,checkedAt:new Date().toISOString(),mode:'partial'},available=groupProducts(products.filter(i=>i.available&&i.catalogEligible!==false));
const report={beforeAvailable:baseline,afterAvailable:available.length,addedUnique:added,optionRecords:products.length,sourcePages:sources.length,byStore:available.reduce((a,g)=>(a[g[0].store]=(a[g[0].store]||0)+1,a),{}),byCategory:available.reduce((a,g)=>(a[g[0].category]=(a[g[0].category]||0)+1,a),{}),stats,failures};
await writeFile(snapshotPath,JSON.stringify(current,null,2));await writeFile('outputs/catalog-expansion/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
