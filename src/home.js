import * as T from '../vendor/three.module.min.js';
import {emberBox} from './hearth.js';

// Number 17. Local front wall is z=0. All measurements in metres.
function painted(w,h,draw,repeat=false) {
  const cvs=document.createElement('canvas');
  cvs.width=w; cvs.height=h;
  draw(cvs.getContext('2d'),w,h);
  const map=new T.CanvasTexture(cvs);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  if(repeat) map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

function oak(rnd) {
  return painted(1024,256,(c,w,h)=>{
    c.fillStyle='#bb895c'; c.fillRect(0,0,w,h);
    for(let i=0;i<2500;i++){
      let y=rnd()*h,x=rnd()*w;
      c.strokeStyle=rnd()<.58?'rgba(64,22,16,.14)':'rgba(255,219,163,.18)';
      c.lineWidth=rnd()*1.7;
      c.beginPath();
      c.moveTo(x,y); c.quadraticCurveTo(x+185,y+5*Math.sin(y*.079),x+270*rnd()+25,y+3*Math.cos(y*.099));
      c.stroke();
    }
    for(let i=0;i<7;i++){
      let x=rnd()*w,y=rnd()*h;
      for(let j=0;j<8;j++){
        c.strokeStyle='rgba(76,25,8,.2)';
        c.beginPath(); c.ellipse(x,y,8+j*j,2+j*.9,0,0,6.29);c.stroke();
      }
    }
  },true);
}

// Frost is translucent at the sill and mullions, with little branching crystals.
function ice(rnd) {
  return painted(768,768,(c,w,h)=>{
    let img=c.createImageData(w,h),a=img.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let n=0;
      for(let f=1;f<=16;f*=2) n+=Math.sin((x*.046+y*.031)*f)*Math.cos((y*.048-x*.015)*f)/Math.sqrt(f);
      let d=Math.min(x,w-x,y*1.5,(h-y)*.7);
      let i=(y*w+x)*4;
      a[i]=205; a[i+1]=224; a[i+2]=239;
      a[i+3]=7+Math.pow(1-Math.min(1,d/Math.max(8,125+n*53)),2)*(155+rnd()*100)+rnd()*10;
    }
    c.putImageData(img,0,0);
    function fern(x,y,t,r,k){
      c.beginPath(); c.moveTo(x,y);c.lineTo(x+r*Math.cos(t),y+r*Math.sin(t)); c.stroke();
      if(k) for(let i=1;i<6;i++)for(let s of [-1,1])
        fern(x+r*i/6*Math.cos(t),y+r*i/6*Math.sin(t),t+s*.84,r*(6-i)/11,k-1);
    }
    c.strokeStyle='rgba(245,255,255,.38)';
    for(let i=0;i<560;i++){
      const e=i%4,j=rnd()*w;
      fern(e===0?0:e===2?w:j,e===1?0:e===3?h:j,e*Math.PI/2+rnd()*2-1,rnd()**3*128+8,2);
    }
    for(let i=0;i<2200;i++){
      const x=rnd()*w,y=rnd()*h;
      c.fillStyle='rgba(243,253,255,.23)'; c.fillRect(x,y,rnd()*2.5,rnd()*3.5);
    }
  });
}

function kilim(rnd) {
  return painted(1024,768,(c,w,h)=>{
    const cream='#dbb484',navy='#293d48',red='#9c4033',brick='#7a2c28';
    function diamond(x,y,r,col){
      c.fillStyle=col;c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r);
      c.lineTo(x+r,y);c.lineTo(x,y+r);c.fill();
    }
    let m=0;
    for(let [color,size] of [[navy,9],[cream,5],[red,12],[cream,6],[navy,48],[cream,6],[red,12],[brick,14]]){
      c.fillStyle=color;c.fillRect(m,m,w-2*m,h-2*m);m+=size;
    }
    for(let x=56;x<w;x+=48)for(let y=56;y<h;y+=48){
      if(x>80&&x<w-80&&y>80&&y<h-80)continue;
      diamond(x,y,18,cream); diamond(x,y,10,red);
    }
    for(let x=128;x<=896;x+=64)for(let y=128;y<=640;y+=64){
      diamond(x,y,14,red);diamond(x,y,6,cream);
    }
    for(let [x,y,r] of [[512,384,244],[254,272,115],[770,272,115],[254,496,115],[770,496,115]]){
      for(let [n,col] of [[1,cream],[.94,navy],[.81,red],[.66,brick],[.58,cream],[.42,navy],[.22,red],[.11,cream]])diamond(x,y,r*n,col);
      for(let dx of [-1,1])for(let dy of [-1,1])for(let i=1;i<=7;i++)diamond(x+dx*i*r/8,y+dy*(8-i)*r/8,r/18,cream);
    }
    for(let i=0;i<w;i+=3){
      c.fillStyle='rgba(255,231,202,.12)';c.fillRect(i,0,1,h);
      c.fillStyle='rgba(31,7,10,.18)';c.fillRect(0,i,w,1);
    }
    for(let i=0;i<100000;i++){
      c.fillStyle=rnd()<.5?'rgba(50,25,12,.14)':'rgba(255,230,196,.1)';
      c.fillRect(rnd()*w,rnd()*h,2,2);
    }
  });
}

// Fabric is painted in two scales. The colour carries the embroidery and dye
// while a tiled relief catches grazing light across the warp and weft.
function cloth(pattern){
  return painted(512,512,(c,w,h)=>{
    const row=(a,b,col)=>{
      c.fillStyle=col;c.fillRect(0,a,w,b);
    };
    function flake(x,y,r,col){
      c.save();c.translate(x,y);c.scale(r,r);
      c.fillStyle=col;
      for(let i=0;i<8;i++){
        c.rotate(Math.PI*.25);
        c.beginPath();c.moveTo(0,-.11);c.lineTo(.151,-.552);c.lineTo(0,-.974);c.lineTo(-.151,-.552);c.fill();
        c.beginPath();c.arc(0,-1.095,.046,0,6.29);c.fill();
      }
      c.restore();
    }
    if(pattern==='plaid'){
      row(0,h,'#436961');
      for(let j=0;j<2;j++){
        for(let i=0;i<512;i+=128){
          row(i,44,'rgba(10,40,52,.41)');
          row(i+17,8,'rgba(218,188,120,.68)');
          row(i+54,4,'rgba(219,200,169,.4)');
          row(i+75,23,'rgba(213,201,161,.5)');
          row(i+85,3,'#cc884b');
        }
        c.translate(w,0);c.rotate(Math.PI/2);
      }
    }else if(pattern==='pillow'){
      const cream='#f0d6ad',berry='#97382d',pine='#254545';
      row(0,h,cream);
      for(let j=0;j<2;j++){
        row(0,12,pine);row(22,4,berry);row(33,55,berry);
        row(95,6,pine);row(109,2,pine);
        for(let i=0;i<9;i++)flake(32+i*56,60,18,cream);
        for(let i of [100,412])flake(i,182,42,pine);
        for(let i of [62,450])flake(i,251,21,berry);
        c.translate(w,h);c.rotate(Math.PI);
      }
      flake(256,256,122,berry);flake(256,256,38,pine);
    }else if(pattern==='drape'){
      row(0,h,'#8d352e');
      for(let i=0;i<8;i++)for(let j=0;j<24;j++){
        flake(i*64+(j%2?16:48),11+j*21,6,'rgba(251,186,119,.35)');
      }
      for(let x of [17,25,31,473,485,493]){
        c.fillStyle='#c98c58';c.fillRect(x,0,x===473?7:3,h);
      }
    }else row(0,h,'#efede6');
    let state=817;
    const data=c.getImageData(0,0,w,h),a=data.data;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const nap=state/4294967296-.5;
      const twill=Math.cos((x+Math.abs(y%16-8))*Math.PI*.5)*.07;
      const n=.938+.183*nap+twill+.043*Math.sin(y*2.4);
      for(let k=i;k<i+3;k++)a[k]*=n;
    }
    c.putImageData(data,0,0);
  },true);
}

