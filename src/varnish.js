import * as T from '../vendor/three.module.min.js'

// The varnish reflects the lit room and the view through the door. Filter
// the reflection more strongly as the image recedes behind the wood grain.
export function varnish(renderer,scene,camera,boards){
 const cameraBelow=new T.PerspectiveCamera(),up=new T.Vector3(0,1,0),look=new T.Vector3()
 const plane=new T.Plane(),clip=new T.Vector4(),farCorner=new T.Vector4()
 const matrix=new T.Matrix4(),gain={value:0}
 const rt=new T.WebGLRenderTarget(16,16,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
 })
 rt.texture.generateMipmaps=true
 for(const material of boards){
  material.roughness=.36
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{roomFloor:{value:rt.texture},floorVP:{value:matrix},polish:gain})
   shader.vertexShader='varying vec3 oakPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    oakPos=(modelMatrix*vec4(position,1.)).xyz;
   `)
   shader.fragmentShader=`varying vec3 oakPos;
    uniform mat4 floorVP;
    uniform sampler2D roomFloor;
    uniform float polish;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(polish>.0&&oakPos.y>.218){
     vec3 ray=normalize(cameraPosition-oakPos);
     float grazing=pow(1.-clamp(ray.y,0.,1.),2.);
     vec4 mirror=floorVP*vec4(oakPos,1.);
     vec2 uv=mirror.xy/mirror.w*.5+.5;
     float grain=texture2D(map,vMapUv).r;
     uv+=vec2(.004,.016)*(grain-.45);
     float fade=smoothstep(0.,.09,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
     vec3 shine=textureLod(roomFloor,uv,2.15+1.23*grain).rgb*.38+textureLod(roomFloor,uv,4.5).rgb*.62;
     outgoingLight+=min(vec3(5.),shine)*vec3(1.,.91,.78)*polish*fade*(.097+.28*grazing)*(.42+grain*1.04);
    }
    #include <opaque_fragment>`)
  }
 }
 return function reflect(enabled){
  camera.getWorldDirection(look)
  gain.value=0
  if(!enabled||look.y>.47)return
  const w=Math.min(960,Math.floor(renderer.domElement.width*.43))
  if(w!==rt.width||rt.height!==Math.round(w/camera.aspect))rt.setSize(w,Math.round(w/camera.aspect))
  cameraBelow.copy(camera,false)
  cameraBelow.position.y=.44-camera.position.y
  cameraBelow.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up)
  cameraBelow.lookAt(look.reflect(up).add(cameraBelow.position));cameraBelow.updateMatrixWorld()
  const proj=cameraBelow.projectionMatrix
  matrix.multiplyMatrices(proj,cameraBelow.matrixWorldInverse)
  // Replace the near clip plane so foundations and the porch cannot
  // occlude the walls or the foot of the chairs from below.
  plane.set(up,-.226).applyMatrix4(cameraBelow.matrixWorldInverse)
  clip.set(...plane.normal.toArray(),plane.constant)
  farCorner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cameraBelow.projectionMatrixInverse)
  clip.multiplyScalar(2/clip.dot(farCorner))
  const e=proj.elements
  e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
  cameraBelow.projectionMatrixInverse.copy(proj).invert()
  for(const material of boards)material.visible=false
  renderer.setRenderTarget(rt);renderer.render(scene,cameraBelow)
  for(const material of boards)material.visible=true
  gain.value=1
 }
}
