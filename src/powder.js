import * as T from '../vendor/three.module.min.js'
import {clamp,ease,lamps,paint,random} from './core.js'
import {groundY} from './snow.js'

const {sin,cos,abs,sqrt,exp,PI}=Math
const V=(...args)=>new T.Vector3(...args)
const smooth=t=>ease(clamp(t))
const porch=(x,z)=>x>6.62&&x<9.12&&abs(z-2.25)<1.83
const indoors=(x,y,z)=>x>8.92&&x<15.75&&abs(z)<4.58&&y<3.45+3.3*(1-abs(z)/4.58)

// Continuous curves from the sleeve to the fingertips. The two radii follow
// the path independently so the palm can flatten under the weight of the snow.
function glove(){
 const hand=new T.Group(),rng=random(632)
 function knit(cuff){
  const map=paint(512,256,c=>{
   c.fillStyle='#602433';c.fillRect(0,0,512,256);c.lineCap='round'
   for(let j=0;j<32;j++)for(let i=0;i<64;i++){
    const x=i*8,y=j*8,s=abs(i%16-8),t=abs(j-16)
    const star=((s<2&&t<7)||(s<7&&t<2)||(s===t&&s<5))&&s+t>1
    const pale=cuff&&(star||t===10||t===12||t===8&&i%2===0)
    const wool=pale?'#f3dcb4':rng()<.4?'#942537':'#a53738'
    for(const dir of [-1,1]){
     c.strokeStyle=wool;c.lineWidth=4;c.beginPath();c.moveTo(x+4,y+7.7)
     c.quadraticCurveTo(x+4+dir*1.9,y+5,x+4+dir*2.8,y+.5);c.stroke()
     c.strokeStyle=pale?'#fff4d7':'#d76451';c.lineWidth=.94;c.stroke()
    }
   }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  if(!cuff)map.repeat.set(1.12,1.82)
  map.anisotropy=8
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00051,roughness:.96,emissiveMap:map,emissive:0x625458})
 }
 const wool=knit(false),band=knit(true),coat=new T.MeshStandardMaterial({color:0x1c3339,roughness:.95})
 function sweep(data,mat){
  const path=new T.CatmullRomCurve3(data.map(([x,y,z])=>V(x,y,z)))
  const profile=new T.CatmullRomCurve3(data.map((p,i)=>V(p[3],p[4],i*.02)),false,'catmullrom')
  const verts=[],uv=[],indices=[],n=48,m=6*(data.length-1)
  for(let j=0;j<=m;j++){
   const t=j/m,p=path.getPoint(t),q=profile.getPoint(t),d=path.getTangent(t)
   const a=V(d.y,-d.x,0).normalize(),b=V().crossVectors(a,d)
   for(let i=0;i<=n;i++){
    const u=i/n,phase=u*2*PI-PI/2
    const pt=p.clone().addScaledVector(a,q.x*cos(phase)).addScaledVector(b,q.y*sin(phase))
    verts.push(pt.x,pt.y,pt.z);uv.push(u,t)
    if(i<n&&j<m){const k=j*(n+1)+i;indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,mat)
  mesh.receiveShadow=true;hand.add(mesh)
  return mesh
 }
 sweep([[-.28,-.345,.27,.083,.09],[-.186,-.23,.126,.074,.072],[-.155,-.188,.09,.065,.067],
  [-.148,-.18,.081,.067,.069],[-.139,-.17,.073,.061,.062],[-.134,-.162,.069,.05,.055]],coat)
 sweep([[-.151,-.18,.08,.054,.056],[-.14,-.168,.066,.057,.06],
  [-.101,-.123,.027,.052,.056],[-.094,-.115,.023,.047,.047]],band)
 sweep([[-.112,-.134,.033,.043,.046],[-.08,-.105,.016,.045,.052],[-.04,-.083,0,.039,.062],
  [.006,-.082,-.01,.029,.065],[.046,-.068,-.016,.029,.058],[.074,-.039,-.018,.024,.048],
  [.081,-.019,-.017,.018,.037],[.082,-.01,-.017,.011,.022],[.082,-.005,-.017,0,0]],wool)
 const thumb=sweep([[-.082,-.103,.034,.025,.021],[-.061,-.072,.05,.029,.025],
  [-.053,-.045,.06,.026,.024],[-.033,-.022,.067,.022,.022],
  [-.019,-.013,.069,.016,.015],[-.012,-.009,.068,0,0]],wool)
 return {hand,thumb}
}

function packedSnow(){
 const rng=random(959),geo=new T.IcosahedronGeometry(1,19)
 const p=geo.attributes.position,n=V(),colors=[]
 for(let i=0;i<p.count;i++){
  n.fromBufferAttribute(p,i)
  const {x,y,z}=n
  const noise=.032*sin(5*x+2*z)*sin(4*y-z)+.023*sin(13*z-9*y)*cos(11*x+y)+.011*cos(23*x-31*z)*cos(29*y)
  const light=(.66+.34*smooth((y+.82)*2))*(.94+noise*2.6-.09*sin(71*x+29*z)*sin(57*y))
  p.setXYZ(i,x*(1+noise),y*(.963+noise),z*(1+noise))
  colors.push(light*.9,light*.96,light)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const normals=geo.attributes.normal
 for(let i=0;i<p.count;i++){
  const k=V().fromBufferAttribute(normals,i).lerp(n.fromBufferAttribute(p,i).normalize(),.56).normalize()
  normals.setXYZ(i,k.x,k.y,k.z)
 }
 const frost=paint(256,256,c=>{
  for(let i=0;i<65536;i++){
   const l=180+Math.floor(rng()*76)
   c.fillStyle='rgb('+l+','+l+','+l+')';c.fillRect(i&255,i>>8,1,1)
  }
 })
 frost.wrapS=frost.wrapT=T.RepeatWrapping;frost.repeat.set(2,1)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,bumpMap:frost,bumpScale:.0008,emissive:0x43527b,emissiveMap:frost})
 const ball=new T.Mesh(geo,mat);ball.receiveShadow=true
 // A rough crystalline fringe breaks up the silhouette when held at eye level.
 const grains=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xf5faff,roughness:.32}),180)
 const dummy=new T.Object3D()
 for(let i=0;i<grains.count;i++){
  dummy.position.fromBufferAttribute(p,Math.floor(rng()*p.count)).multiplyScalar(.991)
  dummy.scale.setScalar(.012+rng()**3*.041);dummy.rotation.set(rng()*6,rng()*6,rng()*6)
  dummy.updateMatrix();grains.setMatrixAt(i,dummy.matrix)
 }
 ball.add(grains)
 return ball
}

