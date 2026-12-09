export const costOf=items=>items.reduce((sum,i)=>sum+(i.source==='catalog'?i.priceKrw:0),0);
export function referencePhotos(item){const photos=item.photos||[],ordered=[photos.find(p=>p.id===item.coverId)||photos.find(p=>p.role==='front'),photos.find(p=>p.role==='back'),photos.find(p=>p.role==='detail'),...photos].filter(Boolean);return [...new Map(ordered.map(p=>[p.id,p])).values()].slice(0,3);}
export function outfitKey(items,model,scene='studio'){
 // Uploaded reference IDs are immutable. Editing a garment creates new photo IDs.
 return JSON.stringify({model:model.id,photo:model.photo?.startsWith('data:')?model.id:model.photo,scene,items:items.map(i=>({id:i.id,variant:i.selectedVariantId||null,photos:(i.photos||[]).map(p=>[p.id,p.src.startsWith('data:')?p.id:p.src])})).sort((a,b)=>a.id.localeCompare(b.id))});
}
export function styleNotes(items,ctx,weatherReady){
 if(!items.length)return ['조건에 맞는 상품을 찾지 못했어요. 예산과 필터를 조정해주세요.'];
 const temp=ctx.feelsLike??ctx.temp,notes=[],temperatureLabel=ctx.provider==='KMA'?(ctx.feelsLikeCalculated?'체감 추정 ':'기온 '):'체감 ';
 if(weatherReady){if(temp<10)notes.push(temperatureLabel+Math.round(temp)+'° · 보온과 레이어드를 먼저 생각했어요.');else if(temp>24)notes.push(temperatureLabel+Math.round(temp)+'° · 가벼운 두께와 활동성을 생각했어요.');else notes.push(temperatureLabel+Math.round(temp)+'° · 겹쳐 입고 벗기 편한 조합이에요.');if(ctx.humidity>75&&temp>22)notes.push('습도가 높아요. 통풍과 여벌 옷을 챙기세요.');if(['rain','snow'].includes(ctx.condition))notes.push('젖는 날씨 · 신발의 방수·미끄럼 방지는 판매처에서 확인하세요.');}
 const own=items.filter(i=>i.source!=='catalog').length;if(own)notes.push('내 옷 '+own+'개를 활용해 추가 구매를 줄였어요.');
 if(ctx.occasion==='formal'||ctx.occasion==='work'){if(items.some(i=>i.formality<2))notes.push('현재 상품은 캐주얼 비중이 높아요. 격식이 필요한 자리는 확인해주세요.');else notes.push('차분한 실루엣과 단정한 조합을 우선했어요.');}
 if(!notes.length)notes.push('선택한 무드와 예산을 기준으로 조합했어요.');
 return notes.slice(0,3);
}
