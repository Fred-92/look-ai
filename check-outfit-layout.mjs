import assert from 'node:assert/strict';
import fs from 'node:fs';
import {budgetOutfit,eligibleItems,outfitLayouts} from './src/catalog.js';
import {validateSelection} from './worker/recommend.js';
const products=JSON.parse(fs.readFileSync('assets/catalog-snapshot.json')).products;
const ctx={scope:'shop',budget:null,gender:'women',categories:['top','bottom','dress','shoes','outer'],bottomType:'all',mood:'any',occasion:'any',colorMood:'neutral',size:'all',shoeSize:'all',temp:20};
const pool=eligibleItems(products,ctx),of=category=>pool.find(i=>i.category===category),top=of('top'),dress=of('dress'),shoe=of('shoes'),pants=pool.find(i=>i.category==='bottom'&&i.subtype!=='skirt'),skirt=pool.find(i=>i.category==='bottom'&&i.subtype==='skirt');
assert(pants&&skirt&&dress&&top&&shoe);
assert.deepEqual(outfitLayouts(ctx),[['top','bottom','shoes','outer'],['dress','shoes','outer']]);
for(let n=0;n<24;n++){const ids=budgetOutfit(products,ctx,n).ids,items=ids.map(id=>products.find(i=>i.id===id));assert(items.filter(i=>i.category==='bottom').length<=1);assert(!(items.some(i=>i.category==='dress')&&items.some(i=>['top','bottom'].includes(i.category))));}
for(const bottomType of ['pants','skirt']){const chosen=eligibleItems(products,{...ctx,bottomType}).filter(i=>i.category==='bottom');assert(chosen.length);assert(chosen.every(i=>(i.subtype==='skirt')===(bottomType==='skirt')));}
for(const locked of [pants,skirt,dress]){const pinned={...ctx,lockedIds:[locked.id]},base=budgetOutfit(pool,pinned);assert(base.ids.includes(locked.id));if(locked===dress)assert(base.ids.every(id=>!['top','bottom'].includes(pool.find(i=>i.id===id).category)));}
const base=budgetOutfit(pool,ctx),result=ids=>({ids,title:'카테고리 검증',reason:'하의는 하나만 선택',warnings:[]});
for(const ids of [[pants.id,skirt.id],[dress.id,top.id],[dress.id,pants.id]])assert.throws(()=>validateSelection(result(ids),pool,ctx,base));
for(const categories of [['top','bottom','shoes'],['dress','shoes']]){const c={...ctx,categories},b=budgetOutfit(pool,c);assert.doesNotThrow(()=>validateSelection(result(b.ids),pool,c,b));}
console.log('PASS: one bottom from pants/skirts, dress versus separates, pinned garments, and server rejection of duplicate or overlapping AI outfits');
