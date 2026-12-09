import assert from 'node:assert/strict';
import {budgetOutfit,eligibleItems} from './src/catalog.js';
import {handleRecommendation,stylistCandidates,validateSelection} from './worker/recommend.js';

const garment=(id,category,name,style,formality,colour,price=40000)=>({id,category,name,style,formality,source:'catalog',store:'test',brand:'테스트',market:'KR',available:true,warmth:1,season:'all',selectedColor:colour,priceKrw:price,variants:[{id:id+'-M',size:'M',color:colour,available:true,price}],photos:[]});
const classic=garment('anchor-classic','top','네이비 테일러드 셔츠','classic',3,'네이비',30000),street=garment('anchor-street','top','블랙 그래픽 오버핏 후드티','street',0,'블랙',30000);
const slacks=garment('slacks','bottom','블랙 슬림 슬랙스','classic',3,'블랙'),cargo=garment('cargo','bottom','레드 와이드 카고 팬츠','street',0,'레드'),loafers=garment('loafers','shoes','블랙 로퍼','classic',3,'블랙'),sneakers=garment('sneakers','shoes','차콜 러닝 스니커즈','street',0,'차콜');
const inventory=[classic,street,slacks,cargo,loafers,sneakers],context={budget:200000,scope:'shop',gender:'all',size:'all',shoeSize:'all',brand:'all',mood:'any',occasion:'any',colorMood:'neutral',categories:['top','bottom','shoes'],temp:22,season:'all',lockedIds:[classic.id]};
assert.deepEqual(new Set(budgetOutfit(inventory,context).ids),new Set([classic.id,slacks.id,loafers.id]));
assert.deepEqual(new Set(budgetOutfit(inventory,{...context,lockedIds:[street.id]}).ids),new Set([street.id,cargo.id,sneakers.id]));
const twoPins={...context,lockedIds:[classic.id,loafers.id]};assert.deepEqual(new Set(budgetOutfit(inventory,twoPins).ids),new Set([classic.id,slacks.id,loafers.id]));
const red=garment('red-anchor','top','레드 무지 티셔츠','minimal',1,'레드'),blue=garment('blue-bottom','bottom','블루 팬츠','minimal',1,'블루'),gray=garment('gray-bottom','bottom','그레이 팬츠','minimal',1,'그레이');
assert(budgetOutfit([red,blue,gray],{...context,categories:['top','bottom'],lockedIds:[red.id]}).ids.includes(gray.id));
const graphic=garment('graphic-bottom','bottom','블랙 그래픽 팬츠','street',0,'블랙'),plain=garment('plain-bottom','bottom','블랙 무지 팬츠','street',0,'블랙');
assert(budgetOutfit([street,graphic,plain],{...context,categories:['top','bottom'],lockedIds:[street.id]}).ids.includes(plain.id));
// Keep compatible designs in a bounded AI inventory even with many cheaper unrelated products.
const large=[classic,slacks,loafers,...Array.from({length:240},(_,n)=>({...cargo,id:'cargo-'+n,name:'그래픽 와이드 카고 MODEL '+n,store:'store-'+n%12,variants:[{id:'cargo-'+n,size:'M',available:true,price:10000}]}))];
const candidates=stylistCandidates(eligibleItems(large,context),context,'pin-candidate-seed');assert(candidates.length<=180);assert(candidates.some(i=>i.id===classic.id));assert(candidates.some(i=>i.id===slacks.id));assert(candidates.some(i=>i.id===loafers.id));
const own={...classic,id:'owned-shirt',source:'owned',color:'#232c73'},mixed={...context,scope:'mixed',budget:80000,lockedIds:[own.id]};assert.deepEqual(new Set(budgetOutfit([...inventory,own],mixed).ids),new Set([own.id,slacks.id,loafers.id]));
const baseline=budgetOutfit(inventory,context);assert.throws(()=>validateSelection({ids:[street.id,slacks.id,loafers.id],title:'잘못된 교체',reason:'고정 누락',warnings:[]},eligibleItems(inventory,context),context,baseline),/고정/);
for(const [n,ctx,owned] of [[0,context,[]],[1,mixed,[own]],[2,{...context,budget:null},[]],[3,twoPins,[]]]){
 const request=new Request('https://look.example/api/recommend',{method:'POST',headers:{'content-type':'application/json',origin:'https://look.example','oai-authenticated-user-id':'anchor-contract-'+n},body:JSON.stringify({requestId:'anchor-contract-request-'+n,context:ctx,owned})});let calls=0;
 const response=await handleRecommendation(request,{OPENAI_API_KEY:'fake-test-key'},inventory,async(url,options)=>{
  calls++;const payload=JSON.parse(options.body),data=JSON.parse(payload.input[1].content);
  assert.deepEqual(data.anchorItems.map(i=>i.id),ctx.lockedIds);assert.equal(data.stylingFocus,'complete-around-anchors');assert.equal(data.remainingBudgetKrw,ctx.budget===null?null:ctx.budget-data.anchorItems.reduce((n,i)=>n+i.priceKrw,0));assert(data.anchorItems.every(i=>i.colorFamily));
  const allowed=new Set(payload.text.format.schema.properties.ids.items.enum),pool=eligibleItems([...inventory,...owned],ctx).filter(i=>allowed.has(i.id));const result=budgetOutfit(pool,ctx);
  return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({ids:result.ids,title:'고정 셔츠에 맞춘 코디',reason:data.anchorItems[0].name+'에 단정한 하의와 신발을 맞췄어요.',warnings:[]})}]}]}));
 });
 assert.equal(response.status,200,await response.clone().text());const result=await response.json();assert(ctx.lockedIds.every(id=>result.ids.includes(id)));assert.equal(calls,1);
}
console.log('PASS: changed pins change compatible outfits; palette/pattern balance, multiple/owned anchors, 180-item shortlist, exact pin protection and grounded AI anchor/budget payload');
