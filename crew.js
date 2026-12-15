// Each guest has one reliable WebRTC connection to the host.
// Only controls travel upstream. The host owns the roster, clock, course and scores.
function roomCode(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),i=>alphabet[i%32]).join('')
}
function cleanName(s){
  return String(s||'').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}_ -]/gu,'').trim().slice(0,12)||'Rider'
}
class Room {
  constructor(Peer,name,code,notify,role,rank,level,route) {
    this.notify=notify;this.level=level;this.route=route
    this.host=!code
    this.code=code||roomCode()
    this.id=this.host?0:-1
    this.players=this.host?[{name:cleanName(name),id:0,role,rank}]:[]
    this.links=new Map()
    this.keys={}
    this.busy=false
    const address='riftriders-v1-'+this.code
    const peer=this.peer=this.host?new Peer(address):new Peer()
    this.deadline=setTimeout(()=>this.fail('The room took too long to connect. Check the code and your network.'),18000)
    peer.on('open',()=>{
      if(this.closed||this.opened)return
      this.opened=true
      if(this.host){
        clearTimeout(this.deadline)
        this.notify('lobby')
      }else{
        const c=this.up=peer.connect(address,{reliable:true,serialization:'json'})
        c.on('open',()=>c.send({type:'join',name:cleanName(name),role,rank}))
        c.on('data',m=>this.receive(m))
        c.on('close',()=>this.fail('The host has closed the room or lost connection.'))
        c.on('error',()=>this.fail('Lost the connection to the host.'))
      }
    })
    peer.on('connection',c=>this.accept(c))
    peer.on('disconnected',()=>{
      if(this.closed)return
      if(!this.opened)return this.fail('Can’t reach the room service. Please try again.')
      setTimeout(()=>{if(!this.closed && !peer.destroyed && peer.disconnected)peer.reconnect()},1400)
    })
    peer.on('error',e=>{
      if(this.closed)return
      if(this.opened && (this.host||this.id!==-1) && ['network','peer-unavailable','webrtc','socket-error'].includes(e.type))return
      this.fail(e.type==='peer-unavailable'?'No room found. Check the code and make sure the host is online.':
        e.type==='unavailable-id'?'That code is already taken. Create a new room.':'Couldn’t connect. Check your network and try again.')
    })
  }
  accept(c) {
    if(!this.host || this.closed){c.close();return}
    let slot=-1
    const expire=setTimeout(()=>{if(slot===-1)c.close()},13000)
    const leave=()=>{
      clearTimeout(expire)
      if(this.closed || this.links.get(slot)!==c)return
      this.links.delete(slot);delete this.keys[slot]
      const player=this.players.find(p=>p.id===slot)
      this.players=this.players.filter(p=>p.id!==slot)
      this.notify('left',player)
      if(!this.busy)this.roster()
    }
    c.on('error',leave);c.on('close',leave)
    c.on('data',m=>{
      if(!c.open||!m||this.closed)return
      if(slot===-1){
        if(m.type!=='join'||typeof m.name!=='string')return c.close()
        clearTimeout(expire)
        if(this.busy||this.players.length>=5){
          c.send({type:'denied',reason:this.busy?'busy':'full'})
          setTimeout(()=>c.close(),700)
          return
        }
        slot=[1,2,3,4].find(i=>!this.links.has(i))
        this.players.push({id:slot,name:cleanName(m.name),role:Ride.clip(m.role|0,0,4),rank:Ride.clip(m.rank|0,1,99)})
        this.links.set(slot,c)
        c.send({type:'welcome',id:slot})
        this.roster()
      }else if(this.links.get(slot)===c && Number.isInteger(m.keys)){
        this.keys[slot]=m.keys&63
      }
    })
  }
  receive(m){
    if(this.closed||!m)return
    if(m.type==='denied')return this.fail(m.reason==='busy'?'This round is underway. Join when the host returns to the lobby.':'The room is full. Five riders are already in.')
    if(m.type==='welcome'&&Number.isInteger(m.id)&&m.id>0&&m.id<5)this.id=m.id
    if(this.id===-1)return
    if(m.type==='lobby' && Array.isArray(m.players)){
      if(!m.players.some(p=>p?.id===this.id))return this.fail('The room has closed.')
      clearTimeout(this.deadline)
      this.level=Ride.clip(m.level|0,0,19);this.route=m.route===1?1:0
      this.players=m.players.slice(0,5).map(p=>({id:p.id&7,name:cleanName(p.name),role:Ride.clip(p.role|0,0,4),rank:Ride.clip(p.rank|0,1,99)}))
      this.busy=false
      this.notify('lobby')
    }
    if(['start','state','over'].includes(m.type)&&typeof m.data==='string'&&m.data.length<24000){
      let g
      try{g=JSON.parse(m.data)}catch{return}
      if(!Array.isArray(g?.players)||g.players.length>5||!Number.isInteger(g.level)||g.level<0||g.level>19||!Array.isArray(g.events)||g.events.length>20||!g.players.some(p=>p.id===this.id))return
      if(g.players.some(p=>!Number.isInteger(p.id)||p.id<0||p.id>4||!Number.isInteger(p.role)||p.role<0||p.role>4||!Number.isFinite(p.z)||p.z<0||p.z>3000||!Number.isInteger(p.cursor)||p.cursor<0||!Number.isInteger(p.hp)||p.hp>6||p.hp<0||!Number.isInteger(p.health)||p.health>6||p.health<p.hp))return
      g.players.forEach(p=>p.name=cleanName(p.name))
      if(m.type==='start')this.busy=true
      if(this.busy)this.notify(m.type,g)
    }
  }
  send(m){
    for(const c of this.links.values()){
      if(c.open && (m.type!=='state'||(c.dataChannel?.bufferedAmount||0)<24000))c.send(m)
    }
  }
  control(keys){
    if(this.host)this.keys[0]=keys
    else if(this.up?.open)this.up.send({keys})
  }
  roster(){
    this.busy=false
    this.send({type:'lobby',players:this.players,level:this.level,route:this.route})
    this.notify('lobby')
  }
  sync(type,g){
    if(type==='start')this.busy=true
    this.send({type,data:JSON.stringify(g,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)})
  }
  fail(msg){
    if(this.closed)return
    this.close();this.notify('error',msg)
  }
  close(){
    this.closed=true;clearTimeout(this.deadline)
    this.peer.destroy()
  }
}
