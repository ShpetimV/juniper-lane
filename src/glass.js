import * as T from '../vendor/three.module.min.js'

// Interior view mirrored across the front pane. The near plane follows the
// actual wooden frame so the porch can't obscure the reflected room.
export function pane(renderer,scene,camera,home){
 const lookup=new T.Matrix4(), reflected=new T.PerspectiveCamera(),direction=new T.Vector3()
 const plane=new T.Plane(),n=new T.Vector3(1,0,0),coeff=new T.Vector4(),corner=new T.Vector4()
 const rt=new T.WebGLRenderTarget(640,360,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 // A mask in pane coordinates keeps each mark fixed in the frost as the
 // player moves. Its vertical axis is flipped by CanvasTexture at upload.
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=512
 const pen=canvas.getContext('2d',{alpha:false})
 pen.fillStyle='black';pen.fillRect(0,0,1024,512)
 pen.lineCap=pen.lineJoin='round';pen.strokeStyle='white'
 pen.shadowColor='white';pen.shadowBlur=5;pen.lineWidth=14
 const marks=new T.CanvasTexture(canvas)
 marks.generateMipmaps=false;marks.minFilter=T.LinearFilter
 let previous=null
 function trace(draw){
  if(!draw&&draw!==undefined){previous=null;return false}
  camera.getWorldDirection(direction)
  const reach=(9.077-camera.position.x)/direction.x
  if(camera.position.x<9.15||reach<=0||reach>2.74){if(draw)previous=null;return false}
  const u=(camera.position.z+reach*direction.z+3.25)/3.5
  const v=(2.76-camera.position.y-reach*direction.y)/1.76
  if(u<0||u>1||v<0||v>1){if(draw)previous=null;return false}
  if(!draw)return true
  const x=u*1024,y=v*512
  if(previous&&Math.hypot(x-previous.x,y-previous.y)<.78)return true
  pen.beginPath()
  pen.moveTo(previous?.x??x-.01,previous?.y??y)
  pen.lineTo(x,y);pen.stroke()
  previous={x,y};marks.needsUpdate=true;return true
 }
 const uniforms={finger:{value:marks},paneMatrix:{value:lookup},roomMap:{value:rt.texture},strength:{value:0},wiped:{value:0}}
 const glass=home.frost
 glass.forceSinglePass=true
 glass.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=`varying vec3 panePos;
   `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panePos=(modelMatrix*vec4(position,1.)).xyz;
  `)
  s.fragmentShader=`varying vec3 panePos;
  uniform float strength,wiped;
  uniform sampler2D roomMap,finger;uniform mat4 paneMatrix;
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(abs(panePos.x-9.077)<.04){
    float edge=abs(panePos.y-1.83-.07*cos(3.1*panePos.z))+.022*sin(panePos.y*83.);
    float stripe=(1.-smoothstep(.41,.82,edge))*(1.-smoothstep(-.74,-.39,panePos.z+3.12-4.22*wiped));
    float swipe=stripe*smoothstep(0.,.12,wiped);
    float fog=clamp(diffuseColor.a+.092*(1.-smoothstep(.37,.99,edge)),.0,.96);
    vec2 paneUV=(panePos.zy-vec2(-3.25,1.))/vec2(3.5,1.76);
    float clearMark=texture2D(finger,paneUV).r;
    float mist=.174+.055*cos(panePos.z*6.+sin(panePos.y*16.))+.037*cos(panePos.y*14.);
    float coverage=clamp(fog+mist*(1.-fog),0.,.94);
    float frost=coverage*(1.-swipe*.96)*(1.-clearMark*.982);
    vec4 lookup=paneMatrix*vec4(panePos,1.);
    vec2 u=lookup.xy/lookup.w*.5+.5;
    vec2 d=vec2(.0018,.0021)*(1.+diffuseColor.a*2.);
    vec3 mirror=(texture2D(roomMap,u+d).rgb+texture2D(roomMap,u-d).rgb+
     texture2D(roomMap,u+vec2(-d.x,d.y)).rgb+texture2D(roomMap,u+vec2(d.x,-d.y)).rgb)*.25;
    vec3 ray=normalize(panePos-cameraPosition);
    float f=(.076+.22*pow(max(0.,1.-abs(ray.x)),3.))*strength*(1.-frost);
    diffuseColor.a=clamp(frost+f,.001,1.);
    outgoingLight=(outgoingLight*frost+min(mirror,vec3(1.9))*f)/diffuseColor.a;
   }
   #include <opaque_fragment>
  `)
 }
 function render(on,wipe){
  uniforms.wiped.value=wipe
  camera.getWorldDirection(direction)
  uniforms.strength.value=0
  if(!on||camera.position.x<9.23||direction.x>.45)return
  uniforms.strength.value=1
  reflected.copy(camera,false)
  reflected.position.x=2*9.077-camera.position.x
  reflected.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(n)
  reflected.lookAt(direction.reflect(n).add(reflected.position));reflected.updateMatrixWorld()
  const proj=reflected.projectionMatrix
  lookup.multiplyMatrices(proj,reflected.matrixWorldInverse)
  plane.set(n,-9.135).applyMatrix4(reflected.matrixWorldInverse)
  coeff.set(...plane.normal.toArray(),plane.constant)
  corner.set(Math.sign(coeff.x),Math.sign(coeff.y),1,1).applyMatrix4(reflected.projectionMatrixInverse)
  coeff.multiplyScalar(2/coeff.dot(corner))
  let e=proj.elements;e[2]=coeff.x;e[6]=coeff.y;e[10]=coeff.z+1;e[14]=coeff.w
  reflected.projectionMatrixInverse.copy(proj).invert()
  const w=Math.min(1024,Math.floor(renderer.domElement.width*.48))
  if(w!==rt.width)rt.setSize(w,Math.round(w/camera.aspect))
  glass.visible=false
  renderer.setRenderTarget(rt);renderer.render(scene,reflected)
  glass.visible=true
 }
 render.trace=trace
 return render
}
