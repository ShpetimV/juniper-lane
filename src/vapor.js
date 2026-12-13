import * as T from '../vendor/three.module.min.js'
import {random,paint,clamp} from './core.js'
export function vapor(scene,camera,home){
 const r=random(43842)
 const cloud=paint(160,160,c=>{
  for(let i=0;i<120;i++){
   const angle=r()*6.28,d=r()**.72*42,x=80+Math.sin(angle)*d,y=80+Math.cos(angle)*d
   const g=c.createRadialGradient(x,y,0,x,y,12+23*r())
   g.addColorStop(0,'rgba(255,255,255,.23)');g.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=g;c.fillRect(0,0,160,160)
  }
 })
 function puffs(n,color,root=scene){
  return Array.from({length:n},(_,i)=>{
   let s=new T.Sprite(new T.SpriteMaterial({color,map:cloud,transparent:true,depthWrite:false,rotation:r()*6.28}))
   s.renderOrder=18;s.userData.phase=i/n;root.add(s);return s
  })
 }
 const exhale=puffs(10,0xd7e6ff),chimney=puffs(15,0xb7bed9),steam=puffs(8,0xffead8),cup=puffs(6,0xfff5e5,home.mug)
 const breathOrigin=new T.Vector3(),direction=new T.Vector3()
 let nextBreath=1,since=-12
 return function update(dt,t,inside,state,audio){
  if(!inside&&t>nextBreath){
   nextBreath=t+5+r()*1.9;since=t
   camera.getWorldDirection(direction);direction.y*=.38
   breathOrigin.copy(camera.position).addScaledVector(direction,.16);breathOrigin.y-=.135
   audio?.play('breath')
  }
  for(let i=0;i<exhale.length;i++){
   const o=exhale[i],u=(t-since-i*.079)/1.65
   o.visible=!inside&&u>0&&u<1
   if(!o.visible)continue
   o.position.copy(breathOrigin).addScaledVector(direction,.64*(1-Math.exp(-u*2.4)))
   o.position.y+=.247*u+.026*Math.cos(7*u+i)
   o.position.x+=.085*u+Math.sin(i*6.82)*.041
   o.scale.setScalar(.071+.66*u);o.material.opacity=.067*Math.sin(Math.PI*u)*(1-u*.42)
  }
  for(const o of chimney){
   const u=(o.userData.phase+t*.137)%1
   o.position.set(13.25+u*4.5+.16*Math.sin(t+u*6),7.14+u*4.54,-3.55+u*1.14)
   o.scale.setScalar(.79+u*3.6);o.material.opacity=.094*Math.sin(Math.PI*u)**.63
  }
  const nozzle=home.kettle.localToWorld(new T.Vector3(0,.125,.294))
  for(const o of steam){
   const u=(o.userData.phase+t*.95)%1
   o.visible=state==='heating'||state==='ready'||state==='pouring'
   o.position.copy(nozzle);o.position.y+=u*.55;o.position.x+=Math.sin(t*4+u*4)*u*.072;o.position.z+=Math.cos(t*3+u*9)*u*.034
   o.scale.setScalar(.05+u*.225);o.material.opacity=.32*Math.sin(u*Math.PI)*(1.-u)
  }
  for(const o of cup){
   const u=(o.userData.phase+t*1.18)%1
   o.visible=['full','held'].includes(state)
   const tilt=home.mug.rotation.x
   o.position.set(Math.sin(t*3.2+u*5)*(.01+u*.018),.13+.195*u*Math.cos(tilt),.016*Math.cos(u*3.+t)-.195*u*Math.sin(tilt))
   o.scale.setScalar(.013+u*.111);o.material.opacity=.119*Math.sin(u*Math.PI)*(1-.77*tilt)
  }
 }
}
