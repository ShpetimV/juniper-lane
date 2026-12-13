import * as T from '../vendor/three.module.min.js'
import {display} from './display.js'
import {lamps,clamp} from './core.js'

// Scene-referred linear RGBA16F until the last pass. Screen-space diffuse bounce,
// contact darkening and lamp scattering consume the very same resolved depth buffer.
const vertexShader=`varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const helpers=`
varying vec2 v;
uniform sampler2D beauty, zBuffer;
uniform vec2 pixel;
uniform mat4 invP;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 unproject(vec2 u){
 vec4 p=invP*vec4(u*2.-1.,texture2D(zBuffer,u).r*2.-1.,1.);
 return p.xyz/p.w;
}
float luma(vec3 c){return dot(c,vec3(.24,.65,.11));}
`
const scatter=helpers+`
uniform mat4 invV;
uniform vec3 lamps[6],eye;
uniform float f;
void main(){
 vec3 p=unproject(v), b=vec3(0.);
 float distanceToSurface=length(p),ao=0.;
 float jitter=hash(gl_FragCoord.xy);
 if(distanceToSurface<46.){
  vec3 dx=unproject(v+vec2(pixel.x,0.))-p,ex=p-unproject(v-vec2(pixel.x,0.));
  vec3 dy=unproject(v+vec2(0.,pixel.y))-p,ey=p-unproject(v-vec2(0.,pixel.y));
  vec3 n=normalize(cross(abs(dx.z)<abs(ex.z)?dx:ex,abs(dy.z)<abs(ey.z)?dy:ey));
  float angle=jitter*6.283;
  vec2 dir=vec2(cos(angle),sin(angle));
  float radius=clamp(f/max(-p.z,.1),4.,260.);
  for(int i=0;i<20;i++){
   float t=(float(i)+jitter+.35)/20.;
   vec2 q=v+dir*pixel*(1.8+radius*t*t);
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   vec3 diff=unproject(q)-p;
   float d=length(diff);
   float facing=max(0.,dot(n,diff)/max(.001,d)-.065);
   float a=facing*(1.-smoothstep(.005,1.25,d));
   ao+=a;
   vec3 flux=min(vec3(4.),texture2D(beauty,q).rgb);
   b+=flux*facing/(1.+d*d*1.5);
  }
  ao=clamp(1.-ao*.142,.33,1.);
  b*=.043*sqrt(max(vec3(.04),texture2D(beauty,v).rgb));
 }else ao=1.;
 // Each ray integrates the part of the light volume in front of opaque surfaces.
 vec3 ray=normalize(mat3(invV)*p);
 float haze=0.;
 for(int j=0;j<6;j++){
  vec3 delta=lamps[j]-eye;
  float along=dot(delta,ray);
  float h2=max(0.,dot(delta,delta)-along*along);
  if(h2>39.||along< -5.||along>distanceToSurface+6.)continue;
  float span=sqrt(max(0.,39.-h2)),lo=max(0.,along-span),hi=min(distanceToSurface,along+span);
  float stepSize=max(0.,hi-lo)/14.;
  float plume=0.;
  for(int i=0;i<14;i++){
   vec3 r=(lo+(float(i)+jitter)*stepSize)*ray-delta;
   float cone=1.-smoothstep(.19,.74,length(r.xz)/(.25+max(0.,-r.y)));
   plume+=cone*smoothstep(-.1,.2,-r.y)*exp(-.096*dot(r,r))*.132;
  }
  float core=exp(-h2*1.2)*smoothstep(-.55,.5,distanceToSurface-along)*.14;
  haze+=(plume*stepSize+core)*exp(-along*along*.00055);
 }
 gl_FragColor=vec4(b+haze*vec3(1.,.486,.186),ao);
}`
const blur=`
uniform sampler2D src;
uniform vec2 stepUV;
uniform float threshold;
varying vec2 v;
vec3 sampleLight(vec2 p){
 vec3 c=texture2D(src,p).rgb;
 float w=max(c.r,max(c.g,c.b));
 return c*max(0.,w-threshold)/max(.0001,w)*min(1.,10./max(w,.01));
}
void main(){
 vec3 sum=sampleLight(v)*.227027;
 sum+=(sampleLight(v-stepUV*1.384615)+sampleLight(v+stepUV*1.384615))*.316216;
 sum+=(sampleLight(v-stepUV*3.230769)+sampleLight(v+stepUV*3.230769))*.070270;
 gl_FragColor=vec4(sum,1.);
}`
const grade=helpers+`
uniform sampler2D lightBuffer,glow0,glow1,glow2,glow3;
uniform float exposure,clock,extended;
vec3 shoulder(vec3 x){return (x*(2.1*x+.18))/(x*(2.0*x+.82)+.27);}
void main(){
 vec3 c=texture2D(beauty,v).rgb;
 vec2 s=pixel*1.8;
 vec4 indirect=texture2D(lightBuffer,v)*.28;
 indirect+=.18*(texture2D(lightBuffer,v+s)+texture2D(lightBuffer,v-s)+texture2D(lightBuffer,v+vec2(s.x,-s.y))+texture2D(lightBuffer,v+vec2(-s.x,s.y)));
 c=c*indirect.a+indirect.rgb;
 vec3 bloom=texture2D(glow0,v).rgb*.115+texture2D(glow1,v).rgb*.16+texture2D(glow2,v).rgb*.23+texture2D(glow3,v).rgb*.32;
 vec2 q=v*2.-1.;
 c=(c+bloom)*exposure*(1.-.20*dot(q,q));
 c=mix(c,vec3(luma(c)),.019);
 // Gentle contrast through the toe, preserving cool blues in the night shadows.
 c*=mix(vec3(.78,.83,.94),vec3(1.028,1.023,1.),smoothstep(.005,.255,luma(c)));
 vec3 light=max(vec3(0.),c);
 c=shoulder(light);
 if(extended>.5){
  vec3 peaks=max(light-.74,vec3(0.));
  vec3 boosted=c+1.84*peaks/(peaks+4.8);
  gl_FragColor=vec4(log2(1.+5.*boosted)/4.+(hash(gl_FragCoord.xy+clock)-.5)*.003,1.);
  return;
 }
 c=pow(c,vec3(.454545));
 c=mix(vec3(.029,.048,.098),c,vec3(.972,.966,.94));
 c+=(hash(gl_FragCoord.xy+fract(clock)*213.)-.5)*.018;
 gl_FragColor=vec4(c,1.);
}`
export function optics(renderer,scene,camera){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const target=(depth=false)=>new T.WebGLRenderTarget(16,16,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth})
 const main=target(true),half=target(),mirror=target(true),bloom=Array.from({length:4},()=>[target(),target()])
 main.depthTexture=new T.DepthTexture(16,16,T.UnsignedIntType)
 const view=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false
 let quality=2
 const pass=(source,values)=>new T.ShaderMaterial({vertexShader,fragmentShader:source,depthTest:false,depthWrite:false,uniforms:Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))})
 const pixel=new T.Vector2(),stepUV=new T.Vector2(),shared={pixel,invP:camera.projectionMatrixInverse,beauty:main.texture,zBuffer:main.depthTexture}
 const lights=pass(scatter,{...shared,lamps:lamps.map(l=>new T.Vector3(...l)),eye:camera.position,invV:camera.matrixWorld,f:500})
 const soften=pass(blur,{src:null,stepUV,threshold:0})
 const final=pass(grade,{...shared,extended:0,lightBuffer:half.texture,glow0:bloom[0][1].texture,glow1:bloom[1][1].texture,glow2:bloom[2][1].texture,glow3:bloom[3][1].texture,exposure:1,clock:0})
 const present=display(renderer.domElement,final.uniforms.extended)
 function size(q=quality){
  quality=q
  const ratio=Math.min(devicePixelRatio*[.7,1,1.12][q],Math.sqrt([970000,2050000,4000000][q]/(innerWidth*innerHeight)))
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
  renderer.setSize(w,h,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  main.samples=q===2?Math.min(4,renderer.capabilities.maxSamples):0
  main.setSize(w,h)
  half.setSize(w>>1,h>>1);mirror.setSize(w>>1,h>>1)
  bloom.forEach((pair,i)=>pair.forEach(rt=>rt.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1)))))
  pixel.set(1/w,1/h)
  lights.uniforms.f.value=h*.68
 }
 function run(mat,to){
  renderer.setRenderTarget(to);quad.material=mat;renderer.render(quad,view)
 }
 const reflection=new T.PerspectiveCamera(),reflectionMatrix=new T.Matrix4(),look=new T.Vector3()
 function render(t,terrain,inside,hide){
  camera.updateMatrixWorld()
  if(quality>0&&!inside){
   reflection.copy(camera,false)
   reflection.position.y=-camera.position.y
   camera.getWorldDirection(look);look.y*=-1
   reflection.up.set(0,1,0).applyQuaternion(camera.quaternion);reflection.up.y*=-1
   reflection.lookAt(look.add(reflection.position));reflection.updateMatrixWorld()
   reflectionMatrix.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse)
   terrain.visible=false
   for(const o of hide)o.visible=false
   renderer.setRenderTarget(mirror);renderer.render(scene,reflection)
   terrain.visible=true
   for(const o of hide)o.visible=true
  }
  terrain.material.userData.ice.value=quality>0&&!inside?1:0
  renderer.setRenderTarget(main);renderer.render(scene,camera)
  run(lights,half)
  let source=main.texture
  for(let i=0;i<4;i++){
   const [x,y]=bloom[i],u=soften.uniforms
   u.src.value=source;u.threshold.value=i===0?.60:0
   stepUV.set(1.02/x.width,0);run(soften,x)
   u.src.value=x.texture;u.threshold.value=0
   stepUV.set(0,1.02/y.height);run(soften,y)
   source=y.texture
  }
  final.uniforms.clock.value=t
  final.uniforms.exposure.value=inside?1.02:1.08
  run(final,null);present()
 }
 size()
 return {render,size,reflection:mirror.texture,reflectionMatrix,hdr}
}
