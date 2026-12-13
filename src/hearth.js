import * as T from '../vendor/three.module.min.js';

// The two panes share a clock. Their UVs sample different slices of the same fire.
// Approximate a little parallax through the glass, including soot at grazing angles.
export function emberBox() {
  const clock={value:0};
  const stove=new T.MeshBasicMaterial({color:0xffffff});
  stove.onBeforeCompile=s=>{
    s.uniforms.stoveTime=clock;
    s.vertexShader='varying vec2 hearthUv; varying vec3 hearthPos;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      hearthUv=uv;hearthPos=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader=`
    uniform float stoveTime;
    varying vec2 hearthUv;
    varying vec3 hearthPos;
    float emberNoise(vec2 p) {
      vec3 m=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
      m+=dot(m,m.yzx+19.19);
      return fract((m.x+m.y)*m.z);
    }
    float hot(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(emberNoise(i),emberNoise(i+vec2(1,0)),u.x),
       mix(emberNoise(i+vec2(0,1)),emberNoise(i+vec2(1)),u.x),u.y);
    }
    float draft(vec2 p){
      return .59*hot(p)+.27*hot(p*2.18+vec2(3.4,8.15))+.14*hot(p*4.78);
    }
    vec3 tongue(vec2 p, float t, float d){
      vec2 q=vec2(p.x*5.+d,p.y*2.84-t*1.085);
      float gust=draft(q*.71+vec2(.32*t,d));
      q.x+=(gust-.5)*p.y*3.51;
      q.y+=sin(p.x*12.+d+t*.68)*.61;
      float folded=draft(q);
      float mixFire=draft(vec2(q.x*1.53+1.89*folded,q.y*1.49+t*.41));
      float local=.68*folded+.32*mixFire;
      float w=sin(4.1*q.x+sin(t+p.y*6.1)+gust*2.);
      float v=(local-.43)*1.73+.46-p.y*.777+.084*w;
      float brightness=smoothstep(-.014,.17,v)+smoothstep(.13,.56,v)*2.36;
      float core=smoothstep(.12,.57,v);
      return brightness*mix(vec3(1.,.086,.003),vec3(1.66,.83,.141),core);
    }
    vec3 warmHearth(){
      float t=stoveTime;
      vec3 sight=normalize(hearthPos-cameraPosition);
      vec2 face=clamp(hearthUv,vec2(0.),vec2(2.,1.));
      float pane=step(1.,face.x);
      face.x-=pane;
      float rim=pow(abs(2.*face.x-1.),7.)+pow(abs(2.*face.y-1.),7.);
      vec2 shift=mix(vec2(sight.z,sight.y),vec2(sight.x,sight.y),pane);
      vec2 p=face+shift*.131+vec2(pane,0.);
      float t1=1.+.055*sin(12.18*t+5.2*face.x)+.04*sin(8.45*t+.9)+.05*cos(3.37*t);
      vec3 c=vec3(.15,.008,.004)+.43*tongue(p,1.63*t,2.13);
      c+=vec3(.61,.058,.001)*max(0.,1.-face.y*1.07);
      c+=.97*tongue(p-shift*.075,1.85*t,7.5)*t1;
      c*=1.-smoothstep(.76,1.17,face.y);
      // Alternating carbonized billets with irregular incandescent cracks.
      vec2 ashUv=face+shift*.04+vec2(pane,0.);
      for(int j=0;j<3;j++){
        float layer=float(j);
        vec2 v=ashUv-vec2(.5,.23-.084*layer);
        v.y+=v.x*(.164-.155*layer)+.025*sin(8.*v.x+4.*layer);
        vec2 g=vec2(v.x*24.+20.*layer,v.y*66.);
        float grain=draft(g);
        float soot=abs(draft(g*vec2(1.44,.141)+grain*.22)-.485);
        float coal=1.-smoothstep(.01,.086,soot);
        float heat=(.35+1.8*hot(g*.25+vec2(0,t*.66)))*t1;
        float d=abs(v.y)-.076+.037*(grain-.5);
        vec3 bark=vec3(.064,.019,.011)*(grain*1.67);
        bark+=vec3(1.,.125,.002)*heat*(coal*.91+pow(grain,5.)*2.5+.78*smoothstep(-.042,.0,d));
        c=mix(c,bark,1.-smoothstep(-.003,.004,d));
      }
      // Irregular airborne cinders. Life and position are independent of frame rate.
      for(int i=0;i<9;i++){
        float k=float(i);
        float cycle=t*(.39+.41*fract(k*.618))+.81*k;
        float life=fract(cycle);
        float seed=emberNoise(vec2(k,floor(cycle)));
        vec2 pos=vec2(.138+.711*seed+.06*sin(k+life*8.),.21+life*(.31+.48*fract(seed*4.)));
        vec2 e=(face-pos)*vec2(189.,72.);
        c+=vec3(6.,2.7,.33)*exp(-dot(e,e))*sin(life*3.14159);
      }
      c*=exp(-1.36*rim-.21*pow(max(0.,1.-abs(sight.x)),2.));
      c+=vec3(.076,.051,.042)*sqrt(max(0.,1.-face.y));
      return c;
    }
    `+s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight=warmHearth();
      #include <opaque_fragment>`);
  };

  // Wax tapers use mesh silhouettes, keeping all three flames in a single draw.
  const wick=new T.MeshBasicMaterial({color:0xffdf91});
  wick.onBeforeCompile=s=>{
    s.uniforms.candleT=clock;
    s.vertexShader='uniform float candleT; varying float flameY; varying float flicker;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      float phase=position.x*38.;
      float flutter=sin(candleT*7.+phase)+.53*sin(candleT*16.9+phase*.3);
      flameY=uv.y;
      flicker=1.+.12*flutter;
      transformed.x+=.006*flutter*uv.y*uv.y;
      transformed.z+=.005*cos(candleT*8.8+phase)*uv.y;
      transformed.y+=.004*flutter*uv.y;`);
    s.fragmentShader='varying float flameY; varying float flicker;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 source=mix(vec3(.20,.23,.68),vec3(6.9,3.4,.54),smoothstep(.01,.26,flameY));
       outgoingLight=mix(source,vec3(2.4,.49,.038),smoothstep(.43,1.,flameY))*flicker;
       #include <opaque_fragment>`);
  };
  return {stove,wick,animate(dt,t){clock.value=t;}};
}
