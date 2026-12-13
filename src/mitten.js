import * as T from '../vendor/three.module.min.js'
import {paint,random} from './core.js'

// Repeated V stitches and an eight-point Fair Isle motif on the cuff.
function knit(pattern){
 const r=random(4120)
 const tex=paint(512,256,c=>{
  c.fillStyle='#562231';c.fillRect(0,0,512,256)
  c.lineCap='round'
  for(let i=0;i<64;i++)for(let j=0;j<32;j++){
   let x=i*8,y=j*8,u=Math.abs(i%16-8),v=Math.abs(j-16)
   let star=((u<2&&v<7)||(u<7&&v<2)||(u===v&&v<5))&&(u+v>1)
   const white=pattern&&(star||v===10||v===12||v===8&&i%2===0)
   for(let k of [-1,1]){
    c.lineWidth=4
    c.strokeStyle=white?'#f7deb4':r()>.4?'#a53738':'#942537'
    c.beginPath();c.moveTo(x+3.7,y+8);c.lineTo(x+4+k*2.7,y+.5);c.stroke()
    c.lineWidth=1;c.strokeStyle=white?'#fff4d7':'#d76451'
    c.stroke()
   }
  }
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 if(!pattern)tex.repeat.set(2,2)
 tex.anisotropy=8;return tex
}
export function grip(mug){
 const hand=new T.Group()
 mug.add(hand)
 const wool=pattern=>{
  const map=knit(pattern)
  return new T.MeshStandardMaterial({map,roughness:1,bumpMap:map,bumpScale:.0006})
 }
 const mitt=wool(false),band=wool(true)
 function part(geometry,mat,x,y,z,a=0){
  const q=new T.Mesh(geometry,mat);q.position.set(x,y,z);q.rotation.z=a;q.receiveShadow=true;hand.add(q);return q
 }
 const ball=(x,y,z,w,h,d,angle)=>part(new T.SphereGeometry(1,36,28),mitt,x,y,z,angle).scale.set(w,h,d)
 ball(.141,.068,-.006,.056,.048,.042,-.19)
 ball(.098,.073,-.012,.026,.043,.035,.13)
 ball(.077,.077,-.001,.014,.03,.021,.07)
 ball(.139,.091,.028,.052,.023,.022,-.56)
 ball(.111,.108,.025,.025,.021,.02,-.25)
 part(new T.CylinderGeometry(.05,.055,.074,48,8),band,.182,.022,.002,.92)
 part(new T.CylinderGeometry(.061,.078,.19,36,6),new T.MeshStandardMaterial({color:0x1c3339,roughness:1}),.278,-.061,.002,.91)
 hand.visible=false
 // Local highlight compression preserves glaze and cocoa color directly below lamps.
 mug.traverse(o=>{
  if(!o.isMesh)return
  o.material=o.material.clone()
  o.material.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float peak=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
    outgoingLight*=1./(1.+.68*peak);
    #include <opaque_fragment>
   `)
  }
 })
 return hand
}

// Grip the turned walnut handle with a second pose. The wool moves with the
// handle while the cuff and sleeve follow the player's shoulder.
export function pourGrip(scene,camera,kettle,mitten){
 const v=(...args)=>new T.Vector3(...args)
 const arm=new T.Group(),palm=new T.Group()
 arm.add(palm);scene.add(arm);arm.visible=false
 const wool=mitten.children[0].material,band=mitten.children[5].material
 const weave=paint(256,256,c=>{
  const rng=random(564)
  c.fillStyle='#324b55';c.fillRect(0,0,256,256)
  for(let i=0;i<256;i++)for(let j=0;j<256;j++){
   c.fillStyle=(i%3+j)%3===0?'rgba(180,200,242,'+rng()*.21+')':'rgba(5,15,25,'+rng()*.35+')'
   c.fillRect(i,j,1,1)
  }
  c.fillStyle='#0f2433';c.fillRect(17,0,5,256)
  for(let y=0;y<256;y+=6){c.fillStyle='#687682';c.fillRect(18,y,1.5,4)}
 })
 weave.wrapS=weave.wrapT=T.RepeatWrapping
 weave.repeat.set(1,3)
 const coat=new T.MeshStandardMaterial({map:weave,bumpMap:weave,bumpScale:.00048,roughness:.87})
 function part(parent,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.receiveShadow=true;mesh.castShadow=true
  parent.add(mesh);return mesh
 }
 function pad(x,y,z,w,h,d,ry,rz){
  const ball=part(palm,new T.SphereGeometry(1,32,20),wool)
  ball.position.set(x,y,z);ball.scale.set(w,h,d);ball.rotation.set(0,ry,rz)
 }
 pad(.021,.022,.023,.075,.045,.052,-.37,-.11)
 pad(-.013,.003,-.025,.055,.045,.031,0,-.12)
 pad(-.011,-.031,-.008,.052,.02,.035,.16,-.04)
 pad(.006,.004,.049,.064,.021,.025,-.12,.39)
 pad(-.039,-.015,.037,.028,.018,.024,-.26,.34)
 const cuff=part(arm,new T.CylinderGeometry(.051,.062,1,36,6),band)
 // Down-filled baffles gather around the elbow. Vary seam heights so
 // the folds follow a bent sleeve instead of a perfectly round cylinder.
 const geo=new T.CylinderGeometry(.068,.112,1,56,132,true),p=geo.attributes.position
 const {cos,sin,PI}=Math
 const origin=v(),tangent=v(),normal=v(),lateral=v(),point=v(),side=v(),bow=v()
 const sleeve=part(arm,geo,coat)
 sleeve.frustumCulled=false
 const welt=part(arm,new T.CylinderGeometry(.071,.075,1,36,2),coat)
 function quilt(start,end,amount){
  const length=end.distanceTo(start)
  side.set(1,0,0).applyQuaternion(camera.quaternion)
  bow.copy(side).multiplyScalar(.16*length*amount).addScaledVector(up,-.018)
  for(let j=0;j<=132;j++){
   const t=j/132
   origin.lerpVectors(start,end,t).addScaledVector(bow,4*t*(1-t))
   tangent.subVectors(end,start).addScaledVector(bow,4-8*t).normalize()
   normal.crossVectors(up,tangent).normalize()
   lateral.crossVectors(tangent,normal).normalize()
   for(let k=0;k<=56;k++){
    const angle=2*PI*k/56
    const fold=t*7.55+.069*sin(angle*3+t*7)+.038*cos(angle*5+t*42)
    const wave=sin(PI*fold)**2
    const r=.064+.0145*wave**.32+.019*sin(PI*t)+.016*t+.003*sin(5*angle+fold*4)+.001*cos(13*angle-t*125)
    point.copy(origin).addScaledVector(normal,r*sin(angle)).addScaledVector(lateral,r*cos(angle))
    p.setXYZ(j*57+k,point.x,point.y,point.z)
   }
  }
  p.needsUpdate=true;geo.computeVertexNormals()
 }
 const seat=v(),handle=v(),axis=v(),joint=v(),direction=v(),up=v(0,1,0)
 function span(o,start,end){
  direction.subVectors(start,end);o.scale.y=direction.length()
  o.position.lerpVectors(start,end,.5);o.quaternion.setFromUnitVectors(up,direction.normalize())
 }
 return function reach(phase,tilt){
  arm.visible=phase>0&&phase<1
  if(!arm.visible)return
  const hold=T.MathUtils.smootherstep(phase,.005,.143)*T.MathUtils.smootherstep(1-phase,.008,.139)
  kettle.localToWorld(handle.set(.032,.269,0))
  camera.localToWorld(seat.set(.453,-.299,-.09))
  camera.localToWorld(joint.set(.196,-.382,-.237))
  const dist=handle.distanceTo(camera.position)
  const scale=T.MathUtils.clamp(1.01+.212*dist,1.09,1.42)
  palm.position.lerpVectors(joint,handle,hold)
  palm.scale.setScalar(scale)
  palm.rotation.set(.42*tilt,-Math.PI*.5,-.09+.09*tilt,'YXZ')
  palm.localToWorld(joint.set(.056,.017,.043))
  side.set(1,0,0).applyQuaternion(camera.quaternion)
  axis.copy(seat).sub(joint).addScaledVector(side,.64*hold*joint.distanceTo(seat)).normalize()
  handle.copy(joint).addScaledVector(axis,.127*scale)
  span(cuff,joint,handle)
  quilt(handle,seat,hold)
  joint.copy(handle).addScaledVector(axis,.027)
  span(welt,handle.addScaledVector(axis,-.007),joint)
 }
}
