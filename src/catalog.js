import {classifyGarment,colourInfo,classifyCatalogItem} from './korean-catalog.js';
import {matchesDetails,selectedSizes,filterColour,garmentDetails} from './filter-rules.js';
export const outfitSignature=ids=>[...ids].sort().join('|');
// null is an explicit unrestricted budget; zero remains a zero-purchase budget.
export const budgetLimit=ctx=>ctx.budget===null?Infinity:Math.max(0,Number(ctx.budget)||0);
const neutralColours=new Set(['black','white','gray','charcoal','navy','beige','brown','blackwhite']);
const tailoredStyles=new Set(['classic','dandy','formal']),relaxedStyles=new Set(['casual','street','sporty','amekaji']);
const silhouette=name=>/오버|루즈|와이드|벌룬|oversized|loose|wide|balloon/i.test(name||'')?'wide':/슬림|스키니|핏티드|타이트|slim|skinny|fitted|tight/i.test(name||'')?'fitted':null;
// Soft ranking from supplied metadata/names, never a filter or a claim about unseen fabric/fit.
export function anchorAffinity(item,anchors=[]){
 const others=anchors.filter(a=>a.id!==item.id&&a.category!==item.category);if(!others.length)return 0;
 const colour=filterColour(item),shape=silhouette(item.name),prints=garmentDetails(item).prints.filter(p=>p!=='plain');
 return others.reduce((total,anchor)=>{
  const otherColour=filterColour(anchor),otherShape=silhouette(anchor.name);let score=0;
  if(colour!=='unknown'&&otherColour!=='unknown')score+=colour===otherColour?3:neutralColours.has(colour)||neutralColours.has(otherColour)?2:-3;
  if(item.style&&anchor.style){if(item.style===anchor.style)score+=5;else if(tailoredStyles.has(item.style)&&tailoredStyles.has(anchor.style))score+=4;else if(relaxedStyles.has(item.style)&&relaxedStyles.has(anchor.style))score+=3;else if(item.style==='minimal'||anchor.style==='minimal')score+=1;else if(tailoredStyles.has(item.style)&&relaxedStyles.has(anchor.style)||tailoredStyles.has(anchor.style)&&relaxedStyles.has(item.style))score-=4;}
  if(Number.isFinite(item.formality)&&Number.isFinite(anchor.formality))score-=Math.abs(item.formality-anchor.formality)*2;
  if(prints.length&&garmentDetails(anchor).prints.some(p=>p!=='plain'))score-=3;
  if(shape&&otherShape&&shape!==otherShape&&((item.category==='bottom'&&['top','outer'].includes(anchor.category))||(anchor.category==='bottom'&&['top','outer'].includes(item.category))))score+=2;
  return total+score;
 },0)/others.length;
}
const variety=(id,seed)=>{let hash=2166136261;for(const c of id+':'+seed){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619)}return (hash>>>0)%100/100};
export function priceForContext(item,ctx){
 if(!item||item.source!=='catalog')return item;
 item=classifyCatalogItem(item);
 const sizes=item.category==='hat'?[]:selectedSizes(ctx,item.category);
 const options=(item.variants||[]).filter(v=>v.available&&(!sizes.length||sizes.some(size=>String(v.size).toUpperCase()===String(size).toUpperCase())));
 const chosen=options.sort((a,b)=>a.price-b.price)[0];
 if(!chosen)return {...item,available:false};
 return {...item,originalPrice:chosen.price,priceKrw:chosen.price,selectedVariantId:chosen.id,selectedSize:chosen.size,selectedVariantUrl:chosen.url};
}
export const RECOMMEND_CATEGORIES=['top','bottom','dress','outer','shoes','hat'];
export function matchesStyle(item,ctx){if(item.catalogEligible===false||!matchesDetails(item,ctx))return false;const info={...classifyGarment(item.name||'',item.category),...item},name=String(item.name||'').replace(/\[[^\]]*\]/g,'').toLowerCase(),family=item.colorFamily||colourInfo(item.selectedColor||item.variants?.[0]?.color||name).colorFamily;if(Array.isArray(ctx.categories)&&!ctx.categories.includes(item.category))return false;if(ctx.bottomType&&ctx.bottomType!=='all'&&item.category==='bottom'&&(ctx.bottomType==='skirt')!==(info.subtype==='skirt'))return false;if(ctx.colorMood==='mono'&&!['black','white','blackwhite'].includes(family))return false;if((ctx.occasion==='formal'||ctx.mood==='formal')&&(Number(info.formality)<2||/후드|카고|트레이닝|조거|데님|맨투맨|그래픽|로고|hood|cargo|jogger|denim|jeans|sweat|graphic|sneaker|trainer|스니커즈|운동화|플리스|sherpa/.test(name)))return false;if(['classic','dandy'].includes(ctx.mood)&&/후드|카고|트레이닝|조거|맨투맨|그래픽|로고|노르딕|hood|cargo|jogger|sweat|graphic|logo|nordic/.test(name))return false;return true;}
export function eligibleItems(items,ctx){return items.map(i=>priceForContext(i,ctx)).filter(i=>{if(!matchesStyle(i,ctx))return false;if(i.source!=='catalog')return ctx.scope!=='shop';if(ctx.scope==='closet'||!i.available||!Number.isFinite(i.priceKrw))return false;if(ctx.brand&&ctx.brand!=='all'&&i.store!==ctx.brand)return false;if(ctx.gender==='unisex'?i.gender!=='unisex':ctx.gender&&ctx.gender!=='all'&&i.gender!=='unisex'&&i.gender!==ctx.gender)return false;if(ctx.saleOnly&&!i.onSale)return false;return true})}
export function requiredCategories(ctx){if(Array.isArray(ctx.categories))return [...new Set(ctx.categories.filter(c=>RECOMMEND_CATEGORIES.includes(c)))];const cats=['top','bottom','shoes'];if(ctx.layering==='on'||ctx.layering!=='off'&&(ctx.feelsLike??ctx.temp)<19)cats.push('outer');return cats;}
export function outfitLayouts(ctx){const cats=requiredCategories(ctx);if(!cats.includes('dress'))return [cats];const rest=cats.filter(c=>!['top','bottom','dress'].includes(c));return cats.includes('top')&&cats.includes('bottom')?[[...cats.filter(c=>c!=='dress')],['dress',...rest]]:[['dress',...rest]];}
export function outfitWarnings(items,ctx){const layout=outfitLayouts(ctx).find(cats=>items.every(i=>cats.includes(i.category)))||requiredCategories(ctx),warnings=layout.filter(cat=>!items.some(i=>i.category===cat)).map(cat=>`${{top:'상의',bottom:'하의',dress:'원피스',shoes:'신발',outer:'아우터',hat:'모자'}[cat]}가 빠진 조합이에요.`);if(new Set(items.map(i=>i.category)).size!==items.length||items.some(i=>i.category==='dress')&&items.some(i=>['top','bottom'].includes(i.category)))warnings.push('같이 입기 어려운 카테고리가 겹쳐 있어요.');if(items.some(i=>!matchesStyle(i,ctx)))warnings.push('현재 조합에 변경한 추천 조건과 맞지 않는 옷이 있어요. AI 추천을 다시 받아주세요.');if(items.some(i=>i.source==='catalog'&&!i.available))warnings.push('현재 재고·사이즈를 확인할 수 없는 상품이 있어요.');if(items.reduce((n,i)=>n+(i.source==='catalog'?i.priceKrw:0),0)>budgetLimit(ctx))warnings.push('현재 구매 합계가 예산을 넘어요.');return warnings;}
export function budgetOutfit(items,ctx,variant=0){const layouts=outfitLayouts(ctx),results=layouts.map(cats=>pickLayout(items,ctx,variant,cats)),valid=results.filter(r=>r.lockedIds.length===(ctx.lockedIds||[]).length),pool=valid.length?valid:results;pool.sort((a,b)=>a.missing.length/Math.max(1,a.layout.length)-b.missing.length/Math.max(1,b.layout.length));const complete=pool.filter(r=>!r.missing.length);return complete.length?complete[variant%complete.length]:pool[0];}

