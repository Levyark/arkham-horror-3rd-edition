import {createServer} from 'node:http'
import {readFile,readFileSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'
import {WebSocketServer} from 'ws'
import {publicArt,cardFile} from './library.js'
import {check,preview,apply,view,image,catalog} from './engine.js'
import {elapsed} from './history.js'
import {store} from './store.js'
const db=store(process.env.ARKHAM_DB||'private/rooms.sqlite')
const files=new Map([['/','client/index.html'],...publicArt,['/rules.json','private/rules.json']])
for(const name of ['app.js','board.js','turn.js','effects.js','presentation.js','styles.css'])files.set('/'+name,'client/'+name)
const art=readdirSync('private/art')
const figures=art.filter(n=>/^[a-z0-9-]+\.glb$/.test(n)).map(n=>n.slice(0,-4))
for(const name of art)if(/\.(pdf|webp|obj|glb)$/.test(name))files.set('/art/'+name,'private/art/'+name)
for(const name of ['build/three.module.js','build/three.core.js','examples/jsm/controls/OrbitControls.js','examples/jsm/loaders/OBJLoader.js'])files.set('/'+name.split('/').pop(),'node_modules/three/'+name)
files.set('/GLTFLoader.js','node_modules/three/examples/jsm/loaders/GLTFLoader.js')
for(const name of ['BufferGeometryUtils','SkeletonUtils'])files.set('/utils/'+name+'.js','node_modules/three/examples/jsm/utils/'+name+'.js')
const mime={'.png':'image/png','.glb':'model/gltf-binary','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webp':'image/webp','.pdf':'application/pdf','.obj':'text/plain'}
const server=createServer((req,res)=>{
 let path;try{path=files.get(decodeURIComponent(req.url.split('?')[0]))}catch{}
 if(req.url.split('?')[0]==='/catalog.json')return res.writeHead(200,{'Content-Type':mime['.json'],'Cache-Control':'no-cache'}).end(JSON.stringify(catalog))
 if(req.url==='/figures.json')return res.writeHead(200,{'Content-Type':mime['.json'],'Cache-Control':'no-cache'}).end(JSON.stringify(figures))
 if(!path)return res.writeHead(404).end()
 readFile(path,(err,data)=>{
  if(err)return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':path.startsWith('private/art/')?'private,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});res.end(data)
 })
})
const ws=new WebSocketServer({server,path:'/mesa',maxPayload:12000,verifyClient:({origin,req})=>origin===`http://${req.headers.host}`||origin===`https://${req.headers.host}`})
function send(socket,msg){if(socket.readyState===1)socket.send(JSON.stringify(msg))}
function broadcast(room,reset=false){
 const online=[...new Set([...room.clients].map(c=>c.seat))]
 for(const c of room.clients){
  if(reset)c.prev=null
  const state={...view(room.game,c.seat),online,elapsed:elapsed(room)},patch={}
  for(const [key,val] of Object.entries(state))if(!c.prev||JSON.stringify(c.prev[key])!==JSON.stringify(val))patch[key]=val
  send(c,{patch,reset});c.prev=state
 }
}
ws.on('connection',socket=>{
 let room,seat,window=0,num=0;socket.alive=true;socket.on('pong',()=>socket.alive=true);socket.on('error',()=>socket.terminate())
 socket.on('message',raw=>{
  let msg
  try{
   if(Date.now()-window>1000){window=Date.now();num=0}check(++num<100,'Muitos pedidos')
   msg=JSON.parse(raw);check(msg&&typeof msg.a==='string');
   if(!room){
    const session=db.enter(msg);room=session.room;socket.seat=seat=session.seat;room.clients.add(socket);send(socket,{welcome:{code:room.game.code,seat,token:session.token}})
   }else if(msg.a==='preview'){
    return send(socket,{plan:preview(room.game,seat,msg.command),revision:room.game.revision,request:msg.request})
   }else if(msg.a==='image'){
    const file=image(room.game,seat,msg);let data=''
    try{data=readFileSync(cardFile(file)).toString('base64')}catch{}
    return send(socket,{picture:msg.id,data,png:file?.endsWith('.png'),side:room.game.table.find(t=>t.id===msg.id)?.side??'front'})
   }else db.save(room,apply(room.game,seat,msg))
   broadcast(room,msg.a==='undo')
  }catch(e){
   if(e.review)return send(socket,{review:e.review,command:msg.a==='preview'?msg.command:msg,preview:msg.a==='preview'})
   send(socket,{error:e.code||e instanceof SyntaxError||e instanceof TypeError?'Não foi possível processar o pedido':e.message})}
 })
 socket.on('close',()=>{if(room){room.clients.delete(socket);broadcast(room);db.drop(room)}})
})
setInterval(()=>{for(const c of ws.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},25000).unref()
const host=process.env.HOST||'127.0.0.1'
server.listen(Number(process.env.PORT||4173),host,()=>console.log(`Arkham Experimental · http://${host}:${server.address().port}`))
