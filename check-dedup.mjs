import assert from 'node:assert/strict';
import fs from 'node:fs';
import {productKey,productName,groupProducts,productOptions} from './src/product-groups.js';
import {eligibleItems} from './src/catalog.js';
import {stylistCandidates} from './worker/recommend.js';
const products=JSON.parse(fs.readFileSync('assets/catalog-snapshot.json')).products;
const item=(id,name,selectedColor='블랙',extra={})=>({id,name,selectedColor,source:'catalog',store:'brand-a',category:'top',priceKrw:20000,...extra});
const black=item('black','MODEL 2 [BLACK]'),white=item('white','MODEL 2 (WHITE)','화이트');
assert.equal(productName(item('broken','MODEL 2 BROWN]','')),'MODEL 2');assert.equal(productKey(item('camo','MODEL 2[CAMO]','')),productKey(black));assert.equal(productKey(item('orange','MODEL 2 (ORANGE STRIPE)','')),productKey(black));assert.equal(productKey(item('shoe1','Bumper trainer oatmeal cream','', {store:'akiii'})),productKey(item('shoe2','Bumper trainer black','', {store:'akiii'})));assert.equal(productName(black),'MODEL 2');assert.equal(productKey(black),productKey(white));
assert.notEqual(productKey(black),productKey(item('other','MODEL 3 [BLACK]')));
assert.notEqual(productKey(black),productKey({...black,store:'brand-b'}));
assert.notEqual(productKey({...black,source:'owned'}),productKey({...white,source:'owned'}));
assert.equal(groupProducts([black,white,{...black}]).length,1);assert.equal(groupProducts([black,white,{...black}])[0].length,2);
const duplicateColour={...black,id:'another-page',priceKrw:10000};assert.equal(productOptions([black,duplicateColour,white]).length,2);assert.equal(productOptions([black,duplicateColour])[0].id,'another-page');assert.equal(productOptions([black,duplicateColour],'black')[0].id,'black');
const groups=groupProducts(products.filter(i=>i.available&&i.catalogEligible!==false));assert(groups.length<products.filter(i=>i.available&&i.catalogEligible!==false).length);assert(groups.length>=650);assert(groups.filter(g=>g[0].category==='hat').length>=50);assert(groups.filter(g=>g[0].category==='dress').length>=50);
const bundle=products.filter(i=>i.apiUrl.includes('product_no=38781'));assert(bundle.length>100);assert.equal(groupProducts(bundle).length,1);
const hoodie=products.filter(i=>productName(i)==='BOX LOGO HOODIE');assert(new Set(hoodie.map(i=>i.apiUrl)).size>1);assert.equal(groupProducts(hoodie).length,1);
const ctx={budget:300000,scope:'shop',gender:'all',size:'all',shoeSize:'all',occasion:'daily',mood:'minimal',categories:['top','bottom','dress','outer','shoes','hat']};
for(const seed of ['one','two']){const candidates=stylistCandidates(eligibleItems(products,ctx),ctx,seed);assert.equal(candidates.length,new Set(candidates.map(productKey)).size);assert(candidates.length<=180);}
const pinned=eligibleItems(products,ctx).find(i=>i.category==='top');assert(stylistCandidates(eligibleItems(products,ctx),{...ctx,lockedIds:[pinned.id]},'pins').some(i=>i.id===pinned.id));
// Apply colour/size eligibility first: a cheap but wrong-colour representative must never hide a valid black option.
assert.equal(groupProducts(eligibleItems(products,{...ctx,colorMood:'mono'})).flat().some(i=>!['black','white','blackwhite'].includes(i.colorFamily)),false);
const html=fs.readFileSync('dist/index.html','utf8');assert(html.includes('id="detailOption"'));
console.log(`PASS: ${products.length} records grouped into ${groupProducts(products).length} products (${groups.length} available), repeated colour/page IDs hidden, distinct models/brands/owned items retained, pins and strict filters preserved, unique AI candidates`);
