const R=require('../engine.js')
const test=require('node:test')
const assert=require('node:assert/strict')
const group=Array.from({length:5},(_,i)=>({name:'Rider'+i,role:i,rank:1,id:i}))
// A simulated rider follows the next ring line via the same six input bits as a real player.
function play(level,route,role){
 const track=R.circuit(level,route),g=R.start(level,[group[role]],route),p=g.players[0]
 const lines=track.filter(o=>o.k!=='wall'&&o.k!=='low'&&o.k!=='cell')
 let next=0
 for(let i=0;i<60*120&&!g.done;i++){
   while(next<lines.length&&lines[next].z-p.z<1)next++
   const lane=lines[next]?.lane??0
   const jump=track.slice(p.cursor,p.cursor+12).some(o=>o.k==='low'&&o.z-p.z<Math.max(7,p.speed*.43)&&o.lane===lane)
   const key=(p.lane<lane?2:p.lane>lane?1:0)|(jump?4:0)|(level%4===1?8:0)|(!p.cd?16:0)
   R.step(g,track,{[p.id]:key},1/60)
 }
 return [g,p]
}
for(let level=0;level<20;level++){
 test(R.names[level]+' can be cleared on both routes',()=>{
  for(let route=0;route<2;route++){
   const [g,p]=play(level,route,level%5)
   assert.ok(g.done)
   assert.ok(R.passed(g,p),JSON.stringify(p))
  }
 })
}
test('unattended rider can lose without soft-locking',()=>{
 const g=R.start(19,[group[0]]),track=R.circuit(19)
 for(let i=0;i<7500&&!g.done;i++)R.step(g,track,{},1/60)
 assert.ok(g.done&&!R.teamWon(g))
})
test('guardian protects five and medic can revive a fallen player',()=>{
 const g=R.start(0,group)
 g.t=0
 g.players[1].hp=0
 R.step(g,[],{2:16,3:16},1/60)
 assert.equal(g.players[1].hp,1)
 assert.ok(g.players.every(p=>p.shield>0))
})
test('ability cooldown and ring streak',()=>{
 const g=R.start(0,group)
 g.t=0
 R.step(g,Array.from({length:24},()=>({z:0,k:'ring',lane:1})),{1:16},1/60)
 assert.equal(g.players[1].rings,24)
 assert.equal(g.players[0].rings,0)
 assert.ok(g.players[1].boost>0&&g.players[1].shield>0)
 R.step(g,[],{},1/60);R.step(g,[],{1:16},1/60)
 assert.ok(g.players[1].cd<16)
})
