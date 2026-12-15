/* Shared race simulation. Runs with a fixed timestep on the host. Distances are metres. */
const Ride=(()=>{
const worlds=[
 ['Solar Bay','A blackout split the coast. Follow the sun to the first city core.','#1d1255','#b73cac','#ffa04b','#26fafa','#ff3884','#ffc23a','Sundown'],
 ['Glacier Run','The northern core is trapped above the frozen ocean. Get there before the bridge melts.','#07296e','#2782cd','#74f7e5','#3ef8ff','#c886ff','#edffff','Whiteout'],
 ['Emerald Rift','The gardens took over the city. Their last distress call came from the canopy.','#052b40','#018887','#e5f584','#82ff66','#ffe652','#f9ff96','Overgrowth'],
 ['Ember Falls','A river of lava is racing the evacuation train. Restart the furnace to clear a path.','#3a1046','#bd2951','#ff8c30','#ffda36','#ff3559','#ffde6b','Meltdown'],
 ['Midnight Spire','The last core holds the rift open. Bring it home and decide the fate of the city.','#090c35','#432985','#ed61f3','#21ffff','#ff36ce','#ffffff','Singularity']
]
const names=['First light','Palm express','Sky ferry','Bay sentinel','Blue shift','Frost line','Last cable car','Ice sentinel','Vine jump','After rain','Firefly run','Grove sentinel','Cinder mile','Red valley','Lava lifeline','Ash sentinel','Zero signal','Night drive','The last convoy','Rift sentinel']
const roles=[
 ['Blaze','Sprinter','#ff6044','Overdrive','Accelerate through hazards with a four-second shield.',14],
 ['Nova','Collector','#32f9ff','Gravity well','Pull in every nearby ring and rescue beacon for eight seconds.',16],
 ['Bolt','Guardian','#ffe34b','Barrier','Shield the entire squad for five seconds.',19],
 ['Echo','Medic','#68f7a1','Repair','Restore one heart to each rider, including downed friends.',23],
 ['Jinx','Trickster','#e28bff','Phase','Phase through hazards and double your points for six seconds.',18]
]
const endings=[
 ['New dawn','The five cores go dark for a moment. Then sunlight pours into every street. The last ferry touches down and the skyways become gardens.'],
 ['City of speed','You turn the five cores into a perpetual current. Traffic lifts off the streets. Somewhere above the clouds, a new circuit begins.'],
 ['Beyond the rift','With every convoy home, you can take the last jump. On the other side is a second sky, and your crew is already racing toward it.']
]
const mod=(a,b)=>((a%b)+b)%b,clip=(x,a,b)=>Math.max(a,Math.min(b,x))
function info(level){
 const zone=level>>2,mode=level%4,speed=30+zone*2.4+mode*1.1
 const length=1050+zone*185+mode*150
 const goal=[22+zone*4,Math.ceil(length/speed*.94),4+Math.floor(zone/2),6+zone][mode]
 const task=['Collect '+goal+' rings','Finish within '+goal+' seconds','Rescue '+goal+' drones','Hit '+goal+' power gates'][mode]
 return {level,zone,mode,speed,length,goal,task,title:names[level],world:worlds[zone]}
}
function circuit(level,route=0){
 const {length,mode,zone}=info(level)
 let seed=1425923+level*715+route*29
 function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 const list=[]
 function add(z,lane,k){list.push({z,lane,k})}
 let path=0
 const space=39-zone*2-(route?3:0)
 for(let i=0,z=42;z<length-23;i++,z+=space){
   const next=clip(path+random(3)-1,-2,2)
   const special=i%4===2
   if(i>1 && i%7===4){
     for(let l=-2;l<=2;l++)add(z,l,'low')
     add(z,next,'ring')
   }else{
     let blocked=[]
     if(i>=1){
       let n=1+random(2)+(zone>=2?1:0)+(mode===3&&i%3===0?1:0)
       const choices=[-2,-1,0,1,2].filter(l=>l!==next)
       for(let j=0;j<n;j++)blocked.push(choices.splice(random(choices.length),1)[0])
       for(const l of blocked)add(z,l,mode===3||random(4)?'wall':'low')
     }
     if(mode===3&&i%2===0)add(z,next,'gate')
     else if(mode===2&&i%3===1)add(z,next,'drone')
     else if(i%9===6)add(z,next,'heart')
     else if(special||mode===1&&i%3===0)add(z,next,'pad')
     else add(z,next,'ring')
     if(i%3===0){
       const alt=[-2,-1,0,1,2].find(l=>l!==next&&!blocked.includes(l))
       if(alt!==undefined)add(z,alt,'cell')
     }
   }
   add(z+space*.29,next,'ring');add(z+space*.59,next,'ring')
   path=next
 }
 return list.sort((a,b)=>a.z-b.z)
}
const hp=(role,level)=>4+(role===2?1:0)+(level>=6?1:0)
function start(level,roster,route=0){
 const spec=info(level)
 const g={level,route,t:-3,players:[],events:[],seq:0,done:false,grace:0}
 for(const r of roster){
   const health=hp(r.role,r.rank)
   g.players.push({id:r.id,role:r.role,name:r.name,rank:r.rank,health,hp:health,lane:0,x:0,z:0,y:0,speed:0,
    fuel:55+(r.rank>=3?20:0),rings:0,score:0,drones:0,gates:0,streak:0,peak:0,
    shield:0,cd:0,power:0,boost:0,stun:0,jump:0,vy:0,control:0,prev:0,cursor:0,end:0})
 }
 return g
}
function emit(g,p,type,n=0){
 g.events.push({id:p.id,type,n,seq:++g.seq})
 if(g.events.length>20)g.events.shift()
}
function objective(g,p){
 let s=info(g.level)
 return [p.rings,p.end||Math.max(0,g.t),p.drones,p.gates][s.mode]
}
function passed(g,p){
 const s=info(g.level),v=objective(g,p)
 return !!p.end&&p.hp>0&&(s.mode===1?v<=s.goal:v>=s.goal)
}
function teamWon(g){return g.players.some(p=>passed(g,p))}
function power(g,p){
 p.cd=roles[p.role][5]*(p.rank>=9?.86:1)
 p.power=[4,8,5,.75,6][p.role]
 if(p.role===2)for(const a of g.players)a.shield=Math.max(a.shield,5)
 if(p.role===3)for(const a of g.players) {
   a.hp=Math.min(a.hp+1,a.health);a.shield=Math.max(a.shield,2)
 }
 if(!p.role||p.role===4)p.shield=Math.max(p.shield,p.power)
 emit(g,p,'ability')
}
function collide(g,p,o){
 const dist=Math.abs(o.lane-p.x),magnet=p.power>0&&p.role===1
 if(o.k==='wall'||o.k==='low'){
   if(dist>.64||o.k==='low'&&p.y>.82)return
   if(p.shield>0){p.score+=25;return}
   p.hp--;p.stun=.65;p.shield=1.48;p.streak=0;p.boost=0
   emit(g,p,'hit');return
 }
 if(dist>(magnet&&['ring','drone','cell'].includes(o.k)?5:o.k==='gate'?.84:.72))return
 let pts=0
 switch(o.k){
 case 'ring':
   p.rings++;p.streak++;p.peak=Math.max(p.peak,p.streak)
   p.fuel=Math.min(100,p.fuel+4);pts=10*Math.min(5,1+Math.floor(p.streak/8))
   if(p.streak%24===0){p.boost=2;p.shield=Math.max(2,p.shield)}
   break
 case 'drone':p.drones++;pts=200;break
 case 'gate':p.gates++;p.shield=Math.max(.85,p.shield);pts=250;break
 case 'heart':p.hp=Math.min(p.health,p.hp+1);pts=50;break
 case 'cell':p.fuel=100;pts=100;break
 case 'pad':if(p.y>.6)return;p.boost=1.9;p.shield=Math.max(1.9,p.shield);pts=75;break
 }
 if(p.power&&p.role===4)pts*=2
 p.score+=pts;emit(g,p,o.k,pts)
}
function step(g,track,keys,dt){
 if(g.done)return
 g.t+=dt
 if(g.t<0)return
 const s=info(g.level)
 for(const p of g.players){
   if(p.end||p.hp<=0)continue
   const key=keys[p.id]||0,press=(key^p.prev)&key
   for(const k of ['shield','cd','power','boost','stun','control'])p[k]=Math.max(0,p[k]-dt)
   if(press&16&&!p.cd)power(g,p)
   const dir=Number(!!(key&2))-Number(!!(key&1))
   if(dir&&(!p.control||(press&3))){
    p.lane=clip(p.lane+dir,-2,2);p.control=(press&3)?.225:.155
   }
   p.x+=clip(p.lane-p.x,-dt*8.4,dt*8.4)
   if(key&4&&p.y===0){p.vy=10.7;emit(g,p,'jump')}
   p.vy-=dt*25;p.y=Math.max(0,p.y+p.vy*dt)
   if(!p.y)p.vy=0
   const turbo=p.boost>0||p.role===0&&p.power>0
   const nitro=!turbo&&key&8&&p.fuel>.1
   p.fuel=clip(p.fuel+dt*(nitro?-21:key&8?0:2),0,100)
   const target=s.speed*(p.stun?.51:turbo?1.65:nitro?1.36:key&32?.72:1)
   p.speed+=(target-p.speed)*Math.min(1,dt*5)
   p.z=Math.min(s.length,p.z+p.speed*dt)
   while(p.cursor<track.length&&track[p.cursor].z<=p.z){
     const item=track[p.cursor++]
     collide(g,p,item)
   }
   if(p.z>=s.length&&p.hp>0){p.end=g.t;emit(g,p,'finish');if(!g.grace)g.grace=15}
   p.prev=key
 }
 if(g.grace)g.grace=Math.max(0,g.grace-dt)
 const anyoneDone=g.players.some(p=>p.end)
 if(g.players.every(p=>p.end||!p.hp)||anyoneDone&&!g.grace||g.t>115)g.done=true
}
return {worlds,names,roles,endings,info,circuit,start,step,objective,passed,teamWon,clip,mod}
})()
if(typeof module!=='undefined')module.exports=Ride
