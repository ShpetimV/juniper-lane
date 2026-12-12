// Opt-in extended-range presentation. The graded lighting stays in half floats.
// Log compression carries highlight values through an 8-bit WebGL swap chain
// to a WebGPU compositor without a CPU readback.
export function display(source,signal){
 const checkbox=document.getElementById('extended')
 const output=document.getElementById('hdr')
 let device,context,pipeline,texture,bind,ready=false
 const supported=navigator.gpu&&window.matchMedia('(dynamic-range: high)').matches
 document.getElementById('hdrOption').hidden=!supported
 function off(){
  checkbox.checked=false
  signal.value=0
  output.hidden=true
 }
 function fallback(){
  off();document.getElementById('hdrOption').hidden=true
 }
 async function enable(){
  if(!ready){
   const adapter=await navigator.gpu.requestAdapter()
   if(!adapter)throw Error('No WebGPU adapter')
   device=await adapter.requestDevice()
   device.lost.then(fallback)
   device.addEventListener('uncapturederror',fallback)
   context=output.getContext('webgpu')
   context.configure({device,format:'rgba16float',toneMapping:{mode:'extended'},alphaMode:'opaque'})
   const shader=device.createShaderModule({code:`
    @vertex fn vs(@builtin(vertex_index) n:u32)->@builtin(position) vec4f{
      let uv=vec2f(f32(n & 1u)*4.-1.,f32(n >> 1u)*4.-1.);
      return vec4f(uv,0.,1.);
    }
    @group(0) @binding(0) var src:texture_2d<f32>;
    @fragment fn fs(@builtin(position) p:vec4f)->@location(0) vec4f{
      let packed=textureLoad(src,vec2i(p.xy),0).rgb;
      let linear=(exp2(packed*4.)-1.)/5.;
      return vec4f(linear,1.);
    }`})
   pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:shader,entryPoint:'vs'},fragment:{module:shader,entryPoint:'fs',targets:[{format:'rgba16float'}]}})
   ready=true
  }
  if(checkbox.checked)signal.value=1
 }
 checkbox.onchange=()=>checkbox.checked?enable().catch(fallback):off()
 function present(){
  if(!signal.value)return
  try{
   const w=source.width,h=source.height
   if(!texture||output.width!==w||output.height!==h){
    output.width=w;output.height=h
    texture?.destroy()
    texture=device.createTexture({size:[w,h],format:'rgba8unorm',usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
    bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:texture.createView()}]})
   }
   device.queue.copyExternalImageToTexture({source},{texture},[w,h])
   const encoder=device.createCommandEncoder()
   const pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.draw(3);pass.end()
   device.queue.submit([encoder.finish()]);output.hidden=false
  }catch{fallback()}
 }
 return present
}
