
const CATEGORIES={top:'상의',bottom:'하의',dress:'원피스',shoes:'신발',outer:'아우터',hat:'모자'};
const SEASONS={spring:'봄',summer:'여름',autumn:'가을',winter:'겨울'};
const OCCASIONS={any:'상관없음',school:'등교 · 공부',daily:'일상 · 산책',work:'출근 · 미팅',date:'데이트 · 약속',formal:'격식 있는 자리',travel:'여행',sport:'스포츠',camping:'캠핑'};
const MOODS={any:'상관없음',minimal:'미니멀',casual:'캐주얼',street:'스트리트',classic:'클래식',dandy:'댄디',amekaji:'아메카지',unique:'유니크',sporty:'스포티',formal:'포멀'};
const SEED=[
 ['t1','아이보리 크루넥 니트','top','#e4dfcc',2,'minimal',1,'all'],['b1','차콜 와이드 슬랙스','bottom','#484b46',2,'minimal',2,'all'],['s1','크림 레더 스니커즈','shoes','#efeee4',1,'minimal',1,'all'],['o1','올리브 코튼 재킷','outer','#69725a',2,'casual',1,'autumn'],['h1','네이비 볼캡','hat','#303f4f',1,'street',0,'all'],
 ['t2','화이트 코튼 티셔츠','top','#f4f1e8',1,'casual',0,'summer'],['b2','인디고 스트레이트 데님','bottom','#3e5364',2,'casual',0,'all'],['t3','블루 옥스퍼드 셔츠','top','#a5bbc4',1,'classic',3,'all'],['o2','차콜 테일러드 블레이저','outer','#454843',2,'classic',3,'all'],['s2','블랙 더비 슈즈','shoes','#282b28',2,'classic',3,'all'],['o3','브라운 울 코트','outer','#7f6452',3,'classic',2,'winter'],['t4','코코아 울 터틀넥','top','#8d7363',3,'classic',2,'winter'],['b3','블랙 코튼 쇼츠','bottom','#333833',1,'street',0,'summer'],['s3','그레이 러닝 스니커즈','shoes','#a4aaa2',1,'street',0,'all'],['h2','올리브 니트 비니','hat','#6b7050',3,'casual',0,'winter']
].map(([id,name,category,color,warmth,style,formality,season])=>({id,name,category,color,warmth,style,formality,season}));
function colorSaturation(hex){const a=hex.slice(1).match(/../g).map(n=>parseInt(n,16));return Math.max(...a)-Math.min(...a)}
// ponytail: deterministic wardrobe rules; replace with a server stylist model for semantic trends and fabric recognition.
function recommendOutfit(items,ctx,variant=0){
 const target=ctx.temp<10?3:ctx.temp<21?2:1,formal={daily:0,work:2,date:1,formal:3,travel:0,sport:0,camping:0}[ctx.occasion]??0;
 const categories=['top','bottom','shoes'];if(ctx.layering==='on'||(ctx.layering!=='off'&&(ctx.temp<19||ctx.condition==='rain'||formal===3)))categories.push('outer');
 if(formal<2&&(ctx.mood==='street'||(ctx.temp<8&&ctx.occasion==='daily')))categories.push('hat');
 const warnings=[],outfit=[];
 for(const category of categories){
  const ranked=items.filter(i=>i.category===category).map(i=>{let score=20-Math.abs(i.warmth-target)*(category==='shoes'?1:5)-(ctx.occasion==='any'?0:Math.abs(i.formality-formal)*4)+(i.style===ctx.mood?6:0)+(i.season===ctx.season?4:i.season==='all'?2:-3);if(ctx.temp<5&&['top','outer'].includes(category)&&i.warmth<3)score-=14;if(ctx.humidity>75&&i.warmth===3&&ctx.temp>20)score-=7;if(ctx.colorMood==='mono'&&colorSaturation(i.color)<18)score+=5;if(ctx.colorMood==='neutral'&&colorSaturation(i.color)<55)score+=3;if(ctx.colorMood==='point'&&colorSaturation(i.color)>40)score+=5;return {item:i,score}}).sort((a,b)=>b.score-a.score||a.item.id.localeCompare(b.item.id));
  if(!ranked.length){warnings.push(`${CATEGORIES[category]} 아이템을 추가하면 더 완성도 있게 추천할 수 있어요.`);continue}
  const best=ranked[0].score, pool=ranked.filter(x=>x.score>=best-5).slice(0,4),pick=pool[(variant+categories.indexOf(category))%pool.length].item;outfit.push(pick.id);
  if(formal>=2&&pick.formality<formal-1)warnings.push(`${CATEGORIES[category]}는 보유 아이템 중 선택했어요. 더 격식 있는 아이템을 더해보세요.`);
 }
 if(ctx.temp<10&&!outfit.some(id=>items.find(i=>i.id===id)?.category==='outer'))warnings.push('추운 날씨예요. 보온용 아우터를 추가하거나 레이어드를 켜주세요.');
 if(ctx.condition==='rain'||ctx.condition==='snow')warnings.push('젖은 길에는 방수 신발과 미끄럼 방지 밑창을 확인하고, 우산도 챙겨주세요.');
 return {ids:outfit,warnings};
}

export {CATEGORIES,SEASONS,OCCASIONS,MOODS,SEED,recommendOutfit};