// The street uses large merged meshes. Index runs of neighboring triangles
// on first approach, then test just the runs around each point of the arc.
// This keeps thin fences and individual bare twigs interactive.
function contacts(scene,world){
 const meshes=[],firs=[]
 const at=V(),a=V(),b=V(),c=V(),tri=new T.Triangle(a,b,c),closest=V(),normal=V(),center=V()
 for(const root of scene.children){
  if(!root.isGroup)continue
  root.updateWorldMatrix(true,true)
  root.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material.transparent||!o.geometry.attributes.position)return
   const g=o.geometry,params=g.parameters
   const fir=params?.radiusTop===.022&&params.height>2
   if(fir){
    const {x,z}=o.position
    const block=world.blocks.find(([u,v,w,d])=>abs(u+w-2*x)<.002&&abs(v+d-2*z)<.002)
    if(block)firs.push({x,z,h:params.height,r:(block[2]-block[0])/.9})
   }
   const tree=fir||o.material.vertexColors&&abs(o.position.x)>4&&o.parent===root
   if(!g.boundingBox)g.computeBoundingBox()
   const bounds=g.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(.095)
   if(bounds.min.y>15||bounds.max.y<0||bounds.min.x>16||bounds.max.x< -16)return
   const inv=o.matrixWorld.clone().invert(),norm=new T.Matrix3().getNormalMatrix(o.matrixWorld)
   meshes.push({bounds,inv,norm,tree,scale:inv.getMaxScaleOnAxis(),pos:g.attributes.position,idx:g.index?.array})
  })
 }
 function index(m){
  const {idx,pos}=m,n=idx?.length??pos.count
  m.rows=[]
  for(let i=0;i<n;i+=192){
   const box=new T.Box3(),end=Math.min(i+192,n)
   for(let j=i;j<end;j++)box.expandByPoint(a.fromBufferAttribute(pos,idx?idx[j]:j))
   box.expandByScalar(.095*m.scale)
   m.rows.push({box,start:i,end})
  }
 }
 function touches(p,rad,ball){
  const {x,y,z}=p,deck=porch(x,z)
  const base=deck?.242:groundY(x,z)
  if(y<base+rad){
   normal.set(0,1,0)
   if(!deck)normal.set(groundY(x-.035,z)-groundY(x+.035,z),.07,groundY(x,z-.035)-groundY(x,z+.035)).normalize()
   return deck?'deck':'ground'
  }
  // Stop even at an open front door and unmeshed panes.
  if(indoors(x,y,z)){
   normal.set(-1,0,0)
   if(x>9.02)normal.set(0,0,Math.sign(z)||1)
   return y>3?'eave':'wall'
  }
  for(const sources of [world.bulbs,lamps]){
   if(!sources)continue
   for(const light of sources){
    if(light.isVector3)center.copy(light)
    else center.fromArray(light)
    if(center.distanceToSquared(p)<(sources===lamps?.145:.043)){
     normal.copy(ball.velocity).normalize().negate()
     return 'light'
    }
   }
  }
  // The evergreens use alpha-cut bough cards. Fit the outer envelope of
  // their tiers so a near miss can't collide with a transparent corner.
  for(const f of firs){
   if(y>f.h+rad||y<f.h*.09||abs(z-f.z)>f.r*1.2)continue
   const dx=x-f.x,dz=z-f.z,h=clamp((y/f.h-.155)/.84)
   const w=f.r*(.96-.84*h)*(.955+.085*cos(12*h*2*PI))+rad
   if(dx*dx+dz*dz<w*w){
    normal.set(dx,.19*w,dz).normalize()
    return abs(f.x-6.82)<.001?'litFir':'fir'
   }
  }
  for(const m of meshes){
   if(!m.bounds.containsPoint(p))continue
   at.copy(p).applyMatrix4(m.inv)
   if(!m.rows)index(m)
   const {pos,idx}=m
   let found=false,min=(rad*m.scale)**2
   for(const row of m.rows){
    if(!row.box.containsPoint(at))continue
    for(let j=row.start;j<row.end;j+=3){
     a.fromBufferAttribute(pos,idx?idx[j]:j)
     b.fromBufferAttribute(pos,idx?idx[j+1]:j+1)
     c.fromBufferAttribute(pos,idx?idx[j+2]:j+2)
     tri.closestPointToPoint(at,closest)
     const d=closest.distanceToSquared(at)
     if(d<min){normal.subVectors(at,closest);min=d;found=true}
    }
   }
   if(found){
    normal.applyNormalMatrix(m.norm)
    if(normal.lengthSq()<.1||normal.dot(ball.velocity)>0)normal.copy(ball.velocity).normalize().negate()
    return m.tree?'tree':abs(x)>6.28&&y>2.46?'eave':'wall'
   }
  }
  return null
 }
 return {touches,normal}
}

