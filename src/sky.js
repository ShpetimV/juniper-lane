import * as T from '../vendor/three.module.min.js'
import {random} from './core.js'

// Two folded bands of luminous particles. Density follows magnetic field
// lines, with a sharp lower emission edge and a feathered purple upper veil.
export function nightSky(maps){
 const rand=random(330751)
 const lut=new Uint8Array(512*512*4)
 for(let i=0;i<lut.length;i++)lut[i]=Math.floor(rand()*255)
 const grain=new T.DataTexture(lut,512,512)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.minFilter=grain.magFilter=T.LinearFilter
 grain.needsUpdate=true
 const sky=new T.ShaderMaterial({
  uniforms:{sky:{value:maps.sky},stipple:{value:grain},time:{value:0},radiance:{value:1}},
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);}`,
  fragmentShader:`
  uniform sampler2D sky,stipple;uniform float time,radiance;
  varying vec3 d;
  float starLayer(vec3 r,float freq,float size){
   vec3 p=r*freq,cell=floor(p);
   vec4 randoms=texture2D(stipple,(cell.xy+.5+cell.z*vec2(73.,163.))/512.);
   vec3 q=fract(p)-.14-.72*randoms.xyz;
   float dotSize=size*(.42+.58*randoms.x);
   float glow=exp(-dot(q,q)/(dotSize*dotSize));
   return smoothstep(.91,1.,randoms.w)*glow*(.84+.16*cos(time*1.71+randoms.w*300.));
  }
  vec3 curtains(vec3 r,float t){
   vec3 light=vec3(0.);
   vec2 horizon=r.xz/max(r.y,.065);
   float jitter=texture2D(stipple,gl_FragCoord.xy/512.).g;
   float shift=.29*cos(t*.82)+.12*sin(t*1.63);
   for(int j=0;j<24;j++){
    float h=(float(j)+jitter)*.04166667;
    vec2 plane=horizon*(1.+h*.85);
    float x=plane.x+shift;
    float z=abs(plane.y+.12*cos(plane.x*1.15+t));
    float fold=.46*cos(1.27*x-t*.61)+.24*sin(x*2.27+.6*t)+.073*sin(5.75*x+t*.71+1.6*sin(2.54*x));
    float curtain=z-(2.66+fold+plane.x*.14);
    float inner=curtain+.58+.24*sin(x*1.46+t*.77);
    float w=.055+.12*h;
    vec2 bands=vec2(curtain,inner)/vec2(w,w*1.14);
    vec2 shape=exp(-bands*bands);
    vec3 variation=texture2D(stipple,vec2(x*.083-t*.017,.39+t*.0019)).rgb;
    float rays=.27+.55*variation.x+.54*variation.y*variation.z;
    rays*=.78+.52*texture2D(stipple,vec2(x*.395-t*.04,.7+t*.0024)).x;
    float strength=.62+.36*sin(.86*x+.45+t*.33);
    vec3 color=mix(vec3(.028,.98,.68),vec3(.05,.53,.96),smoothstep(.035,.4,h));
    color=mix(color,vec3(.52,.165,.86),smoothstep(.24,.78,h));
    float base=smoothstep(.0,.082,h)*exp(-h*3.75)*(1.-smoothstep(.8,1.,h));
    light+=color*base*(shape.x+.53*shape.y)*rays*strength;
   }
   return light*smoothstep(.14,.33,r.y)*.64;
  }
  void main(){
   vec3 r=normalize(d);
   float az=atan(r.z,r.x)*.31830989+.18;
   vec2 uv=vec2(abs(fract(az)*2.-1.),clamp(.019+1.37*asin(clamp(r.y,-1.,1.)),.001,.999));
   vec3 c=texture2D(sky,uv).rgb;
   float glow=exp(-abs(r.y-.137)*13.);
   float cloud=smoothstep(.115,.43,c.r);
   c*=mix(vec3(.96,.78,.82),vec3(.30,.49,.76),smoothstep(.08,.32,r.y));
   c=mix(c,vec3(.0028,.011,.044),smoothstep(.42,.98,r.y)*.89);
   c=mix(vec3(.112,.232,.419),c,smoothstep(-.04,.196,r.y));
   c+=glow*vec3(.31,.082,.052);
   float stars=starLayer(r,61.,.069)*.72+starLayer(r,119.,.078)*.56+starLayer(r,34.,.064)*1.3;
   c+=mix(vec3(.68,.9,1.),vec3(1.,.81,.66),sin(37.*r.y)*.5+.5)*stars*smoothstep(.17,.51,r.y);
   if(r.y>.14&&radiance>.001)c+=curtains(r,time*.096)*(1.-cloud*.68)*radiance;
   vec3 center=normalize(vec3(.081,.411,-1.));
   float a=distance(center,r);
   float disc=1.-smoothstep(.022,.023,a);
   float cut=1.-smoothstep(.0213,.0226,distance(normalize(center+vec3(-.008,.006,0.)),r));
   c+=vec3(1.,.90,.74)*(disc*(3.1-3.05*cut)+.18*exp(-a*29.));
   float sec=mod(time+17.,39.);
   if(sec<1.42){
    vec3 streak=normalize(vec3(.83,.55,-1.));
    vec3 dir=normalize(cross(streak,vec3(.39,-1.,.3)));
    vec3 at=normalize(streak+dir*sec*.47);
    float across=length(r-at-dir*dot(r-at,dir)),along=dot(at-r,dir);
    c+=vec3(.83,.91,1.)*smoothstep(0.,.24,sec)*(1.-smoothstep(.56,1.42,sec))*
       (exp(-length(r-at)*335.)*2.6+smoothstep(0.,.006,along)*exp(-across*1250.-max(along,0.)*18.));
   }
   gl_FragColor=vec4(c,1.);
  }`})
 const dome=new T.Mesh(new T.SphereGeometry(112,46,32),sky)
 dome.frustumCulled=false;dome.renderOrder=2000
 return dome
}
