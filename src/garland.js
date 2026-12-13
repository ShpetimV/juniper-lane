import * as T from '../vendor/three.module.min.js'
import {random,batch} from './core.js'

// Fit each spiral to the same crooked centerline as its tree. The bulbs are
// separate contacts so a well-aimed snowball can catch the light.
export function garlands(ctx,trunks){
 const bulbs=[],rng=random(60112),V=(...args)=>new T.Vector3(...args)
 const cord=new T.Group(),cable=new T.MeshStandardMaterial({color:0x2b2321,roughness:.84})
 const twinkle={value:0}
 const globe=(p,radius)=>{
  bulbs.push(p)
  const heat=.68+.39*rng()
  ctx.glow(...p.toArray(),rng()>.19?0xff9c32:0xff6b1e,radius*23,heat*.61)
  ctx.glow(...p.toArray(),0xff8835,radius*59,heat*.065)
  p.radius=radius
 }
 function string(path,n){
  const attenuated=new T.CatmullRomCurve3(path)
  cord.add(new T.Mesh(new T.TubeGeometry(attenuated,n,.005,4,false),cable))
 }
 const at=(trunk,u)=>{
  const k=Math.floor(u)
  return trunk[k].clone().lerp(trunk[k+1],u-k)
 }
 for(const i of [0,1,2,4,5,6,7]){
  const trunk=trunks[i],path=[]
  const pitch=trunk[1].y-trunk[0].y
  const loops=i===0?7:6
  const phase=rng()*6
  for(let j=0;j<=loops*18;j++){
   const u=j/18,theta=u*2*Math.PI+phase
   const h=(.65+.49*u+.062*Math.cos(theta*.22)+.025*Math.cos(theta*1.19))/pitch
   const r=pitch*.333*(1-h/14)+.013+.019*Math.max(1-h,0)
   let p=at(trunk,h).add(V(r*Math.cos(theta),0,r*Math.sin(theta)))
   path.push(p)
   if(j%3===1){
    const pos=p.clone().add(V(.019*Math.cos(theta),-.009,.019*Math.sin(theta)))
    globe(pos,.018+rng()*.006)
   }
  }
  string(path,loops*20)
  if(i===0||i===1||i===5)ctx.glow(...at(trunk,2.68).toArray(),0xff822c,3.37,.16)
 }
 for(const [a,b] of [[2,6],[3,7]]){
  const left=at(trunks[a],8.37),right=at(trunks[b],8.85)
  const path=[]
  for(let i=0;i<=56;i++){
   const t=i/56,p=left.clone().lerp(right,t)
   p.y-=4*t*(1-t)*1.30
   path.push(p)
   if(i%2===1)globe(p.clone().add(V(0,-.028,0)),.032+rng()*.009)
  }
  string(path,52)
 }
 const material=new T.MeshBasicMaterial()
 material.onBeforeCompile=s=>{
  s.uniforms.clockBulbs=twinkle
  s.vertexShader='varying float shimmer; uniform float clockBulbs;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 p=instanceMatrix[3].xyz;
   float phase=p.x*54.+p.y*91.+p.z*32.;
   shimmer=1.+.08*sin(clockBulbs*2.+phase)+.58*pow(.5+.5*sin(clockBulbs*1.39+phase*2.1),16.);
   `)
  s.fragmentShader='varying float shimmer;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight*=shimmer;
   #include <opaque_fragment>`)
 }
 const sparks=new T.InstancedMesh(new T.SphereGeometry(1,7,6),material,bulbs.length)
 const obj=new T.Object3D()
 bulbs.forEach((p,i)=>{
  obj.position.copy(p);obj.scale.set(p.radius,p.radius*1.24,p.radius);obj.updateMatrix()
  sparks.setMatrixAt(i,obj.matrix)
  const heat=.73+.4*rng()
  sparks.setColorAt(i,new T.Color(7.7,2.86*heat,.52*heat).multiplyScalar(heat))
 })
 ctx.root.add(batch(cord),sparks)
 return {bulbs,twinkle}
}
