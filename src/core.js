import * as T from '../vendor/three.module.min.js'
export const lamps=[[3.68,5.55,7.16],[-3.68,5.55,-6],[3.68,5.55,-19],[-3.68,5.55,-31],[-3.68,5.55,19],[3.68,5.55,31]]
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const ease=t=>t*t*(3-2*t)
export const mix=(a,b,t)=>a+(b-a)*t
export function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export function paint(w,h,draw){
 const c=document.createElement('canvas'); c.width=w; c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return t
}
export async function artwork(){
 const loader=new T.TextureLoader(),maps={}
 await Promise.all(Object.entries(window.art).map(async ([name,url])=>{
  const tex=await loader.loadAsync(url);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  maps[name]=tex
 }))
 return maps
}
// Consolidate static draw calls while preserving nested transforms, UVs and vertex tint.
export function batch(group){
 group.updateWorldMatrix(true,true)
 const inv=group.matrixWorld.clone().invert(), bins=new Map(),remove=[]
 group.traverseVisible(o=>{
  if(!o.isMesh || o.isInstancedMesh || Array.isArray(o.material))return
  let m=o.material,geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  if(!bins.has(m))bins.set(m,[])
  bins.get(m).push(geo)
  remove.push(o)
 })
 for(const o of remove)o.removeFromParent()
 for(const [mat,list] of bins){
  const geo=new T.BufferGeometry(),count=list.reduce((a,g)=>a+g.attributes.position.count,0)
  for(const [name,s] of [['position',3],['normal',3],['uv',2],['color',3]]){
   if(name==='color'&&!mat.vertexColors) continue
   const arr=new Float32Array(count*s)
   let off=0
   for(const g of list){
    const a=g.attributes[name],n=g.attributes.position.count*s
    if(a&&a.itemSize===s)arr.set(a.array,off)
    else if(name==='color')arr.fill(1,off,off+n)
    off+=n
   }
   geo.setAttribute(name,new T.BufferAttribute(arr,s))
  }
  let base=0,index=[]
  for(const g of list){
   if(g.index){for(const i of g.index.array)index.push(base+i)}
   else for(let j=0;j<g.attributes.position.count;j++)index.push(base+j)
   base+=g.attributes.position.count
   g.dispose()
  }
  geo.setIndex(index)
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial;mesh.receiveShadow=true
  group.add(mesh)
 }
 return group
}
export function foundation(scene,maps){
 const blocks=[],flares=[]
 const point=(x,y,z)=>new T.Vector3(x,y,z)
 function context(isHome=false){
  const root=new T.Group()
  if(isHome){root.position.x=9;root.rotation.y=-Math.PI/2}
  scene.add(root)
  function block(x,z,w,d){
   if(isHome)[x,z,w,d]=[9-z,x,d,w]
   blocks.push([x-w*.5,z-d*.5,x+w*.5,z+d*.5])
  }
  function light(x,y,z,color,intensity,distance){
   let l=new T.PointLight(color,intensity,distance,2);l.position.set(x,y,z);root.add(l);return l
  }
  function glow(x,y,z,color,size,opacity){
   const pos=point(x,y,z)
   if(isHome)pos.set(9-z,y,x)
   flares.push([pos,new T.Color(color),size,opacity])
  }
  return {root,light,block,batch,glow,lamps,windowMap:maps.window}
 }
 // Soft point sprites attenuated by depth testing and atmospheric distance.
 function finish(){
  const xyz=[],rgba=[],dims=[]
  for(const [p,c,d,a] of flares){xyz.push(...p.toArray());rgba.push(c.r,c.g,c.b,a);dims.push(d)}
  const g=new T.BufferGeometry()
  for(const [n,arr,k] of [['position',xyz,3],['tint',rgba,4],['diameter',dims,1]])g.setAttribute(n,new T.Float32BufferAttribute(arr,k))
  const mat=new T.ShaderMaterial({uniforms:{height:{value:900}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec4 tint;attribute float diameter;uniform float height;varying vec4 light;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);float dist=-p.z;
    p.xyz-=normalize(p.xyz)*min(.82,diameter*.23);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(diameter*height*projectionMatrix[1][1]*.5/max(.2,dist),1.,680.);
    light=tint;light.a*=exp(-dist*dist*.00063)*smoothstep(.1,.85,dist);}`,
   fragmentShader:`varying vec4 light;void main(){float d=length(gl_PointCoord-.5)*2.;
   float a=(exp(-d*5.)*.72+exp(-d*d*6.)*.23+exp(-d*18.)*.9)*(1.-smoothstep(.75,1.,d));
   gl_FragColor=vec4(light.rgb,light.a*a);}`})
  const f=new T.Points(g,mat)
  f.renderOrder=10;f.onBeforeRender=(r)=>mat.uniforms.height.value=r.getRenderTarget()?.height||r.domElement.height
  scene.add(f)
 }
 return {blocks,context,finish}
}
