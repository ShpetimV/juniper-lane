import * as T from '../vendor/three.module.min.js'
import {drafts} from './drafts.js'
import {clamp,ease,random,lamps} from './core.js'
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
// Shared walking model. Ploughed ruts have less powder and a sharper, shorter contact.
export function powderDepth(x,z){
 const a=abs(x),bend=.18*sin(z*.21)+.04*sin(z*.55)
 const lane=abs(abs(a-1.6-bend)-.77)
 const bank=ease(clamp((a-3.02)*1.34))
 return clamp(.72+.32*bank-.67*bell(lane*3.42)+.13*sin(z*1.7+x*2.1)+.19*fresh)
}
function trackMap(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=4096
 let c=canvas.getContext('2d',{alpha:false}), history=[]
 const blank=()=>{c.fillStyle='#000';c.fillRect(0,0,canvas.width,canvas.height)}
 blank()
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 function stamp(x,z,a,side){
  c.save();c.translate(512+x*51.2,2048+z*51.2)
  if(!side){
   const radius=Math.max(3,a*51.2)
   const g=c.createRadialGradient(0,0,0,0,0,radius)
   g.addColorStop(0,'#a09c91');g.addColorStop(.72,'#817e70');g.addColorStop(1,'#0000')
   c.fillStyle=g;c.fillRect(-radius,-radius,2*radius,2*radius)
   c.restore();return
  }
  c.rotate(a);c.scale(side*.55,.56)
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
 return {tex,dent(x,z,radius=.15){if(abs(x)<9&&abs(z)<40)this.add(x,z,radius,0)},add(x,z,a,side){stamp(x,z,a,side);history.push([+x.toFixed(3),+z.toFixed(3),+a.toFixed(3),side]);tex.needsUpdate=true;if(history.length%10===0)save()},
 clear(){blank();tex.needsUpdate=true;history=[];save()},get count(){return history.filter(item=>item[3]).length}}
}
export function makeSnow(scene,maps,post){
 const tracks=trackMap()
 const randomValue=random(55019),field=new Uint8Array(512*512)
 for(let i=0;i<field.length;i++)field[i]=randomValue()*255
 const floe=new T.DataTexture(field,512,512,T.RedFormat)
 floe.minFilter=floe.magFilter=T.LinearFilter;floe.wrapS=floe.wrapT=T.RepeatWrapping;floe.needsUpdate=true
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
  Object.assign(s.uniforms,{lanterns:{value:lamps.map(l=>new T.Vector3(...l))},floe:{value:floe},snowfall,powder:{value:powder},tracks:{value:tracks.tex},reflection:{value:post.reflection},mirrorVP:{value:post.reflectionMatrix},ice})
  s.vertexShader='uniform float snowfall; uniform sampler2D tracks; attribute float catchment; varying vec3 terrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y+=catchment*snowfall-.030*texture2D(tracks,position.xz/vec2(20.,80.)+.5).r; terrain=transformed;')
  s.fragmentShader=`varying vec3 terrain;
   uniform sampler2D powder,tracks,reflection,floe;
   uniform mat4 mirrorVP;
   uniform vec3 lanterns[6];
   uniform float ice,snowfall;
   float field(vec2 p){return texture2D(floe,p/512.).r;}
   float icePatch(vec2 p){
    vec2 drift=vec2(field(p*2.5),field(p*2.6+21.3));
    p+=.19*drift;
    return .5*field(p)+.23*field(p*3.21)+.15*field(p*8.67)+.077*field(p*21.)+.043*field(p*45.);
   }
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
   float slush=icePatch(p*vec2(1.55,.89));
   float slab=icePatch(p*vec2(1.77,.57)+53.);
   float liquid=(.41-slush)*1.15+(.59-slab)*.69+.06+compact*.22-.18*tire-wind*.47-.43*clump-.28*(micro-.86);
   float wet=smoothstep(-.047,.12,liquid)*(1.-smoothstep(2.7,3.51,x))*(1.-smoothstep(31.,34.,abs(z)))*(1.-.38*snowfall);
   wet*=1.-smoothstep(.1,.8,boot);
   float rim=max(max(mark(uvTrace+vec2(.00095,0.)),mark(uvTrace-vec2(.00095,0.))),
                 max(mark(uvTrace+vec2(0.,.00024)),mark(uvTrace-vec2(0.,.00024))))*(1.-smoothstep(.0,.28,boot));
   float ruts=compact*(.5+.5*cos(tire*148.))*(1.-smoothstep(2.,10.,length(vViewPosition)));
   float edge=1.-smoothstep(.035,.39,abs(x-3.52+.77*wind));
   float crowd=smoothstep(3.55,6.6,x);
   float doorstep=step(3.,p.x)*(1.-smoothstep(.54,1.,abs(z-2.25)+clump));
   float occlusion=1.-.32*crowd-.23*edge-.24*exp(-abs(x-6.2)*2.3);
   occlusion=mix(occlusion,.91,doorstep);
   diffuseColor.rgb*=clamp(1.+(micro-.86)*.59+clump*.49+wind*.28,.42,1.2)*occlusion;
   diffuseColor.rgb*=1.-compact*.205-ruts*.08;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.069,.101)*(.83+.34*slab),wet*.964);
   diffuseColor.rgb+=vec3(.46,.54,.63)*rim;
   diffuseColor.rgb*=.94+.16*slush;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.31,.33,.44),clamp(boot*1.18,0.,1.));
   float h=(.033*micro+.046*clump-.012*compact-.007*ruts+.018*slush)*(1.-wet*.945)-.034*boot+.017*rim-.013*wet;
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.92,.14+.083*slush,wet);`).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 sx=cross(dy,normal),sy=cross(normal,dx);
   float scale=dot(dx,sx);
   vec3 grad=sign(scale)*(dFdx(h)*sx+dFdy(h)*sy)/max(abs(scale),.00000001);
   normal=normalize(normal-grad*min(1.,.58/max(length(grad),.001)));
  `).replace('#include <opaque_fragment>',`
   vec4 reflected=mirrorVP*vec4(terrain.x,.0,terrain.z,1.);
   vec2 lookup=reflected.xy/reflected.w*.5+.5;
   vec2 bend=(vec2(n(p*vec2(.55,.18)),n(p*vec2(1.28,.36)))-.86)*vec2(.041,.089);
   bend+=vec2((slab-.5)*.018,(slush-.5)*.067);
   bend*=1.25-wet*.51;
   vec3 iceImage=texture2D(reflection,clamp(lookup+bend,0.,1.)).rgb;
   float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   vec2 sampleAt=clamp(lookup+bend,.0,1.);
   vec3 softIce=texture2D(reflection,sampleAt+vec2(.002,.009)).rgb+
                texture2D(reflection,sampleAt-vec2(.002,.009)).rgb;
   iceImage=iceImage*.71+softIce*.145;
   float graze=pow(1.-clamp(cameraPosition.y/length(vViewPosition),0.,1.),2.);
   outgoingLight+=min(iceImage,vec3(6.))*(wet*(.154+graze*.85)+.029*fresnel)*ice;
   // Stretched highlights on the rough micro-facets of refrozen wheel tracks.
   vec3 R=reflect(normalize(terrain-cameraPosition),vec3(0.,1.,0.));
   float gleam=0.;
   for(int i=0;i<6;i++){
    vec3 bulb=lanterns[i]-terrain;
    vec3 delta=R-normalize(bulb);
    float span=length(delta.xz);
    gleam+=exp(-span*span*283.-delta.y*delta.y*6.)*min(1.,155./dot(bulb,bulb));
   }
   outgoingLight+=vec3(1.,.43,.128)*gleam*wet*(.18+.75*slush);
   outgoingLight+=vec3(.018,.096,.14)*graze*(1.-wet)*(.4+slab)*(1.-crowd);
   float sparkle=hashSpark(floor(p*490.));
   outgoingLight+=vec3(.45,.67,1.)*smoothstep(.994,1.,sparkle)*(1.-smoothstep(2.,8.,length(vViewPosition)))*max(0.,normal.y+.32);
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
 const wind={value:0},time={value:0},density={value:1}
 drafts(scene,wind,time,density)
 // Toroidal shells keep far flakes tiny while near ones drift out of focus.
 for(let i=0;i<56500;i++){
  const radius=i%12===0?11:42
  positions.push(rng()*radius,rng()*18,rng()*radius)
  factors.push(rng(),rng(),radius,rng())
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('drift',new T.Float32BufferAttribute(factors,4))
 const mat=new T.ShaderMaterial({uniforms:{t:time,wind,density,height:{value:900},lamps:{value:lamps.map(l=>new T.Vector3(...l))}},
 transparent:true,depthWrite:false,vertexShader:`
 attribute vec4 drift;
 uniform float t,height,wind,density;
 uniform vec3 lamps[6];
 varying vec4 tint;
 void main(){
  vec3 p=position;
  float phase=drift.y*452.,range=drift.z;
  float size=.006+pow(drift.x,3.3)*.024;
  p.y=mod(p.y-t*(.43+drift.x*.7),18.);
  float wave=sin(.491*t+position.z*.175);
  p.x+=wind+.47*sin(t*1.04+phase)+.39*cos(t*.78+position.y)+1.37*wave*wave*wave;
  p.z+=.09*t+.56*sin(.75*t+phase);
  p.xz=mod(p.xz-cameraPosition.xz+range*.5,range)-range*.5+cameraPosition.xz;
  vec4 mv=viewMatrix*vec4(p,1.);
  float d=length(mv.xyz);
  gl_Position=projectionMatrix*mv;
  float energy=0.;
  for(int i=0;i<6;i++){vec3 l=lamps[i]-p;energy+=max(0.,(1.-smoothstep(0.,5.5,length(l))))*max(0.,l.y*.42);}
  bool underRoof=(p.x>8.77&&p.x<16.2&&abs(p.z)<4.78&&p.y<6.5)||(p.x>6.92&&p.x<9.&&abs(p.z-2.25)<1.5&&p.y<2.94);
  float alpha=(underRoof?0.:1.)*smoothstep(.17,1.4,d)*(1.-smoothstep(range*.34,range*.55,d))*smoothstep(.06,.32,p.y);
  alpha*=1.-smoothstep(.48*density,.48*density+.105,drift.w);
  float outOfFocus=1.-smoothstep(.24,2.,d);
  float scale=height*size/max(.28,d);
  gl_PointSize=clamp(1.05+scale+outOfFocus*14.,1.,34.);
  tint=vec4(vec3(.73,.92,1.32)+vec3(4.1,1.85,.48)*energy,alpha*(.61+.38*drift.y)*(.79+.21*min(1.,scale))*(1.-.83*outOfFocus));
 }`,
 fragmentShader:`varying vec4 tint;void main(){vec2 q=(gl_PointCoord-.5)*vec2(2.16,1.9);float alpha=1.-smoothstep(.18,1.,length(q));gl_FragColor=vec4(tint.rgb,tint.a*alpha);}`})
 const snow=new T.Points(geo,mat);snow.frustumCulled=false;snow.renderOrder=15;scene.add(snow)
 snow.onBeforeRender=r=>mat.uniforms.height.value=r.getRenderTarget()?.height||r.domElement.height
 return (t,intensity)=>{
  wind.value+=(t-time.value)*(.16+.23*intensity)
  time.value=t;density.value=intensity
 }
}
