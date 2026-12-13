import * as T from '../vendor/three.module.min.js'
import {artwork,foundation,lamps} from './core.js'
import {buildHome} from './home.js'
import {buildStreet} from './street.js'
import {optics} from './optics.js'
import {makeSnow,flurries} from './snow.js'
import {garden,sky} from './garden.js'
import {varnish} from './varnish.js'
import {pane} from './glass.js'
import {game} from './walk.js'

const canvas=document.querySelector('#world')
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
renderer.info.autoReset=false
const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.032,148)
camera.rotation.order='YXZ'
scene.add(camera)
const images=await artwork()
const post=optics(renderer,scene,camera)
const skyMotion=sky(scene,images)
document.getElementById('aurora').onchange=e=>{skyMotion.radiance.value=e.target.checked?1:0}
const world=foundation(scene,images),street=world.context(),house=world.context(true)
buildStreet(street)
const home=buildHome(house)
const glass=pane(renderer,scene,camera,home)
const floorLight=varnish(renderer,scene,camera,home.floorboards)
const yard=garden(street,images)
const {ground,tracks,more,accumulate}=makeSnow(scene,images,post)
const flake=flurries(scene,lamps)
const snowfall=document.getElementById('snowfall')
let density=1,snowTime=0
const hemi=new T.HemisphereLight(0x6b9eed,0x536487,.68)
const moon=new T.DirectionalLight(0x83c9ff,.63)
moon.position.set(-16,27,-13);moon.castShadow=true
moon.shadow.mapSize.set(4096,4096)
Object.assign(moon.shadow.camera,{left:-26,right:26,bottom:-28,top:28,near:.1,far:77})
moon.shadow.normalBias=.022;moon.shadow.bias=-.00014
scene.add(hemi,moon,moon.target)
for(const [x,y,z] of lamps){
 street.light(x,y-.22,z,0xff963c,102,10.0)
 street.glow(x,y-.1,z,0xff8f38,7.2,.55)
 street.glow(x,y-.1,z,0xff962e,2.45,1.24)
}
// Supplement the broad ceiling light with a shadowed cone on the worktop.
const task=new T.SpotLight(0xffd4a0,6.6,4.4,1.01,.71,2)
task.position.set(14.02,2.44,1.7);task.target.position.set(14.91,1.14,1.6)
task.castShadow=true;task.shadow.mapSize.set(1024,1024)
task.shadow.camera.near=.096;task.shadow.normalBias=.0027;task.shadow.bias=-.0002
scene.add(task,task.target)
home.kitchenLight.intensity=4.4
// The ceiling bounce casts cached shadows beneath the furniture. Restrict the
// cubemap to the room and refresh for the door instead of every snowflake.
const roof=home.roomLight
roof.castShadow=true
roof.shadow.mapSize.set(512,512)
Object.assign(roof.shadow.camera,{near:.15,far:7.2})
roof.shadow.camera.updateProjectionMatrix()
roof.shadow.normalBias=.009;roof.shadow.bias=-.00075;roof.shadow.radius=2
roof.shadow.autoUpdate=false;roof.shadow.needsUpdate=true
const lamp=street.light(10.08,1.43,-2.56,0xffb763,1.32,2.35)
const ember=street.light(12.68,.82,-3.48,0xff601a,3.65,3.9)
const spill=street.light(8.44,1.62,-1.4,0xffb061,4.5,4.15)
world.bulbs=yard.bulbs
world.finish()
const app=game({camera,scene,home,yard,tracks,renderer,post,house,world,glass})
let then=performance.now(),elapsed=0
function frame(now){
 const dt=Math.min(.08,Math.max(0,(now-then)/1000));then=now
 if(!app.paused)elapsed+=dt
 renderer.info.reset()
 if(!app.paused){
  density+=(Number(snowfall.value)-density)*(1-Math.exp(-dt*1.8))
  snowTime+=dt*density
 }
 app.update(dt,elapsed);flake(elapsed,density);accumulate(snowTime)
 ember.intensity=3.5+.35*Math.sin(elapsed*3)+.22*Math.sin(elapsed*10)
 const seconds=17*3600+21*60+Math.floor(elapsed)
 home.hands.forEach((h,i)=>h.rotation.z=-Math.PI*2*seconds/[43200,3600,60][i])
 yard.twinkle.value=skyMotion.time.value=elapsed
 home.animate(app.paused?0:dt,elapsed)
 const indoorReflections=app.inside&&document.getElementById('quality').value!=='0'
 floorLight(indoorReflections)
 glass(indoorReflections,app.wipe)
 post.render(elapsed,ground,app.inside,[more])
 if(!document.body.hasAttribute('data-ready')){
  document.body.dataset.ready='true'
  document.getElementById('loading').classList.add('gone')
 }
 requestAnimationFrame(frame)
}
addEventListener('resize',()=>post.size())
if(location.hash==='#review')window.review={app,camera,post,home,scene,world,renderer,hemi,moon,tracks}
requestAnimationFrame(frame)
