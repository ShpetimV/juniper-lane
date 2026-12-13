// Rebuild the portable release with node build.mjs. No npm install or server.
import {readFileSync as read,writeFileSync as write,readdirSync as ls} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
let modules={}
for(const folder of ['vendor','src']) for(const name of ls(folder).filter(n=>n.endsWith('.js'))){
 modules[name]=read(folder+'/'+name,'utf8')
}
const assets={}
for(const name of ls('assets').filter(n=>n.endsWith('.png')))assets[name.slice(0,-4)]='data:image/png;base64,'+read('assets/'+name).toString('base64')
const sounds={}
for(const name of ls('audio')){
 const type=({wav:'wav',ogg:'ogg',mp3:'mpeg',m4a:'mp4'})[name.split('.').pop()]
 if(type)sounds[name]='data:audio/'+type+';base64,'+read('audio/'+name).toString('base64')
}
const safe=obj=>JSON.stringify(obj).replace(/</g,'\\u003c')
const bootstrap=`
/* Three.js r180
${read('vendor/THREE-LICENSE.txt','utf8')}
*/
window.art=${safe(assets)};
window.sounds=${safe(sounds)};
/* Audio sources\n${ls("audio").includes("CREDITS.md")?read("audio/CREDITS.md","utf8").replaceAll("*/","* /"):""}\n*/
const files=${safe(modules)}, refs={};
function compile(name){
 if(refs[name])return refs[name];
 if(!(name in files))throw Error("Missing "+name);
 const module=files[name].replace(/(from\\s*["'])(?:\\.\\.?\\/)+(?:vendor\\/)?([\\w.-]+\\.js)(["'])/g,(_,pre,id,post)=>pre+compile(id)+post);
 return refs[name]=URL.createObjectURL(new Blob([module],{type:"text/javascript"}))
}
import(compile("main.js")).catch(showFailure)
`
const entry=process.argv.includes('--portable')?'Juniper Lane.html':'index.html'
write(entry,read('src/page.html','utf8').replace('/* BUNDLE */',()=>bootstrap))
console.log('Built',entry,Object.keys(modules).length,'modules,',Object.keys(assets).length,'textures,',Object.keys(sounds).length,'audio files')
