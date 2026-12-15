
'use strict'
const $=id=>document.getElementById(id)
const {roles,worlds,clip}=Ride
const btn=(id,label,cls='primary',disabled=false)=>`<button id="${id}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`
const icon=name=>`<svg><use href="#${name}"/></svg>`
const valid=(v,min,max,base=0)=>Number.isFinite(v)?clip(Math.floor(v),min,max):base
const storage='rift-riders-v1'
function normalize(o={}){
 const list=(a,n,m)=>Array.from({length:n},(_,i)=>valid(a?.[i],0,m))
 return {v:1,name:cleanName(o.name||'Rider'),quality:valid(o.quality,0,2,1),music:o.music!==false,sound:o.sound!==false,
  role:valid(o.role,0,4),shake:o.shake!==false,stars:list(o.stars,20,3),record:list(o.record,20,1e7),
  times:list(o.times,20,200000),xp:valid(o.xp,0,1e8),endings:list(o.endings,3,1),rings:valid(o.rings,0,1e9),
  peak:valid(o.peak,0,1e6),wins:valid(o.wins,0,1e6),drone:valid(o.drone,0,1e7),routes:list(o.routes,20,3)}
}
let save=normalize(),tip
try{save=normalize(JSON.parse(localStorage.getItem(storage)||'{}'))}catch{}
const rank=()=>Math.min(99,1+Math.floor(save.xp/450))
const total=()=>save.stars.reduce((s,n)=>s+n,0)
const next=()=>save.stars.includes(0)?save.stars.indexOf(0):19
const secret=()=>[2,6,10,14,18].every(i=>save.stars[i]>=2)
function announce(s){
 clearTimeout(tip);$('note').textContent=s;tip=setTimeout(()=>$('note').textContent='',3000)
}
function hudName(){
 $('nick').textContent=save.name;$('level').textContent='LV '+rank()
 $('soundBtn').innerHTML=icon(save.sound?'sound':'quiet')
}
function persist(){
 try{localStorage.setItem(storage,JSON.stringify(save))}catch{announce('Storage unavailable. Export your save from Career.')}
 hudName()
}
let room=null,g=null,track=[],scene3D,level=next(),route=0,me=0,screen='home',paused=false,back=null,playing=false
let dtBank=0,last=0,network=0,seq=0,lastCount=-1,rewardUntil=0,keys=0,held=new Set(),latched=0,updateAt=0
let audio,songBeat=0,songTime=0
function soundOn(){
 if(!save.sound)return
 try{audio ||= new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
}
function tone(hz,len=.12,wave='sine',vol=.055,delay=0,end=hz){
 if(!save.sound||!audio)return
 const a=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay
 a.type=wave;a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(end,t+len)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+len)
 a.connect(v).connect(audio.destination);a.start(t);a.stop(t+len+.01)
}
function riff(ok=true){(ok?[392,494,587,784]:[277,220,164]).forEach((n,i)=>tone(n,.45,'triangle',.12,i*.11))}
function beat(){
 if(!audio||!save.sound||!save.music||songTime>audio.currentTime)return
 const i=songBeat++%32,root=[110,82.41,98,73.42][i>>3]*[1,1.12,.89,1.19,1][level>>2]
 songTime=audio.currentTime+.105
 if(i%4===0)tone(160,.18,'sine',.095,0,39)
 if(i%2===0)tone(root,.2,'triangle',.065)
 if(i%4===2)tone(7610,.04,'triangle',.013,0,1240)
 if([1,3,6,10,12,15].includes(i%16))tone(root*[4,6,8,6,4,4.76,6,8][i%8],.15,'sine',.034)
}
document.addEventListener('click',e=>{if(e.target.closest('button')){soundOn();tone(400,.11,'triangle',.07,0,800)}},true)
function on(id,fn){if($(id))$(id).onclick=fn}
function modal(tag,brow,title,html,goBack=home,wide=false){
 screen=tag;back=goBack
 $('home').inert=true;$('panel').hidden=false
 $('dialog').className=wide?'wide':''
 $('title').textContent=title;$('brow').textContent=brow;$('body').innerHTML=html
 $('closeBtn').hidden=!back;on('closeBtn',goBack)
 $('dialog').scrollTop=0
}
function hide(){back=null;$('panel').hidden=true;$('home').inert=false;document.activeElement?.blur()}
function home(){
 room?.close();room=null;me=0;g=null;playing=paused=false;screen='home';hide()
 $('home').hidden=false;$('race').hidden=true
 level=next();route=0;held.clear()
 if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function leave(){
 if(!room?.host||room.players.length<2||confirm('Close the room for everyone?'))home()
}
function settings(exit=home){
 modal('options','Game options','Settings',`<div class="line"><h3>Graphics</h3><span>Live preset</span></div>
 <div class="row">${['Low','High','Ultra'].map((name,i)=>btn('q'+i,name,'choice'+(save.quality===i?' selected':''))).join('')}</div>
 <p>${['Reduced resolution, short view and fewer effects.','Full track lighting with medium draw distance.','High-resolution rendering, distant scenery and glow.'][save.quality]}</p>
 ${[['sound','Game sound'],['music','Synth music'],['shake','Impact shake']].map(([k,n])=>`<div class="line"><strong>${n}</strong>${btn(k+'Set',save[k]?'On':'Off','choice'+(save[k]?' selected':''))}</div>`).join('')}
 ${btn('done','Done')}`,exit)
 for(let i=0;i<3;i++)on('q'+i,()=>{save.quality=i;scene3D?.setQuality(i);persist();settings(exit)})
 for(const k of ['sound','music','shake'])on(k+'Set',()=>{save[k]=!save[k];soundOn();persist();settings(exit)})
 on('done',exit)
}
function profile(){
 modal('profile','Player profile','Rider name',`<form id="profileForm"><input aria-label="Rider name" id="name" type="text" maxlength="12" required value="${save.name}">${btn('nameOk','Save')}</form>`)
 $('name').select()
 $('profileForm').onsubmit=e=>{e.preventDefault();save.name=cleanName($('name').value);persist();home()}
}
function help(exit=home){
 modal('help','Flight school','How to play',`<p>Ride through gold rings and hit cyan pads for a shielded speed burst. Dodge red walls and jump striped barriers. Your mission is shown at the top left.</p>
 <div class="help"><kbd>A / D</kbd><span>Change lane or hold to sweep</span><kbd>W</kbd><span>Hold to boost</span><kbd>S</kbd><span>Brake</span>
 <kbd>Space</kbd><span>Jump and spin</span><kbd>E</kbd><span>Use your rider’s power</span><kbd>Esc</kbd><span>Pause solo or open menu</span></div>
 <p>Arrow keys also steer, boost and brake. Chain 24 rings without a hit for a free surge. Green crosses heal you. A blue diamond refills your boost.</p>
 <p>Clear all 20 missions to choose your ending. Earn two stars in each drone rescue for a secret path.</p>${btn('done','Got it')}`,exit)
 on('done',exit)
}
function career(){
 const stats=[['Missions',save.stars.filter(Boolean).length+'/20'],['Stars',total()+'/60'],['Rings',save.rings],['Best chain',save.peak],['Drones saved',save.drone],['Victories',save.wins]]
 modal('career','Saved on this browser','Career',`
 <div class="detail"><div class="line"><b>Level ${rank()}</b><span>${save.xp} XP</span></div><div class="bar"><i style="width:${save.xp%450/4.5}%"></i></div>
 <p>Level 3 adds boost fuel. Level 6 adds a heart. Level 9 speeds up power recovery.</p></div>
 <div class="roster">${stats.map(([k,v])=>`<div class="line"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
 <small>Endings · ${save.endings.filter(Boolean).length} / 3</small>
 ${Ride.endings.map(([name],i)=>btn('final'+i,save.endings[i]?name:'Locked ending '+(i+1),'choice',!save.endings[i])).join('')}
 <div class="row">${btn('export','Export save','secondary')}${btn('import','Load save','secondary')}</div>`)
 on('export',()=>{
   const url=URL.createObjectURL(new Blob([JSON.stringify(save,null,2)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='rift-riders.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),1000)
 })
 on('import',()=>$('restore').click())
 save.endings.forEach((n,i)=>{if(n)on('final'+i,()=>ending(i,true))})
}
$('restore').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
   if(file.size>100000)throw Error()
   const o=JSON.parse(await file.text())
   if(o.v!==1||!Array.isArray(o.stars)||o.stars.length!==20||!Number.isInteger(o.xp)||typeof o.name!=='string')throw Error()
   if(!confirm('Replace this browser’s current career with the selected backup?'))return
   save=normalize(o);persist();level=next();career();announce('Career restored')
 }catch{announce('Choose a Rift Riders save file.')}
}
function selectRole(after,cancel,title='Select rider'){
 const r=roles[save.role]
 modal('riders','Choose your role',title,`<div class="roles">${roles.map(([name,job,c],i)=>`<button id="role${i}" style="--c:${c}" class="${save.role===i?'selected':''}"><img src="bolt.svg" alt="" style="filter:hue-rotate(${[0,161,24,104,247][i]}deg)"><strong>${name}</strong><small>${job}</small></button>`).join('')}</div>
 <div class="detail"><small style="color:${r[2]}">E &nbsp; ${r[3]} · ${r[5]}s cooldown</small>${r[4]}</div>
 ${btn('select','Continue')}`,cancel,true)
 roles.forEach((_,i)=>on('role'+i,()=>{save.role=i;persist();selectRole(after,cancel,title)}))
 on('select',after)
}
function map(multiplayer=false){
 const s=Ride.info(level),z=s.zone
 const w=worlds[z],r=roles[save.role]
 const go=()=>map(multiplayer),cancel=multiplayer?online:home
 modal('map',multiplayer?'Host a squad · 2–5 riders':'Solo campaign · '+total()+' / 60 stars',w[0],`
 <div class="row tabs">${worlds.map((world,i)=>btn('world'+i,(i+1)+' '+world[0].split(' ')[0],'choice'+(z===i?' selected':''),next()<i*4)).join('')}</div>
 <p>${w[1]}</p>
 <div class="sectors">${[0,1,2,3].map(i=>{
  const n=i+4*z,stars=save.stars[n]
  return '<button style="--c:'+w[5]+'" id="track'+n+'" '+(n>next()?'disabled':'')+' class="'+(n===level?'selected':'')+'"><small>'+String(n+1).padStart(2,'0')+' / '+['Rings','Sprint','Rescue','Boss'][i]+'</small><b>'+Ride.names[n]+'</b><span>'+(n>next()?'Locked':'★'.repeat(stars)+'☆'.repeat(3-stars))+'</span></button>'
 }).join('')}</div>
 <div class="detail"><div class="line"><small>${s.length} m · ${s.mode===3?'Sentinel':'Mission'}</small><span>${save.record[level]?save.record[level]+' pts · ':''}${save.times[level]?'Best '+(save.times[level]/1000).toFixed(2)+'s':''}</span></div>
 <h3>${s.task}</h3><p>${['Follow the gold rings. Cyan pads boost you through walls.','Hold W to burn fuel. Hit cyan pads for extra speed.','Steer through the yellow flying drones to rescue them.','Drain the sentinel by riding through cyan hoops.'][s.mode]} Reach the finish alive.</p></div>
 <div class="row">${btn('normal','Skyway','choice'+(!route?' selected':''))}${btn('risk','Rift route · +50% XP','choice'+(route?' selected':''))}</div>
 ${route?'<p>Sharper curves, different pickup lines and more barriers.</p>':''}
 <div class="row">${btn('change',r[0]+' / '+r[1],'secondary')}${btn('launchRide',multiplayer?'Create room':'Start ride')}</div>`,cancel,true)
 for(let i=0;i<5;i++)on('world'+i,()=>{level=Math.min(next(),i*4+3);go()})
 for(let i=0;i<4;i++)on('track'+(4*z+i),()=>{level=4*z+i;go()})
 on('normal',()=>{route=0;go()});on('risk',()=>{route=1;go()})
 on('change',()=>selectRole(go,go))
 on('launchRide',()=>multiplayer?connect(''):begin(Ride.start(level,[{id:0,name:save.name,rank:rank(),role:save.role}],route)))
}
function solo(){selectRole(()=>map(),home)}
function online(){
 modal('online','Squad race · 2–5 riders','Multiplayer',`<p>Ride the same course together. If any rider clears the mission, everyone advances. The highest score wins the race.</p>
 ${btn('host','Create room')}${btn('join','Join room','secondary')}<p>The host picks the course and keeps their tab active.</p>`)
 on('host',()=>selectRole(()=>map(true),online))
 on('join',()=>join())
}
function join(code=''){
 modal('join','Ride with friends','Join room',`<form id="codeForm"><input type="text" id="joinCode" value="${code}" placeholder="CODE" aria-label="Room code" minlength="6" maxlength="6" autocomplete="off" pattern="[a-zA-Z2-9]{6}" required>${btn('joinRide','Choose rider')}</form>`,online)
 $('joinCode').focus()
 $('codeForm').onsubmit=e=>{e.preventDefault();const code=$('joinCode').value.toUpperCase();selectRole(()=>connect(code),()=>join(code))}
}
function connect(code){
 modal('joining','Multiplayer',code?'Connecting':'Opening room',`<p>Setting up the squad…</p>${btn('cancel','Cancel','secondary')}`)
 on('cancel',home)
 try{
  room=new Room(Peer,save.name,code,(kind,v)=>{
    if(kind==='error'){if(screen==='results'&&level===19&&g&&Ride.teamWon(g)){room=null;return}home();modal('error','Multiplayer','Room closed','<p id="msg"></p>'+btn('try','Try again'));$('msg').textContent=v;on('try',online);return}
    if(kind==='lobby')lobby()
    if(kind==='start')begin(v)
    if(kind==='state'&&playing)g=v
    if(kind==='left'&&g){g.players=g.players.filter(p=>p.id!==v.id);announce(v.name+' left the squad')}
    if(kind==='over'&&playing){g=v;finish()}
  },save.role,rank(),level,route)
 }catch{home();announce('Unable to open the room. Please check your connection.')}
}
function lobby(){
 playing=false;paused=false;me=room.id;level=room.level;route=room.route
 $('home').hidden=false;$('race').hidden=true
 modal('lobby','Room code',Ride.names[level],`
 <div class="pin">${room.code}</div>${btn('copy','Copy invite link','choice')}
 <p>${Ride.info(level).task} · ${route?'Rift route':'Skyway'}</p>
 <div class="roster">${room.players.map(p=>`<div class="line">${cleanName(p.name)} ${p.id===me?'(you)':''} ${p.id?'':'· Host'}<span>${roles[p.role][1]}</span></div>`).join('')}</div>
 <small>${room.players.length} / 5 riders · ${room.host?'Keep this tab active':'Waiting for host'}</small>
 ${room.host?btn('start','Start ride','primary',room.players.length<2):''}${btn('leave','Leave room','secondary')}`,leave)
 on('copy',async()=>{
   const url=location.href.split('#')[0]+'#'+room.code
   try{await navigator.clipboard.writeText(url);announce('Link copied')}catch{prompt('Copy this invite link',url)}
 })
 on('start',()=>begin(Ride.start(level,room.players,route)));on('leave',leave)
}


function begin(state){
 g=state;level=g.level;route=g.route
 track=Ride.circuit(level,route);me=room?.id??0
 hide();$('home').hidden=true;$('race').hidden=false
 try{
  scene3D ||= makeScene($('view'),$('effects'))
  scene3D.reset(g,track,save.quality)
 }catch(e){
  console.error(e);home();modal('error','3D graphics','WebGL unavailable','<p>Enable hardware acceleration in your browser and reload to ride.</p>');return
 }
 if(room?.host){room.keys={};room.sync('start',g)}
 dtBank=network=last=seq=latched=keys=rewardUntil=updateAt=0;lastCount=-1;held.clear()
 screen='race';paused=false;playing=true;$('reward').textContent='';$('board').innerHTML=''
 $('mission').querySelector('small').textContent=Ride.names[level]
}
function pause(){
 if(!playing)return
 paused=!room;resetKeys()
 modal('pause',room?'Live squad · race continues':'Solo campaign',room?'Race menu':'Paused',
 `<p>${Ride.info(level).task}. Clear the finish line with at least one heart.</p>
 ${btn('resume','Resume')}${!room?btn('retry','Restart','secondary'):''}
 <div class="row">${btn('prefs','Settings','choice')}${btn('manual','Controls','choice')}</div>
 ${btn('quit',room?'Leave room':'Main menu','secondary')}`,resume)
 on('resume',resume);on('quit',leave);on('retry',()=>begin(Ride.start(level,[{id:0,name:save.name,rank:rank(),role:save.role}],route)))
 on('prefs',()=>settings(pause));on('manual',()=>help(pause))
}
function resume(){hide();screen='race';paused=false;last=0}
function resultLine(p){
 return `<div class="line"><b>${cleanName(p.name)}${p.id===me?' (you)':''}</b><span>${p.score} pts · ${p.end?p.end.toFixed(2)+'s':'DNF'}</span></div>`
}
function finish(){
 if(!playing)return
 playing=false;paused=false
 const p=g.players.find(p=>p.id===me),s=Ride.info(level)
 if(!p)return home()
 const win=Ride.teamWon(g),own=Ride.passed(g,p)
 const stars=win?1+Number(own)+Number(own&&p.hp===p.health):0
 const xp=Math.floor((win?90+stars*50+Math.min(105,p.score/30):Math.min(p.rings,35))*(route?1.5:1))
 const prevRank=rank()
 save.rings+=p.rings;save.drone+=p.drones;save.xp+=xp;save.peak=Math.max(p.peak,save.peak)
 save.record[level]=Math.max(save.record[level],p.score)
 if(win){
   save.wins++
   save.stars[level]=Math.max(save.stars[level],stars)
   save.routes[level]|=1<<route
   if(own)save.times[level]=Math.min(save.times[level]||200000,Math.round(p.end*1000))
 }
 persist();riff(win)
 const finishers=[...g.players].sort((a,b)=>Number(!!b.end)-Number(!!a.end)||b.score-a.score||a.end-b.end)
 const tally=s.mode===1?(p.end||g.t).toFixed(2)+'s / '+s.goal+'s':Ride.objective(g,p)+' / '+s.goal
 const winner=finishers.find(a=>a.end)
 const title=win?(level===19?'Rift reached':'Mission clear'):p.hp?'Target missed':'Board down'
 const continueText=level===19?'Choose ending':win?'Next mission':'Retry'
 const final=win&&level===19
 modal('results',s.title+' · '+(win?'Saved':'Try again'),title,`
 <div class="line"><h3 class="gold">${'★'.repeat(stars)+'☆'.repeat(3-stars)}</h3><b>+${xp} XP${rank()>prevRank?' · Level '+rank()+'!':''}</b></div>
 <div class="detail"><small>${s.task}</small><div class="line"><strong>${tally}</strong><b>${p.score} pts</b></div>
 ${!win?'<p>'+(p.hp?'Complete the objective and reach the finish.':'Jump low barriers and change lanes for tall walls. Use E for your power.')+'</p>':'<p>'+(!own?'Squad clear. Finish your own objective for two stars.':stars===3?'Full health finish. Perfect ride!':'Finish at full health for the third star.')+'</p>'}</div>
 ${room?'<div class="roster">'+(winner?'<small>Race winner · '+cleanName(winner.name)+'</small>':'')+finishers.map(resultLine).join('')+'</div>':''}
 ${final||!room||room.host?btn('advance',continueText):'<p>Waiting for the host to choose a course…</p>'}
 ${!room?btn('again','Course map','secondary'):btn('quit','Leave room','secondary')}`,null)
 on('advance',()=>{
   if(final){room?.close();room=null;chooseEnding();return}
   if(win)level++
   if(room){room.level=level;room.roster()}
   else if(win)map()
   else begin(Ride.start(level,[{id:0,name:save.name,rank:rank(),role:save.role}],route))
 })
 on('again',()=>map());on('quit',leave)
}
function chooseEnding(){
 modal('decision','Final decision · five cores','One last jump',`<p>You have enough energy to remake the skyways. Where will the current flow?</p>
 ${btn('dawn','Restore the city')}${btn('speed','Power the skyways','secondary')}${btn('rift','Cross the rift','secondary',!secret())}
 ${secret()?'':'<p>To cross the rift, earn at least two stars in all five rescue missions. Replay the final course to choose again.</p>'}`,null)
 ;['dawn','speed','rift'].forEach((n,i)=>on(n,()=>ending(i)))
}
function ending(i,replay=false){
 if(!replay){save.endings[i]=1;persist()}
 const end=Ride.endings[i]
 riff(true)
 modal('end','Ending 0'+(i+1)+' / 03 · '+total()+' stars',end[0],`<div class="ending e${i}"></div>
 <p>${end[1]}</p><small>Rift Riders · The end</small>${btn('endBack',replay?'Back to career':'Main menu')}`,null)
 on('endBack',replay?career:home)
}
const bindings={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,Space:4,KeyW:8,ArrowUp:8,ShiftLeft:8,KeyE:16,KeyS:32,ArrowDown:32}
function controls(){
 keys=0;for(const code of held)keys|=bindings[code]
 if(playing)room?.control(keys|latched)
}
function resetKeys(){held.clear();latched=0;controls()}
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){
  if(e.repeat)return
  if(screen==='race')pause()
  else back?.()
  return
 }
 if(!playing||screen!=='race'||!bindings[e.code])return
 e.preventDefault()
 if(!e.repeat){held.add(e.code);latched|=bindings[e.code];controls()}
})
window.addEventListener('keyup',e=>{if(held.delete(e.code))controls()})
window.addEventListener('blur',()=>{resetKeys();if(playing&&!room&&screen==='race')pause()})
window.addEventListener('pagehide',()=>room?.close())
function render(dt,now){
 const p=g.players.find(p=>p.id===me);if(!p)return
 scene3D.frame(g,me,dt,now,save.shake)
 const s=Ride.info(level)
 for(const e of g.events){
  if(e.seq<=seq)continue
  seq=e.seq
  if(e.id!==me)continue
  const type=e.type
  if(['gate','drone','pad','cell','heart','ring'].includes(type))scene3D.burst(type)
  if(type==='ring'){
    tone(710+40*(p.streak%8),.146,'sine',.052)
    if(p.streak%8!==0)continue
  }
  else if(type==='jump'){tone(150,.26,'triangle',.087,0,670);continue}
  else if(type==='hit')tone(155,.28,'sawtooth',.07,0,28)
  else tone(415,.26,'triangle',.1,0,1220)
  const msg={ring:p.streak%24===0?'SURGE!':p.streak+' CHAIN',gate:'CORE HIT +250',drone:'DRONE SAVED',pad:'BOOST!',ability:roles[p.role][3],heart:'REPAIR',cell:'FULL BOOST',hit:'HIT!',finish:'FINISH!'}[type]
  if(msg){$('reward').textContent=msg;rewardUntil=now+.66}
 }
 if(now>rewardUntil)$('reward').textContent=''
 const countdown=Math.ceil(-g.t)
 if(countdown!==lastCount&&countdown>=0){tone(countdown?440:880,.22,'triangle',.12);lastCount=countdown}
 $('counter').textContent=countdown>0?countdown:g.t<.7?'RIDE!':!p.hp?'DOWN':p.end?'FINISHED':''
 $('hit').style.opacity=save.shake?p.stun:0
 $('progress').firstChild.style.transform='scaleX('+p.z/s.length+')'
 if(now<updateAt)return
 updateAt=now+.045
 const val=Ride.objective(g,p)
 const objective=s.mode===3&&p.gates>=s.goal?'Boss cleared · Finish!':s.mode===1?'Beat '+s.goal+'s':['Rings','','Drones','Gates'][s.mode]+' '+val+' / '+s.goal
 $('mission').querySelector('b').textContent=objective
 $('hearts').textContent='♥'.repeat(p.hp)+'♡'.repeat(p.health-p.hp)
 $('timer').textContent=(g.grace?'+'+g.grace.toFixed(1):Math.max(0,g.t).toFixed(1))+'s'
 $('velocity').querySelector('strong').textContent=Math.round(p.speed*3.6)
 $('velocity').querySelector('i').style.transform='scaleX('+p.fuel/100+')'
 $('points').innerHTML=p.score+' <span class="gold">×'+Math.min(5,1+Math.floor(p.streak/8))+'</span>'
 $('skill').innerHTML='<small>E · '+roles[p.role][3]+'</small>'+(p.power>0?'Active':p.cd?Math.ceil(p.cd)+'s':'Ready')
 if(room)$('board').innerHTML=[...g.players].sort((a,b)=>b.score-a.score).map(q=>'<div><span>'+(q.id===me?'You':cleanName(q.name))+'</span><b class="gold">'+(q.hp?q.score:'Down')+'</b></div>').join('')
}
function loop(ms){
 requestAnimationFrame(loop)
 if(!playing||paused)return
 const dt=last?clip((ms-last)/1000,0,.32):0;last=ms
 network+=dt;beat()
 if(!room||room.host){
   dtBank+=dt
   const inputs=room?room.keys:{}
   inputs[0]=keys|latched
   while(dtBank>=1/60){
     Ride.step(g,track,inputs,1/60)
     latched=0;inputs[0]=keys;dtBank-=1/60
   }
   if(g.done){room?.sync('over',g);finish();return}
   if(room&&network>=.05){room.sync('state',g);network%=.05}
 }else if(network>.055){
   room.control(keys|latched);latched=0;network=0
 }
 render(Math.max(.001,dt),ms/1000)
}
on('solo',solo);on('multi',online);on('profile',profile);on('career',career)
on('settingsBtn',()=>settings());on('pauseBtn',pause);on('help',()=>help())
on('soundBtn',()=>{save.sound=!save.sound;soundOn();persist()})
on('fullBtn',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{announce('Use the full screen shortcut in your browser.')}
})
hudName();requestAnimationFrame(loop)
const invite=location.hash.slice(1).toUpperCase()
if(/^[A-HJ-NP-Z2-9]{6}$/.test(invite))join(invite)

