import * as T from '../vendor/three.module.min.js'
import {paint,random,clamp} from './core.js'

// The first few steps after crossing the porch transfer slush onto the boards.
// Only this short-lived damp layer fades. Snow tracks have a separate, persistent map.
export function treads(scene){
 const rng=random(46233)
 const map=paint(128,240,c=>{
  c.translate(64,120)
  c.beginPath();c.ellipse(4,-38,44,68,-.17,0,2*Math.PI)
  c.roundRect(-33,26,66,76,17)
  c.fillStyle='#ffffff6e';c.shadowColor='#ffffff80';c.shadowBlur=6;c.fill()
  c.clip();c.shadowBlur=0;c.strokeStyle='#e8f1ffb0';c.lineWidth=10
  for(let y=-102;y<119;y+=19){
   c.beginPath();c.moveTo(-48,y);c.lineTo(0,y+16);c.lineTo(48,y);c.stroke()
  }
  c.globalCompositeOperation='destination-out';c.fillStyle='#000'
  for(let i=0;i<600;i++){
   c.beginPath();c.arc(rng()*96-48,rng()*216-110,.4+rng()*3.1,0,Math.PI*2);c.fill()
  }
 })
 const geo=new T.PlaneGeometry(.176,.344),pool=[]
 let wet=0,cursor=0
 for(let i=0;i<22;i++){
  const mat=new T.MeshStandardMaterial({color:0x342128,transparent:true,map,roughness:.23,metalness:.13,depthWrite:false})
  const mark=new T.Mesh(geo,mat)
  mark.visible=false;mark.receiveShadow=true;scene.add(mark)
  pool.push(mark)
 }
 function step({surface,x,z,yaw,side,depth},time){
  if(surface==='snow'||surface==='ice'){wet=.67+.33*depth;return}
  const porch=surface==='porch'
  const contact=wet
  wet*=surface==='rug'?.19:porch?.86:.64
  if(contact<.12||surface==='rug'||(porch&&x<7.1))return
  const mark=pool[cursor++%pool.length]
  mark.position.set(x,porch?.247:.222,z)
  mark.rotation.set(-Math.PI*.5,-yaw-side*.069,0,'YXZ')
  mark.scale.x=side;mark.visible=true
  mark.userData={time,contact}
  mark.material.opacity=.5*contact
 }
 function update(t){
  for(const mark of pool){
   if(!mark.visible)continue
   const life=clamp((t-mark.userData.time)/34)
   mark.material.opacity=.53*mark.userData.contact*(1-life)
   if(life>=1)mark.visible=false
  }
 }
 return {step,update,clear(){wet=0;for(const mark of pool)mark.visible=false}}
}
