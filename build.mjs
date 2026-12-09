import { build } from 'esbuild';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist',{recursive:true});
const result = await build({ entryPoints: ['src/app.js'], bundle: true, write: false, format: 'iife', target: 'es2022', minify: true, legalComments: 'inline' });
const css=(await readFile('src/studio.css','utf8'))+'\n'+(await readFile('src/editorial.css','utf8'));
const logo=await readFile('assets/logo-look-ai.svg','utf8');
const template = (await readFile('src/template.html', 'utf8')).replace('<!-- LOOK_AI_LOGO -->',()=>logo).replace('<!-- STUDIO_CSS -->',()=>'<style>'+css+'</style>');
await writeFile('dist/index.html', template.replace('<!-- APP_BUNDLE -->', () => `<script>${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`));
console.log('Built standalone dist/index.html');

await mkdir('dist/server',{recursive:true});
await mkdir('dist/assets',{recursive:true});
for(const f of ['look-ai-campaign.jpg','logo-look-ai.svg','icon-look-ai.svg','model-studio.png','model-studio-female.png','look-korean-winter.png','look-korean-grey.png','look-korean-winter-v2.png'])await copyFile('assets/'+f,'dist/assets/'+f);
await build({entryPoints:['worker/index.js'],bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js',loader:{'.html':'text','.png':'dataurl','.jpg':'dataurl','.svg':'text'},minify:true});
console.log('Built server API and embedded assets');
