import * as T from '../vendor/three.module.min.js'
import {random} from './core.js'

// Fine powder skims the lane below the main flake layer. Broad, world-space
// wisps shear over one another. Their ends fade before wrapping at the curb.
export function drafts(scene,wind,clock,density){
 const rng=random(9531),count=156
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const seed=[]
 for(let i=0;i<count;i++)seed.push(rng(),rng(),rng(),rng())
 geo.setAttribute('gust',new T.InstancedBufferAttribute(new Float32Array(seed),4))
 geo.instanceCount=count
 const haze=new T.ShaderMaterial({
  uniforms:{wind,clock,density},blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide,
  vertexShader:`
  uniform float wind,clock,density;
  attribute vec4 gust;
  varying vec2 q;
  varying vec3 color;
  varying float a;
  void main(){
   q=uv*2.-1.;
   float age=fract(gust.x+wind*(.21+.17*gust.y)),z=gust.z*69.-34.5;
   float shift=.491*clock+z*.175;
   float sweep=max(0.,sin(shift*2.));
   float loft=gust.w*gust.w;
   vec3 p=vec3(11.*age-5.5,.08+loft*(.04+.24*sweep),z+.43*age+.1*sin(shift+age*6.));
   p+=vec3((2.3+3.3*gust.y)*position.x,position.y*(.096+.25*loft)+.07*position.x,position.x*.5);
   p.y+=.085*sin(shift+p.x*1.24)*loft;
   float lamp=exp(-.33*pow(abs(mod(z-1.,13.)-6.5),2.));
   color=mix(vec3(.45,.74,1.),vec3(1.,.56,.37),lamp);
   float d=length(p-cameraPosition);
   a=.048*density*smoothstep(.7,2.6,d)*(1.-smoothstep(18.,38.,d))*
    (.24+.76*sweep)*smoothstep(.0,.24,age)*(1.-smoothstep(.61,1.,age));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`
  varying vec2 q;
  varying vec3 color;
  varying float a;
  void main(){
   float haze=exp(-dot(q,q)*3.4)*(1.-smoothstep(.68,1.,abs(q.y)));
   gl_FragColor=vec4(color,haze*a);
  }`})
 haze.forceSinglePass=true
 const low=new T.Mesh(geo,haze)
 low.renderOrder=9;low.frustumCulled=false;scene.add(low)
 // Tiny fibres suspended near the lamp and stove catch light, then go dark.
 const dust=new T.BufferGeometry(),points=[]
 for(let i=0;i<550;i++)points.push(9.18+rng()*6.35,.35+2.71*rng(),-4.13+8.27*rng())
 dust.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const light=new T.ShaderMaterial({
  blending:T.AdditiveBlending,depthWrite:false,transparent:true,uniforms:{clock},
  vertexShader:`uniform float clock;varying float bright;
  void main(){
   vec3 p=position;
   float phase=p.x*5.+p.z*13.7;
   p.y+=.14*cos(phase+clock*.56);
   p.xz+=.13*vec2(sin(phase+clock*.45),cos(phase+clock*.61));
   float dist=length(p-cameraPosition);
   float nearLight=min(length(p-vec3(10.1,1.5,-2.64)),min(length(p-vec3(12.81,.96,-3.5)),length(p-vec3(14.1,1.74,1.72))));
   bright=.38*(1.-smoothstep(.1,1.91,nearLight))*smoothstep(.31,1.55,dist)*(.56+.44*sin(phase+clock*1.21));
   gl_PointSize=clamp(4.2/max(.37,dist),1.2,6.);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying float bright;void main(){
   gl_FragColor=vec4(1.,.69,.32,bright*(1.-smoothstep(.04,.46,length(gl_PointCoord-.5))));
  }`})
 const glints=new T.Points(dust,light);glints.renderOrder=10;scene.add(glints)
}
