import * as T from '../vendor/three.module.min.js'
import {ease,clamp,mix} from './core.js'
import {treads} from './treads.js'
import {powder} from './powder.js'
import {groundY,powderDepth} from './snow.js'
import {WinterAudio} from './sound.js'
import {grip,pourGrip} from './mitten.js'
import {vapor} from './vapor.js'

const $=id=>document.getElementById(id)
const {cos,sin,abs,hypot,PI}=Math
const blend=(x,target,rate,dt)=>mix(x,target,1-Math.exp(-dt*rate))
const V=(...args)=>new T.Vector3(...args)
const offset=(target,current)=>Math.atan2(sin(target-current),cos(target-current))
const onPorch=(x,z)=>x>=6.8&&x<=9&&abs(z-2.25)<1.76
const floor=(x,z)=>x>=9?.22:onPorch(x,z)?.244:groundY(x,z)
export function game({camera,scene,home,yard,tracks,renderer,post,house,world,glass}){
 const canvas=renderer.domElement,audio=new WinterAudio(),weather=vapor(scene,camera,home)
 const mitten=grip(home.mug)
 const reachKettle=pourGrip(scene,camera,home.kettle,mitten)
 const damp=treads(scene)
 const spray=powder({camera,world,scene,tracks,audio})
 const down=new Set(),stick=new T.Vector2(),face=new T.Vector3()
 let wipe=0,active=false,paused=false,started=false,muted=false,hints=true,full=false
 let x=-1.27,z=12.05,yaw=innerWidth<innerHeight?.657:.345,pitch=.102,velocityX=0,velocityZ=0,bodyY=floor(x,z),stride=0,travel=0,sway=0,foot=-1
 let door=false,doorProgress=0,mail=false,radio=false,cleared=false,sitting=false,settle=0,hasVisited=false,ending=false,completion=0
 let beverage='cold',timer=0,sipTime=0,charge=1,beforeSip=1,lift=0,walkTime=0,noticeTime=0,current=null
 let touch=matchMedia('(pointer:coarse)').matches
 let drag,moveFinger=null,lookFinger=null,packInput=null,drawing=null,traceDrag=null
 const canPack=()=>active&&x<8.88&&!onPorch(x,z)&&!sitting&&beverage!=='held'
 const canTrace=()=>active&&x>9.15&&!sitting&&!cleared&&glass.trace()
 function pack(input){
  if(canTrace()&&drawing===null){
   drawing=input;glass.trace(true);audio.play('wipe');return
  }
  if(packInput===null&&canPack()&&spray.begin())packInput=input
 }
 function cast(input,abort=false){
  if(input===drawing){drawing=null;traceDrag=null;glass.trace(false);return}
  if(input!==packInput)return
  packInput=null
  if(abort)spray.cancel();else spray.release()
 }
 const menu=$('menu'),guide=$('guide'),hud=$('hud'),prompt=$('prompt')
 const stream=new T.Mesh(new T.CylinderGeometry(.009,.011,1,12),new T.MeshStandardMaterial({color:0xdca467,roughness:.23,transparent:true,opacity:.84}))
 stream.visible=false;scene.add(stream)
 const kettleRest=home.kettle.position.clone(),mugRest=home.mug.position.clone()
 const doorBlock=[8.87,1.64,9.2,2.86],leaf=[9.08,1.58,10.29,1.69]
 const limits=[[-21,-43,21,-33.68],[-21,33.68,21,43],[-20,-43,-5.98,43],[6.02,-43,20,-5.5],[6.02,5.54,20,43],[8.88,-6,16,-4.43],[8.88,4.43,16,6]]
 const colliders=[...world.blocks,...limits]
 function pose(px,pz,a,b){
  x=px;z=pz;yaw=a;pitch=b;bodyY=floor(x,z);velocityX=velocityZ=0
  camera.position.set(x,bodyY+1.65,z);camera.rotation.set(pitch,-yaw,0,'YXZ')
 }
 pose(x,z,yaw,pitch)
 function mode(name){
  document.body.className=name+(touch?' touch':'')
  hud.inert=name!=='play'
  $('title').inert=name!==''
  menu.hidden=name!=='pause'
 }
 function say(message,seconds=4.4){
  $('msg').textContent=message;noticeTime=seconds;$('msg').style.opacity=hints?'1':'0'
 }
 function objective(){
  if(sitting)return 'Take as long as you like. Press E or move to stand up.'
  if(!hasVisited&&x<9)return 'Your front door is red, under the garland of lights at number 17.'
  return {cold:'Warm up with cocoa. The red kettle is on the kitchen counter.',heating:'The water will be ready in a moment.',ready:'Use the kettle again to pour the cocoa.',pouring:'Give it a moment to fill the mug.',full:'Pick up the mug from the counter.',held:'Take your cocoa to the large front window and watch the snow.'}[beverage]
 }
 function look(dx,dy){
  const speed=+$('sensitivity').value*.0000205*(touch?1.86:1)
  yaw+=clamp(dx,-310,310)*speed;pitch=clamp(pitch-dy*speed,-1.44,1.41)
 }
 function capture(){
  if(!touch&&!document.pointerLockElement){
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
 }
 function enter(){
  if(!started){
   walkTime=0
   say(touch?'Slide left to walk. Drag right to look.':'Home is the red door at number 17.',6.5)
  }
  started=active=true;paused=false;mode('play')
  canvas.focus();capture()
  audio.mute(muted);audio.start()
 }
 function stop(){
  spray.cancel();packInput=null;drawing=null;traceDrag=null;glass.trace(false)
  down.clear();drag=null;moveFinger=lookFinger=null;stick.set(0,0)
  $('thumb').style.transform=''
 }
 function options(){
  if(paused){resume();return}
  paused=true;active=false;mode('pause');stop();audio.pause(true)
  if(document.pointerLockElement)document.exitPointerLock()
  $('menutitle').textContent=started?'Walk paused':'Controls & settings'
  $('resume').textContent=started?'Resume walk':'Back'
  $('objective').textContent=objective()
  $('clear').textContent='Clear footprints'
 }
 function resume(){
  paused=false
  if(started)enter();else mode('')
 }
 function toggleMute(){
  muted=!muted;audio.mute(muted)
  $('waves').setAttribute('d',muted?'M16 9l6 6m-6 0 6-6':'M15.5 9q3 3 0 6m3-9q5.8 6 0 12')
  $('sound').title=muted?'Enable sound':'Mute sound'
  $('sound').setAttribute('aria-label',$('sound').title)
  if(!started&&!muted){audio.start();audio.update(.016,camera,false,false)}
 }
 $('sound').onclick=toggleMute
 $('settings').onclick=options;$('pause').onclick=options;$('resume').onclick=resume
 $('start').onpointerdown=e=>{if(e.pointerType==='touch')touch=true}
 $('start').onclick=enter
 $('quality').onchange=e=>post.size(Number(e.target.value))
 $('clear').onclick=()=>{tracks.clear();spray.clear();damp.clear();$('clear').textContent='Snow refreshed'}
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}
 }
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('prompt').onclick=interact;$('sip').onclick=sip
 $('pack').onpointerdown=e=>{e.preventDefault();$('pack').setPointerCapture(e.pointerId);pack(e.pointerId)}
 $('trace').onpointerdown=e=>{
  e.preventDefault();$('trace').setPointerCapture(e.pointerId)
  traceDrag=[e.clientX,e.clientY];pack(e.pointerId)
 }
 $('trace').onpointermove=e=>{
  if(drawing!==e.pointerId||!traceDrag)return
  look(e.clientX-traceDrag[0],e.clientY-traceDrag[1]);traceDrag=[e.clientX,e.clientY]
 }
 for(const item of [canvas,$('pack'),$('trace')])item.oncontextmenu=e=>e.preventDefault()
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement){drag=null;return}
  if(active&&!touch)options()
 })
 window.addEventListener('blur',()=>{stop();if(active)options()})
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  const k=e.code
  if(k==='Escape'||k==='KeyP'){
   if(document.pointerLockElement&&k==='Escape'){document.exitPointerLock();return}
   if(paused||active)options()
   return
  }
  if(k==='KeyM'){toggleMute();return}
  if(!active){
   if(k==='Enter'&&e.target===document.body){if(paused)resume();else enter()}
   return
  }
  down.add(k)
  if(k==='KeyE'||k==='Space'){e.preventDefault();interact()}
  if(k==='KeyF')sip()
  if(k==='KeyQ')pack(k)
  if(k==='KeyH'){hints=!hints;hud.style.opacity=hints?'':'0';if(hints)say(objective())}
 })
 window.addEventListener('keyup',e=>{down.delete(e.code);if(e.code==='KeyQ')cast(e.code)})
 window.addEventListener('mousemove',e=>{if(active&&document.pointerLockElement===canvas)look(e.movementX,e.movementY)})
 canvas.addEventListener('pointerdown',e=>{
  if(!active)return
  if(e.pointerType==='touch'){
   touch=true;mode('play')
   if(e.clientX<innerWidth*.39&&moveFinger===null){
    moveFinger=e.pointerId
   }else if(lookFinger===null){lookFinger=e.pointerId;drag=[e.clientX,e.clientY]}
   canvas.setPointerCapture(e.pointerId)
  }else if(e.button===2){e.preventDefault();pack(e.pointerId)}
  else if(document.pointerLockElement===canvas){if(e.button===0)interact()}
  else{drag=[e.clientX,e.clientY];capture()}
 })
 window.addEventListener('pointermove',e=>{
  if(!active||document.pointerLockElement)return
  if(e.pointerId===moveFinger){
   const b=$('pad').getBoundingClientRect()
   stick.set((e.clientX-b.left-b.width*.5)/43,(e.clientY-b.top-b.height*.5)/43).clampLength(0,1)
   $('thumb').style.transform='translate('+stick.x*37+'px,'+stick.y*37+'px)'
  }else if(drag&&(!touch||e.pointerId===lookFinger)){
   look(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]
  }
 })
 const end=e=>{
  cast(e.pointerId,e.type==='pointercancel')
  if(e.pointerId===moveFinger){moveFinger=null;stick.set(0,0);$('thumb').style.transform=''}
  if(e.pointerId===lookFinger||!touch){lookFinger=null;drag=null}
 }
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end)
 mode('')
 function move(dx,dz){
  let px=x+dx,pz=z+dz
  const radius=.207
  function push([left,top,right,bottom]){
   const a=px-clamp(px,left,right),b=pz-clamp(pz,top,bottom)
   const d=hypot(a,b)
   if(d<radius&&d>.000001){px+=a*(radius/d-1);pz+=b*(radius/d-1)}
  }
  if(doorProgress<.84)push(doorBlock);else push(leaf)
  for(const rect of colliders)push(rect)
  x=px;z=pz
 }
 function locomotion(dt,t){
  const key=(...names)=>names.some(n=>down.has(n))?1:0
  let forward=key('KeyW','KeyZ')-key('KeyS')-stick.y,side=key('KeyD')-key('KeyA')+stick.x
  if(sitting&&(forward||side))sitting=false
  const resistance=x>=9?.8:onPorch(x,z)?.92:1-.081*powderDepth(x,z)
  const speed=(key('ShiftLeft','ShiftRight')?3.32:1.86)*resistance/Math.max(1,hypot(forward,side))
  yaw+=(key('ArrowRight')-key('ArrowLeft'))*1.6*dt
  pitch=clamp(pitch+(key('ArrowUp')-key('ArrowDown'))*1.18*dt,-1.44,1.41)
  velocityX=blend(velocityX,(sin(yaw)*forward+cos(yaw)*side)*speed,12,dt)
  velocityZ=blend(velocityZ,(-cos(yaw)*forward+sin(yaw)*side)*speed,12,dt)
  let oldX=x,oldZ=z
  if(!sitting){
   const n=1+Math.floor(hypot(velocityX,velocityZ)*dt/.074)
   for(let i=0;i<n;i++)move(velocityX*dt/n,velocityZ*dt/n)
  }else{
   const weight=1-Math.exp(-3.7*dt)
   x=mix(x,10.28,weight);z=mix(z,-1.44,weight)
   if(settle<.93){yaw+=offset(-1.67,yaw)*weight;pitch=mix(pitch,.025,weight)}
  }
  settle=blend(settle,sitting?1:0,3.4,dt)
  const d=sitting?0:hypot(oldX-x,oldZ-z),pace=hypot(velocityX,velocityZ)
  const step=.68+clamp((pace-1.05)/2.33)*.36+sin(stride*.51)*.019
  travel+=d/step;stride+=PI*d/step
  if(travel>=1){
   travel-=1;foot*=-1
   const sx=x+foot*.113*cos(yaw)+velocityX*.109,sz=z+foot*.113*sin(yaw)+velocityZ*.109
   const depth=powderDepth(sx,sz)
   const rug=abs(sx-11.969)<1.394&&abs(sz+.91)<2
   const surface=rug?'rug':sx>=9?'wood':onPorch(sx,sz)?'porch':depth<.32?'ice':'snow'
   const contact={x:sx,z:sz,speed:pace,side:foot,depth,surface,yaw}
   damp.step(contact,t);audio.step(contact)
   if(surface==='ice'||surface==='snow'){
    tracks.add(sx,sz,yaw+foot*.075,foot)
    spray.step(contact)
   }
  }
  sway=blend(sway,clamp(d/Math.max(dt,.0001)*.42),8,dt)
  const amount=$('sway').checked?1:0
  bodyY=blend(bodyY,floor(x,z),14,dt)
  const bob=(.021*sway*sin(2*stride-.9)+.005*sin(t*1.77))*amount
  const roll=.008*sway*cos(stride)*amount
  camera.position.set(x+roll*cos(yaw),bodyY+1.65+bob-.205*settle,z+roll*sin(yaw))
  camera.rotation.set(pitch+.0028*sin(2*stride)*sway*amount,-yaw,roll,'YXZ')
  const fov=62-settle*10
  if(abs(camera.fov-fov)>.005){camera.fov=fov;camera.updateProjectionMatrix()}
  if(!hasVisited&&x>9.32){hasVisited=true;say('The red kettle is on the kitchen counter.')}
 }
 function find(){
  if(sitting)return ['stand','Step away']
  camera.getWorldDirection(face)
  let best=Infinity,selected=null
  function target(id,label,pos,maxD,angle=.31){
   let dir=V(...pos).sub(camera.position),distance=dir.length(),dot=dir.normalize().dot(face)
   let score=distance*.25+1-dot
   if(distance<=maxD&&dot>angle&&score<best){selected=[id,label];best=score}
  }
  target('door',door?'Close the door':'Open number 17',[9.06,1.49,2.25],2.47,.13)
  if(door&&x>9)target('door','Close the door',[10.06,1.48,1.55],1.66,.63)
  if(x<8.9){
   target('mail',mail?'Close the mailbox':'Check the mailbox',[5.46,1.34,3.77],2.15)
   target('bell','Ring the doorbell',[8.913,1.44,3.115],1.63,.84)
  }else{
   let action={cold:'Heat water',heating:'Heating the water…',ready:'Pour hot cocoa',pouring:'Pouring…',full:'Take the mug',held:'Set down the mug'}[beverage]
   target('kettle',action,[14.91,1.39,1.75],2.28,.17)
   target('radio',radio?'Switch the radio off':'Turn on the radio',[14.77,1.34,-2.52],2.1,.27)
   target('window',cleared?'Watch the snow':'Wipe the frosted glass',[9.12,1.63,-1.45],2.66,.14)
   target('fire','Warm your hands',[12.84,.98,-3.55],2.45,.21)
  }
  return selected
 }
 function sip(){
  if(!active||beverage!=='held'||sipTime>0)return
  beforeSip=charge;sipTime=1.44;audio.play('sip')
 }
 function interact(){
  if(!active||spray.holding||drawing!==null||sipTime>0)return
  const id=find()?.[0]
  switch(id){
   case 'door':
    if(door&&x>8.58&&x<10.45&&abs(z-2.25)<.84){say('Step clear of the door.',2);return}
    door=!door;audio.play(door?'open':'close');break
   case 'mail':
    mail=!mail;audio.play('mailbox',[5.48,1.3,3.77])
    if(mail)say('A note from next door. “Cocoa’s in the tin. Welcome home.”',5.5)
    break
   case 'bell':audio.play('chime',[8.91,1.44,3.115]);break
   case 'radio':
    radio=!radio;audio.play('radio');home.radioLight.color.setHex(radio?0xffac46:0x704523);break
   case 'fire':audio.play('breath');say('The cold leaves your fingertips.',3);break
   case 'window':
    if(!cleared){audio.play('wipe');cleared=true}
    else{sitting=true;settle=0;velocityX=velocityZ=0;noticeTime=0}
    break
   case 'stand':sitting=false;break
   case 'kettle':
    if(beverage==='cold'){
     beverage='heating';audio.play('boil');timer=0
    }else if(beverage==='ready'){
     noticeTime=0;beverage='pouring';audio.play('pour');timer=0
    }else if(beverage==='full'){
     beverage='held';timer=0;camera.add(home.mug);mitten.visible=true
     home.mug.traverse(o=>{o.castShadow=false})
     renderer.shadowMap.needsUpdate=true;charge=1;lift=0;say('Take your cocoa to the front window.')
    }else if(beverage==='held'){
     beverage='cold';house.root.add(home.mug);mitten.visible=false;home.mug.scale.setScalar(1);home.mug.position.copy(mugRest);home.mug.rotation.set(0,0,0)
     home.mug.traverse(o=>{if(o.isMesh&&o.parent!==mitten)o.castShadow=true})
     noticeTime=0;renderer.shadowMap.needsUpdate=true;home.liquid.rotation.set(0,0,0);home.liquid.position.z=0;home.fillCup(0);sipTime=0;audio.play('switch')
    }
    break
  }
 }
 function rituals(dt,t){
  const old=doorProgress
  doorProgress=clamp(doorProgress+(door?1:-1)*dt*1.61)
  home.door.rotation.y=home.doorAngle*ease(doorProgress)
  if(old!==doorProgress){renderer.shadowMap.needsUpdate=true;home.roomLight.shadow.needsUpdate=true}
  yard.lid.rotation.z=blend(yard.lid.rotation.z,mail?1.95:0,8,dt)
  yard.flag.rotation.z=blend(yard.flag.rotation.z,mail?-PI/2:0,8,dt)
  if(cleared)wipe=Math.min(1,wipe+dt*1.03)
  timer+=dt
  if(beverage==='heating'&&timer>=4.1){beverage='ready';say('The water is ready.',2.9)}
  if(beverage==='pouring'){
   renderer.shadowMap.needsUpdate=true
   const t=timer/2.23,up=ease(clamp((t-.119)*5.3))*ease(clamp((.877-t)*6.2)),tilt=ease(clamp((t-.166)*6.25))*ease(clamp((.843-t)*6.6))
   const fill=ease(clamp((t-.28)/.49))
   home.kettle.position.copy(kettleRest);home.kettle.position.y+=up*.317;home.kettle.position.z+=up*.077
   home.kettle.rotation.x=tilt*.96
   reachKettle(t,tilt)
   home.fillCup(fill)
   stream.visible=t>.272&&t<.782
   if(stream.visible){
    const tip=home.kettle.localToWorld(V(0,.125,.294)),end=V(14.739,1.16+.105*fill,1.75)
    stream.position.lerpVectors(tip,end,.5);stream.scale.y=tip.distanceTo(end)
    stream.quaternion.setFromUnitVectors(V(0,1,0),tip.sub(end).normalize())
   }
   if(t>=1)beverage='full'
  }
  const held=beverage==='held'
  if(held){
   const sipping=sipTime>0
   sipTime=Math.max(0,sipTime-dt);lift=blend(lift,1,6,dt)
   const phase=1-sipTime/1.44
   const rise=ease(clamp(phase/.37))*ease(clamp((1-phase)/.36))
   const drink=ease(clamp((phase-.24)/.24))*ease(clamp((.795-phase)/.22))
   if(sipping)charge=Math.max(.12,beforeSip-.18*ease(clamp((phase-.39)/.25)))
   // The hand raises the near rim to the lips before pivoting the base away.
   // In camera space the viewer is on the positive Z side of the cup.
   const tilt=.056+(.49+.34*(1-beforeSip))*drink
   const reach=.52+.16*rise,restX=(.199+.006*sin(stride)*sway)*Math.min(1,camera.aspect*.63)
   const rimY=-.070-.137*cos(tilt),rimZ=-.164-.137*sin(tilt)
   home.mug.scale.setScalar(reach)
   home.mug.position.set(restX*(1-rise),mix(-.283+.004*sin(2*t),rimY,rise)-(1-lift)*.3,mix(-.474,rimZ,rise)).multiplyScalar(reach)
   home.mug.rotation.set(tilt,-.13*(1-rise),(.038+.022*sin(t))*(1-rise))
   // Counter-rotate and stretch the surface to fit the tilted ceramic wall.
   const angle=tilt*.95+.015*sway*sin(stride*2)
   home.fillCup(charge)
   const level=home.liquid
   level.position.y=Math.min(level.position.y,.134-.062*Math.tan(angle))
   level.position.z=drink*.003
   level.rotation.x=-angle
   level.scale.x=.84+.16*clamp((level.position.y-.017)/.109)
   level.scale.z=level.scale.x/cos(angle)
   if(sitting&&!ending){completion+=dt;if(completion>4){ending=true;say('For a little while, the whole street is still.',5.4)}}
  }
  $('tip').hidden=!held||sitting||timer>8;$('sip').hidden=!held
 }
 function update(dt,t){
  if(paused)return
  if(active){
   walkTime+=dt;noticeTime-=dt
   locomotion(dt,t)
   rituals(dt,t)
   if(x>8.9&&spray.holding){spray.cancel();packInput=null}
   spray.update(dt,t);damp.update(t)
   $('pack').hidden=!canPack()&&packInput===null
   const label=spray.holding?'Release':'Hold ❄'
   if(touch&&$('pack').textContent!==label)$('pack').textContent=label
   if(touch&&!hasVisited&&walkTime>6&&walkTime<6+dt)say('Look for the red door at number 17.')
   $('msg').style.opacity=noticeTime>0&&hints?'1':'0'
   guide.style.opacity=walkTime<8?'1':'0'
   const frost=canTrace()
   if(drawing!==null)glass.trace(true)
   $('drawHint').hidden=touch||!frost
   $('trace').hidden=!frost&&drawing===null
   current=spray.holding||drawing!==null?null:find()
   prompt.hidden=!current||!hints||beverage==='pouring'
   if(current){
    $('actionkey').hidden=beverage==='heating'&&current[0]==='kettle'
    $('verb').textContent=current[1];$('actionkey').textContent=touch?'Tap':'E'
    if(sitting&&!touch)prompt.hidden=true
   }
   $('aim').hidden=sitting
  }
  weather(dt,t,x>9,beverage,active?audio:null)
  audio.update(dt,camera,x>9,door)
 }
 return {update,pose,get wipe(){return wipe},get paused(){return paused},get inside(){return x>9},get state(){return {x,z,yaw,pitch,door,mail,radio,beverage,cleared,sitting,ending,active,tracks:tracks.count,holding:spray.holding,drawing:drawing!==null,sipTime,charge,action:current?.[0]}}}
}
