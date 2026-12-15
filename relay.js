// Peer-compatible data channels for the optional server.cjs.
if(document.querySelector('meta[name="room-server"]')){
 class Events{
   constructor(){this.handlers={}}
   on(key,fn){this.handlers[key]=fn}
   fire(key,data){this.handlers[key]?.(data)}
 }
 class Link extends Events{
   constructor(server,to){super();this.server=server;this.to=to;this.open=false}
   send(data){if(this.open)this.server.write({to:this.to,data})}
   close(){this.server.write({to:this.to,bye:true});this.drop()}
   drop(){this.open=false;this.server.links.delete(this.to);this.fire('close')}
 }
 window.Peer=class extends Events{
  constructor(host){
   super();this.links=new Map()
   this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/relay')
   this.ws.onopen=()=>this.write({host})
   this.ws.onmessage=e=>{
    const m=JSON.parse(e.data)
    if(m.id)return this.fire('open',m.id)
    if(m.error)return this.fire('error',{type:m.error})
    if(m.link){this.links.set(m.from,new Link(this,m.from));this.fire('connection',this.links.get(m.from))}
    const c=this.links.get(m.from)
    if(!c)return
    if(m.bye)return c.drop()
    if(m.link||m.ready){c.open=true;c.fire('open')}
    else c.fire('data',m.data)
   }
   this.ws.onclose=()=>{for(const c of this.links.values())c.drop();this.fire('error',{type:'relay-closed'})}
  }
  write(m){if(this.ws.readyState===1)this.ws.send(JSON.stringify(m))}
  connect(to){const c=new Link(this,to);this.links.set(to,c);this.write({to,link:true});return c}
  destroy(){this.ws.close()}
 }
}
