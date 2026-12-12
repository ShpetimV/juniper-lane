import * as T from '../vendor/three.module.min.js'
import {paint, random, clamp, batch} from './core.js'
import {groundY} from './snow.js'
const V=(...a)=>new T.Vector3(...a),{PI,cos,sin,max}=Math
const rng=random(92065),range=(a,b)=>a+(b-a)*rng()
export function sky(scene,maps){
 const dome=new T.Mesh(new T.SphereGeometry(112,42,26),new T.ShaderMaterial({
  uniforms:{sky:{value:maps.sky}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);}`,
  fragmentShader:`uniform sampler2D sky;varying vec3 d;
  void main(){
   vec3 r=normalize(d);
   float u=atan(r.z,r.x)*.31830989+.18;
   vec2 uv=vec2(abs(fract(u)*2.-1.),min(1.,.065+1.43*asin(clamp(r.y,-1.,1.))));
   vec3 c=texture2D(sky,uv).rgb*vec3(.69,.83,.98);
   c=mix(c,vec3(.016,.037,.113),smoothstep(.43,.93,r.y));
   c=mix(vec3(.222,.316,.55),c,smoothstep(-.015,.16,r.y));
   vec3 center=normalize(vec3(.081,.411,-1.));
   float a=distance(center,r);
   float disc=1.-smoothstep(.0203,.0216,a);
   float cut=1.-smoothstep(.0204,.0217,distance(normalize(center+vec3(-.008,.006,0.)),r));
   c+=vec3(1.,.9,.74)*(disc*(2.1-2.04*cut)+.14*exp(-a*29.));
   gl_FragColor=vec4(c,1.);
  }`}))
 dome.frustumCulled=false;dome.renderOrder=-500;scene.add(dome)
 scene.fog=new T.FogExp2(0x647eb0,.0285)
 scene.background=new T.Color(0x8da6d3)
 // An environment map for rough brass, glass and enamel, with lamp-shaped highlights.
 const env=paint(512,256,c=>{
  const g=c.createLinearGradient(0,0,0,256)
  for(const [p,a] of [[0,'#374e83'],[.4,'#99b5ea'],[.5,'#63749a'],[.57,'#29314b'],[1,'#8797bd']])g.addColorStop(p,a)
  c.fillStyle=g;c.fillRect(0,0,512,256)
  for(let i=0;i<32;i++){
   c.fillStyle=i%3?'#ffcc91':'#fff8e5'
   c.fillRect(512*rng(),range(89,129),range(2,22),range(7,39))
  }
 })
 env.mapping=T.EquirectangularReflectionMapping
 scene.environment=env;scene.environmentIntensity=.24
}
function trees(ctx,maps){
 const {root,block,glow}=ctx
 const bark=new T.MeshStandardMaterial({roughness:.96,vertexColors:true})
 // Tapered, irregular limbs have their own wind-bent coordinate frames.
 // Vary the upward snow stripe by slope, width and orientation.
 function bare(x,z,h,spread,seedColor){
  let pos=[],norm=[],col=[],indices=[]
  const brown=new T.Color(seedColor||0x423438),snow=new T.Color(0xe8f1fa)
  const unitY=V(0,1,0)
  function segment(a,b,r,R,k){
   let dir=b.clone().sub(a).normalize(),u=V().crossVectors(dir,V(0,0,1)).normalize(),v=V().crossVectors(dir,u)
   let off=pos.length/3,num=k>=4?8:k>1?5:3
   const stripe=range(.38,.64)
   for(let j=0;j<num;j++){
    let rad=j*2*PI/num
    let perp=u.clone().multiplyScalar(cos(rad)).addScaledVector(v,sin(rad))
    let depth=clamp((perp.y-stripe)*6+.38)
    const width=r*(1+.2*depth),width2=R*(1+.28*depth)
    const color=brown.clone().multiplyScalar(range(.56,1.55)).lerp(snow,depth*.96)
    pos.push(...a.clone().addScaledVector(dir,-r*.18).addScaledVector(perp,width).toArray(),...b.clone().addScaledVector(dir,R*.09).addScaledVector(perp,width2).toArray())
    norm.push(...perp.toArray(),...perp.toArray());col.push(...color.toArray(),...color.toArray())
    let i=off+j*2,next=off+(j+1)%num*2
    indices.push(i,next,i+1,next,next+1,i+1)
    if(j>0&&j<num-1&&r>.012)indices.push(off,next,i,off+1,i+1,next+1)
   }
  }
  function twig(a,dir,len,r,k){
   let at=a,run=dir.clone()
   let steps=k>=4?5:3
   for(let j=0;j<steps;j++){
    run.add(V(range(-.23,.23),range(-.17,.31),range(-.23,.23))).normalize()
    let to=at.clone().addScaledVector(run,len/steps)
    segment(at,to,r*(1-.54*j/steps),max(.001,r*(1-.55*(1+j)/steps)),k)
    at=to
    if(k>0 && j>=steps-2){
     let b=run.clone().add(V(range(-1.2,1.2),range(-.45,.68),range(-1.2,1.2))).normalize()
     twig(at,b,len*range(.49,.78),r*.54,k-1)
    }
   }
   if(k>0&&rng()>.18)twig(at,run,len*.59,r*.64,k-1)
  }
  const origin=V(0,.03,0)
  let at=origin
  const lean=range(-.06,.06),rot=rng()*PI*2
  for(let i=0;i<13;i++){
   let to=at.clone().add(V(lean*h/12+range(-.063,.063),h/14,range(-.11,.11)))
   let r=h*.021*(1-i/14)
   segment(at,to,r*(i===0?1.44:1.08),r*.93,6)
   if(i>1){
    let angle=i*2.399+rot
    const len=h*range(.227,.36)*spread*(1.09-i/20)
    twig(to,V(cos(angle),range(.28,1.08),sin(angle)).normalize(),len,r*.66,i<10?4:3)
   }
   at=to
  }
  const g=new T.BufferGeometry()
  for(let [name,arr] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
  g.setIndex(indices)
  const obj=new T.Mesh(g,bark)
  obj.position.set(x,0,z);obj.castShadow=obj.receiveShadow=true;root.add(obj);block(x,z,.4,.4)
 }
 for(let a of [[-5.22,10.3,9.7,1.07],[-5,-1,10.4,1.04],[-5.25,-17,8.4,1.02],[-5.12,30,9.2,.94],[5.16,16.2,9.8,1.03],[5.31,-5.24,8.2,1.13],[5.24,-15.3,9.6,1.08],[5.39,26.1,8.1,.86],[-5.21,-36,9.5,1],[5.2,-32,9.8,1]])bare(...a)
 // Background trees come from two intersecting painted profiles, with parallax
 // from several rows of different scale, tint and setback.
 const silhouettes=new T.MeshBasicMaterial({map:maps.spruce,alphaTest:.58,side:T.DoubleSide,vertexColors:false})
 const profile=new T.PlaneGeometry(1,1)
 let transforms=[],tints=[]
 const dummy=new T.Object3D()
 function fir(x,z,h,w,shade=1){
  const a=range(.12,1.66)
  for(let i=0;i<2;i++){
   dummy.position.set(x,h*.489-.12,z)
   dummy.scale.set(w,h,1);dummy.rotation.set(0,a+i*1.571,range(-.037,.037));dummy.updateMatrix()
   transforms.push(dummy.matrix.clone());tints.push(new T.Color(0x839ed6).multiplyScalar(shade*range(.54,.97)))
  }
 }
 for(let side of [-1,1]){
  for(let i=0;i<64;i++)fir(side*range(22,38),range(-58,58),range(9,21),range(5,11),.63)
  for(let i=0;i<28;i++)fir(range(-26,26),side*range(42,61),range(8,18),range(5,10),.6)
  for(let i=-3;i<=2;i++){const x=side*range(10,15),z=i*12+range(5.3,6.45),h=range(7,13),w=range(4,6); if(side>0&&(i===0||i===-1))fir(19,z,h,w);else fir(x,z,h,w)}
 }
 const backdrop=random(622)
 for(let s of [-1,1])for(let i=0;i<45;i++){
  const x=(backdrop()-.5)*45,z=s*(56+backdrop()*24),h=9+backdrop()*15
  dummy.position.set(x,.43*h,z);dummy.scale.set(4+backdrop()*11,h,1);dummy.rotation.set(0,backdrop()-.5,backdrop()*.11-.055)
  dummy.updateMatrix();transforms.push(dummy.matrix.clone());tints.push(new T.Color(0x667ba8))
 }
 const forest=new T.InstancedMesh(profile,silhouettes,transforms.length)
 transforms.forEach((t,i)=>{forest.setMatrixAt(i,t);forest.setColorAt(i,tints[i])});root.add(forest)
 const needles=new T.MeshLambertMaterial({map:maps.bough,alphaTest:.52,side:T.DoubleSide})
 const trunkMaterial=new T.MeshStandardMaterial({color:0x48322d})
 // Each foreground fir is assembled from radiating, individually pitched boughs.
 function spruce(x,z,h,r,lit=false){
  const trunk=new T.Mesh(new T.CylinderGeometry(.022,h*.023,h,9),trunkMaterial)
  trunk.position.set(x,h*.5,z);root.add(trunk);trunk.castShadow=true
  const levels=13,num=8,tree=new T.InstancedMesh(profile,needles,num*levels*2)
  let id=0
  for(let j=0;j<levels;j++){
   const t=j/(levels-1),y=h*(.157+.832*t)
   for(let i=0;i<num;i++){
    let a=i*PI*2/num+j*2.51+range(-.18,.18),w=range(.88,1.26)*r*(1.-t*.88)
    let b=y+range(-.057,.057)*w
    for(let k=0;k<2;k++){
     dummy.scale.set(w,w*range(.38,.54),1)
     dummy.rotation.set(k===0?range(-.25,.25):range(.92,1.55),a,range(-.13,.16)+.49*t*t,'YZX')
     dummy.position.set(x,b,z).add(V(w*.456,0,0).applyQuaternion(dummy.quaternion))
     dummy.updateMatrix()
     tree.setColorAt(id,new T.Color().setScalar(range(.63,1.14)))
     tree.setMatrixAt(id++,dummy.matrix)
    }
    if(lit&&j%2===0&&rng()>.16){
     let p=V(x+cos(a)*w*.88,b-.091*w,z-sin(a)*w*.88)
     glow(...p.toArray(),0xffae58,.58,.60)
     const dot=new T.Mesh(bulbGeo,bulbMat);dot.position.copy(p);bulbs.add(dot)
    }
   }
  }
  tree.castShadow=tree.receiveShadow=true;root.add(tree)
  block(x,z,r*.9,r*.9)
 }
 const bulbs=new T.Group(),bulbGeo=new T.SphereGeometry(.022,6,5),bulbMat=new T.MeshBasicMaterial({color:new T.Color(0xffd578).multiplyScalar(6.4)})
 for(let a of [[6.82,-3.64,4.72,1.48,true],[7.37,-4.96,2.87,.99],[-7.62,4.22,6.3,1.94],[-7.45,6.12,4.85,1.37],[-7.29,-8.26,5.75,1.72],[7.22,7.88,5.36,1.54],[-7.85,-19.1,7.2,2.1],[7.81,-19.67,6.7,1.86],[7.3,20.05,6.94,1.78],[-7.84,17,6,1.87]])spruce(...a)
 root.add(batch(bulbs))
}
export function garden(ctx,maps){
 const {root,block,glow}=ctx
 trees(ctx,maps)
 const staticGroup=new T.Group(),lid=new T.Group(),flag=new T.Group()
 const colors={}
 function box(x,y,z,w,h,d,col,parent=staticGroup){
  const m=colors[col]??=new T.MeshStandardMaterial({color:col,roughness:.71})
  let o=new T.Mesh(new T.BoxGeometry(w,h,d),m)
  o.position.set(x,y,z);parent.add(o);return o
 }
 const trim=0x354744,snow=0xecf5ff,red=0xa02b25
 const cushion=new T.SphereGeometry(1,14,9),powder=new T.MeshStandardMaterial({color:snow,roughness:.98})
 function mound(x,y,z,w,h,d){
  const o=new T.Mesh(cushion,powder);o.position.set(x,y,z);o.scale.set(w,h,d);staticGroup.add(o)
  return o
 }
 for(const [a,b] of [[-5.56,1.03],[3.58,5.51]]){
  const n=Math.round((b-a)/.218)
  for(let y of [.47,.88])box(6.18,y,(a+b)*.5,.09,.132,b-a,trim)
  for(let j=0;j<=n;j++){
   const z=a+(b-a)*j/n,y=1.13+range(-.011,.011)-.13*sin(PI*j/n)
   box(6.14,y*.5,z,.083,y,.148,trim)
   box(6.14,y-.012,z,.086,.108,.108,trim).rotation.x=.785
   mound(6.14,y+.048,z,.087,.063,.117).rotation.x=range(-.25,.22)
  }
  for(let z of [a,b]){
   box(6.13,.66,z,.19,1.31,.19,trim)
   box(6.13,1.297,z,.249,.095,.249,trim)
   mound(6.13,1.352,z,.18,.095,.18)
  }
  block(6.15,(a+b)/2,.3,b-a+.19)
 }
 // The roadside post has a hinged face, a moving flag and a little letter.
 let x=5.52,z=3.77
 box(x,.55,z,.146,1.23,.146,0x664a39)
 box(x,1.105,z,.61,.056,.327,trim)
 box(x,1.205,z,.57,.19,.31,red)
 const roof=new T.Mesh(new T.CylinderGeometry(.155,.155,.575,22,1,false,0,PI),colors[red])
 roof.rotation.z=Math.PI/2;roof.position.set(x,1.292,z);staticGroup.add(roof)
 const cap=new T.Mesh(new T.SphereGeometry(1,18,12),colors[snow])
 cap.scale.set(.348,.081,.189);cap.position.set(x,1.43,z);staticGroup.add(cap)
 box(x-.285,1.235,z,.02,.207,.285,0x241c24)
 box(x-.219,1.162,z,.209,.024,.213,0xf5e5c2)
 lid.position.set(x-.308,1.114,z)
 box(0,.116,0,.021,.233,.303,red,lid);box(-.022,.207,0,.034,.037,.09,trim,lid)
 flag.position.set(x+.024,1.226,z+.172)
 box(0,.137,0,.024,.295,.018,red,flag);box(-.05,.268,0,.108,.067,.02,red,flag)
 block(x,z,.73,.41)
 // The path closes at a bank of ploughed snow and an old timber fence.
 const dark=0x493c3a
 for(let s of [-1,1]){
  const z=35.13*s
  for(let i=-3;i<=3;i++){
   const x=i*1.88
   box(x,.65,z,.175,1.31,.182,dark)
   mound(x,1.303,z,.13,.077,.128)
   for(let h of [.59,1.029]){
    box(x,h,z-s*.063,1.907,.143,.115,0x825640)
    mound(x,h+.089,z-s*.069,1.07,.064,.093)
   }
   
  }
  for(let i=0;i<16;i++)mound(range(-14,14),-.52,s*range(42,50),range(3.3,6),range(1.1,2.0),range(3.4,6.1))
  for(let i=0;i<3;i++){
   let x=s*(i===0?-3.76:i===1?3.76:0)
   const lit=colors.beacon??=new T.MeshBasicMaterial({color:new T.Color(0xffbf67).multiplyScalar(4)})
   const g=new T.Mesh(new T.CylinderGeometry(.075,.069,.207,8),lit);g.position.set(x,1.475,z);staticGroup.add(g)
   box(x,1.336,z,.238,.084,.228,dark)
   box(x,1.598,z,.233,.067,.222,dark);mound(x,1.63,z,.164,.074,.153)
   for(let dx of [-.066,.066])for(let dz of [-.066,.066])box(x+dx,1.474,z+dz,.019,.23,.02,dark)
   glow(x,1.467,z,0xff9738,1.82,.68)
   glow(x,1.49,z,0xffad52,.546,.9)
  }
 }
 // Sparse dogwood and rosehips poke through the drifts.
 const stem=new T.CylinderGeometry(.002,.007,1,5),bark=colors[dark],hips=new T.MeshStandardMaterial({color:0xb42d22})
 for(let [a,b] of [[5.82,-.39],[5.73,-3.37],[5.92,4.6],[-5.43,9.6],[-4.87,10.7],[-5.7,-3.33],[5.45,-12],[-5.23,17],[-5.6,-14.5],[5.19,14.5]]){
  for(let i=0;i<17;i++){
   let x=a+range(-.22,.22),z=b+range(-.42,.42),p=V(x,groundY(x,z)-.089,z)
   let axis=V(range(-.51,.51),1,range(-.7,.7)).normalize(),len=range(.19,.57)
   for(let k=0;k<3;k++){
    const piece=new T.Mesh(stem,bark)
    piece.quaternion.setFromUnitVectors(V(0,1,0),axis);piece.scale.set(1.-k*.22,len/3,1.-k*.22)
    piece.position.copy(p).addScaledVector(axis,len/6);p.addScaledVector(axis,len/3)
    axis.add(V(range(-.23,.23),0,range(-.24,.24))).normalize();staticGroup.add(piece)
    if(k>0&&rng()>.49){
     const berry=new T.Mesh(cushion,hips);berry.scale.set(.019,.022,.019);berry.position.copy(p)
     staticGroup.add(berry);mound(p.x,p.y+.018,p.z,.019,.01,.016)
    }
   }
  }
 }
 root.add(batch(staticGroup),batch(lid),batch(flag))
 return {lid,flag}
}
