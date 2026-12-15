// Optional same-origin room relay for LANs and WebSocket-capable Node hosts.
// The static game continues to work on ordinary file hosting via PeerJS.
const fs=require('node:fs'), path=require('node:path'), http=require('node:http')
const {randomUUID}=require('node:crypto')
const {WebSocketServer}=require('ws')
const mime={'.css':'text/css','.html':'text/html','.js':'application/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'}
const site=http.createServer((req,res)=>{
 let file=req.url.split('?')[0].slice(1)||'index.html'
 if(!/^(vendor\/)?[a-zA-Z0-9.-]+$/.test(file)||!mime[path.extname(file)]){res.writeHead(404).end();return}
 fs.readFile(path.join(__dirname,file),(err,data)=>{
   if(err)return res.writeHead(404).end()
   res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache'})
   res.end(file==='index.html'?data.toString().replace('<head>','<head><meta name="room-server" content="local">'):data)
 })
})
const sockets=new WebSocketServer({server:site,path:'/relay',maxPayload:30000})
const pool=new Map()
sockets.on('connection',(ws,req)=>{
 let origin
 try{origin=new URL(req.headers.origin)}catch{return ws.close()}
 if(origin.host!==req.headers.host)return ws.close()
 let id,links=new Set(),alive=true
 ws.on('pong',()=>alive=true)
 const timer=setInterval(()=>{if(!alive)return ws.terminate();alive=false;ws.ping()},25000)
 const send=m=>{if(ws.readyState===1&&ws.bufferedAmount<100000)ws.send(JSON.stringify(m))}
 ws.on('message',data=>{
   let m;try{m=JSON.parse(data)}catch{return ws.close()}
   if(!m||typeof m!=='object')return
   if(!id){
     const key=m.host||randomUUID()
     if(typeof key!=='string'||m.host&&!/^[a-z]+-v1-[A-Z2-9]{6}$/.test(key)||pool.has(key))return send({error:'unavailable-id'})
     id=key;pool.set(id,{links,send,host:!!m.host});return send({id})
   }
   const peer=pool.get(m.to)
   if(m.link){
     if(!peer?.host||pool.get(id).host||links.size||peer.links.size>=8)return send({error:'peer-unavailable'})
     peer.links.add(id);links.add(m.to)
     peer.send({from:id,link:true});return send({from:m.to,ready:true})
   }
   if(!peer||!links.has(m.to))return
   if(m.bye){peer.links.delete(id);links.delete(m.to);return peer.send({from:id,bye:true})}
   peer.send({from:id,data:m.data})
 })
 ws.on('close',()=>{
   clearInterval(timer);if(!id)return
   pool.delete(id)
   for(const key of links){const p=pool.get(key);p?.links.delete(id);p?.send({from:id,bye:true})}
 })
})
site.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Game and relay listening on',site.address().port))