function pickLayout(items,ctx,variant=0,layout){
 const pool=eligibleItems(items,ctx),temp=ctx.feelsLike??ctx.temp,categories=[...layout];if(!Array.isArray(ctx.categories)&&ctx.mood==='street'&&ctx.occasion!=='formal'&&pool.some(i=>i.category==='hat'))categories.push('hat');
 const formal={daily:0,work:2,date:1,formal:3,sport:0,travel:0,party:2}[ctx.occasion]??0,target=temp<10?3:temp<21?2:1;
 const budget=budgetLimit(ctx),locked=[],released=[];let lockedCost=0;
 for(const id of ctx.lockedIds||[]){const i=pool.find(i=>i.id===id&&categories.includes(i.category)),cost=i?.source==='catalog'?i.priceKrw:0;if(!i||locked.some(x=>x.category===i.category)||lockedCost+cost>budget){released.push(id);continue}locked.push(i);lockedCost+=cost}
 for(const i of locked)if(!categories.includes(i.category))categories.push(i.category);
 const recent=(ctx.recentOutfits||[]).slice(-12),uses=id=>recent.reduce((n,ids)=>n+(ids.includes(id)?1:0),0);
 const remaining=categories.filter(cat=>!locked.some(i=>i.category===cat));
 const groups=remaining.map(cat=>pool.filter(i=>i.category===cat).map(i=>({i,cost:i.source==='catalog'?i.priceKrw:0,score:25+anchorAffinity(i,locked)*1.5-Math.min(16,uses(i.id)*4)+(variant?variety(i.id,variant)*8:0)-Math.abs((Number.isFinite(i.warmth)?i.warmth:2)-target)*6-(ctx.occasion==='any'?0:Math.abs((Number.isFinite(i.formality)?i.formality:0)-formal)*4)+(i.style===ctx.mood?7:0)+(i.source!=='catalog'&&ctx.scope==='mixed'?5:0)+(i.season===ctx.season?3:0)+(ctx.colorMood==='mono'&&/^#(?:2d3030|e9e7df|8c8e8e)$/.test(i.color)?4:0)+(ctx.material==='natural'&&/cotton|wool|linen|organic/i.test(i.name)?4:0)})).sort((a,b)=>b.score-a.score||a.cost-b.cost));
 let states=[{ids:locked.map(i=>i.id),cost:lockedCost,score:0,missing:[]}];
 // ponytail: bounded beam search across apparel categories; exact global optimization only if catalogs become much larger.
 const missingCost=cat=>({top:12000,bottom:12000,dress:24000,shoes:6000,outer:5000,hat:100}[cat]||1000);
 for(let g=0;g<groups.length;g++){const next=[];for(const s of states){next.push({...s,score:s.score-missingCost(remaining[g]),missing:[...s.missing,remaining[g]]});for(const p of groups[g].slice(0,60)){if(s.cost+p.cost>budget)continue;next.push({ids:[...s.ids,p.i.id],cost:s.cost+p.cost,score:s.score+p.score,missing:s.missing})}}states=next.sort((a,b)=>b.score-a.score||a.cost-b.cost).slice(0,120)}
 const best=states[0]||{ids:[],cost:0,missing:categories},seen=new Set(recent.map(outfitSignature)),unseen=states.filter(s=>s.missing.join('|')===best.missing.join('|')&&!seen.has(outfitSignature(s.ids)));const chosen=unseen[0]||best;
 const warnings=chosen.missing.map(cat=>`${{top:'상의',bottom:'하의',dress:'원피스',shoes:'신발',outer:'아우터',hat:'모자'}[cat]}: 예산·사이즈 조건에 맞는 상품이 없어요.`);if(formal>=2&&chosen.ids.some(id=>pool.find(i=>i.id===id)?.formality<formal-1))warnings.push('격식에 맞는 상품이 부족해요. 구매 전 드레스 코드를 확인하세요.');if(released.length)warnings.push('예산·필터·재고 조건에 맞지 않아 일부 아이템의 고정을 해제했어요.');if(temp<8&&(!Array.isArray(ctx.categories)||ctx.categories.includes('outer'))&&!chosen.ids.some(id=>pool.find(i=>i.id===id)?.category==='outer'))warnings.push('추운 날씨예요. 따뜻한 아우터를 보완해주세요.');return {ids:chosen.ids,total:chosen.cost,warnings,missing:chosen.missing,layout,lockedIds:locked.map(i=>i.id)};
}
