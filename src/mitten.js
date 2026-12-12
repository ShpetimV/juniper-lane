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
