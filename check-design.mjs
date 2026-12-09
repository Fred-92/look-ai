import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('dist/index.html','utf8');
// A layout move must keep the elements used by existing client features.
for(const file of fs.readdirSync('src').filter(name=>name.endsWith('.js'))){
 const source=fs.readFileSync('src/'+file,'utf8');
 for(const [,id] of source.matchAll(/\$\(['"]#([A-Za-z][\w-]*)['"]\)/g))assert(html.includes('id="'+id+'"'),file+' requires #'+id);
}
for(const id of ['menuToggle','mainMenu','dailyStyling','connectionNav'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id+' must be unique');
assert(html.includes('AI 캠페인 이미지'));
assert(fs.statSync('assets/look-ai-campaign.jpg').size<250000);
console.log('PASS: redesigned layout retains runtime DOM controls, unique navigation targets, labelled AI campaign and compressed campaign asset');
