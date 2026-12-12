import * as T from '../vendor/three.module.min.js'

// Local axes along the frontage, upward, and toward the sidewalk. Each block
// of lots is packed into indexed geometry as it is built, retaining its UVs,
// baked edge shading and individual paint colors in a handful of draw calls.
export function buildStreet(ctx) {
  let seed = 18713
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  const { PI, sin, cos, atan2, hypot } = Math
  const C = c => new T.Color(c)
  const v = (...xyz) => new T.Vector3(...xyz)
  const tint = (c, amount) => C(c).multiplyScalar(amount)
  const snow = 0xeef5ff, bone = 0xf2e8ca, shadow = 0x302930, coal=0x252734, iron=0x35404a

  function texture(brick) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const pen = canvas.getContext('2d')
    pen.fillStyle='#a79384'
    pen.fillRect(0,0,1024,1024)
    const gray = (value,opacity=1)=> 'rgba('+value+','+value+','+value+','+opacity+')'
    if(brick){
      for(let y=0; y<32; ++y) for(let x=-1; x<11; ++x){
        const a = (x + (y%2)*.5) * 102.4, b = 32*y
        pen.fillStyle=gray(60)
        pen.fillRect(a+2,b+2,99,29)
        pen.fillStyle=gray(Math.floor(140+random()*111))
        pen.fillRect(a+2,b+3,98,26)
        pen.fillStyle=gray(255,.25)
        pen.fillRect(a+3,b+4,96,1)
      }
    } else {
      for(let y=0;y<1024;y+=64){
        const shade = pen.createLinearGradient(0,y,0,y+64)
        const c = 225 + Math.floor(18*random())
        for(const [p,t] of [[0,.42],[.04,.58],[.17,.89],[.48,.98],[.95,1],[.97,1.05],[1,.76]])
          shade.addColorStop(p,gray(Math.floor(c*t)))
        pen.fillStyle=shade
        pen.fillRect(0,y,1024,64)
        pen.fillStyle=gray(70,.45)
        pen.fillRect(random()*1024,y,1,64)
      }
    }
    for(let i=0;i<47000;++i){
      pen.fillStyle = random()>.56 ? gray(15,.053) : gray(255,.105)
      pen.fillRect(random()*1024,random()*1024,1+random()*(brick ? 6 : 26),1+random()*2)
    }
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=4
    return tex
  }
  const matte = map=>new T.MeshStandardMaterial({map, vertexColors:true, roughness:.91})
  const paint = matte(null), siding = matte(texture(false)), brick=matte(texture(true))
  const bright = new T.MeshBasicMaterial({vertexColors:true})
  const room = new T.MeshBasicMaterial({map:ctx.windowMap || null, vertexColors:true})
  const lightMap = (() => {
    const c = document.createElement('canvas')
    c.width=c.height=128
    const p=c.getContext('2d'), g=p.createRadialGradient(64,64,0,64,64,64)
    for(const [s,a] of [[0,1],[.16,.5],[.36,.23],[.68,.055],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')')
    p.fillStyle=g
    p.fillRect(0,0,128,128)
    return new T.CanvasTexture(c)
  })()
  const spill = new T.MeshBasicMaterial({map:lightMap, vertexColors:true, depthWrite:false, transparent:true, blending:T.AdditiveBlending})
  const bins=new Map()
  let frame=new T.Matrix4()
  function group(x,y,z,rx,ry,rz,draw){
    const prev=frame
    frame=frame.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z))
    draw()
    frame=prev
  }
  const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1,9,6)
  const clump = new T.IcosahedronGeometry(1,1), bulb=new T.IcosahedronGeometry(1,0)
  const plane = new T.PlaneGeometry(), tubes=new Map()
  const P = v(), N = v(), local=v(), transform=new T.Matrix4(), norm=new T.Matrix3()
  function stamp(geom,x,y,z,w,h,d,color,mat=paint,shade=null) {
    if (!bins.has(mat)) bins.set(mat,{p:[],n:[],c:[],uv:[],i:[]})
    const {p,n,c,uv,i}=bins.get(mat), offset=p.length/3
    const {position,normal,uv:coords}=geom.attributes
    transform.makeScale(w,h,d).setPosition(x,y,z).premultiply(frame)
    norm.getNormalMatrix(transform)
    const base=C(color)
    const repeat=mat===siding? 1/2.50 : mat===brick?1/2.78:0
    for(let j=0;j<position.count;j++){
      local.fromBufferAttribute(position,j)
      P.copy(local).applyMatrix4(transform)
      N.fromBufferAttribute(normal,j)
      if(repeat) uv.push(((Math.abs(N.x)>.8 ? local.z*d+z : local.x*w+x))*repeat, (local.y*h+y)*repeat)
      else uv.push(coords?.getX(j)??0,coords?.getY(j)??0)
      N.applyNormalMatrix(norm)
      const a=shade? shade(local, N, P) : 1
      p.push(P.x,P.y,P.z)
      n.push(N.x,N.y,N.z)
      c.push(base.r*a,base.g*a,base.b*a)
    }
    if(geom.index)for(const j of geom.index.array)i.push(j+offset)
    else for(let j=0;j<position.count;j++)i.push(j+offset)
  }
  function flush(name){
    for(const [mat,{p,n,c,uv,i}] of bins){
      const geom=new T.BufferGeometry()
      for(const [name,buffer,k] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])
        geom.setAttribute(name,new T.Float32BufferAttribute(buffer,k))
      geom.setIndex(i)
      const mesh=new T.Mesh(geom,mat)
      mesh.name=name
      mesh.castShadow=mesh.receiveShadow=!mat.isMeshBasicMaterial
      ctx.root.add(mesh)
    }
    bins.clear()
  }
  const box=(...args)=>stamp(cube,...args)
  function panel(x,y,z,w,h,color,mat=paint){stamp(plane,x,y,z,w,h,1,color,mat)}
  function tube(x,y,z,r,h,col,top=1,mat=paint,k=9){
    const key=k+':'+top
    if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(top,1,1,k))
    stamp(tubes.get(key),x,y,z,r,h,r,col,mat)
  }
  function bar(a,b,r,c,top=1,k=6) {
    const diff=v(...b).sub(v(...a)), mid=v(...b).lerp(v(...a),.5)
    const prev=frame
    frame=frame.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(
      new T.Quaternion().setFromUnitVectors(v(0,1,0),diff.clone().normalize())
    ).setPosition(mid))
    tube(0,0,0,r,diff.length(),c,top,paint,k)
    frame=prev
  }
  function glow(x,y,z,size,alpha=.45) {
    const p=v(x,y,z).applyMatrix4(frame)
    ctx.glow(p.x,p.y,p.z,0xffac52,size,alpha)
  }
  // Snow rounds over eaves and has a softly irregular lip where it has
  // thawed in the warm air rising along the front of each house.
  function cap(w,d,h){
    const edge=Math.min(.12,h*.62,w*.14,d*.14)
    const count=Math.ceil(w/.30), rows=Math.ceil(d/.45)
    const slab=new T.BoxGeometry(w,h,d,count,2,rows)
    const p=slab.attributes.position
    const phase=random()*7
    for(let i=0;i<p.count;++i){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const rim=(Math.abs(z)>d*.5-.01 || Math.abs(x)>w*.5-.01)
      const lump=.30*sin(x*4.6+phase+z)+.16*sin(z*11+x*2)+.08*cos(x*13+z*21)
      p.setXYZ(i,
        x-Math.sign(x)*(Math.abs(x)>w*.5-.01 && y>0 ? edge:0),
        y + (rim? (-.23+lump)*edge:lump*.6*edge),
        z-Math.sign(z)*(Math.abs(z)>d*.5-.01 && y>0 ? edge:0))
    }
    slab.computeVertexNormals()
    stamp(slab,0,0,0,1,1,1,snow,paint,q=>q.y<0?.57:q.y===0?.92:1)
  }
  function icicles(x,y,z,n) {
    for(let k=0;k<n;k++) {
      const h=.055+random()**3*.31
      tube(x+k*.057,y-h*.5,z,.0035,h,0xb2c7de,5.2,paint,5)
    }
  }
  function garland(x,y,z,w,num) {
    let last
    const palette=[0xffdb96,0xffce74,0xffb05b,0xffe4a7]
    for(let j=0;j<=num;j++){
      const q=j/num, p=[x-w/2+q*w, y-.13*Math.abs(sin(q*PI*3)), z]
      if(last) bar(last,p,.009,coal,1,4)
      const r=.025+random()*.012
      stamp(bulb,p[0],p[1]-.032,z,r,r*1.45,r,tint(palette[j%4],3+3*random()),bright)
      if(j%5===1)glow(p[0],p[1]-.032,z+.03,.42,.32)
      last=p
    }
  }
  const triangle = new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3))
  triangle.computeVertexNormals()
  function gable(x,y,z,w,d,h,color,trim,material=siding,exposed=true){
    for(const sign of [1,-1]) {
      group(x,y,z+(sign===1?0:-d),0,sign===1?0:PI,0,()=>{
        stamp(triangle,0,0,0,w,h,1,color,material,p=>p.y>.1?.62:.94)
      })
      const a=atan2(h,w/2), len=hypot(h,w/2)+.62
      group(x+sign*(len/2-.105)*cos(a),y+h-(len/2-.105)*sin(a),z-d/2,0,0,-sign*a,()=>{
        box(0,.05,0,len,.17,d+.94,shadow)
        box(0,.025,d/2+.48,len,.21,.115,trim)
        box(0,-.064,d/2+.535,len,.051,.044,bone)
        group(0,.245,0,0,0,0,()=>cap(len+.07,d+1.18,.23))
        if(exposed)icicles(sign*(len/2-.54),-.05,d/2+.5,4)
      })
      if(exposed){
        const edge=x+sign*(w/2-.22)
        box(edge,y-.28,z+.19,.12,.54,.14,trim)
        box(edge,y-.06,z+.24,.16,.15,.53,trim)
        bar([edge,y-.46,z+.22],[edge,y-.1,z+.45],.05,trim)
      }
    }
  }
  function shed(x,y,z,w,d,rise,trim,lights=false) {
    const angle=atan2(rise,d), length=hypot(d,rise)
    group(x,y+rise/2,z-d/2,angle,0,0,()=>{
      box(0,0,0,w,.14,length,shadow)
      box(0,-.01,length/2,w,.18,.12,trim)
      box(0,-.065,length/2+.065,w,.035,.026,bone)
      for(const s of [1,-1])box(s*w*.5,0,0,.09,.16,length,trim)
      group(0,.17,0,0,0,0,()=>cap(w+.24,length+.23,.22))
    })
    if(lights)garland(x,y-.125,z+.06,w-.18,Math.round(w*5.2))
    if(d>1)icicles(x-w*.35,y-.1,z+.033,8)
  }

  function sash(x,y,z,w,h,trim,on,shutters=false) {
    group(x,y,z,0,0,0,()=>{
      box(0,0,.025,w+.29,h+.31,.053,shadow)
      box(0,.01,.062,w+.22,h+.22,.08,trim)
      const count = w>1.9 ? 3 : w>1.33 ? 2 : 1
      const energy = .94 + random()*1.28
      if(on){
        panel(0,0,.106,w,h,tint(random()>.55 ? 0xffcc8c:0xfff9e8,energy),room)
        panel(0,0,.161,w*1.6,h*1.7,tint(0xff992c,.20),spill)
        if(w>1.5) glow(0,0,.175,w*1.94,.2)
      } else {
        panel(0,0,.108,w,h,tint(0x354665,.45+random()*.64),bright)
        panel(0,h*.39,.11,w,h*.22,tint(0x62789b,.28),bright)
      }
      const frameColor=on ? 0xbe8657 : trim
      for(let k=0;k<count;k++){
        const cx=w*((k+.5)/count-.5), pane=w/count
        if(k>0)box(cx-pane/2,0,.14,.071,h,.055,trim)
        box(cx,0,.139,.023,h,.024,frameColor)
        if(w>1.9)box(cx,h*.279,.142,pane,.023,.025,frameColor)
        box(cx,.04,.135,pane,.052,.053,frameColor)
      }
      for(const s of [-1,1]){
        box((w/2+.014)*s,0,.125,.035,h+.05,.053,frameColor)
        box(0,(h/2+.015)*s,.125,w+.066,.035,.053,frameColor)
        if(shutters){
          const x=s*(w/2+.345)
          box(x,0,.062,.352,h+.22,.09,shutters)
          for(let j=0;j<12;j++)box(x,((j+.5)/12-.5)*h,.11,.302,.019,.03,tint(shutters,.62))
        }
      }
      box(0,h/2+.11,.097,w+.33,.081,.19,trim)
      box(0,-h/2-.125,.117,w+.35,.089,.271,trim)
      stamp(ball,0,-h/2-.065,.196,w*.55,.06,.11,snow)
      stamp(ball,0,h/2+.154,.116,w*.56,.058,.089,snow)
    })
  }
  function entry(x,z,col,trim) {
    const lampColor = 0xffcb77
    box(x,1.54,z+.07,1.42,2.32,.145,trim)
    box(x,1.54,z+.16,1.19,2.2,.064,shadow)
    box(x,1.54,z+.20,1.10,2.13,.07,col)
    panel(x,2.012,z+.24,.851,.80,tint(lampColor,1.84),bright)
    for(const j of [-1,0,1]) {
      box(x+j*.21,2.012,z+.25,.02,.82,.023,col)
      if(j!==0)box(x,2.012+j*.13,z+.25,.852,.023,.023,col)
    }
    for(const s of [-1,1]){
      box(x+s*.22,1.01,z+.246,.38,.75,.027,tint(col,.48))
      box(x+s*.22,1.01,z+.26,.315,.68,.046,col)
    }
    stamp(ball,x+.439,1.416,z+.28,.052,.052,.06,0xe8b05c)
    const lx=x-.9
    panel(lx,1.99,z+.037,2.27,2.94,tint(0xff8e30,.69),spill)
    box(lx,2.11,z+.14,.084,.08,.303,iron)
    tube(lx,2.03,z+.26,.099,.27,tint(lampColor,5),1.08,bright)
    tube(lx,2.205,z+.26,.156,.12,iron,.33)
    tube(lx,1.878,z+.26,.084,.048,iron,1.37)
    glow(lx,2.03,z+.4,1.80,.59)
  }
  function porch(x,z,w,doorX,trim,festoon=true) {
    const d=1.64
    box(x,.216,z+d/2,w,.422,d,0x59524c)
    box(x,.432,z+d/2,w+.05,.074,d+.069,0x978476)
    for(let j=0;j<2;j++){
      const y=.305-j*.105
      box(doorX,y-.091,z+d+j*.32+.145,1.72,.198,.33,0x73665c)
      box(doorX,y+.052,z+d+j*.32+.145,1.735,.085,.34,snow)
    }
    const L=x-w*.5+.19, R=x+w*.5-.19
    const posts=new Set([L,R])
    for(const side of [-1,1]) {
      const a=side===1 ? doorX+.92 : L, b=side===1 ? R : doorX-.92
      if(b-a<.38) continue
      posts.add(a); posts.add(b)
      for(const y of [.57,1.19]) box((a+b)*.5,y,z+d-.14,b-a,.086,.1,trim)
      box((a+b)*.5,1.27,z+d-.14,b-a,.097,.152,snow)
      const n=Math.ceil((b-a)/.185)
      for(let i=1;i<n;++i)box(a+(b-a)*i/n,.88,z+d-.14,.053,.62,.051,trim)
    }
    for(const a of posts){
      box(a,1.62,z+d-.14,.147,2.338,.147,trim)
      for(const y of [.571,2.5]){
        box(a,y,z+d-.14,.238,.235,.238,trim)
        box(a,y+.134,z+d-.14,.26,.045,.26,trim)
      }
      for(const s of [-1,1])if(a+s*.54>=L && a+s*.54<=R)
        bar([a,2.25,z+d-.14],[a+s*.49,2.68,z+d-.14],.048,trim)
    }
    box(x,2.654,z+d-.14,w,.19,.154,trim)
    shed(x,2.76,z+d+.245,w+.366,d+.38,.55,trim,festoon)
  }
  function chimney(x,y,z){
    box(x,y-1.93,z,.857,3.86,.728,0xb47a64,brick)
    box(x,y-.19,z,.921,.11,.78,0x926355)
    box(x,y,z,.963,.18,.84,0x6f5c53)
    stamp(ball,x,y+.09,z,.578,.154,.532,snow)
    for(const s of [-1,1]) {
      tube(x+.197*s,y+.208,z,.127,.413,0x875244,1.08)
      tube(x+.197*s,y+.411,z,.161,.066,0x6e493c)
      tube(x+.197*s,y+.448,z,.104,.01,shadow)
    }
  }
  const palettes=[
    [0x63817b,0xe5d8ba,0x773338],
    [0xd9b796,0xf9eed6,0x35454b],
    [0x924c43,0xe1cdb1,0x263f41],
    [0x6e859a,0xf3ead5,0x653931],
    [0xbfbdad,0xe8e5d3,0x365d55],
    [0x987973,0xebd2bc,0x36394a]
  ]
  function house(style,palette,festoon) {
    const [color,trim,doors]=palettes[palette]
    const wall=palette===2 ? brick:siding
    function shell(x,z,w,d,h) {
      box(x,h/2,z-d/2,w,h,d,color,wall,q=>q.y>0?.71:.82)
      box(x,.237,z-d/2,w+.072,.473,d+.07,0x766765,brick)
      for(const side of [-1,1]){
        const end=x+(w*.5-.046)*side
        box(end,h/2+.17,z,.163,h-.34,.145,trim)
        tube(end+side*.204,h/2,z,.06,h,iron)
        group(end+side*.048,0,z-d/2,0,side*PI/2,0,()=>{
          for(const shift of [-1,1]) {
            sash(shift*d*.241,1.714,0,1.13,1.26,trim,random()<.44)
            if(h>4.94)sash(shift*d*.241,4.342,0,1.05,1.34,trim,random()<.32)
          }
        })
      }
      box(x,h-.08,z,w,.166,.213,trim)
      if(h>4.9)box(x,3.007,z,w,.078,.162,trim)
    }
    function across(y,z,d,w,h){
      group(w/2,0,z-d*.5,0,PI*.5,0,()=>{
        gable(0,y,0,d,w,h,color,trim,wall)
        sash(0,y+.752,0,1.25,1.062,trim,random()<.62)
      })
    }
    if(style===0) {
      // Tall cross-gable with a projecting two-storey bay.
      shell(0,-.84,8.65,6.01,5.6)
      across(5.6,-.84,6.01,8.65,2.15)
      shell(-1.704,.313,4.64,3.02,5.41)
      gable(-1.704,5.41,.313,4.64,3.817,2.312,color,trim,wall)
      sash(-1.704,1.659,.313,2.833,1.602,trim,true)
      sash(-1.704,4.345,.313,2.142,1.483,trim,true,doors)
      sash(2.35,4.334,-.84,1.815,1.44,trim,random()<.55,doors)
      for(let i=0;i<8;i++)box(-1.704,6.062+i*.066,.351,.786,.047,.067,iron)
      for(const s of [-1,1])bar([-1.704+1.73*s,5.49,.376],[-1.704,7.14,.376],.063,trim)
      box(-1.704,6.164,.376,.102,1.524,.098,trim)
      shed(-1.704,2.891,.963,4.77,.756,.411,trim)
      entry(2.226,-.84,doors,trim)
      porch(2.394,-.84,3.482,2.226,trim,festoon)
      chimney(3.51,8.272,-3.18)
    } else if(style===1) {
      // A long slate roof with two inset bedrooms.
      shell(0,0,8.908,7.182,3.448)
      across(3.448,0,7.182,8.908,3.246)
      for(const s of [-1,1]){
        const x=2.537*s
        box(x,4.045,-1.566,2.411,2.014,2.665,color,siding)
        gable(x,5.052,-.234,2.411,2.464,1.018,color,trim,siding,false)
        sash(x,4.44,-.234,1.261,1.012,trim,s===1 || random()<.4)
        sash(x,1.687,0,1.824,1.56,trim,s===-1 || random()<.7,doors)
      }
      entry(0,0,doors,trim)
      porch(0,0,8.657,0,trim,festoon)
      chimney(-3.62,7.211,-3.3)
    } else {
      // Craftsman-style deep gable, high attic and side entry.
      shell(0,0,7.542,6.96,4.24)
      gable(0,4.24,0,7.542,6.96,2.86,color,trim,wall)
      box(0,3.361,.055,7.52,.127,.153,trim)
      for(const sign of [-1,1]){
        const x=sign*1.042
        sash(x,4.587,0,1.32,1.489,trim,sign===-1 || random()>.44)
        box(sign*2.574,4.357,.112,.14,.754,.132,trim)
        bar([sign*2.59,4.011,.114],[sign*1.91,4.735,.114],.058,trim)
      }
      box(0,5.721,.085,2.9,.103,.154,trim)
      for(let j=-2;j<=2;j++)box(j*.41,6.302-.16*Math.abs(j),.082,.115,1.143-.32*Math.abs(j),.136,trim)
      sash(-1.145,1.698,0,2.783,1.534,trim,true)
      entry(2.017,0,doors,trim)
      porch(0,0,7.438,2.017,trim,festoon)
      chimney(-2.963,6.158,-1.906)
    }
  }
  function hedge(x,y,z,w,d,h) {
    const n=Math.ceil(w/.33)
    for(let j=0;j<n;j++){
      const a=x+w*((j+.5)/n-.5), b=y+h*(.39+random()*.18)
      const depth=z+d*(random()-.5)*.19
      const radius=(.413+random()*.14)*d
      const shade=tint(0x365242,.48+random()*.87)
      stamp(clump,a,b,depth,.51,b-y+.14,radius,shade)
      stamp(clump,a-.035,b+(b-y)*.63,depth,.53,.236+.17*random(),radius*1.09,snow,paint,q=>.73+.31*q.y)
    }
  }
  function pillar(x,y,z) {
    box(x,y+.471,z,.392,.94,.39,0xa66e58,brick)
    box(x,y+.973,z,.486,.103,.489,0x9e9185)
    stamp(ball,x,y+1.04,z,.331,.111,.317,snow)
  }
  function mailbox(x,z,index) {
    const color=index%2 ? 0x862f24 : 0x2f413e
    box(x,.64,z,.139,1.16,.131,0x665243)
    box(x,1.004,z,.14,.106,.78,0x786049)
    bar([x,.63,z],[x,.977,z+.335],.058,0x665243)
    box(x,1.162,z+.141,.296,.203,.515,color)
    group(x,1.26,z+.141,PI/2,0,0,()=>tube(0,0,0,.149,.52,color,1,paint,14))
    box(x,1.258,z+.406,.096,.031,.056,iron)
    box(x,1.241,z+.433,.101,.04,.02,0xe5be81)
    box(x+.168,1.376,z+.151,.02,.319,.031,0xb53c25)
    box(x+.164,1.501,z+.204,.023,.091,.131,0xd5452f)
    stamp(ball,x,1.389,z+.104,.182,.128,.335,snow)
  }
  function boundary(type,x,z,w,col) {
    const y=.094
    if(type===0){
      // Snow-capped hedgerow, old brick gate posts.
      box(x,y+.255,z,w,.506,.394,0xac7661,brick)
      box(x,y+.502,z,w,.085,.477,0xbda491)
      box(x,y+.589,z,w,.109,.48,snow)
      for(let sign of [-1,1])pillar(x+sign*(w/2-.151),y,z)
      hedge(x,y,z-.5,w*.94,.93,.982)
    } else if(type===1){
      const n=Math.floor(w/.228)
      for(let j=0;j<n;j++){
        const q=x+w*((j+.5)/n-.5),h=.69+.13*cos(2*PI*j/n)+random()*.026
        box(q,y+h*.5,z,.15,h,.061,col)
        stamp(bulb,q,y+h,z,.136,.081,.093,snow)
      }
      for(const alt of [-1,1]){
        const a=x+alt*(w/2-.073)
        box(a,y+.427,z,.149,.852,.147,col)
        box(a,y+.867,z,.184,.047,.187,col)
        stamp(ball,a,y+.92,z,.136,.074,.129,snow)
        box(x,y+.35+alt*.191,z-.06,w,.083,.068,col)
      }
    } else {
      for(const alt of [-1,1]){
        const a=x+alt*(w/2-.154)
        pillar(a,y,z)
        box(x,y+.487+alt*.278,z,w,.041,.043,iron)
      }
      const n=Math.floor((w-.36)/.174)
      for(let j=1;j<n;j++){
        const q=x+(w-.36)*(j/n-.5)
        box(q,.535,z,.027,.883,.027,0x242e36)
        stamp(bulb,q,.973,z,.053,.08,.053,iron)
      }
      box(x,y+.789,z,w-.52,.034,.063,0xcdddea)
    }
  }
  function lot(side,index,style,palette,lights,setback,fence){
    const z=index*12, gx=side*setback
    group(gx,0,z,0,-side*PI/2,0,()=>{
      house(style,palette,lights)
      const gate=style===0 ? 2.23 : style===1 ? 0 : 2.01
      const street=setback-6.211
      const rail=fence===1 ? tint(palettes[palette][1],.66):0x736259
      for(const sign of [-1,1]){
        const end=5.551*sign, start=gate+sign*1.028
        const x=(end+start)*.5,w=Math.abs(end-start)
        boundary(fence,x,street,w,rail)
        if(fence!==0&&w>2.5)
          hedge(x+.2*sign,.13,street-1.06,w-.974,1.06,.67+random()*.5)
      }
      if(fence!==2 || lights)mailbox(gate-1.314,street+.303,palette)
      if(fence===2)hedge(-3.513,.146,1.137,1.452,1.15,1.141)
    })
    ctx.block(6.211*side,z,.46,11.67)
    ctx.block(gx+side*2.206,z,8.9,10.21)
    if(fence!==2 || lights){
      const gate=style===0 ? 2.23 : style===1 ? 0 : 2.01
      ctx.block(5.89*side,z+side*(gate-1.314),.45,.33)
    }
    flush('House and garden · '+(side===1?'east ':'west ')+index)
  }
  // The low rooflines separate taller houses, keeping a scalloped skyline.
  lot( 1,-3,1,2,false,10.81,1)
  lot( 1,-2,2,1,false, 9.91,2)
  lot( 1,-1,0,3,true,  9.63,0)
  lot( 1, 1,1,0,false,10.52,2)
  lot( 1, 2,2,4,true,  9.63,0)
  lot( 1, 3,0,5,false,10.94,1)
  lot(-1,-3,0,0,false,10.27,1)
  lot(-1,-2,1,4,true, 10.57,0)
  lot(-1,-1,2,5,false, 9.42,2)
  lot(-1, 0,1,2,true, 10.08,1)
  lot(-1, 1,0,1,false, 9.63,0)
  lot(-1, 2,1,3,true, 10.68,2)
  lot(-1, 3,2,2,false, 9.71,1)

  function curvedTube(curve,r,c,n=12){
    const geom=new T.TubeGeometry(curve,n,r,6,false)
    stamp(geom,0,0,0,1,1,1,c)
  }
  function streetLight(x,y,z){
    const side=Math.sign(x),X=x+side*1.1
    ctx.block(X,z,.322,.322)
    group(X,0,z,0,side<0?0:PI,0,()=>{
      const enamel=0x3a464a,metal=0x677074
      tube(0,y*.5,0,.092,y,enamel,.65,paint,14)
      tube(0,.402,0,.171,.683,enamel,.766)
      tube(0,.166,0,.207,.127,enamel,.89)
      tube(0,.774,0,.14,.182,enamel,.605)
      for(const [h,w] of [[.256,.18],[.685,.157],[.89,.12],[y-.43,.105],[y-.057,.101],[y+.102,.131]]) {
        tube(0,h,0,w,.065,enamel,1,paint,12)
      }
      box(0,.61,.15,.153,.223,.053,metal)
      tube(0,y+.009,0,.089,.29,metal)
      stamp(ball,0,y+.179,0,.121,.084,.121,snow)
      curvedTube(new T.CubicBezierCurve3(v(0,y-.073,0),v(.58,y+.49,0),v(1.1,y+.53,0),v(1.1,y+.139,0)),.044,enamel)
      curvedTube(new T.QuadraticBezierCurve3(v(0,y-.459,0),v(.038,y+.029,0),v(.624,y+.247,0)),.024,enamel)
      tube(1.1,y+.125,0,.116,.194,enamel,1,paint,12)
      tube(1.1,y+.103,0,.331,.155,enamel,.309,paint,18)
      tube(1.1,y+.021,0,.346,.039,metal,1,paint,18)
      stamp(ball,1.1,y+.115,0,.323,.097,.312,snow)
      stamp(ball,1.1,y-.01,0,.242,.133,.238,tint(0xffd8a0,8.9),bright)
      tube(1.1,y,0,.273,.021,tint(0xffb263,4.7),1,bright,18)
    })
  }
  for(const [x,y,z] of ctx.lamps)streetLight(x,y,z)
  flush('Gooseneck lamps')

  function line(from,to,drop,diameter=.013) {
    const a=v(...from),b=v(...to)
    const mid=a.clone().lerp(b,.5)
    mid.y-=drop*2
    curvedTube(new T.QuadraticBezierCurve3(a,mid,b),diameter,0x21242d,19)
  }
  const poleX=-4.92
  const spans=[-48,-27,-10,5.5,24,43]
  // Primary wires on the top crossarm with heavier, lower service cables.
  const runs=[[-1.24,8.777,.82,.016],[0,9.309,.775,.015],[1.24,8.777,.875,.016],
    [-.24,7.271,1.117,.026],[.21,6.879,1.227,.021],[-.13,6.541,1.289,.016]]
  function utilityPole(z,index){
    ctx.block(poleX,z,.317,.317)
    group(poleX,0,z,0,0,0,()=>{
      const wood=0x604736,cinch=0x424149
      tube(0,4.61,0,.169,9.22,wood,.636,paint,12)
      for(const h of [1.812,2.848,5.944,6.54,6.887,7.29,8.447,9.08])
        tube(0,h,0,.19-h*.0078,.088,cinch)
      for(const s of [-1,1]){
        box(0,8.445,s*.157,2.982,.158,.112,wood)
        box(0,8.552,s*.157,2.972,.06,.119,snow)
        bar([0,7.738,s*.114],[.91*s,8.433,s*.149],.024,cinch)
        box(.157*s,6.54,0,.373,.077,.117,cinch)
        box(.157*s,7.289,0,.343,.077,.117,cinch)
      }
      for(const [x,y] of runs){
        tube(x,y-.078,0,.026,.289,cinch)
        for(let j=0;j<3;j++)tube(x,y-.134+j*.061,0,.079,.047,0x375053,.652)
        tube(x,y+.036,0,.047,.046,0x626763)
      }
      if(index%2===1){
        const x=-.405
        box(-.182,7.179,0,.57,.119,.154,cinch)
        tube(x,7.181,0,.226,.772,0x657377,1,paint,16)
        for(const y of [6.812,7.547])tube(x,y,0,.25,.065,cinch)
        stamp(ball,x,7.584,0,.274,.075,.267,snow)
        for(const s of [-1,1]){
          tube(x+s*.104,7.686,0,.054,.19,0x2c3532)
          curvedTube(new T.CubicBezierCurve3(v(x+s*.104,7.7,0),v(x+s*.7,7.38,0),v(s*.5,8.05,.24),v(0,8.158,.154)),.013,coal)
        }
      }
      for(let j=0;j<6;j++)box(.115*(j%2===1?1:-1),3.6+j*.417,0,.32,.026,.039,iron)
    })
    const next=spans[index+1]
    if(next)for(const [x,h,drop,r] of runs)
      line([poleX+x,h,z],[poleX+x,h,next],drop,r)
    if(index>0 && index<spans.length-1){
      const cross= index===3 ? -11.96 : Math.round(z/12)*12
      line([poleX,7.25,z],[10.23,4.19,cross],.867,.016)
      line([poleX,6.889,z],[-11.338,4.488,Math.round(z/12)*12],.723,.016)
      if(index===3)line([poleX,6.543,z],[10.827,4.01,12],.546,.016)
    }
  }
  spans.forEach(utilityPole)
  flush('Power lines')
}
