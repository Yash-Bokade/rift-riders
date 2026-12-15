function makeScene(canvas,labels) {
 const T=THREE, PI=Math.PI,{sin,cos,abs,max,min}=Math
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.095,340)
 scene.add(new T.HemisphereLight(0xfff5ff,0xb385ff,1.75))
 const light=new T.DirectionalLight(0xffdda1,2.45)
 light.position.set(-6,13,5);scene.add(light)
 const rim=new T.DirectionalLight(0x52faff,2.2)
 rim.position.set(3,9,-10);scene.add(rim)
 const ctx=labels.getContext('2d'),bg=document.createElement('canvas')
 bg.width=1536;bg.height=900
 const sky=new T.CanvasTexture(bg);sky.colorSpace=T.SRGBColorSpace
 scene.background=sky
 function horizon(zone){
  const c=bg.getContext('2d'),w=Ride.worlds[zone]
  const g=c.createLinearGradient(0,0,0,900)
  for(let [n,k] of [[0,2],[.27,3],[.46,4],[.62,3],[1,2]])g.addColorStop(n,w[k])
  c.fillStyle=g;c.fillRect(0,0,1536,900)
  for(let i=1;i<=260;i++){
   c.fillStyle=i%8?'#fff6':'#fff'
   c.fillRect(768+sin(i*47)*765,(i*67.4)%287,i%6?1.6:3,1.4)
  }
  const glow=c.createRadialGradient(795,305,10,795,305,340)
  glow.addColorStop(0,w[7]);glow.addColorStop(1,w[7]+'00')
  c.fillStyle=glow;c.fillRect(390,0,820,820)
  c.save();c.beginPath();c.arc(795,305,131,0,2*PI);c.clip()
  const disc=c.createLinearGradient(0,168,0,438)
  disc.addColorStop(0,'#fffbea');disc.addColorStop(.5,w[7]);disc.addColorStop(1,w[3])
  c.fillStyle=disc;c.fillRect(650,162,280,282)
  c.fillStyle=w[3]+'85'
  for(let i=0;i<10;i++)c.fillRect(630,302+i*14,320,1+i)
  c.restore()
  for(let i=0;i<3;i++){
   c.fillStyle=w[2]+['37','55','80'][i];c.beginPath();c.moveTo(0,560)
   for(let x=0;x<1600;x+=34)c.lineTo(x,312+i*46+85*sin(x*.002)+sin(x*.03+i)*38+25*sin(x*7))
   c.lineTo(1600,560);c.fill()
  }
  sky.needsUpdate=true
 }
 let scale=1,w=0,h=0,quality=1,far=174,zone=-1,colors,level,curves,track=[],focus=0,camX=0
 const materials={lit:new T.MeshLambertMaterial(),flat:new T.MeshBasicMaterial(),
  glass:new T.MeshBasicMaterial({transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending}),
  tint:new T.MeshBasicMaterial({transparent:true,opacity:.28,depthWrite:false})}
 const shapes={box:new T.BoxGeometry(),orb:new T.SphereGeometry(1,12,8),rock:new T.DodecahedronGeometry(1),
  tube:new T.CylinderGeometry(1,1,1,8),cone:new T.ConeGeometry(1,1,6),gem:new T.OctahedronGeometry(1),
  hoop:new T.TorusGeometry(1,.104,8,30),rim:new T.TorusGeometry(1,.026,5,38)}
 const batches={},temp=new T.Object3D(),palette=new Map(),vec=new T.Vector3()
 const rgb=c=>{if(!palette.has(c))palette.set(c,new T.Color(c));return palette.get(c)}
 function put(type,c,x,y,z,a,b=a,d=a,rx=0,ry=0,rz=0,mat='lit'){
   const key=type+mat
   if(!batches[key]){
    const m=new T.InstancedMesh(shapes[type],materials[mat],type==='box'?4400:650)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,rgb(c));m.count=0
    m.frustumCulled=false;scene.add(m);batches[key]=m
   }
   const m=batches[key]
   if(m.count>=m.instanceMatrix.count)return
   temp.position.set(x,y,z);temp.scale.set(a,b,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix()
   m.setMatrixAt(m.count,temp.matrix);m.setColorAt(m.count++,rgb(c))
 }
 const box=(c,x,y,z,a,b,d,ry=0,rz=0,mat='lit')=>put('box',c,x,y,z,a,b,d,0,ry,rz,mat)
 const neon=(c,x,y,z,a,b,d,ry=0,rz=0)=>box(c,x,y,z,a,b,d,ry,rz,'flat')
 function halo(c,x,y,z,r){
   if(quality!==0)put('orb',c,x,y,z,r,r,r,0,0,0,'glass')
 }
 function setQuality(i){
   quality=i;far=[119,170,227][i];w=0
   if(scene.fog)scene.fog.far=far
 }
 const sparks=[]
 function burst(type){
  const n=type==='ring'?5:type==='gate'?35:17
  for(let i=0;i<n;i++){
   let a=Math.random()*PI*2
   sparks.push({age:0,a,s:1+Math.random()*2.3,c:type==='ring'?'#ffda38':type==='heart'?'#64ffa2':'#63fff6'})
  }
 }
 function reset(g,items,q){
   sparks.length=0
   const info=Ride.info(g.level)
   level=g.level;zone=info.zone;colors=info.world
   horizon(zone)
   scene.fog=new T.Fog(colors[3],32,far)
   setQuality(q)
   curves=g.route?1.27:1
   track=items;focus=0;camX=0
 }
 function fit(){
  if(w===canvas.clientWidth&&h===canvas.clientHeight)return
  w=canvas.clientWidth;h=canvas.clientHeight
  scale=Math.min([.74,1.13,1.85][quality],devicePixelRatio,[960,1650,2400][quality]/w)
  renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
  labels.width=w;labels.height=h;camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 const path=d=>curves*(12*sin(d*.019+level)+4*sin(d*.033+zone))
 const pitch=d=>2.25*sin(d*.027)+1.3*sin(d*.044+level)
 let baseX=0,baseY=0,tilt=0,distance=0
 const X=d=>path(d)-baseX-tilt*(d-distance),Y=d=>pitch(d)-baseY,Z=d=>distance-d
 function trackPiece(i){
  const d=i*4+2,x=X(d),y=Y(d),z=Z(d),a=X(d+2)-X(d-2),s=Y(d+2)-Y(d-2)
  const yaw=-Math.atan2(a,4),rx=Math.atan2(s,4),len=Math.hypot(4,a,s)+.08
  const slab=(c,off,top,width,thick,mat='flat',length=len)=>{
    // Shear the road in world space to avoid steps at the outside of a turn.
    put('box',c,x+off,y+top,z,width,thick,length,rx,yaw,0,mat)
  }
  slab(i%2?'#2b2649':'#282441',0,-.19,15.3,.38,'lit')
  for(let side of [-1,1]){
   slab(colors[side>0?5:6],side*7.27,.04,.23,.13)
   slab('#151939',side*7.64,.11,.51,.59,'lit')
   slab(colors[6],side*7.64,.43,.43,.07)
   if(quality)slab(colors[5],side*6.99,.015,.78,.02,'glass')
   for(const lane of [1.4,4.2])slab('#9389c2',side*lane,.022,.057,.042,'flat',i%3?len:1.65)
   if(i%3===0)slab(colors[5],side*6.65,.036,.18,.06,'flat',1.45)
  }
  if(i%5===0)slab('#514566',0,.011,14.1,.02,'flat',.076)
  if(i%21===10){
    for(const side of [-1,1]){
     box('#312756',x+side*8.45,y+4.1,z,.87,9,1.12,0,side*.19)
     neon(colors[5],x+side*8.42,y+4.16,z+.61,.23,8.5,.12,0,side*.19)
    }
    box('#151736',x,y+8.61,z,17.6,1,1)
    for(let j=-2;j<=2;j++)neon(colors[6],x+j*3.1,y+8.55,z+.56,2.44,.32,.1)
   }
 }
 function scenery(i,t){
  const d=i*10,z=Z(d),y=Y(d),x=X(d)
  for(const side of [-1,1]){
   const r=Math.abs(sin(i*322+side*134)),k=6+Math.abs(sin(i*25))*20
   const off=x+side*(17+r*14),c=colors[side===1?6:5]
   if(zone===0||zone===4){
    const height=k*(zone===4?1.5:1)-6
    box('#282047',off,height-24,z,6,48,7)
    box('#36235c',off,height-.68,z,6.5,1.4,7.3)
    neon(c,off-2*side,height-7,z+3.55,.26,14,.1)
    if(quality>0)for(let f=0;f<9;f++)neon(f%3?c:'#dbc2ff',off,height-1.8-f*1.15,z+3.52,2.55,.17,.08)
    neon(c,off,height+1.1,z,.15,2.5,.15)
    if(zone===0&&i%2===0){
      const bx=x+side*10.9
      box('#211735',bx,y+1,z,.4,10,.43,0,.13*side)
      for(let j=0;j<7;j++){
       const a=j*PI*2/7
       put('orb','#20183a',bx+sin(a)*1.77-side*.57,y+5.74+cos(j)*.22,z+cos(a)*1.77,.6,.21,2.4,.17,a)
      }
    }
   }else{
    put('rock',zone===1?'#356fc6':zone===2?'#105658':'#491f4c',off,y-8,z,8,k*.78,9,.3,i)
    const b=x+side*(11+r*2)
    if(zone===2){
      for(let j=0;j<3;j++)put('rock',j?'#16bd73':'#037976',b+j*1.6*side,y+3*r+j*1.73,z,2+j,3,2.8)
      box('#163445',b,y-2,z,.77,9,.8)
    }else{
     put('gem',zone===1?'#8fefff':'#ff6634',b,y-1,z,2.8,k*.61,2.5,.1,i*.6,-side*.16)
     if(i%2)neon(c,b,y+2,z+2,.14,k*.72,.14,0,-side*.23)
    }
   }
   if(i%3===0){
    box('#282448',x+side*8.06,y+1.13,z,.38,2.48,.42)
    neon(c,x+side*8.06,y+2.4,z,.47,1.3,.49)
   }
   if(quality>0){
    const xx=x+side*(40+16*r)
    put('rock',colors[2],xx,k-5+1.3*sin(t+i),z,4.5,6,4,i*.1,i)
    neon(c,xx,k-14,z,.27,12,.3)
   }
  }
 }
 function item(o,t) {
   const x=X(o.z)+o.lane*2.8,z=Z(o.z),y=Y(o.z),bob=sin(t*4+o.z)*.125
   const gold='#ffbe20',red='#ff315c'
   switch(o.k){
    case 'wall':
      box('#52133c',x,y+1.9,z,2.56,3.8,.86)
      for(const side of [-1,1]){
       neon(red,x+side*1.19,y+1.91,z+.47,.15,3.85,.1)
       neon('#ff5278',x,y+1.91,z+.55,.21,3.1,.1,0,side*.56)
       neon(red,x,y+1.9+side*1.82,z+.47,2.52,.14,.1)
      }
      if(quality)box(red,x,y+.04,z+1.24,2.6,.04,2.5,0,0,'glass')
      break
    case 'low':
      box('#761b42',x,y+.39,z,2.78,.8,.83)
      neon(red,x,y+.77,z,2.8,.18,1)
      for(let side of [-1,1])neon('#fff0be',x+side*.34,y+.38,z+.46,.88,.14,.09,0,-side*.49)
      break
    case 'ring':
      put('hoop',gold,x,y+1.28+bob,z,.69,.69,.7,0,sin(t*2+o.z)*.39,0,'flat')
      put('rim','#fff794',x,y+1.28+bob,z+.055,.714,.714,.7,0,sin(t*2+o.z)*.39,0,'flat')
      if(quality>0)halo(gold,x,y+1.28+bob,z,.46)
      break
    case 'gate':
      put('hoop','#64fffc',x,y+1.88,z,1.31,1.86,1.5,0,0,0,'flat')
      put('gem','#bbfcff',x,y+1.8,z,.48,.77,.38,0,t*3)
      halo('#1cfbfa',x,y+1.7,z,1.48)
      break
    case 'pad':
      neon('#02e9e9',x,y+.037,z,2.48,.06,4.8)
      for(let i=-1;i<=1;i++)for(let s of [-1,1])neon('#2345ae',x+s*.48,y+.084,z+i*1.37,1.31,.065,.35,-s*.47)
      break
    case 'drone':
      put('orb','#ffc446',x,y+1.36+bob,z,.66,.63,.61)
      put('orb','#191f3b',x,y+1.36+bob,z+.38,.54,.41,.37)
      for(const s of [-1,1]){
       neon('#68fdff',x+s*.17,y+1.38+bob,z+.75,.085,.19,.06)
       box('#fcfcff',x+s*.8,y+1.48+bob,z,.61,.21,.42,0,s*sin(t*8)*.45)
      }
      put('rim','#fff895',x,y+1.4,z,1.06,1.06,1.06,0,0,0,'flat')
      break
    default:
      const c=o.k==='heart'?'#54ff99':'#51caff'
      put('gem',c,x,y+1.23+bob,z,.84,1,.84,0,t*2,0,'flat')
      neon('#092542',x,y+1.23+bob,z+.79,.7,.18,.1)
      if(o.k==='heart')neon('#092542',x,y+1.23+bob,z+.79,.18,.7,.1)
   }
 }
 function rider(p,me,t,local){
   const x=X(p.z)+p.x*2.8+(local?0:(p.id-me.id)*.11),y=Y(p.z)+.45+p.y+sin(t*6)*.048,z=Z(p.z)
   const color=Ride.roles[p.role][2],lean=Ride.clip(p.lane-p.x,-1,1),turn=p.y>0?Math.max(0,(10.7-p.vy)/21.4)*PI*2:0
   const suit=['#1298a1','#6454db','#ffaa19','#21b978','#ba4df4'][p.role]
   const fur=['#f37a24','#fff0d8','#ec5821','#ffa654','#a081ea'][p.role]
   function part(type,c,a,b,d,w,h,l,rx=0,ry=0,rz=0,mat='lit'){
     const u=a+lean*b*.24
     put(type,c,x+u*cos(turn)+d*sin(turn),y+b,z+d*cos(turn)-u*sin(turn),w,h,l,rx,ry+turn,rz-lean*.24,mat)
   }
   const ball=(c,a,b,d,w,h,l,rx,ry,rz)=>part('orb',c,a,b,d,w,h,l,rx,ry,rz)
   const blk=(c,a,b,d,w,h,l,rx,ry,rz)=>part('box',c,a,b,d,w,h,l,rx,ry,rz)
   put('orb','#080617',x,Y(p.z)+.068,z,.83,.031,1.74,0,0,0,'tint')
   const fast=p.speed>Ride.info(level).speed*1.18
   if(local||quality>0)for(let sign of [-1,1]){
     const len=fast?7:3
     neon(color,x+sign*.31,y-.08,z+len*.5,.082,.07,len)
     if(quality)box(color,x+sign*.31,y-.08,z+len*.5,.32,.21,len,0,0,'glass')
   }
   ball('#ffcf2b',0,-.01,0,.61,.13,1.45)
   ball('#191638',0,.06,0,.56,.11,1.38)
   for(let s of [-1,1]){
     part('tube','#191b37',s*.31,-.03,.75,.18,.78,.18,PI/2)
     part('orb','#58ffff',s*.31,-.03,1.15,.134,.13,.09,0,0,0,'flat')
     ball('#ffca31',s*.21,.23,s*.51,.29,.163,.27,0,.43)
     ball('#211d36',s*.19,.48,s*.36,.205,.37,.238,s*.72)
   }
   ball(suit,0,.98,-.02,.48,.51,.386,-.24)
   blk('#252343',0,1,.32,.56,.6,.22)
   part('box',color,0,1,.444,.27,.27,.065,0,0,.78,'flat')
   for(const s of [-1,1]){
     ball(suit,s*.48,1.04,s*.21,.22,.2,.41,.19,s*.15,.1)
     ball('#201d37',s*.64,.93,s*.43,.189,.179,.23)
   }
   const wag=cos(t*4)*.095
   ball(fur,-.38+wag,.74,.79,.224,.24,.631,-.25,-.54)
   ball('#fff3cf',-.645+wag,.862,1.25,.189,.18,.25,-.24,-.54)
   ball('#ff324f',0,1.39,-.19,.48,.165,.48)
   ball('#e42851',.356,1.36,.61,.14,.066,.92,.04,.35+wag)
   ball(fur,0,1.86,-.27,.69,.587,.626)
   for(let s of [-1,1]){
     part('cone','#36213a',.438*s,2.36,-.27,.31,.76,.29,.18,0,-s*.26)
     part('cone',fur,.413*s,2.27,-.26,.331,.56,.31,.18,0,-s*.26)
     ball('#fff3d5',s*.46,1.72,-.426,.303,.223,.316)
     ball('#241c3c',s*.641,1.91,-.31,.127,.188,.18)
     part('orb',color,s*.68,1.91,-.31,.095,.114,.102,0,0,0,'flat')
   }
   ball('#26203b',0,1.95,-.28,.71,.119,.63)
   ball('#86178c',0,1.93,-.67,.66,.261,.28)
   ball('#fdf2cd',0,1.69,-.784,.32,.204,.27)
   ball('#251a35',0,1.74,-1.03,.097,.072,.062)
   if(p.shield>0){
    put('orb',color,x,y+1.1,z,1.3,1.65,1.55,0,0,0,'glass')
    put('rim',color,x,y+1.1,z,1.36,1.67,1.58,0,0,0,'flat')
   }
   if(!local&&p.z-me.z>2.6){
    vec.set(x,y+3.7,z).project(camera)
    if(vec.z<1){
     ctx.fillStyle=color;ctx.font='bold 15px Barlow,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#100d28'
     const sx=(vec.x+1)*w/2,sy=(1-vec.y)*h/2
     ctx.strokeText(p.name,sx,sy);ctx.fillText(p.name,sx,sy)
    }
   }
 }
 function frame(g,id,dt,t,shake){
  fit();ctx.clearRect(0,0,w,h)
  for(const b of Object.values(batches))b.count=0
  const me=g.players.find(p=>p.id===id)||g.players[0]
  const p=!me.hp?g.players.find(q=>q.hp&&!q.end)||me:me
  const spec=Ride.info(level)
  if(abs(focus-p.z)>8||g.t<0){focus=p.z;camX=p.x*2.8}
  focus+=(p.z-focus)*(1-Math.exp(-dt*44))
  camX+=(p.x*2.8-camX)*(1-Math.exp(-dt*10))
  distance=focus;baseX=path(focus);baseY=pitch(focus);tilt=(path(focus+4)-baseX)*.25
  const impact=shake&&p.stun>.25?sin(t*105)*.13:0
  camera.position.set(camX*.92+impact,4.24+p.y*.32,6.9)
  camera.lookAt(camX*.81+X(distance+24)*.4,1.09+Y(distance+13)*.47,-10)
  camera.rotateZ((p.x-p.lane)*.057+impact*.19)
  const boost=Ride.clip(p.speed/spec.speed-1,0,.6)
  camera.fov=59+boost*17+max(0,1.45-w/h)*16
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  for(let i=Math.floor((focus-10)/4);i<(focus+far)/4;i++)trackPiece(i)
  for(let i=Math.floor((focus-8)/10);i<(focus+far)/10;i++)scenery(i,t)
  for(let i=p.cursor;i<track.length&&track[i].z<focus+far;i++)item(track[i],t)
  if(spec.mode===3&&spec.length-focus>49&&p.gates<spec.goal){
    const d=focus+47,x=X(d)+4*sin(t),y=Y(d)+8.2+sin(t*2),z=Z(d)
    put('rock','#312047',x,y,z,3.3,3.3,3.3,t*.1,t*.24)
    for(let k=0;k<spec.goal;k++)neon(k<p.gates?'#443655':'#ff476d',x+(k-spec.goal/2+.5)*1.12,y+5.5,z,1,.54,.17)
    put('orb','#ff3c65',x,y,z+2.75,1.76,.85,.59,0,0,0,'flat')
    put('hoop',colors[5],x,y,z,4.58,4.58,4.58,t*.67,t*.54,0,'flat')
    for(let s of [-1,1])put('gem','#361a55',x+4.33*s,y,z,.95,4,1,0,t,-s*.45)
  }
  if(spec.length-focus<far){
   const x=X(spec.length),y=Y(spec.length),z=Z(spec.length)
   put('hoop',colors[5],x,y,z,8.62,8.62,8.62,0,0,0,'flat')
   for(let i=0;i<20;i++)for(let j=0;j<3;j++)box((i+j)%2?'#fff':'#151330',x-6.65+.7*i,y+.07,z-.7*j,.7,.09,.7)
  }
  for(const q of g.players)if(q.id!==p.id&&q.hp&&(q.z-p.z>1.5||abs(q.x-p.x)>.65&&q.z-p.z>-1.3)&&q.z-p.z<far)rider(q,p,t,false)
  rider(p,p,t,true)
  if(boost>.05&&quality>0){
    ctx.strokeStyle='#c7ffff66';ctx.lineWidth=1.2
    for(let i=0;i<36;i++){
      const u=((t*1.66+i*.317)%1)*.44+.26,a=i*2.4
      ctx.beginPath();ctx.moveTo(w*(.5+u*cos(a)),h*(.47+u*sin(a)))
      ctx.lineTo(w*(.5+(u+boost*.28)*cos(a)),h*(.47+(u+boost*.28)*sin(a)));ctx.stroke()
    }
  }
  for(let i=sparks.length-1;i>=0;i--){
    const star=sparks[i]
    star.age+=dt
    if(star.age>.42){sparks.splice(i,1);continue}
    const a=star.a,r=(.06+star.age*star.s*.36)*h
    ctx.save();ctx.translate(.5*w+r*sin(a),.61*h+cos(a)*r);ctx.rotate(-a)
    ctx.globalAlpha=1-star.age/.42;ctx.fillStyle=star.c;ctx.fillRect(-2,-5,4,13);ctx.restore()
  }
  for(const b of Object.values(batches)){
   b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true
  }
  renderer.render(scene,camera)
 }
 return {frame,reset,setQuality,burst}
}