// Fine suspended mist, ballistic crumbs and transient glints share one draw.
// The particles keep their individual drag and gravity even when the camera turns.
function airborne(scene,rng){
 const capacity=1100,geometry=new T.BufferGeometry()
 const pool=Array.from({length:capacity},()=>({p:V(),v:V(),live:false}))
 const points=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const data=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const light=new T.BufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',points);geometry.setAttribute('flake',data);geometry.setAttribute('warm',light)
 const mist=paint(128,128,c=>{
  for(let i=0;i<160;i++){
   const a=rng()*2*PI,d=rng()**.8*46,x=64+d*sin(a),y=64+d*cos(a)
   const radius=(8+32*rng())*(1-.014*d)
   const g=c.createRadialGradient(x,y,0,x,y,radius)
   g.addColorStop(0,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=g;c.fillRect(0,0,128,128)
  }
 })
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{height:{value:900},mist:{value:mist}},
  vertexShader:`
   uniform float height;
   attribute vec4 flake;
   attribute float warm;
   varying vec4 f;
   varying vec3 tint;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float d=-p.z;
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(flake.x*height*projectionMatrix[1][1]*.5/max(.15,d),1.2,380.);
    f=flake;
    f.y*=smoothstep(.18,.65,d)*exp(-d*d*.00068);
    tint=vec3(.37,.54,.88)+warm*vec3(1.5,.73,.24);
   }`,
  fragmentShader:`
   uniform sampler2D mist;
   varying vec4 f;
   varying vec3 tint;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p);
    vec3 color=tint;
    float alpha=f.y;
    if(f.z<.5){
     float c=cos(f.w),s=sin(f.w);
     alpha*=texture2D(mist,mat2(c,-s,s,c)*p*.5+.5).a;
    }else if(f.z<1.5){
     float edge=r+.09*sin(6.*p.x+f.w)*sin(7.*p.y);
     alpha*=1.-smoothstep(.63,1.,edge);
     color*=.86-.49*p.y+.28*cos(f.w);
    }else{
     vec2 q=abs(p);
     float flare=exp(-r*6.)+exp(-16.*min(q.x,q.y)-r*3.);
     alpha*=min(1.,flare*1.28)*(1.-smoothstep(.55,1.,r));
     color=f.z>2.5?vec3(6.,2.4,.52):vec3(2.5,3.,4.);
    }
    gl_FragColor=vec4(color,alpha);
   }`})
 const cloud=new T.Points(geometry,mat)
 cloud.frustumCulled=false;cloud.renderOrder=13;cloud.visible=false
 cloud.onBeforeRender=r=>mat.uniforms.height.value=r.getRenderTarget()?.height||r.domElement.height
 scene.add(cloud)
 let cursor=0,active=0
 function emit(p,v,kind,dia,life,alpha,gravity,drag,delay=0){
  const s=pool[cursor];cursor=(cursor+1)%capacity
  if(!s.live)active++
  s.live=true;s.p.copy(p);s.v.copy(v);s.kind=kind;s.dia=dia;s.life=life;s.alpha=alpha
  s.age=-delay;s.gravity=gravity;s.drag=drag;s.seed=rng()*PI*2;s.warm=0
  for(const [x,y,z] of lamps){
   const d=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
   s.warm+=Math.max(0,1-d*.014)**2*.92
  }
  if(p.x>5&&abs(p.z)<4.5)s.warm+=.35
 }
 function update(dt){
  if(!active)return
  let count=0
  for(const s of pool){
   if(!s.live)continue
   s.age+=dt
   if(s.age<0)continue
   const {p,v,kind,drag,age}=s,u=age/s.life,k=Math.min(dt,age)
   v.multiplyScalar(exp(-drag*k));v.y-=s.gravity*k
   if(kind!==1){
    v.x+=sin(s.seed+age*6)*k*.43
    v.z+=cos(age*3+s.seed)*k*.8
   }
   p.addScaledVector(v,k)
   if(u>=1||indoors(p.x,p.y,p.z)){
    s.live=false;active--;continue
   }
   if(p.y<1.55&&v.y<0){
    const y=porch(p.x,p.z)?.242:groundY(p.x,p.z)
    if(p.y<y){
     if(kind!==1||v.y> -1.4){s.live=false;active--;continue}
     p.y=y+.008;v.multiplyScalar(.36);v.y*=-.58
    }
   }
   let opacity=s.alpha*(1-smooth((u-.47)/.53)),size=s.dia
   if(!kind){
    size*=.32+1.22*sqrt(u)
    opacity*=smooth(u*11)*(1-u*.5)
   }else if(kind>1){
    opacity*=.14+.86*Math.pow(.5+.5*sin(age*23+s.seed),4)
   }else size*=1-u*.28
   points.setXYZ(count,p.x,p.y,p.z)
   data.setXYZW(count,size,opacity,kind,s.seed+age*(kind===1?12:.97))
   light.setX(count,s.warm);count++
  }
  cloud.visible=count>0
  geometry.setDrawRange(0,count)
  points.needsUpdate=data.needsUpdate=light.needsUpdate=true
 }
 return {emit,update}
}

