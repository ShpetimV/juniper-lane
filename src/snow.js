import * as T from '../vendor/three.module.min.js'
import {clamp,ease,random,paint} from './core.js'
const {sin,cos,abs,exp}=Math
const bell=x=>exp(-x*x)
let fresh=0
// Exposed banks catch more windblown powder than the compacted wheel paths.
function deposit(x,z){
 const edge=bell((abs(x)-4.)*.89)
 return (.022+edge*.027)*(.95+.13*sin(z*1.6+x)*cos(x*3.8)+.1*sin(3*z+2*x))*(1.-ease(clamp((abs(x)-6.1)/1.25)))
}
export function groundY(x,z){
 const a=abs(x)
 if((x>8.54&&abs(z)<4.82)||(x>6.55&&abs(z-2.25)<1.83))return .132
 const path=x>2.5?ease(clamp((abs(z-2.25)-.7)*1.7)):1
 const bank=bell((a-3.98-.07*sin(z*1.92)-.11*cos(z*.65))/.45)
 const drift=sin(x*1.2+z*.6)*.05+sin(x*.7-z*3.2)*.026+.028*cos(z*1.45+x*4.61)+.019*cos(z*5+cos(3.3*x))
 const yard=ease(clamp((a-3.24)*1.15))
 const wiggle=sin(z*.21)*.18+.04*sin(z*.55)
 const rut=bell((abs(a-1.6-wiggle)-.77)*5)
 const pile=abs(z)-35.2+.18*sin(2*x)+.15*cos(.84*x)
 const berm=bell(pile*.83)*(.69+.14*sin(2.14*x)+.084*sin(3.85*x+z)+.056*cos(6.23*x-z*3.4)+.046*sin(9*x+3.4*z)+.062*cos(9.4*z+x))
 const hill=ease(clamp((abs(z)-35)/3))*(.89+.35*cos(z*.78+x*.44)+.31*cos(x*.84-z*.35)+drift)
 return berm+hill+fresh*deposit(x,z)+.018+.014*sin(z*.5+x*6)*cos(x*3+z*.82)+.006*cos(x*5-z*2)*sin(x+z*2.41)-.019*rut+yard*(.11+path*(drift+bank*(.26+drift)+.12*bell((a-6.16)*2.4)))+.085*ease(clamp((a-6)*.74))*(1-path)
}
function trackMap(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=4096
 let c=canvas.getContext('2d',{alpha:false}), history=[]
 const blank=()=>{c.fillStyle='#000';c.fillRect(0,0,canvas.width,canvas.height)}
 blank()
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 function stamp(x,z,a,side){
  c.save();c.translate(512+x*51.2,2048+z*51.2);c.rotate(a);c.scale(side*.53,.53)
  c.shadowBlur=1.15;c.shadowColor='white'
  c.fillStyle='#a3a3a3';c.beginPath()
  c.ellipse(.65,-5,6.6,10.5,-.17,0,Math.PI*2);c.fill()
  c.beginPath();c.roundRect(-5.2,4,10.4,10.6,3);c.fill()
  c.shadowBlur=0;c.lineWidth=1.7
  for(let j=-11;j<14;j+=4){
   c.strokeStyle='#e0e0e0';c.beginPath();c.moveTo(-4.2,j);c.lineTo(0,j+1.7);c.lineTo(4.2,j);c.stroke()
  }
  c.restore()
 }
 try{history=JSON.parse(localStorage.getItem('juniper.tracks.1')||'[]');for(const record of history)stamp(...record)}catch{history=[]}
 function save(){try{localStorage.setItem('juniper.tracks.1',JSON.stringify(history))}catch{}}
 addEventListener('pagehide',save)
 return {tex,add(x,z,a,side){stamp(x,z,a,side);history.push([+x.toFixed(3),+z.toFixed(3),+a.toFixed(3),side]);tex.needsUpdate=true;if(history.length%10===0)save()},
 clear(){blank();tex.needsUpdate=true;history=[];save()},get count(){return history.length}}
}
export function makeSnow(scene,maps,post){
 const tracks=trackMap()
 const geo=new T.PlaneGeometry(22,96,252,896);geo.rotateX(-Math.PI/2)
 const p=geo.attributes.position,snowfall={value:0},capture=new Float32Array(p.count)
 for(let i=0;i<p.count;i++)p.setY(i,groundY(p.getX(i),p.getZ(i)))
 geo.computeVertexNormals()
 for(let i=0;i<p.count;i++)capture[i]=deposit(p.getX(i),p.getZ(i))
 geo.setAttribute("catchment",new T.BufferAttribute(capture,1))
 const powder=maps.powder;powder.wrapS=powder.wrapT=T.RepeatWrapping
 powder.colorSpace=T.NoColorSpace
 const mat=new T.MeshStandardMaterial({color:0xe3edff,roughness:.91})
 const ice=mat.userData.ice={value:1}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{snowfall,powder:{value:powder},tracks:{value:tracks.tex},reflection:{value:post.reflection},mirrorVP:{value:post.reflectionMatrix},ice})
  s.vertexShader='uniform float snowfall; attribute float catchment; varying vec3 terrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y+=catchment*snowfall; terrain=transformed;')
  s.fragmentShader=`varying vec3 terrain;
   uniform sampler2D powder,tracks,reflection;
   uniform mat4 mirrorVP;
   uniform float ice,snowfall;
   float n(vec2 p){return texture2D(powder,p).r;}
   float mark(vec2 p){return texture2D(tracks,p).r;}
   float hashSpark(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=terrain.xz;
   float x=abs(p.x),z=p.y;
   vec2 uvTrace=p/vec2(20.,80.)+.5;
   float boot=mark(uvTrace);
   float micro=n(p*.56),clump=n(p*.081)-.86,wind=n(p*vec2(1.8,.12))-.86;
   float wiggle=sin(z*.21)*.18+.04*sin(z*.55);
   float tire=abs(abs(x-1.60-wiggle+clump*.24+wind*.17)-.77);
   float compact=(1.-smoothstep(32.4,34.8,abs(z)))*(1.-smoothstep(.025,.27,tire+wind*.7+.34*clump+snowfall*.055))*(1.-snowfall*.39);
   float wet=compact*smoothstep(-.05,.135,-clump-.7*wind-.4*(micro-.85));
   float ruts=compact*(.5+.5*cos(tire*148.))*(1.-smoothstep(2.,10.,length(vViewPosition)));
   float edge=1.-smoothstep(.035,.39,abs(x-3.52+.77*wind));
   float crowd=smoothstep(3.55,6.6,x);
   float doorstep=step(3.,p.x)*(1.-smoothstep(.54,1.,abs(z-2.25)+clump));
   float occlusion=1.-.32*crowd-.23*edge-.24*exp(-abs(x-6.2)*2.3);
   occlusion=mix(occlusion,.91,doorstep);
   diffuseColor.rgb*=clamp(1.+(micro-.86)*.59+clump*.49+wind*.28,.42,1.2)*occlusion;
   diffuseColor.rgb*=1.-compact*.28-ruts*.08-wet*.38;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.31,.33,.44),clamp(boot*1.18,0.,1.));
   float h=.031*micro+.056*clump-.04*boot-.013*compact-.006*ruts;
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.93,.31,wet);`).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 sx=cross(dy,normal),sy=cross(normal,dx);
   float scale=dot(dx,sx);
   vec3 grad=sign(scale)*(dFdx(h)*sx+dFdy(h)*sy)/max(abs(scale),.00000001);
   normal=normalize(normal-grad*min(1.,.58/max(length(grad),.001)));
  `).replace('#include <opaque_fragment>',`
   vec4 reflected=mirrorVP*vec4(terrain.x,.0,terrain.z,1.);
   vec2 lookup=reflected.xy/reflected.w*.5+.5;
   vec2 bend=(vec2(n(p*.38),n(p*vec2(1.4,.53)))-.86)*vec2(.088,.46);
   vec3 iceImage=texture2D(reflection,clamp(lookup+bend,0.,1.)).rgb;
   float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   outgoingLight+=min(iceImage,vec3(4.))*(wet*.88+.048)*fresnel*ice;
   float sparkle=hashSpark(floor(p*490.));
   outgoingLight+=vec3(.45,.67,1.)*smoothstep(.997,1.,sparkle)*(1.-smoothstep(2.,8.,length(vViewPosition)))*max(0.,normal.y+.32);
   #include <opaque_fragment>
  `)
 }
 const ground=new T.Mesh(geo,mat)
 ground.receiveShadow=true;scene.add(ground)
 const more=new T.Mesh(new T.PlaneGeometry(184,184),new T.MeshStandardMaterial({color:0xc3d6f5}))
 more.rotation.x=-Math.PI/2;more.position.y=-.073;more.receiveShadow=true;scene.add(more)
 return {ground,tracks,more,accumulate(seconds){fresh=snowfall.value=1-Math.exp(-seconds/1100)}}
}

export function flurries(scene,lamps){
 const rng=random(7002),geo=new T.BufferGeometry(),positions=[],factors=[]
 // Toroidal shells keep far flakes tiny while near ones drift out of focus.
 for(let i=0;i<20500;i++){
  const radius=i<1800?11:42
  positions.push(rng()*radius,rng()*18,rng()*radius)
  factors.push(rng(),rng(),radius)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('drift',new T.Float32BufferAttribute(factors,3))
 const mat=new T.ShaderMaterial({uniforms:{t:{value:0},height:{value:900},lamps:{value:lamps.map(l=>new T.Vector3(...l))}},
 transparent:true,depthWrite:false,vertexShader:`
 attribute vec3 drift;
 uniform float t,height;
 uniform vec3 lamps[6];
 varying vec4 tint;
 void main(){
  vec3 p=position;
  float phase=drift.y*452.,range=drift.z;
  float size=.006+pow(drift.x,3.)*.019;
  p.y=mod(p.y-t*(.43+drift.x*.7),18.);
  p.x+=.27*t+.44*sin(t*1.04+phase)+.39*cos(t*.78+position.y);
  p.z+=.09*t+.56*sin(.75*t+phase);
  p.xz=mod(p.xz-cameraPosition.xz+range*.5,range)-range*.5+cameraPosition.xz;
  vec4 mv=viewMatrix*vec4(p,1.);
  float d=length(mv.xyz);
  gl_Position=projectionMatrix*mv;
  float energy=0.;
  for(int i=0;i<6;i++){vec3 l=lamps[i]-p;energy+=max(0.,(1.-smoothstep(0.,5.5,length(l))))*max(0.,l.y*.42);}
  bool underRoof=(p.x>8.77&&p.x<16.2&&abs(p.z)<4.78&&p.y<6.5)||(p.x>6.92&&p.x<9.&&abs(p.z-2.25)<1.5&&p.y<2.94);
  float alpha=(underRoof?0.:1.)*smoothstep(.17,1.4,d)*(1.-smoothstep(range*.34,range*.55,d))*smoothstep(.06,.32,p.y);
  float outOfFocus=1.-smoothstep(.24,2.,d);
  float scale=height*size/max(.28,d);
  gl_PointSize=clamp(1.05+scale+outOfFocus*14.,1.,34.);
  tint=vec4(vec3(.87,.96,1.21)+vec3(2.6,1.15,.32)*energy,alpha*(.54+.44*drift.y)*(.73+.27*min(1.,scale))*(1.-.83*outOfFocus));
 }`,
 fragmentShader:`varying vec4 tint;void main(){vec2 q=(gl_PointCoord-.5)*vec2(2.16,1.9);float alpha=1.-smoothstep(.18,1.,length(q));gl_FragColor=vec4(tint.rgb,tint.a*alpha);}`})
 const snow=new T.Points(geo,mat);snow.frustumCulled=false;snow.renderOrder=15;scene.add(snow)
 snow.onBeforeRender=r=>mat.uniforms.height.value=r.getRenderTarget()?.height||r.domElement.height
 return t=>mat.uniforms.t.value=t
}
