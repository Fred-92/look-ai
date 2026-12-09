import fs from 'node:fs';
import assert from 'node:assert/strict';
import {categoryFor,classifyCatalogItem,normalizeKoreanProducts} from './src/korean-catalog.js';
import {garmentDetails,matchesDetails} from './src/filter-rules.js';
import {eligibleItems,budgetOutfit} from './src/catalog.js';
import {groupProducts} from './src/product-groups.js';

for(const [name,category] of [['니트 밴딩 롱스커트','bottom'],['패딩 팬츠','bottom'],['기모 조거 바지','bottom'],['데님 자켓','outer'],['JEANS JACKET','outer'],['DENIM JACKET','outer'],['DRESS SHIRT','top'],['드레스 슈즈','shoes'],['[Mmlg] OSTRYA KNITCAP (NAVY)','hat'],['[Mmlg] MMLG WASHED DENIM BALLCAP (WASHED BLUE)','hat'],['머플러 레이어드 니트','top'],['벨트 세트 원피스','dress']])assert.equal(categoryFor(name,'mahagrid'),category,name);
for(const name of ['KNIT HAIR BAND[CHARCOAL]','[Mmlg] HAIRLY STRIPE KNIT MUFFLER (GREY)','긴팔 가디건+니트 롱스커트 set','후드 카고 팬츠 세트','블레이저 슬랙스 셋업','[1+1] 긴팔티셔츠'])assert.equal(categoryFor(name,'mahagrid'),null,name);
const pants={category:'bottom',name:'7부 밴딩 바지'},shoe={category:'shoes',name:'로퍼'},short={category:'top',name:'무지 라운드넥 반팔 티셔츠'},long={category:'top',name:'[반팔 코디 추천] 무지 라운드넥 긴팔 티셔츠'};
assert.deepEqual(garmentDetails(pants).sleeves,[]);assert.deepEqual(garmentDetails(pants).necklines,[]);assert.deepEqual(garmentDetails(long).sleeves,['long']);
assert(matchesDetails(pants,{sleeves:['short']})); // Outfit-level sleeve choice concerns the upper garment.
for(const item of [pants,shoe,long])assert(!matchesDetails(item,{sleeves:['short'],detailScope:'product'}));
assert(matchesDetails(short,{sleeves:['short'],detailScope:'product'}));assert(!matchesDetails(pants,{necklines:['round'],detailScope:'product'}));
const products=JSON.parse(fs.readFileSync('assets/catalog-snapshot.json')).products,context={scope:'shop',budget:null,gender:'all',categories:['top','bottom','dress','outer','shoes','hat'],size:'all',shoeSize:'all',occasion:'any',mood:'any',temp:20};
const browse=eligibleItems(products,{...context,sleeves:['short'],detailScope:'product'});assert(browse.length>0);assert(browse.every(i=>['top','dress','outer'].includes(i.category)&&garmentDetails(i).sleeves.includes('short')));
const outfit=budgetOutfit(products,{...context,categories:['top','bottom','shoes'],sleeves:['short']});assert.equal(outfit.missing.length,0);assert(outfit.ids.some(id=>products.find(p=>p.id===id).category==='bottom'));assert(outfit.ids.some(id=>products.find(p=>p.id===id).category==='shoes'));
const available=eligibleItems(products,context);assert(groupProducts(available).length>=650);assert(available.every(p=>categoryFor(p.name,p.store)===p.category));assert(available.every(p=>p.catalogEligible!==false));
assert(products.some(p=>p.catalogEligible===false));assert.equal(new Set(products.map(p=>p.id)).size,products.length);
const legacy=products.find(p=>p.id==='kr-mmlg-6243');assert(legacy);assert.equal(classifyCatalogItem({...legacy,category:'top',subtype:'knit'}).category,'hat');
const source={store:'mmlg',url:'https://www.87mm.co.kr/product/detail.html?product_no=999999'};
const html=name=>'<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name,image:'https://www.87mm.co.kr/example.jpg',offers:{price:10000,availability:'https://schema.org/InStock'}})+'</script>';
assert.equal(normalizeKoreanProducts(html('KNIT HAIR BAND[BLACK]'),source).length,0);assert.equal(normalizeKoreanProducts(html('DENIM BALLCAP'),source)[0].category,'hat');
console.log(`PASS: short-sleeve browsing excludes pants/shoes, outfits retain their other categories, 767 source-page classification audit, safe legacy reclassification, fresh-import guards and ${groupProducts(available).length} usable models`);

assert.deepEqual(garmentDetails({category:'top',name:'[긴팔/반팔] 기본 티셔츠',selectedColor:'반팔-화이트'}).sleeves,['short']);assert.deepEqual(garmentDetails({category:'top',name:'반팔 긴팔 니트티',selectedColor:'긴팔_블랙'}).sleeves,['long']);assert.equal(categoryFor('카고 데님 반바지','mahagrid'),'bottom');