function powderSpray(scene,tracks,rng){
 const {emit,update}=airborne(scene,rng)
 const p=V(),v=V(),u=V(),w=V(),drift=V(),anchor=V(),up=V(0,1,0)
 const between=(lo,hi)=>lo+rng()*(hi-lo)
 const scatter=(q,r)=>q.set(between(-r,r),between(-r,r),between(-r,r))
 // Raised crumbs on the lip of the depression. Reuse a fixed number of
 // instances while the actual print remains in the saved snow texture.
 const crumbs=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
  new T.MeshStandardMaterial({color:0xe8f2ff,roughness:.85}),320)
 crumbs.count=0;crumbs.frustumCulled=false;crumbs.receiveShadow=true;crumbs.visible=false
 scene.add(crumbs)
 let cursor=0
 const dummy=new T.Object3D()
 function scatterCrust(pos,n,rad,kind){
  const ground=kind==='ground'
  if(ground)tracks.dent(pos.x,pos.z,rad*2.28)
  if(!ground&&kind!=='wall'&&kind!=='deck'&&kind!=='eave')return
  // Keep wall marks on broad surfaces, away from slender pickets and wires.
  if(!ground&&(abs(pos.x)<8.4||kind==='eave'||pos.x>8.8&&abs(pos.z-2.25)<.68))return
  u.crossVectors(n,abs(n.y)>.9?V(1,0,0):up).normalize()
  w.crossVectors(n,u)
  const axis=new T.Quaternion().setFromUnitVectors(up,n)
  for(let i=0;i<16;i++){
   const angle=rng()*PI*2,r=rad*(ground?between(1.6,3.6):rng()*1.16)
   dummy.position.copy(pos).addScaledVector(n,-rad).addScaledVector(u,r*cos(angle)).addScaledVector(w,r*sin(angle))
   if(ground)dummy.position.y=groundY(dummy.position.x,dummy.position.z)
   else dummy.position.addScaledVector(n,.006)
   dummy.quaternion.copy(axis);dummy.rotateY(angle)
   const size=rad*(ground?between(.15,.54):between(.25,.72))
   dummy.scale.set(size,size*between(.38,.75),size*between(.66,1.45))
   dummy.updateMatrix();crumbs.setMatrixAt(cursor,dummy.matrix)
   cursor=(cursor+1)%crumbs.instanceMatrix.count
   crumbs.count=Math.min(crumbs.instanceMatrix.count,crumbs.count+1)
  }
  crumbs.visible=true;crumbs.instanceMatrix.needsUpdate=true
 }
 function curtain(pos,kind){
  const bare=kind==='tree',lit=kind==='litFir'||kind==='light'
  const high=bare?Math.max(3.3,pos.y+.52):pos.y
  // Adjacent branches unload at slightly different times. Each releases a
  // little column of ice grains, followed by a slower suspension of fines.
  for(let j=0;j<9;j++){
   const x=between(-1,1),z=between(-1,1),delay=.065+.06*j+between(0,.22)
   anchor.set(pos.x+x*(bare?1.4:.62),high+between(-.25,.68),pos.z+z*(bare?1.4:.68))
   if(kind==='eave')anchor.x=pos.x-Math.sign(pos.x)*between(.08,.25)
   for(let i=0;i<29;i++){
    scatter(p,.19).add(anchor)
    scatter(v,.36);v.x+=x*.33;v.z+=z*.33;v.y-=between(.3,1.58)
    const wait=delay+rng()*.28
    if(i<5)emit(p,v,0,between(.42,1.18),between(1.38,2.62),between(.14,.34),3.5,2.1,wait)
    else if(i<8)emit(p,v,lit?3:2,between(.095,.21),between(.47,1.62),.72,5,2.5,wait)
    else emit(p,v,1,between(.018,.082),between(1.2,2.7),.9,between(6,9.81),between(.6,2.8),wait)
   }
  }
 }
 function hit(pos,normal,rad,kind,velocity){
  scatterCrust(pos,normal,rad,kind)
  const falling=kind==='tree'||kind==='fir'||kind==='litFir'||kind==='eave'||kind==='light'
  if(falling)curtain(pos,kind)
  const energy=clamp(velocity.length()*.08,.66,1.22)
  drift.copy(velocity).reflect(normal).multiplyScalar(.068)
  for(let i=0;i<164;i++){
   scatter(p,.058).add(pos)
   scatter(v,1).normalize().multiplyScalar(between(.46,3.58)*energy)
   if(v.dot(normal)<0)v.reflect(normal)
   v.add(drift).addScaledVector(normal,between(.04,.77));v.y+=.36
   if(i<28)emit(p,v,0,between(.36,.86),between(.5,1.42),between(.17,.52),1.75,3.45)
   else if(i<41)emit(p,v,kind==='light'?3:2,between(.062,.16),between(.24,.78),.69,6,1.5)
   else emit(p,v,1,.014+.07*rng()**2,between(.48,1.5),.97,9.81,between(.57,2.8))
  }
 }
 function step({x,z,yaw,side=1,speed=2,depth=.7}){
  if(porch(x,z)||indoors(x,0,z))return
  const push=clamp(speed/3.9,.16,1.2),weight=(.27+.73*clamp(depth))*(.64+push*.65)
  const count=Math.ceil(35*weight),forward=sin(yaw),right=cos(yaw)
  const surface=groundY(x,z)
  for(let i=0;i<count;i++){
   const lateral=between(-.058,.058),offset=between(.014,.153)
   p.set(x+right*lateral+forward*offset,surface+between(.019,.064),z+forward*lateral-right*offset)
   const fan=(between(-.93,.93)+side*.46)*weight,kick=between(.48,1.4)*(.45+push*1.64)
   v.set(right*fan+forward*kick,between(.42,1.92)*weight,forward*fan-right*kick)
   if(i<count*.22)emit(p,v,0,between(.22,.48)*weight,between(.33,.84),between(.15,.44),1.8,3.65)
   else emit(p,v,1,between(.009,.039)*weight,between(.31,.67),.97,8.8,1.94)
  }
 }
 function shed(pos,velocity){
  scatter(p,.039).add(pos)
  scatter(v,.47).addScaledVector(velocity,.24)
  emit(p,v,1,between(.006,.022),.27,.83,7,1.22)
  if(rng()<.29)emit(p,v,0,.145,.27,.23,2,2.65)
 }
 function clear(){crumbs.count=cursor=0;crumbs.visible=false}
 return {step,hit,shed,update,clear}
}

