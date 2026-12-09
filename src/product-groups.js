import {colourInfo} from './korean-catalog.js';
const colourWords='BLACK|WHITE|IVORY|CREAM|GRAY|GREY|CHARCOAL|NAVY|BLUE|GREEN|KHAKI|OLIVE|BROWN|BEIGE|PINK|RED|YELLOW|ORANGE|PURPLE|VIOLET|LAVENDER|MINT|WINE|BURGUNDY|SILVER|GOLD|CAMO|CAMOUFLAGE';
const namedColourLabel=new RegExp('^(?:'+colourWords+')(?:[ /&_-]+(?:'+colourWords+'))*$','i');
const plainColourSuffix=new RegExp('(?:\\s+(?:LIGHT|DARK|DEEP|HEATHER|MELANGE|OATMEAL|SAND|'+colourWords+'))+$','i');
const brokenColourSuffix=new RegExp('\\s+(?:(?:LIGHT|DARK|DEEP|HEATHER|MELANGE)[ _-]+)?(?:'+colourWords+')(?:[ /&_-]+(?:'+colourWords+'))*\\]$','i');

export function productName(item){
 let name=String(item.name||'').normalize('NFKC').trim();const colour=item.selectedColor||item.variants?.[0]?.color;
 if(colour&&name.endsWith(' · '+colour))name=name.slice(0,-colour.length-3).trim();
 // Colour-only suffixes may live on separate merchant pages. Model numbers and other descriptors stay intact.
 if(item.store==='akiii')name=name.replace(plainColourSuffix,'').trim();
 return name.replace(/\s*[\[(]([^\[\]()]{1,35})[\])]\s*$/g,(match,label)=>(colourInfo(label).colorFamily!=='unknown'||namedColourLabel.test(label))&&!/\d/.test(label)?'':match).replace(brokenColourSuffix,'').trim();
}
export function productKey(item){return item.source==='catalog'?[item.store||item.brand,item.category,productName(item).toLowerCase().replace(/\s+/g,' ')].join(':'):'owned:'+item.id;}
export function groupProducts(items){
 const groups=new Map();
 for(const item of items){const key=productKey(item);if(!groups.has(key))groups.set(key,[]);if(!groups.get(key).some(i=>i.id===item.id))groups.get(key).push(item);}
 return [...groups.values()];
}
export function productOptions(items,preferredId){
 const options=new Map();
 for(const item of items){const colour=String(item.selectedColor||item.variants?.[0]?.color||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim(),key=colour||item.id,previous=options.get(key);if(!previous||item.id===preferredId||previous.id!==preferredId&&item.priceKrw<previous.priceKrw)options.set(key,item);}
 return [...options.values()];
}
