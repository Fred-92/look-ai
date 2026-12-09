import assert from 'node:assert/strict';
import fs from 'node:fs';
import {filterColour,garmentDetails,normalizeFilters,matchesDetails,selectedSizes} from './src/filter-rules.js';
import {budgetLimit,budgetOutfit,outfitWarnings,eligibleItems,priceForContext,matchesStyle} from './src/catalog.js';
import {handleRecommendation} from './worker/recommend.js';
import {groupProducts} from './src/product-groups.js';
const products=JSON.parse(fs.readFileSync('assets/catalog-snapshot.json')).products;
assert.equal(filterColour({selectedColor:'CHARCOAL'}),'charcoal');assert.equal(filterColour({selectedColor:'GRAY'}),'gray');assert.equal(filterColour({selectedColor:'SKY BLUE'}),'skyblue');assert.equal(filterColour({selectedColor:'민트(mint)'}),'mint');assert.equal(filterColour({selectedColor:'베이지블랙'}),'multi');assert.equal(filterColour({source:'owned',name:'내 니트',color:'#111111'}),'black');
const details=garmentDetails({name:'무지 라운드넥 긴팔 셔츠'});assert.deepEqual(details.sleeves,['long']);assert.deepEqual(details.prints,['plain']);assert.deepEqual(details.necklines,['round']);assert.equal(matchesDetails({category:'top',name:'기본 니트'},{prints:['plain']}),false);assert.equal(matchesDetails({category:'shoes',name:'구두'},{sleeves:['long']}),true);
assert.deepEqual(normalizeFilters({colors:['black','black','fake'],sizes:['M','<script>'],prints:'plain'}).colors,['black']);assert.deepEqual(normalizeFilters({sizes:['M','<script>']}).sizes,['M']);assert.deepEqual(selectedSizes({sizes:'invalid',size:'M'},'top'),['M']);
const garment={id:'kr-long-shirt',source:'catalog',store:'test',name:'블랙 무지 라운드넥 긴팔 셔츠',category:'top',subtype:'shirt',formality:3,available:true,priceKrw:10000,color:'#111111',selectedColor:'블랙',variants:[{id:'M',size:'M',available:true,price:10000},{id:'L',size:'L',available:true,price:12000},{id:'XL',size:'XL',available:false,price:8000}],photos:[]};
assert.equal(priceForContext(garment,{sizes:['L']}).priceKrw,12000);assert.equal(priceForContext(garment,{sizes:['M','L']}).priceKrw,10000);assert.equal(priceForContext(garment,{sizes:['XL']}).available,false);
const context={budget:15000,scope:'shop',gender:'all',size:'all',shoeSize:'all',categories:['top'],mood:'formal',occasion:'formal',colorMood:'neutral',colors:['black'],sizes:['M','L'],sleeves:['long'],prints:['plain'],necklines:['round'],types:['shirt']};
const inventory=[garment,{...garment,id:'kr-short',name:'블랙 무지 라운드넥 반팔 셔츠'},{...garment,id:'kr-pink',selectedColor:'핑크'},{...garment,id:'kr-sold',available:false,variants:garment.variants.map(v=>({...v,available:false}))}];
assert.deepEqual(eligibleItems(inventory,context).map(i=>i.id),[garment.id]);assert.equal(matchesStyle({...garment,name:'블랙 무지 라운드넥 긴팔 후드티'},context),false);
const body={requestId:'filter-contract-1209',context,owned:[]},request=new Request('https://look.example/api/recommend',{method:'POST',headers:{'content-type':'application/json',origin:'https://look.example','oai-authenticated-user-id':'filter-test-owner'},body:JSON.stringify(body)});let calls=0;
const response=await handleRecommendation(request,{OPENAI_API_KEY:'fake-test-key'},inventory,async(url,options)=>{calls++;const payload=JSON.parse(options.body),data=JSON.parse(payload.input[1].content);assert.deepEqual(data.context.colors,['black']);assert.deepEqual(data.context.sizes,['M','L']);assert.deepEqual(data.context.sleeves,['long']);assert.deepEqual(payload.text.format.schema.properties.ids.items.enum,[garment.id]);assert.equal(payload.store,false);return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({title:'단정한 셔츠',reason:'선택한 색상·사이즈·디테일에 맞는 상품',ids:[garment.id],warnings:[]})}]}]}));});
assert.equal(response.status,200);assert.equal(calls,1);
// Unrestricted fields remove only their own constraints. Null is not zero or a large preset.
const unrestricted={...context,budget:null,mood:'any',occasion:'any',types:[],prints:[],necklines:[],sleeves:[],colors:[],sizes:[]};
const expensive={...garment,id:'kr-unrestricted-hood',name:'블랙 그래픽 후드티',subtype:'hoodie',style:'street',formality:0,variants:[{id:'expensive-M',size:'M',available:true,price:6000000}]};
assert.equal(budgetLimit(unrestricted),Infinity);assert.equal(budgetLimit({...unrestricted,budget:0}),0);
assert.equal(matchesStyle(expensive,unrestricted),true);
assert.equal(matchesStyle(expensive,{...unrestricted,mood:'classic'}),false);
assert.equal(matchesStyle(expensive,{...unrestricted,occasion:'formal'}),false);
assert.equal(matchesStyle({...expensive,selectedColor:'핑크'},{...unrestricted,colors:['black']}),false);
assert.equal(eligibleItems([{...expensive,gender:'men'}],{...unrestricted,gender:'women'}).length,0);
const unlimitedLook=budgetOutfit([expensive],unrestricted);assert.deepEqual(unlimitedLook.ids,[expensive.id]);assert.equal(unlimitedLook.total,6000000);
assert.deepEqual(budgetOutfit([expensive],{...unrestricted,budget:5000000}).ids,[]);
assert(!outfitWarnings(eligibleItems([expensive],unrestricted),unrestricted).some(w=>w.includes('예산')));
const unrestrictedRequest=new Request('https://look.example/api/recommend',{method:'POST',headers:{'content-type':'application/json',origin:'https://look.example','oai-authenticated-user-id':'unrestricted-filter-owner'},body:JSON.stringify({requestId:'unrestricted-contract-1209',context:unrestricted,owned:[]})});
const unrestrictedResponse=await handleRecommendation(unrestrictedRequest,{OPENAI_API_KEY:'fake-test-key'},[expensive],async(url,options)=>{const payload=JSON.parse(options.body),data=JSON.parse(payload.input[1].content);assert.equal(data.context.budget,null);assert.equal(data.context.mood,'any');assert.equal(data.context.occasion,'any');assert.deepEqual(data.inventory.map(i=>i.id),[expensive.id]);return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({title:'자유로운 후드 룩',reason:'가격과 스타일 제한 없이 선택',ids:[expensive.id],warnings:[]})}]}]}));});
assert.equal(unrestrictedResponse.status,200);assert.equal((await unrestrictedResponse.json()).total,6000000);
const real=eligibleItems(products,{...context,budget:300000,gender:'all',mood:'minimal',occasion:'daily',types:[],prints:[],necklines:[],sizes:[]});assert(real.length>0);assert(real.every(i=>filterColour(i)==='black'&&garmentDetails(i).sleeves.includes('long')));assert(groupProducts(real).length<=real.length);
const html=fs.readFileSync('dist/index.html','utf8');for(const id of ['productFilters','filterTabList','filterPageDetails','filterPagePrice','filterPageStyle','filterCategories','filterColorOptions','filterSizes','filterSleeves','filterPrints','filterNecklines','filterBudget','filterPriceCategories','resetProductFilters','applyProductFilters'])assert(html.includes('id="'+id+'"'));
console.log('PASS: exact colour families, explicit-only details, multi-size stock/price selection, unknown metadata rejection, server-enforced AI filters with a mock provider, and real catalogue matches');