export function buildHome(ctx){
  const { root, block, glow, light }=ctx;
  let seed=4013;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grp=(parent,x=0,y=0,z=0)=>{
    let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  };
  const stat=grp(root), glass=grp(root), shades=grp(root);
  let dst=stat;
  const group=(x,y,z,angle,build)=>{
    let old=dst;dst=grp(old,x,y,z);dst.rotation.y=angle;build();dst=old;
  };
  const simple=new Map(), mats=new Map();
  const mat=(color,roughness=.8,metalness=0,props={})=>new T.MeshStandardMaterial({color,roughness,metalness,...props});
  const flat=(color,brightness=1,props={})=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(brightness),...props});
  function mesh(geo,m,x,y,z){
    if(typeof m==='number'){
      if(!mats.has(m)) mats.set(m,mat(m));
      m=mats.get(m);
    }
    const q=new T.Mesh(geo,m);dst.add(q);q.position.set(x,y,z);
    q.castShadow=!(m.transparent||m.isMeshBasicMaterial);
    q.receiveShadow=!m.isMeshBasicMaterial;
    return q;
  }
  function cached(key,make){if(!simple.has(key))simple.set(key,make());return simple.get(key)}
  const box=(x,y,z,w,h,d,m,round=0)=>{
    if(!round){
      let q=mesh(cached('box',()=>new T.BoxGeometry()),m,x,y,z);
      q.scale.set(w,h,d);return q;
    }
    let geo=cached([w,h,d,round].join(','),()=>{
      const r=Math.min(w*.49,h*.49,d*.49,round);
      let g=new T.BoxGeometry(1,1,1,3,3,3);
      let {position:p,normal:n}=g.attributes;
      const a=new T.Vector3(),b=new T.Vector3();
      for(let i=0;i<p.count;i++){
        a.fromBufferAttribute(p,i);
        b.set(Math.sign(a.x)*(w*.5-r),Math.sign(a.y)*(h*.5-r),Math.sign(a.z)*(d*.5-r));
        a.set(Math.abs(a.x)>.49?Math.sign(a.x):0,Math.abs(a.y)>.49?Math.sign(a.y):0,Math.abs(a.z)>.49?Math.sign(a.z):0).normalize();
        n.setXYZ(i,a.x,a.y,a.z); b.addScaledVector(a,r);p.setXYZ(i,b.x,b.y,b.z);
      }
      return g;
    });
    return mesh(geo,m,x,y,z);
  };
  function cyl(x,y,z,rt,rb,h,m,n=16){
    let q=mesh(cached('c'+[rt,rb,h,n].join(','),()=>new T.CylinderGeometry(rt,rb,h,n)),m,x,y,z);return q;
  }
  const ball=(x,y,z,a,b,d,m,detail=8)=>{
    let q=mesh(cached('s'+detail,()=>new T.SphereGeometry(1,detail,Math.ceil(detail*.625))),m,x,y,z);
    q.scale.set(a,b,d);return q;
  };
  const line=(a,b,r,m,r2=r,n=8)=>{
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const q=cyl(...a,r2,r,v.length(),m,n);q.position.addScaledVector(v,.5);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    return q;
  };
  const ring=(x,y,z,r,t,m,arc=Math.PI*2)=>mesh(new T.TorusGeometry(r,t,8,32,arc),m,x,y,z);
  const plane=(x,y,z,w,h,m)=>{
    let q=mesh(cached('plane',()=>new T.PlaneGeometry()),m,x,y,z);q.scale.set(w,h,1);return q;
  };

  const grain=oak(rnd);
  const weave=cloth();
  weave.repeat.set(3,3);
  const woven=(color,pattern)=>mat(color,.95,0,{map:pattern?cloth(pattern):weave,bumpMap:weave,bumpScale:.0013,side:T.DoubleSide});
  const linen=woven(0xffffff,'drape');
  function cord(points,r,m,closed=false){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed);
    mesh(new T.TubeGeometry(path,points.length*4,r,6,closed),m,0,0,0);
  }
  const timber=(color,roughness=.75)=>mat(color,roughness,0,{map:grain,bumpMap:grain,bumpScale:.003});
  const wood=timber(0xc7a08a), walnut=timber(0x896c67), maple=timber(0xffe5bf,.47);
  const pale=0xe9d9ba, cream=0xf9eccc, ink=0x22232a, trim=0x253b3e, sage=0x456865;
  const rose=0x8f2726, siding=[0x456568,0x456769,0x4b6d6a,0x426366];
  const blackIron=mat(0x232326,.42,.45), brass=mat(0xc88a4a,.32,.54), gold=mat(0xf2b656,.29,.6);
  const snow=mat(0xedf6ff,.96), enamel=mat(0x8b2327,.22,.16), ceramic=mat(0xebd9b7,.26,.04);
  const wick=flat(0xffd08d,5), warm=flat(0xffab49,2.8);
  const bulb=flat(0xffe6bb,6.5);
  const frost=flat(0xa9c3e4,1,{map:ice(rnd),side:T.DoubleSide,transparent:true,depthWrite:false});
  const shadow=flat(0x1a0b0e,1,{transparent:true,depthWrite:false,map:painted(128,128,c=>{
    let g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,255,255,.74)'); g.addColorStop(.55,'rgba(255,255,255,.43)'); g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  })});
  function ao(x,y,z,w,d){
    let parent=dst;dst=shades;
    plane(x,y,z,w,d,shadow).rotation.x=-Math.PI/2;dst=parent;
  }
  const paper=mat(0xffeace,.92,0,{map:painted(512,256,(c,w,h)=>{
    c.fillStyle='#e5ccb9';c.fillRect(0,0,w,h);
    c.fillStyle='#dcc1ac';
    for(let y=0;y<=256;y+=16)for(let x=y%32?0:16;x<=w;x+=32){
      for(let i=0;i<4;i++){
        c.beginPath();c.ellipse(x+3*Math.cos(i*1.57),y+3*Math.sin(i*1.57),2.7,1.1,i*1.57,0,6.283);c.fill();
      }
    }
  })});
  function garland(a,b,sag,count,scale=1){
    let prev=a;
    for(let i=1;i<=count;i++){
      let t=i/count,p=a.map((v,j)=>v+(b[j]-v)*t);
      p[1]-=sag*4*t*(1-t);
      line(prev,p,.009,trim,.009,5);prev=p;
      let [x,y,z]=p;
      cyl(x,y-.025,z,.019,.015,.057,blackIron,6);
      ball(x,y-.072,z,.028*scale,.043*scale,.028*scale,i%5?bulb:warm);
      if(i%3===1)glow(x,y-.07,z,0xffa53b,.42*scale,.36);
    }
  }
  function pineSprig(x,y,z,dx,dy,dz,size){
    const start=[x,y,z],tip=[x+dx,y+dy,z+dz];line(start,tip,size*.24,0x38433a,.003,5);
    for(let i=0;i<8;i++){
      let t=i/9,side=(i%2?1:-1)*(1-t*.5),j=tip.map((v,k)=>start[k]+(v-start[k])*t);
      line(j,[j[0]+dx*.27-dy*side*.28,j[1]+dy*.28+dx*side*.23,j[2]+dz*.26+rnd()*.045],size,[0x1f4037,0x305b47,0x417056][i%3],.001,5);
    }
  }
  function ornament(x,y,z,r) {
    ring(x,y,z,r,.054,0x1f4037);
    for(let i=0;i<35;i++){
      let a=i*.18,u=Math.cos(a),v=Math.sin(a),k=r+(rnd()-.5)*.12;
      pineSprig(x+u*k,y+v*k,z,-v*.14+u*.056,u*.14+v*.056,.03,.024);
      if(i%3===0)ball(x+u*k,y+v*k,z+.064,.027,.027,.027,i%2?rose:gold);
    }
    for(let s of [-1,1]){
      ball(x+s*.065,y+r,z+.09,.083,.055,.027,rose).rotation.z=s*.28;
      box(x+s*.05,y+r-.092,z+.087,.058,.18,.01,rose).rotation.z=s*.32;
    }
    ball(x,y+r,z+.105,.055,.045,.025,enamel);
  }


  // Shell. Both window holes and the doorway are physical openings.
  const wall=(a,b,lo,hi,outer=true)=>{
    if(hi<=lo||b<=a)return;
    const x=(a+b)/2,y=(lo+hi)/2,w=b-a;
    box(x,y,-.074,w,hi-lo,.15,paper);
    if(outer)for(let j=0;j<19;j++){
      let bottom=Math.max(lo,.018+j*.18),top=Math.min(hi,.198+j*.18);
      if(top>bottom)box(x,(bottom+top)/2,.01,w,top-bottom,.025,siding[Math.floor(rnd()*4)]).rotation.x=-.079;
    }
    if(lo<.92){
      const high=Math.min(.92,hi);
      box(x,(high+lo)*.5,-.157,w,high-lo,.023,sage);
      for(let i=.1;i<w;i+=.155) box(a+i,(high+lo)*.5,-.176,.014,high-lo,.016,trim);
      box(x,.929,-.177,w,.058,.071,wood,.011);
      box(x,.312,-.18,w,.18,.072,walnut);
      box(x,.414,-.18,w,.027,.081,wood,.006);
    }
    if(hi>3){
      box(x,3.06,-.18,w,.13,.095,wood);
      box(x,2.98,-.18,w,.034,.077,walnut);
    }
  };
  function sash(x,y,w,h,side=false){
    const bars=side?1:2;
    for(let sign of [-1,1]){
      let a=x+sign*(w*.5+.053);
      for(let k of [-.16,.055]){
        box(a,y,k,.164,h+.23,.091,cream,.009);
        box(x,y+sign*(h*.5+.045),k,w+.27,.156,.096,cream,.009);
      }
      box(a+sign*.087,y,.065,.027,h+.28,.118,trim);
      box(x,y+sign*(h*.5+.156),.056,w+.53,.073,.164,trim,.011);
      box(x+sign*(w*.5-.057),y,-.05,.098,h,.18,wood);
      box(x,y+sign*(h*.5-.057),-.05,w,.096,.18,wood);
    }
    for(let i=1;i<=bars;i++){
      let u=x+w*(i/(bars+1)-.5);
      box(u,y,-.064,.071,h-.08,.194,cream,.007);
      box(u,y,-.162,.033,h-.08,.023,wood);
    }
    box(x,y+h*.206,-.046,w,.056,.147,cream,.007);
    box(x,y-h/2,-.213,w+.42,.078,.22,maple,.012);
    box(x,y-h/2,.136,w+.43,.065,.245,wood,.014);
    box(x,y-h/2+.077,.136,w+.4,.12,.218,snow,.057);
    for(let k=0;k<26;k++){
      let u=rnd()-.5;
      ball(x+u*(w+.24),y-h/2+.096,.184,.09+rnd()*.11,.045+rnd()*.046,.09,snow);
    }
    // Frost panes go into a separate batch to preserve depth ordering.
    let old=dst;
    for(let i=0;i<=bars;i++){
      let u=x+((i+.5)/(bars+1)-.5)*w;
      if(side){ dst=glass; plane(4.43,y,-2.96-u,w/(bars+1),h,frost).rotation.y=Math.PI/2; }
      else {dst=glass;plane(u,y,-.077,w/(bars+1),h,frost);}
    }
    dst=old;
    // Heavy red curtains gathered at the lower third.
    line([x-w/2-.34,y+h/2+.145,-.288],[x+w/2+.34,y+h/2+.145,-.288],.018,brass);
    for(let s of [-1,1]){
      const u=x+s*(w/2+.345);
      ball(u,y+h/2+.145,-.288,.046,.046,.046,gold);
      let g=new T.PlaneGeometry(1,1,48,20),p=g.attributes.position;
      for(let j=0;j<p.count;j++){
        let a=p.getX(j)+.5,b=.5-p.getY(j);
        let width=.273+(b<.67?.28:.13)*Math.abs(Math.cos(b*2.45));
        p.setXYZ(j,x+s*(w/2+.28-a*width),y+h/2+.107-b*(h+.327)+.014*Math.cos(a*31),-.338-.041*Math.sin(a*35+b)-.075*Math.sin(b*4));
      }
      g.computeVertexNormals();mesh(g,linen,0,0,0);
      for(let j=0;j<=5;j++)ring(x+s*(w/2+.24-j*.094),y+h/2+.124,-.288,.038,.006,brass).rotation.y=Math.PI/2;
      const a=x+s*(w/2+.137),b=y-.308;
      for(const j of [-1,0,1]){
        const v=b+j*.013;
        cord([[a+s*.19,v+.066,-.308],[a+s*.144,v+.02,-.415],[a,v,-.43],[a-s*.132,v+.022,-.42],[a-s*.163,v+.053,-.339]],.008,j===0?gold:brass);
      }
      line([a-s*.078,b,-.438],[a-s*.044,b-.088,-.451],.006,brass);
      ball(a-s*.044,b-.09,-.451,.016,.019,.016,gold);
      cyl(a-s*.044,b-.147,-.451,.011,.024,.082,brass,10);
      cyl(a-s*.044,b-.127,-.451,.015,.016,.011,gold,10);
    }
  }
  wall(-4.5,-3.25,0,3.2);wall(-3.25,.25,0,1);wall(-3.25,.25,2.76,3.2);
  wall(.25,1.64,0,3.2);wall(1.64,2.86,2.51,3.2);wall(2.86,4.5,0,3.2);
  sash(-1.5,1.88,3.5,1.76);
  group(4.5,0,-2.96,Math.PI/2,()=>{
    wall(-2.9,-1.03,0,3.2);wall(-1.03,1.03,0,1.02);wall(-1.03,1.03,2.68,3.2);
    wall(1.03,3.58,0,3.2);sash(0,1.85,2.06,1.66,true);
  });
  group(-4.5,0,-3.3,-Math.PI/2,()=>wall(-3.23,3.23,0,3.2));
  group(0,0,-6.6,Math.PI,()=>wall(-4.5,4.5,0,3.2));
  for(let s of [-1,1]){
    box(4.477*s,1.629,.038,.16,3.24,.145,cream);
    box(4.51*s,1.629,-6.51,.11,3.24,.16,cream);
  }
  block(-1.43,-.08,6.14,.2);block(3.68,-.08,1.64,.2);block(0,-6.5,9,.2);
  block(-4.43,-3.3,.2,6.6);block(4.43,-3.3,.2,6.6);
  box(0,.049,-3.3,9,.28,6.6,walnut);
  box(0,3.186,-3.3,9,.17,6.57,pale);
  // Long planks run across the room. Keep the joints staggered.
  const floorboards=[0xf8d2ad,0xe2b58b,0xf0c297,0xdca782,0xebc999].map(c=>timber(c,.45));
  for(let i=0;i<33;i++){
    let z=-.1-.20*i,a=-4.5;
    while(a<4.5){
      let width=Math.min(4.5-a,(a===-4.5?.51:1.86)+rnd()*1.63);
      box(a+width/2,.202,z,width-.003,.036,.198,floorboards[Math.floor(rnd()*5)],.004);
      a+=width;
    }
  }
  for(let x of [-4.27,-2.4,0,2.4,4.27])box(x,3.058,-3.296,.162,.128,6.36,wood,.008);

  // Roof, oversized eaves with brackets and soft snow lips.
  const roof=(x,z,width,depth,edge,rise)=>{
    let pitch=Math.atan2(rise,width/2),len=Math.hypot(width/2,rise);
    for(let s of [-1,1]){
      const u=x+s*width*.25,a=-s*pitch,y=edge+rise/2;
      box(u,y,z,len+.03,.187,depth,walnut).rotation.z=a;
      box(u,y+.179,z,len+.07,.262,depth+.1,snow,.126).rotation.z=a;
      box(u,y,z+depth/2+.021,len+.103,.208,.082,cream,.015).rotation.z=a;
      box(u,y-.113,z+depth/2+.014,len+.073,.049,.085,trim,.009).rotation.z=a;
      for(let i=0;i<len*4;i++){
        let t=(i+rnd())/(len*4);
        let dx=x+s*width*.5*t;
        let dy=edge+rise*(1-t);
        ball(dx,dy+.178,z+depth/2+.008,.16+rnd()*.18,.122+rnd()*.037,.105,snow).rotation.z=a;
        if(rnd()<.47)cyl(dx,dy+.024-rnd()*.04,z+depth/2+.087,.027,.004,.11+rnd()*.23,frostIce,6);
      }
      for(let i=0;i<depth*5;i++){
        let v=z+depth*(rnd()-.5);
        ball(x+s*(width*.5-.018),edge+.174,v,.173,.133,rnd()*.29+.124,snow);
      }
    }
  };
  const frostIce=mat(0xbed8e3,.18,.11);
  roof(0,-3.257,10.16,7.87,3.04,3.36);
  for(let i=0;i<19;i++){
    let w=(6.4-(3.2+i*.165))*3.012;
    if(w>.1){
      box(0,3.282+i*.165,-3.31,w,.165,6.62,trim);
      box(0,3.282+i*.165,.024,w,.163,.081,siding[i%4]).rotation.x=-.07;
    }
  }
  box(0,3.226,.065,9.24,.145,.13,pale);
  for(let s of [-1,1]){
    box(4.391*s,3.41,.25,.17,.16,.9,walnut);
    line([4.391*s,2.91,.05],[4.391*s,3.39,.58],.081,wood);
    for(let i=0;i<3;i++){
      let x=(1.8+i*.81)*s;
      box(x,6.146-.661*Math.abs(x),.31,.134,.176,.693,walnut);
    }
  }
  const attic=flat(0xffc177,1.63,{map:painted(512,256,(c,w,h)=>{
    let gradient=c.createRadialGradient(292,128,8,243,154,286);
    gradient.addColorStop(0,'#fff5c3');gradient.addColorStop(.6,'#ffce8e');gradient.addColorStop(1,'#b47f5d');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let i=0;i<w;i++){
      c.fillStyle='rgba(87,57,62,'+(.082+.078*Math.cos(i*.174)+rnd()*.042)+')';c.fillRect(i,0,1,h);
    }
  })});
  box(0,4.515,.074,1.915,1.52,.13,cream);
  box(0,4.515,.13,1.731,1.35,.127,walnut);
  box(0,4.515,.185,1.633,1.262,.051,attic);
  for(let i=-1;i<=1;i++)box(i*.408,4.515,.238,i?.035:.088,1.295,.075,wood);
  box(0,4.684,.243,1.648,.045,.076,wood);
  box(0,3.77,.203,2.157,.144,.327,pale,.021);
  box(0,3.871,.29,2.12,.138,.169,snow,.064);
  box(0,5.313,.145,2.158,.1,.181,cream,.015);
  glow(0,4.51,.281,0xff9944,3,.32);
  // Brick chimney with staggered mortar joints and a snowy crown.
  box(-3.55,5.07,-4.25,.62,3.65,.67,0x5e413d);
  for(let i=0;i<26;i++){
    let y=4.065+i*.107;
    for(let j of [-1,1])box(-3.55+.157*j,y,-4.25,.303,.098,.685,i%3?0x885348:0x723f38);
    for(let s of [-1,1])for(let j of [-1,1])box(-3.55+s*.315,y,-4.25+.17*j,.027,.098,.331,i%2?0x754237:0x7f5142);
  }
  box(-3.55,6.848,-4.25,.808,.17,.835,0x4b3a36,.026);
  box(-3.55,6.965,-4.25,.844,.15,.841,snow,.065);
  cyl(-3.55,7.112,-4.25,.19,.19,.377,blackIron);
  cyl(-3.55,7.321,-4.25,.076,.28,.1,blackIron);
  cyl(-3.55,7.386,-4.25,.056,.286,.112,snow);


  // Porch and entry lamp. Punch the number and bell out from the red door.
  const porchLight=light(3.268,2.126,.586,0xffb76a,5.75,5.6);
  box(2.25,.164,1,3.67,.137,2.05,walnut);
  for(let i=0;i<19;i++)box(.54+.19*i,.229,.999,.187,.032,2.02,i%2?wood:maple,.006);
  box(2.25,.166,2.146,2.48,.103,.293,wood,.019);
  box(2.25,.147,2.29,2.58,.086,.089,snow,.032);
  box(2.25,.255,.616,1.272,.021,.649,timber(0xba864f),.008);
  for(let i=0;i<19;i++)box(2.25,.267,.343+i*.03,1.219,.006,.012,walnut);
  for(let s of [-1,1]){
    const x=2.25+s*1.591;
    box(x,1.43,1.787,.153,2.46,.158,cream,.008);
    for(let y of [.376,.493,2.235,2.443,2.533])box(x,y,1.787,.247,.064,.25,pale,.012);
    box(x,.691,1.787,.223,.858,.227,cream,.012);
    box(x,1.13,1.787,.292,.111,.291,pale,.017);
    box(x,1.217,1.787,.246,.058,.241,sage,.013);
    box(x,.825,.966,.138,.104,1.69,wood,.018);
    box(x,.903,.966,.13,.083,1.64,snow,.039);
    box(x,.403,.966,.117,.077,1.67,cream);
    for(let j=0;j<9;j++)box(x,.579,.24+j*.171,.055,.571,.053,cream);
    line([x,2.123,1.787],[x-s*.497,2.559,1.787],.055,pale,.069,8);
    line([x,2.123,1.787],[x,2.559,1.262],.055,pale,.069,8);
    box(x,2.559,.962,.19,.154,1.931,cream);
    block(x,.998,.225,1.812);
    for(let z of [.361,1,1.788])ball(x+s*.083,.137,z,.24,.19,.53,snow);
  }
  box(2.25,2.582,1.791,3.62,.201,.218,pale,.011);
  box(2.25,2.601,.959,3.583,.105,1.896,wood);
  for(let i=0;i<7;i++)box(2.25,2.71+.126*i,.938,3.58-.513*i,.127,1.862,sage);
  roof(2.25,1,4.226,2.413,2.546,1.143);
  garland([.418,2.639,2.286],[2.25,3.626,2.286],.147,10);
  garland([2.25,3.626,2.286],[4.082,2.639,2.286],.147,10);
  garland([.641,2.608,1.944],[3.841,2.608,1.944],.238,15,.72);
  garland([-4.828,3.112,.827],[-2.362,4.763,.827],.236,12,.83);
  garland([-2.362,4.763,.827],[0,6.297,.827],.217,12,.83);
  garland([0,6.297,.827],[2.362,4.763,.827],.242,12,.83);
  garland([2.362,4.763,.827],[4.828,3.112,.827],.239,12,.83);
  for(let side of [-1,1]){
    const x=2.25+side*.685;
    for(let z of [-.147,.051]){
      box(x,1.411,z,.146,2.387,.12,cream,.008);
      box(2.25,2.568,z,1.554,.134,.124,cream,.012);
    }
  }
  box(2.25,.235,-.049,1.269,.041,.342,brass,.008);
  box(3.268,2.125,.076,.183,.359,.104,blackIron,.024);
  box(3.268,2.297,.188,.046,.052,.223,blackIron,.011);
  cyl(3.268,2.141,.301,.142,.106,.258,wick,6);
  for(let j=0;j<6;j++){
    let u=Math.sin(j*Math.PI/3),v=Math.cos(j*Math.PI/3);
    line([3.268+u*.116,2.013,.301+v*.116],[3.268+u*.148,2.273,.301+v*.148],.011,blackIron);
  }
  cyl(3.268,2.318,.301,.032,.202,.106,blackIron,6);
  cyl(3.268,1.981,.301,.143,.045,.067,blackIron,6);
  ball(3.268,1.924,.301,.034,.042,.034,brass);
  glow(3.268,2.116,.47,0xffbc66,1.5,.72);
  box(3.135,1.369,.054,.099,.156,.077,brass,.02);
  ball(3.135,1.378,.097,.023,.025,.013,wick);
  const number=painted(256,192,(c,w,h)=>{
    c.fillStyle='#252827';c.fillRect(0,0,w,h);
    c.lineWidth=4;c.strokeStyle='#dca665';c.strokeRect(6,6,244,180);
    c.fillStyle='#f5d39b';c.font='bold 158px Georgia, serif';c.textAlign='center';c.fillText('17',128,148);
  });
  box(3.466,1.674,.058,.393,.304,.082,brass,.023);
  plane(3.466,1.675,.1,.365,.277,mat(0xffffff,.36,.17,{map:number}));
  const door=grp(root,1.64,0,-.113);
  dst=door;
  box(.61,1.371,.018,1.213,2.263,.089,rose,.012);
  for(let f of [-1,1]){
    for(let [y,h] of [[.699,.562],[1.714,1.181]]){
      for(let x of [.341,.873]){
        box(x,y,.018+f*.047,.454,h,.042,0x641c21,.02);
        box(x,y,.018+f*.069,.401,h-.067,.039,rose,.019);
        box(x,y,.018+f*.088,.352,h-.133,.026,0x9f3028,.012);
      }
    }
    for(let y of [.41,2.31])box(.609,y,.018+f*.054,.945,.023,.036,rose);
    box(1.122,1.317,.018+f*.08,.082,.256,.027,brass,.014);
    line([1.122,1.365,.018+f*.083],[1.122,1.365,.018+f*.158],.024,brass);
    ball(1.122,1.365,.018+f*.166,.052,.051,.053,gold,14);
    ball(1.122,1.238,.018+f*.103,.012,.017,.01,ink);
  }
  for(let y of [.459,1.409,2.22])cyl(.018,y,-.047,.02,.02,.16,brass);
  ornament(.613,1.831,.175,.277);
  ctx.batch(door);
  dst=stat;
  // A pair of earthenware pots on the landing.
  function planter(x,y,z,r,h,withSnow){
    const clay=0x9c4931;
    cyl(x,y+r*.455,z,r*.9,r*.647,r*.91,clay);cyl(x,y+r*.947,z,r,r,.246*r,wood);
    cyl(x,y+r*1.07,z,r*.861,r*.861,.017,walnut);
    let rootY=y+r*1.05;
    line([x,rootY,z],[x,rootY+h,z],r*.12,wood,.012);
    for(let j=0;j<49;j++){
      let u=j/49,a=j*2.4,k=(1-u*.85)*r*1.46*(rnd()*.44+.71);
      let vx=Math.sin(a)*k,vz=Math.cos(a)*k,vy=h*u;
      line([x,rootY+vy,z],[x+vx,rootY+vy+h*.087,z+vz],r*(1-u*.55)*.294,j%4?0x214937:0x386b4d,.005,6);
      if(withSnow&&j%2===0){
        let p=ball(x+vx*.485,rootY+vy+r*(.251-u*.087),z+vz*.485,r*.193,r*.137,k*.514,snow);p.rotation.y=a;
      }
    }
  }
  planter(1.096,.245,1.585,.238,.715,true);
  planter(3.427,.245,1.612,.221,.547,true);
  block(1.094,1.58,.514,.516);block(3.43,1.592,.463,.482);
  ao(1.095,.251,1.593,1,1);ao(3.46,.251,1.592,1,1);


  // Kitchen. The kettle pivots independently above a cast iron hotplate.
  const kitchenLight=light(1.53,2.17,-5.067,0xffbc73,8.2,5.4);
  const roomLight=light(-.86,2.24,-2.426,0xffc27b,22.4,7.2);
  const opal=mat(0xffddac,.46,0,{emissive:0xbc6c35,emissiveIntensity:1.18,bumpMap:weave,bumpScale:.0005});
  function pleated(x,y,z,top,bottom,h,m){
    const geo=new T.CylinderGeometry(top,bottom,h,96,1,true);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const r=(i%97)%2?1.019:.977;
      pos.setXYZ(i,pos.getX(i)*r,pos.getY(i),pos.getZ(i)*r);
    }
    geo.computeVertexNormals();
    mesh(geo,m,x,y,z);
  }
  function pendant(x,y,z,r){
    cyl(x,3.047,z,.09,.104,.141,brass);
    line([x,3.015,z],[x,y+.195,z],.011,blackIron);
    cyl(x,y+.247,z,.047,.068,.147,brass);
    pleated(x,y+.115,z,r*.342,r,.207,opal);
    cyl(x,y+.219,z,r*.352,r*.393,.018,brass,32);
    cyl(x,y+.279,z,.051,.051,.011,gold,24);
    cyl(x,y+.009,z,r*1.008,r*1.008,.032,brass,24);
    cyl(x,y-.012,z,r*.964,r*.95,.015,wick,24);
    ball(x,y-.028,z,.064,.078,.064,bulb,16);
    glow(x,y-.085,z,0xffc36c,r*4.1,.49);
  }
  pendant(1.537,2.405,-5.053,.231);
  pendant(-.857,2.547,-2.426,.385);
  const brush=painted(384,512,(c,w,h)=>{
    c.fillStyle='#f8f6ef';c.fillRect(0,0,w,h);
    for(let i=0;i<1900;i++){
      const x=i*31.781%w,y=i*91.488%(h+192)-192;
      c.fillStyle=i%3?'rgba(64,32,40,.045)':'rgba(255,243,204,.11)';
      c.fillRect(x,y,1.37,63+94*Math.cos(i*.613));
    }
    for(let i=0;i<900;i++){
      c.fillStyle='rgba(126,74,46,.155)';
      c.fillRect(i*31.467%w,i*38.15%h,1,1+i%4);
    }
  },true);
  const lacquer=color=>mat(color,.39,.04,{map:brush,bumpMap:brush,bumpScale:.0016,roughnessMap:brush});
  const cabinet=lacquer(0x315655), cabinetFace=lacquer(0x4c8475), bookshelf=[0x834236,0x553129,0x346060,0x385265,0xcc8a49,0x946c54,0x5a5033];
  function drawer(x,y,z,w,h,m,sign=1){
    box(x,y,z,w,h,.065,m,.012);
    box(x,y,z+.033,w-.097,h-.092,.014,cabinet,.006);
    if(h>.29){
      box(x,y,z+.046,w-.135,h-.133,.022,m,.011);
      const u=x+sign*(w/2-.089),v=y+(h>.6?-1:1)*(h/2-.102);
      line([u,v,z+.054],[u,v,z+.065],.027,brass,.022,16);
      line([u,v,z+.065],[u,v,z+.086],.009,brass);
      ball(u,v,z+.089,.021,.021,.018,gold,14);
    }else{
      for(let s of [-1,1])line([x+s*.075,y,z+.034],[x+s*.075,y,z+.075],.009,brass);
      line([x-.082,y,z+.075],[x+.082,y,z+.075],.012,brass);
    }
  }
  block(1.554,-6.023,4.754,.846);
  ao(1.55,.223,-5.721,6.04,.927);
  box(1.566,.323,-6.055,4.648,.182,.628,walnut);
  box(1.566,.709,-6.035,4.71,.744,.696,cabinet,.008);
  for(let i=0;i<8;i++){
    let x=-.485+i*.586;
    drawer(x,.958,-5.666,.567,.186,cabinetFace);
    drawer(x,.602,-5.666,.567,.491,cabinetFace);
  }
  box(1.565,1.097,-6.005,4.801,.087,.804,maple,.019);
  box(1.565,1.041,-5.65,4.788,.022,.06,wood,.008);
  box(1.565,1.667,-6.406,4.812,1.222,.044,0xa49076);
  const tile=[0xf2ead2,0xece1c3,0xe1d6c1].map(v=>mat(v,.265,.02,{bumpMap:brush,bumpScale:.00023}));
  for(let y=0;y<9;y++)for(let i=0;i<=20;i++){
    let x=-.709+i*.227+.114*(y%2);
    box(x,1.201+y*.115,-6.381,.222,.109,.024,tile[(rnd()*3)|0],.007);
  }
  for(let x of [-.168,3.232]){
    box(x,2.377,-6.198,1.346,.835,.383,cabinet);
    for(let s of [-1,1])drawer(x+s*.326,2.374,-5.99,.639,.805,cabinetFace,-s);
    box(x,2.806,-6.193,1.404,.089,.46,wood,.018);
    box(x,1.949,-6.2,1.394,.061,.449,maple,.013);
    box(x,1.908,-6.183,1.187,.023,.036,wick);
    glow(x,1.861,-6.165,0xffb865,.66,.225);
  }
  for(let y of [2.118,2.584]){
    box(1.539,y,-6.216,2.081,.056,.36,maple,.008);
    for(let x of [.764,2.321]){
      box(x,y-.099,-6.328,.051,.186,.061,brass);
      line([x,y-.156,-6.328],[x,y-.035,-6.094],.016,brass);
    }
  }
  const mugColor=mat(0xf3dfb7,.225);
  function cup(x,y,z,scale,color,drinking=false){
    group(x,y,z,0,()=>{
      dst.scale.setScalar(scale);
      if(drinking){
        const outline=[[0,.005],[.049,.005],[.052,.007],[.061,.116],[.056,.117],[.046,.014],[0,.014]];
        mesh(new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),40),color,0,0,0);
      } else cyl(0,.06,0,.061,.052,.111,color,24);
      cyl(0,.02,0,.054,.053,.008,sage,24);
      if(drinking)ring(0,.097,0,.059,.002,sage,Math.PI*2).rotation.x=Math.PI/2;
      else cyl(0,.097,0,.06,.061,.008,sage,24);
      ring(0,.117,0,.059,.005,color).rotation.x=Math.PI/2;
      ring(.068,.067,0,.038,.009,color);
      if(!drinking)cyl(0,.1164,0,.054,.054,.001,0x826048,24);
    });
  }
  // A curved, printed label for each tin. UVs index one common paper atlas.
  const pantry=['FLOUR','HONEY','COFFEE','OATS','SUGAR','GINGER','SALT','BLACK TEA','CINNAMON'];
  const labels=mat(0xffffff,.72,0,{map:painted(384,224*pantry.length,(c,w)=>{
    c.fillStyle='#f5deab';c.fillRect(0,0,w,224*pantry.length);
    for(const title of pantry){
      c.strokeStyle='#833d2c';c.lineWidth=5;c.strokeRect(8,8,368,208);
      c.lineWidth=2;c.strokeRect(16,16,352,192);
      c.textAlign='center';c.fillStyle='#51221c';
      c.font='bold 55px Georgia, serif';c.fillText(title,192,131,327);
      c.font='italic 25px Georgia, serif';c.fillText('Juniper',192,62);
      c.fillStyle='#8d3d2f';
      for(let j=-1;j<=1;j++){
        c.beginPath();c.arc(192+j*23,171,j===0?8:3,0,2*Math.PI);c.fill();
      }
      for(let s of [-1,1]){
        c.fillRect(192+s*65-24,171,48,2);
        c.fillRect(192+s*96-24,54,48,2);
      }
      c.translate(0,224);
    }
  })});
  function canister(x,y,z,r,h,m,label){
    cyl(x,y+h/2,z,r,r*.992,h,m,21);
    cyl(x,y+h,z,r*1.044,r*1.039,h*.105,brass,21);
    cyl(x,y+h*.938,z,r*1.004,r*1.004,.005,walnut,21);
    cyl(x,y+.008,z,r*1.011,r*1.011,.01,brass,21);
    ball(x,y+h*1.112,z,r*.224,r*.18,r*.224,walnut);
    if(label===false)return;
    const g=new T.CylinderGeometry(r*1.014,r*1.014,h*.464,24,1,true,-.853,1.706),uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(label+1-uv.getY(j))/pantry.length);
    mesh(g,labels,x,y+h*.507,z);
  }
  for(let i=0;i<7;i++){
    let x=.734+i*.269;
    canister(x,2.151,-6.186,.089,.179+rnd()*.069,[enamel,ceramic,sage,0x4b3123,maple][i%5],i);
    if(i<3)cup(x,2.612,-6.192,1.194,[ceramic,enamel,cabinetFace][i]);
    if(i>3)for(let j=0;j<4;j++)cyl(x,2.632+j*.022,-6.182,.119,.086,.023,ceramic,21);
  }
  // Sink and gooseneck.
  const stainless=mat(0xb3babe,.218,.71);
  box(.008,1.147,-5.97,.846,.023,.52,stainless,.011);
  box(.008,1.162,-5.968,.756,.014,.441,0x374246,.007);
  cyl(.008,1.255,-6.294,.021,.032,.21,brass);
  ring(.008,1.347,-6.17,.123,.016,brass,Math.PI).rotation.y=Math.PI/2;
  cyl(.008,1.327,-6.046,.022,.029,.059,brass);
  for(let s of [-1,1]){
    cyl(.008+s*.183,1.194,-6.283,.018,.032,.096,brass);
    box(.008+s*.183,1.241,-6.283,.077,.026,.038,ceramic,.012);
  }
  const dish=new T.LatheGeometry([[0,0],[.102,0],[.148,.025],[.148,.03],[.136,.031],[.092,.012],[0,.012]].map(p=>new T.Vector2(...p)),36);
  for(let j=0;j<5;j++){
    const y=1.141+j*.023;
    mesh(dish,ceramic,.679,y,-5.889);
    ring(.679,y+.029,-5.889,.147,.002,brass).rotation.x=Math.PI/2;
  }
  ring(.679,1.259,-5.889,.124,.002,sage).rotation.x=Math.PI/2;
  // Two sealed jars, a cutting board, cocoa, cinnamon and a bowl of fruit.
  canister(1.053,1.141,-6.211,.121,.265,cabinetFace,7);
  canister(1.262,1.141,-6.063,.091,.192,enamel,8);
  for(const [x,z,r] of [[.679,-5.889,.39],[1.053,-6.211,.36],[1.262,-6.063,.3],[2.146,-5.874,.41],[3.199,-5.881,.55]]){
    ao(x,1.142,z,r,r);
  }
  box(2.728,1.407,-6.222,.393,.533,.046,maple,.022).rotation.x=-.179;
  cyl(2.728,1.688,-6.284,.056,.064,.145,maple);
  cyl(2.146,1.157,-5.874,.169,.168,.032,walnut,24);
  canister(2.146,1.171,-5.874,.104,.207,0x733d2d,false);
  // A curved lithographed label on the tin, readable at pouring distance.
  const cocoa=painted(512,384,(c,w,h)=>{
    c.fillStyle='#edcf91';c.fillRect(0,0,w,h);
    c.strokeStyle='#762621';
    c.lineWidth=8;c.strokeRect(8,8,w-16,h-16);
    c.lineWidth=3;c.strokeRect(19,19,w-38,h-38);
    c.fillStyle='#59251d';c.textAlign='center';
    c.font='bold 99px Georgia, serif';c.fillText('COCOA',256,208);
    c.font='bold 31px Georgia, serif';c.fillText('D A R K   •   7 0 %',256,272);
    c.beginPath();c.ellipse(256,77,51,31,0,0,Math.PI*2);c.fill();
    c.strokeStyle='#edcf91';c.lineWidth=4;
    for(let i=-2;i<=2;i++){
      c.beginPath();c.moveTo(211,77);c.quadraticCurveTo(248,77+i*24,301,77);c.stroke();
    }
    c.fillStyle='#a13b28';
    for(let i=-3;i<=3;i++){
      c.beginPath();c.arc(256+i*20,323,i===0?8:4,0,Math.PI*2);c.fill();
    }
    for(let i=0;i<28000;i++){
      c.fillStyle=i%2?'rgba(255,224,174,.13)':'rgba(41,13,17,.12)';
      c.fillRect(rnd()*w,rnd()*h,2,2);
    }
  });
  mesh(new T.CylinderGeometry(.109,.109,.142,32,1,true,-1.086,1.86),
    mat(0xffffff,.64,0,{map:cocoa}),2.146,1.278,-5.874);
  // A shallow spoon laid between the tin and the stacked plates.
  line([1.195,1.152,-5.702],[1.432,1.152,-5.748],.008,stainless,.005);
  ball(1.447,1.153,-5.75,.037,.01,.023,stainless,16).rotation.y=.17;
  ball(1.186,1.155,-5.701,.027,.006,.011,stainless,12);
  cyl(2.422,1.228,-6.083,.076,.066,.176,ceramic);
  for(let i=0;i<5;i++){
    let x=2.422+(rnd()-.5)*.16,z=-6.083+(rnd()-.5)*.16;
    line([2.422,1.225,-6.083],[x,1.488,z],.011,wood);
    ball(x,1.478,z,.026,.053,.013,maple);
  }
  const bowl=[[0,0],[.121,0],[.124,.012],[.184,.044],[.22,.083],[.236,.13],[.227,.133],[.21,.091],[.18,.056],[.117,.023],[0,.023]];
  mesh(new T.LatheGeometry(bowl.map(p=>new T.Vector2(...p)),36),ceramic,3.199,1.141,-5.881);
  ring(3.199,1.274,-5.881,.232,.004,brass).rotation.x=Math.PI/2;
  const fruits=[0xcf4025,0xf68e29].map(color=>mat(color,.316,0,{bumpMap:weave,bumpScale:.00074}));
  ball(3.199,1.298,-5.881,.064,.064,.064,fruits[1],16);
  for(let j=0;j<7;j++){
    let a=j*2.4;
    const x=3.199+Math.sin(a)*.125,y=1.273+j*.011,z=-5.881+Math.cos(a)*.125;
    ball(x,y,z,.065,.061,.063,fruits[j%2],18);
    const dx=.017*Math.sin(a);
    line([x,y+.049,z],[x+dx,y+.082,z],.004,walnut,.003);
    if(j%2===0)ball(x+dx+.023,y+.079,z,.031,.004,.012,0x4b6b35).rotation.set(.36,a,.47);
  }
  planter(3.741,1.141,-6.037,.155,.417,false);
  box(1.75,1.177,-6.081,.478,.071,.456,ceramic,.026);
  cyl(1.75,1.222,-6.087,.184,.189,.035,blackIron,32);
  for(let j=0;j<4;j++)ring(1.75,1.239,-6.087,.058+j*.031,.006,0x8d3327).rotation.x=Math.PI/2;
  ball(1.581,1.177,-5.851,.025,.025,.022,blackIron);
  ball(1.85,1.177,-5.851,.009,.009,.009,warm);
  const kettle=grp(root,1.75,1.334,-6.09);
  dst=kettle;
  // Turned enamel kettle body, lip and curved spout.
  const silhouette=[[.014,-.091],[.138,-.091],[.152,-.084],[.162,-.068],[.165,-.041],[.162,.015],[.148,.058],[.119,.085],[.106,.087],[.104,.102],[.097,.105],[.095,.096],[.014,.071]];
  mesh(new T.LatheGeometry(silhouette.map(p=>new T.Vector2(...p)),44),enamel,0,0,0);
  for(let [y,r] of [[-.079,.151],[-.031,.164],[.096,.106]])ring(0,y,0,r,.004,brass).rotation.x=Math.PI/2;
  ball(0,.114,0,.117,.031,.117,enamel,18);
  cyl(0,.151,0,.027,.014,.039,brass);
  ball(0,.173,0,.037,.024,.037,walnut,14);
  for(let s of [-1,1]){
    box(.148*s,.036,0,.034,.046,.072,brass,.014);
    ball(.161*s,.041,0,.015,.014,.014,gold);
  }
  ring(0,.04,0,.157,.011,brass,Math.PI).scale.y=1.481;
  ring(0,.04,0,.157,.021,walnut,1.662).rotation.z=.739;
  // Rotate the grip as geometry so scaling doesn't skew the arc.
  const grip=dst.children[dst.children.length-1];
  grip.rotation.z=0;
  grip.geometry.rotateZ(.739);grip.scale.y=1.481;
  const spout=[[0,-.018,.118],[0,.016,.199],[0,.082,.244],[0,.115,.283]];
  for(let j=0;j<3;j++)line(spout[j],spout[j+1],.058-.011*j,enamel,.047-.011*j,22);
  line(spout[3],[0,.123,.292],.028,brass,.028,22);
  line([0,.123,.292],[0,.125,.294],.021,ink,.021,22);
  ctx.batch(kettle);
  const mug=grp(root,1.75,1.141,-5.739);
  dst=mug;
  cup(0,0,0,1.163,mugColor,true);
  ctx.batch(mug);
  const liquid=grp(mug);
  dst=liquid;
  cyl(0,0,0,.064,.064,.001,mat(0x532815,.225),40);
  for(let j=0;j<3;j++){
    let a=j*Math.PI*2/3;
    cyl(Math.cos(a)*.029,.006,Math.sin(a)*.028,.014,.015,.014,cream,14).rotation.x=.21;
  }
  ctx.batch(liquid);
  const fillCup=amount=>{
    const level=T.MathUtils.clamp(amount,0,1);
    liquid.visible=level>.005;
    liquid.position.y=.017+.109*level;
    liquid.scale.x=liquid.scale.z=.84+.16*level;
  };
  fillCup(0);
  dst=stat;
  cyl(1.75,1.146,-5.739,.119,.097,.01,walnut,24);
  ao(1.75,1.143,-5.739,.398,.378);ao(1.75,1.143,-6.067,.86,.627);


  // Oak console and a working tabletop radio with a backlit analogue scale.
  const radioLight=flat(0x704523);
  function book(x,y,z,w,h,d,m){
    box(x,y+h*.5,z,w,h,d,m,.005);
    for(let t of [.115,.177,.758,.888])box(x,y+h*t,z+d*.5,w*.86,.006,.004,brass);
    box(x,y+h*.555,z+d*.5,w*.72,h*.249,.003,cream);
  }
  function books(x,y,z,n){
    for(let i=0;i<n;i++){
      let w=rnd()*.041+.036;
      book(x+w*.5,y,z,w,rnd()*.116+.229,.177+rnd()*.059,bookshelf[(rnd()*bookshelf.length)|0]);
      x+=w+.003;
    }
  }
  block(-2.551,-6.112,2.192,.639);
  ao(-2.551,.226,-6.071,3.178,1.489);
  box(-2.551,.597,-6.146,2.164,.69,.47,walnut,.023);
  for(let y of [.353,.701,1.054])box(-2.551,y,-6.119,2.206,.055,.601,maple,.009);
  for(let x of [-3.567,-2.942,-2.131,-1.521])box(x,.679,-5.953,.06,.753,.261,wood,.012);
  for(let y of [.384,.734]){
    books(-3.528,y,-5.941,7);
    books(-2.86,y,-5.941,8);
    books(-2.029,y,-5.941,6);
  }
  box(-2.52,1.288,-6.036,.715,.412,.306,wood,.059);
  box(-2.52,1.297,-5.888,.657,.361,.035,brass,.017);
  box(-2.52,1.299,-5.863,.623,.323,.031,walnut,.015);
  box(-2.609,1.296,-5.836,.408,.262,.032,0x483323,.015);
  for(let i=0;i<12;i++)box(-2.609,1.179+i*.021,-5.818,.373,.009,.011,maple);
  for(let i=0;i<7;i++)box(-2.754+i*.047,1.29,-5.811,.006,.233,.006,wood);
  box(-2.306,1.368,-5.836,.152,.121,.024,brass);
  box(-2.306,1.366,-5.813,.136,.1,.024,radioLight);
  for(let j=0;j<14;j++){
    let x=-2.365+j*.009;
    box(x,1.393,-5.799,.002,j%2?.017:.024,.004,ink);
    box(x,1.343,-5.799,.002,j%2?.013:.021,.004,ink);
  }
  box(-2.322,1.37,-5.797,.003,.097,.004,rose);
  for(let x of [-2.345,-2.259]){
    line([x,1.224,-5.854],[x,1.224,-5.795],.039,brass,.034,22);
    line([x,1.224,-5.797],[x,1.224,-5.786],.025,walnut,.025,22);
    box(x,1.237,-5.784,.003,.019,.005,cream);
  }
  line([-2.731,1.472,-6.092],[-3.075,2.023,-6.092],.008,brass,.004);
  ball(-3.075,2.023,-6.092,.013,.013,.013,brass);
  planter(-3.298,1.08,-6.021,.155,.337,false);
  books(-1.975,1.08,-6.029,5);

  // Cast iron wood stove, tiled hearth and stacked split birch logs.
  const {stove:stoveLight,wick:flame,animate}=emberBox();
  block(-3.55,-4.25,1.216,1.073);
  ao(-3.55,.224,-4.25,2.558,2.382);
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    box(-4.215+i*.264,.236,-4.801+j*.264,.26,.034,.26,i%2===j%2?0x504343:0x533a35);
  }
  for(let s of [-1,1])for(let f of [-1,1]){
    line([-3.55+s*.31,.257,-4.25+f*.277],[-3.55+s*.226,.524,-4.25+f*.216],.042,blackIron,.048);
  }
  box(-3.55,.781,-4.25,.706,.673,.58,blackIron,.072);
  // A bevelled side window catches the fire from the entrance.
  group(-3.197,.778,-4.25,Math.PI/2,()=>{
    box(0,0,.007,.437,.398,.033,brass,.014);
    box(0,0,.026,.41,.376,.026,blackIron,.012);
    const g=new T.PlaneGeometry(.327,.285);
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)+1);
    mesh(g,stoveLight,0,0,.041);
    for(const s of [-1,1]){
      for(const j of [-1,1])ball(.18*s,.166*j,.04,.009,.009,.005,gold);
      box(s*.092,0,.049,.011,.305,.021,blackIron,.003);
      for(const a of [-1,1]){
        line([s*.092,.062,.048],[s*.092+a*.056,.148,.048],.005,blackIron);
        line([s*.092,-.09,.048],[s*.092+a*.044,-.144,.048],.006,blackIron);
      }
    }
    box(0,-.091,.045,.352,.009,.019,blackIron);
    for(let i=-4;i<=4;i++)box(i*.038,-.232,.003,.018,.057,.009,ink,.005);
  });
  for(let y of [.46,1.065,1.142]){
    box(-3.55,y,-4.25,.772,.048,.667,blackIron,.019);
    box(-3.55,y-.029,-4.25,.729,.014,.605,brass,.006);
  }
  box(-3.55,.778,-3.941,.584,.468,.074,brass,.032);
  box(-3.55,.778,-3.907,.556,.443,.059,blackIron,.027);
  plane(-3.55,.778,-3.872,.474,.341,stoveLight);
  for(let i=0;i<7;i++)box(-3.746+i*.064,.663,-3.856,.011,.139,.018,blackIron);
  box(-3.55,.706,-3.844,.472,.014,.027,blackIron);
  for(const s of [-1,1]){
    for(const j of [-1,1])ball(-3.55+.251*s,.778+.19*j,-3.879,.01,.01,.007,gold);
    cyl(-3.849,.778+.149*s,-3.924,.023,.023,.072,blackIron);
    cyl(-3.849,.778+.149*s,-3.924,.024,.024,.01,brass);
  }
  line([-3.228,.802,-3.927],[-3.228,.802,-3.817],.017,brass);
  box(-3.236,.741,-3.802,.028,.162,.034,walnut,.011);
  cyl(-3.55,2.112,-4.25,.118,.121,1.966,blackIron,24);
  for(let y of [1.173,1.234,1.878,2.633,3.061])cyl(-3.55,y,-4.25,.134,.134,.052,blackIron,24);
  for(let y of [1.215,1.861,2.616])cyl(-3.55,y,-4.25,.135,.135,.009,brass,24);
  line([-3.44,1.413,-4.25],[-3.336,1.413,-4.25],.011,brass);
  ball(-3.33,1.413,-4.25,.021,.016,.056,walnut,12);
  glow(-3.064,.77,-4.25,0xff6f23,1.39,.52);
  glow(-3.55,.762,-3.801,0xff702d,1.487,.86);
  glow(-3.55,.343,-3.496,0xff6c2d,1.484,.233);
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    let x=-4.19+i*.139+j*.068,y=.333+j*.119;
    line([x,y,-4.486],[x,y,-4.054],.075,walnut,.071,11);
    line([x,y,-4.055],[x,y,-4.051],.061,maple,.061,11);
  }


  // Window seat, wool throw, a spruce, and a reading light.
  const rug=mat(0xffffff,.973,0,{map:kilim(rnd),bumpMap:weave,bumpScale:.005});
  plane(-.91,.231,-2.969,3.997,2.789,rug).rotation.x=-Math.PI/2;
  for(let s of [-1,1])for(let i=0;i<88;i++)box(-.91+s*2.023,.229,-4.325+i*.031,.061+rnd()*.031,.006,.016,pale);
  block(-3.486,-1.904,1.337,1.302);
  ao(-3.454,.229,-1.906,2.419,2.368);
  const velvet=woven(0x9f3f38),welt=woven(0xc86148);
  group(-3.486,0,-1.904,1.113,()=>{
    for(let f of [-1,1])for(let s of [-1,1])line([s*.481,.223,f*.368],[s*.427,.483,f*.323],.039,walnut,.057);
    box(0,.49,0,1.132,.221,.945,velvet,.093);
    box(0,.674,.047,.892,.193,.887,welt,.089);
    box(0,1.042,-.414,1.089,.981,.317,velvet,.133).rotation.x=-.183;
    for(let s of [-1,1]){
      box(.516*s,.717,.014,.217,.434,.946,velvet,.105);
      box(.487*s,1.162,-.282,.159,.658,.35,velvet,.073).rotation.x=-.176;
      box(.517*s,.938,.037,.215,.131,.93,welt,.064);
      for(let k=0;k<7;k++)ball(.516*s,.571+k*.043,.487,.008,.008,.007,brass);
      cord([[s*.443,.94,.448],[s*.446,.986,.448],[s*.516,1.001,.448],[s*.584,.986,.448],[s*.59,.94,.448]],.006,velvet);
    }
    cord([[-.37,.732,-.26],[-.4,.732,.364],[-.383,.732,.452],[-.302,.732,.478],[.302,.732,.478],[.383,.732,.452],[.4,.732,.364],[.37,.732,-.26]],.005,velvet);
    for(let j=0;j<3;j++)for(let i=-1;i<2;i++)ball(i*.249,1.005+j*.148,-.239-j*.028,.017,.017,.015,walnut);
    // Pinched corners, a soft centre, and stitched edging on the cushion.
    const pillow=new T.BoxGeometry(2,2,2,24,24,2);
    const p=pillow.attributes.position;
    for(let j=0;j<p.count;j++){
      const a=p.getX(j),b=p.getY(j),f=(1-a*a)*(1-b*b);
      p.setXYZ(j,.246*a*(.951+.049*b*b),.231*b*(.952+.048*a*a),
        (.011+.102*Math.sqrt(f))*p.getZ(j)+.006*Math.cos(11*a)*b*b);
    }
    pillow.computeVertexNormals();
    mesh(pillow,woven(0xffffff,'pillow'),.159,1.018,-.036).rotation.set(-.328,-.262,.246);
    // Continuous folds around the seat edge, with the fringe following each pleat.
    const blanket=new T.PlaneGeometry(1,1,56,44);
    const v=blanket.attributes.position;
    function drape(a,b){
      const fold=.011*Math.cos(a*24+b*3)+.006*Math.sin(a*40+b*.7)+.007*Math.cos(a*14);
      const bend=Math.min(1,Math.max(0,(b-.47)/.176))*Math.PI*.5;
      const r=.102+fold;
      return [-.401+a*.407+.009*Math.sin(b*8+a*4),
        .7+r*Math.cos(bend)-Math.max(0,b-.646)*.91+.012*Math.sin(a*10+1)*b,
        -.078+Math.min(b,.47)*1.052+r*Math.sin(bend)+.012*b*b];
    }
    for(let i=0;i<v.count;i++){
      const a=v.getX(i)+.5,b=.5-v.getY(i);
      v.setXYZ(i,...drape(a,b));
      blanket.attributes.uv.setXY(i,a,(1-b)*2);
    }
    blanket.computeVertexNormals();
    mesh(blanket,woven(0xffffff,'plaid'),0,0,0);
    for(let i=0;i<30;i++){
      const [x,y,z]=drape(i/29,1);
      line([x,y+.003,z],[x+.005*Math.sin(i),y-.045-.01*Math.sin(i*7.7),z+.008],.004,pale,.002,5);
    }
  });
  block(-2.521,-1.038,.579,.579);
  ao(-2.521,.223,-1.038,1.38,1.249);
  cyl(-2.521,.828,-1.038,.362,.356,.058,maple,32);
  cyl(-2.521,.566,-1.038,.058,.088,.529,wood);
  cyl(-2.521,.276,-1.038,.197,.294,.098,walnut,24);
  for(let j=0;j<3;j++){
    box(-2.386,.877+j*.043,-1.163,.185,.04,.229,bookshelf[j],.006).rotation.y=j*.274;
    box(-2.386,.877+j*.043,-1.163,.18,.029,.233,cream).rotation.y=j*.274;
  }
  cyl(-2.605,.883,-.997,.104,.132,.061,brass,24);
  ball(-2.605,1.042,-.997,.109,.163,.109,cabinetFace,18);
  cyl(-2.605,1.296,-.997,.019,.033,.393,brass);
  const shade=flat(0xffbc74,2.37,{side:T.DoubleSide,map:painted(768,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [a,col] of [[0,'#ab7343'],[.14,'#f1ac75'],[.56,'#fff2ce'],[.81,'#ffe2aa'],[1,'#976341']])g.addColorStop(a,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=16){
      for(let j=0;j<12;j++){
        c.fillStyle='rgba(68,20,14,'+(.29-j*.023)+')';c.fillRect(i+j,0,1,h);
      }
    }
    c.fillStyle='#a05a32';
    for(let y of [9,14,241,246])c.fillRect(0,y,w,2);
  })});
  pleated(-2.605,1.512,-.997,.136,.232,.311,shade);
  ball(-2.605,1.445,-.997,.056,.069,.056,bulb,16);
  line([-2.535,1.402,-.997],[-2.535,1.281,-.997],.003,brass);
  ball(-2.535,1.281,-.997,.01,.015,.01,gold);
  for(let y of [1.363,1.668])ring(-2.605,y,-.997,y<1.5?.232:.137,.008,brass).rotation.x=Math.PI/2;
  glow(-2.605,1.495,-.996,0xff9a4e,1.624,.54);
  const wax=mat(0xffe3af,.42,0,{emissive:0x7c3917});
  const tip=new T.LatheGeometry([[.002,0],[.009,.006],[.011,.014],[.009,.024],[.006,.032],[.003,.045],[.0001,.061]].map(v=>new T.Vector2(...v)),14);
  for(let i=0;i<3;i++){
    let x=-.226-i*.14,h=.154+i*.058;
    cyl(x,1.042,-.241,.066,.056,.016,brass,28);
    cyl(x,1.042+h/2,-.241,.049,.05,h,wax,28);
    ring(x,1.041+h,-.241,.044,.005,wax).rotation.x=Math.PI/2;
    cyl(x,1.043+h,-.241,.037,.037,.003,warm,24);
    for(let j=0;j<5;j++){
      const a=i*2.3+j*1.33,l=.016+.025*(.5+.5*Math.cos(a*3.6));
      ball(x+.049*Math.cos(a),1.042+h-l,-.241+.049*Math.sin(a),.006,l,.006,wax);
    }
    line([x,1.043+h,-.241],[x+.002,1.06+h,-.241],.002,ink);
    mesh(tip,flame,x,1.053+h,-.241);
    glow(x,1.064+h,-.241,0xffbf70,.51,.36);
  }
  planter(-2.958,1.036,-.226,.118,.314,false);
  // Framed winter landscape above the radio.
  const art=painted(768,401,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);
    for(let [q,v] of [[0,'#37557a'],[.32,'#c67d73'],[.605,'#ffbf79'],[1,'#3c5f6e']])g.addColorStop(q,v);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#ffebbc';c.beginPath();c.arc(512,159,43,0,6.29);c.fill();
    for(let j=0;j<5;j++){
      c.fillStyle=['#956a73','#886679','#635368','#394059','#253245'][j];
      c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=w;x+=2)c.lineTo(x,183+j*44+Math.sin(x*.013+j*1.78)*29+Math.cos(x*.031+j)*9+rnd()*9);
      c.lineTo(w,h);c.fill();
    }
    for(let j=0;j<96;j++){
      let x=rnd()*w,t=rnd()*rnd()*(1-Math.sin(x/w*Math.PI)*.7)*248;
      c.fillStyle='#1d2e3f';
      c.beginPath();c.moveTo(x-t*.157,h);c.lineTo(x,h-t);c.lineTo(x+t*.157,h);c.fill();
    }
    for(let i=0;i<50000;i++){
      c.fillStyle=i%2?'rgba(255,201,146,.084)':'rgba(39,34,51,.1)';
      c.fillRect(rnd()*w,rnd()*h,rnd()*7,rnd()*4);
    }
  });
  box(-2.321,2.128,-6.399,1.671,.997,.102,walnut,.014);
  box(-2.321,2.128,-6.341,1.579,.906,.027,brass,.008);
  box(-2.321,2.128,-6.327,1.556,.884,.025,pale);
  plane(-2.321,2.128,-6.312,1.401,.733,mat(0xffffff,.76,0,{map:art}));
  // A working clock and a pair of pressed botanical prints over the armchair.
  const dial=painted(512,512,c=>{
    c.fillStyle='#f2dda7';c.fillRect(0,0,512,512);
    c.fillStyle='#332621';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 46px Georgia';
    for(let i=1;i<=60;i++){
      let a=i*Math.PI/30;
      if(i%5===0)c.fillText(String(i/5),256+181*Math.sin(a),258-181*Math.cos(a));
      c.save();c.translate(256,256);c.rotate(a);c.fillRect(-2,220,4,i%5===0?18:8);c.restore();
    }
    c.font='italic 20px Georgia';c.fillText('Juniper',256,169);
  });
  group(-4.272,2.105,-2.35,Math.PI/2,()=>{
    cyl(0,0,0,.332,.328,.078,walnut,48).rotation.x=Math.PI/2;
    ring(0,0,.04,.296,.021,brass);
    mesh(new T.CircleGeometry(.29,64),mat(0xffffff,.78,0,{map:dial}),0,0,.049);
    ball(0,0,.075,.017,.017,.018,brass,12);
  });
  const hands=[];
  for(const [length,w,m] of [[.139,.018,ink],[.191,.012,ink],[.226,.005,rose]]){
    let hand=grp(root,-4.212+hands.length*.004,2.105,-2.35);
    dst=hand;box(0,length*.41,0,w,length,.003,m);dst=stat;
    hand.rotation.order='YXZ';hand.rotation.y=Math.PI/2;hands.push(hand);
  }
  for(let j of [-1,1]){
    const press=painted(240,330,c=>{
      c.fillStyle='#ebd5ac';c.fillRect(0,0,240,330);
      c.strokeStyle='#574032';c.lineWidth=2;
      for(let i=0;i<5;i++){
        let x=45+35*i,y=66+Math.cos(j*i+i*.25)*33;
        c.beginPath();c.moveTo(115,290);c.quadraticCurveTo(x,208,x,y);c.stroke();
        for(let k=0;k<12;k++){
          let t=k/13,s=k%2?1:-1;
          c.fillStyle=j>0&&k<3?'#97352a':['#405843','#6e7642','#878552'][k%3];
          c.beginPath();c.ellipse(x+(115-x)*t*t+s*7,y+(278-y)*t,5,k<3?8:17,.66*s,0,6.29);c.fill();
        }
      }
    });
    group(-4.302,1.961+j*.085,-1.283+j*.216,Math.PI/2,()=>{
      box(0,0,0,.376,.492,.066,walnut,.008);
      box(0,0,.034,.343,.459,.01,brass);
      plane(0,0,.041,.323,.436,mat(0xffffff,.91,0,{map:press}));
    });
  }
  // Hall bench, scarf and coat hooks beside the entry.
  block(4.019,-1.077,.654,1.364);
  ao(4.019,.223,-1.077,1.241,2.153);
  group(4.017,0,-1.077,-Math.PI/2,()=>{
    for(let f of [-1,1])for(let s of [-1,1])box(.535*s,.448,.192*f,.069,.436,.067,walnut,.007);
    box(0,.663,0,1.26,.087,.512,maple,.017);
    box(0,.723,.01,1.162,.085,.472,woven(0x487269),.036);
    box(0,2.166,-.265,1.27,.168,.087,maple,.013);
    for(let i=-2;i<=2;i++){
      line([i*.242,2.139,-.231],[i*.242,2.193,-.122],.014,brass);
      ball(i*.242,2.193,-.122,.022,.022,.022,gold);
    }
    box(-.193,1.631,-.128,.347,1.022,.152,0x3b4951,.069);
    for(let s of [-1,1])box(-.193+s*.217,1.685,-.149,.133,.807,.155,0x3b4951,.049).rotation.z=s*.119;
    for(let i=0;i<11;i++)box(.244,2.14-i*.072,-.097,.125,.073,.061,i%3?rose:cream,.009);
  });

  // Batch ordinary painted surfaces with vertex tint. Dynamic pivots, glass,
  // texture maps and special finishes keep their own materials.
  const paintMat=mat(0xffffff,.8,0,{vertexColors:true});
  const tintCache=new Map();
  stat.traverse(o=>{
    if(!o.isMesh||!mats.has(o.material.color.getHex())||mats.get(o.material.color.getHex())!==o.material)return;
    const key=o.geometry.id+'-'+o.material.id;
    if(!tintCache.has(key)){
      const g=o.geometry.clone(),a=new Float32Array(3*g.attributes.position.count);
      for(let j=0;j<a.length;j+=3)o.material.color.toArray(a,j);
      g.setAttribute('color',new T.BufferAttribute(a,3)); tintCache.set(key,g);
    }
    o.geometry=tintCache.get(key);o.material=paintMat;
  });
  ctx.batch(stat);ctx.batch(shades);ctx.batch(glass);
  return {hands,floorboards,door,doorAngle:Math.PI*.53,kettle,mug,liquid,fillCup,frost,radioLight,porchLight,kitchenLight,roomLight,stoveLight,animate,
    steam:new T.Vector3(1.75,1.461,-5.796)};
}