export function powder({scene,camera,world,audio,tracks}){
 const rng=random(8713),contact=contacts(scene,world),spray=powderSpray(scene,tracks,rng)
 const {hand,thumb}=glove(),snow=packedSnow(),rig=new T.Group()
 rig.add(hand,snow);rig.scale.setScalar(.48);rig.visible=false;camera.add(rig)
 const flying=[],start=V(),end=V(),offset=V(),forward=V()
 let phase='idle',age=0,released=false,charge=0
 function begin(){
  if(phase!=='idle'||indoors(camera.position.x,0,camera.position.z))return false
  phase='packing';age=charge=0;released=false
  rig.visible=snow.visible=true
  audio.play('pack')
  camera.getWorldDirection(forward);forward.y=0;forward.normalize()
  const x=camera.position.x+forward.x*.43+forward.z*.17
  const z=camera.position.z+forward.z*.43-forward.x*.17
  if(!porch(x,z)&&!indoors(x,0,z))tracks.dent(x,z,.135)
  pose(0)
  return true
 }
 function release(){if(phase==='packing')released=true}
 function cancel(){phase='idle';rig.visible=false;released=false}
 function travel(ball,target){
  const mesh=ball.mesh
  start.copy(mesh.position)
  const steps=Math.ceil(start.distanceTo(target)/.055)
  for(let j=1;j<=steps;j++){
   const p=mesh.position.lerpVectors(start,target,j/steps)
   const kind=contact.touches(p,ball.radius,ball)
   if(kind){
    audio.play('impact',p.clone())
    spray.hit(p,contact.normal,ball.radius,kind,ball.velocity)
    mesh.visible=false
    break
   }
  }
 }
 function toss(){
  audio.play('throw')
  let ball=flying.find(b=>!b.mesh.visible)
  if(!ball){
   const mesh=new T.Mesh(snow.geometry,snow.material)
   mesh.receiveShadow=true;scene.add(mesh)
   ball={mesh,velocity:V()};flying.push(ball)
  }
  const {mesh,velocity}=ball
  camera.getWorldDirection(velocity)
  velocity.multiplyScalar(8.4+5.6*charge)
  velocity.y+=1.75*Math.cos(camera.rotation.x)
  offset.copy(hand.position).applyQuaternion(camera.quaternion)
  end.copy(camera.position).add(offset)
  ball.age=ball.trail=0;ball.radius=snow.scale.x
  mesh.position.copy(camera.position);mesh.scale.copy(snow.scale);mesh.visible=true
  mesh.quaternion.copy(camera.quaternion).multiply(snow.quaternion)
  snow.visible=false
  // Sweep from the eye to the full-scale launch point too, so a close wall
  // cannot be skipped by the first-person animation.
  travel(ball,end)
 }
 function pose(t){
  const narrow=Math.min(1,camera.aspect*.83),reveal=phase==='packing'?smooth(age/.33):1
  const windup=phase==='windup'?sin(age/.17*PI):0
  const throwT=phase==='windup'?smooth((age-.067)/.103):phase==='follow'?1:0
  const down=phase==='follow'?smooth(age/.34):0
  const squeeze=phase==='packing'?sin(Math.min(age/.96,1)*PI*3)**2:0
  const wave=sin(t*2.84)*.004
  hand.position.set((-.19-.035*windup+.145*throwT-.19*down+wave)*narrow,
   -.106-.32*(1-reveal)-.047*windup+.112*throwT-.48*down+wave+.009*squeeze,
   -.436+.053*windup-.145*throwT+.09*down)
  hand.rotation.set(-.05-.09*windup+.18*throwT+.24*down,.23-.18*throwT,.035+.09*windup-.22*throwT+.15*down)
  thumb.position.set(.004*squeeze-.015*throwT,.005*squeeze-.011*throwT,0)
  snow.position.copy(hand.position)
  snow.rotation.set(.35*charge+wave,-.78*charge,.23*squeeze)
  snow.scale.setScalar(.057+.011*charge-.002*squeeze)
 }
 function update(dt,t){
  for(const b of flying){
   if(!b.mesh.visible)continue
   b.age+=dt
   if(b.age>4){b.mesh.visible=false;continue}
   end.copy(b.mesh.position).addScaledVector(b.velocity,dt)
   end.y-=4.905*dt*dt;b.velocity.y-=9.81*dt
   b.mesh.rotateX(7*dt);b.mesh.rotateZ(-4*dt)
   travel(b,end)
   b.trail+=dt
   if(b.mesh.visible&&b.trail>.024){spray.shed(b.mesh.position,b.velocity);b.trail=0}
  }
  if(phase!=='idle'){
   age+=dt
   if(phase==='packing'){
    charge=smooth(age/.9)
    if(released&&age>=.31){phase='windup';age=0}
   }
   pose(t)
   if(phase==='windup'&&age>=.17){toss();phase='follow';age=0}
   else if(phase==='follow'&&age>=.34)cancel()
  }
  spray.update(dt)
 }
 return {begin,release,cancel,update,step:spray.step,clear:spray.clear,get holding(){return phase!=='idle'}}
}