// Unisex is a product classification, not the old unrestricted gender filter.
const genderPool=['unisex','men','women'].map(gender=>({...garment,id:'gender-'+gender,gender}));
for(const [gender,expected] of [['unisex',['unisex']],['men',['unisex','men']],['women',['unisex','women']]])assert.deepEqual(eligibleItems(genderPool,{...unrestricted,gender}).map(i=>i.gender),expected);
for(const gender of ['unisex','men','women']){
 const req=new Request('https://look.example/api/recommend',{method:'POST',headers:{'content-type':'application/json',origin:'https://look.example','oai-authenticated-user-id':'gender-test-'+gender},body:JSON.stringify({requestId:'gender-contract-'+gender,context:{...unrestricted,gender},owned:[]})});
 const res=await handleRecommendation(req,{OPENAI_API_KEY:'fake-test-key'},genderPool,async(url,options)=>{const payload=JSON.parse(options.body),data=JSON.parse(payload.input[1].content);assert.equal(data.context.gender,gender);assert(data.inventory.every(i=>i.id==='gender-unisex'||i.id==='gender-'+gender));return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({title:'성별 필터 룩',reason:'선택한 상품 구분',ids:[data.inventory[0].id],warnings:[]})}]}]}));});assert.equal(res.status,200);
}
console.log('PASS: unisex-only, men/women including unisex, and matching server AI inventories');
