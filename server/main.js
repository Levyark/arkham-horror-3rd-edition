import {resourcePath,databasePath} from './paths.js'
import {createServer} from 'node:http'
import {existsSync,readFile,readFileSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'
import {WebSocketServer} from 'ws'
import {publicArt,cardFile} from './library.js'
import {catalog,cardIndex} from './engine.js'
import {openSession} from './session.js'
import {store} from './store.js'
const db=store(databasePath())
const files=new Map([['/','client/index.html'],...publicArt,['/rules.json','private/rules.json']])
for(const name of ['app.js','platform.js','board.js','turn.js','effects.js','presentation.js','styles.css','visual.css','hand.js'])files.set('/'+name,'client/'+name)
const art=readdirSync(resourcePath('private/art'))
const figures=art.filter(n=>/^[a-z0-9-]+\.glb$/.test(n)).map(n=>n.slice(0,-4))
for(const name of art)if(/\.(pdf|webp|obj|glb)$/.test(name))files.set('/art/'+name,'private/art/'+name)
for(const name of ['build/three.module.js','build/three.core.js','examples/jsm/controls/OrbitControls.js','examples/jsm/loaders/OBJLoader.js'])files.set('/'+name.split('/').pop(),'node_modules/three/'+name)
files.set('/GLTFLoader.js','node_modules/three/examples/jsm/loaders/GLTFLoader.js')
for(const name of ['BufferGeometryUtils','SkeletonUtils'])files.set('/utils/'+name+'.js','node_modules/three/examples/jsm/utils/'+name+'.js')
// Efeitos: só entram na lista os módulos, sons e modelos que o cliente pede.
const expose=(from,to,pattern)=>{if(existsSync(resourcePath(from)))for(const name of readdirSync(resourcePath(from)))if(pattern.test(name))files.set(to+name,from+'/'+name)}
expose('client/efeitos','/efeitos/',/^[a-z0-9-]+\.js$/)
expose('client/efeitos','/',/^[a-z]+\.bin$/)
expose('client/fontes','/fontes/',/^[a-z0-9-]+\.woff2$/)
expose('client/efeitos/jogo','/efeitos/jogo/',/^[a-z0-9-]+\.(js|css)$/)
expose('client/efeitos/sons','/sons/',/^[a-z0-9-]+\.ogg$/)
for(const kind of ['monstros','investigadores'])expose('private/art/'+kind,'/'+kind+'/',/^[a-z0-9-]+\.glb$/)
for(const kind of ['postprocessing','shaders','loaders','utils'])expose('node_modules/three/examples/jsm/'+kind,'/three-addons/'+kind+'/',/^[A-Za-z0-9]+\.js$/)
const mime={'.woff2':'font/woff2','.ogg':'audio/ogg','.bin':'application/octet-stream','.png':'image/png','.glb':'model/gltf-binary','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webp':'image/webp','.pdf':'application/pdf','.obj':'text/plain'}
const server=createServer((req,res)=>{
 let path;try{path=files.get(decodeURIComponent(req.url.split('?')[0]))}catch{}
 if(req.url.split('?')[0]==='/catalog.json')return res.writeHead(200,{'Content-Type':mime['.json'],'Cache-Control':'no-cache'}).end(JSON.stringify(catalog))
 if(req.url==='/cards.json')return res.writeHead(200,{'Content-Type':mime['.json'],'Cache-Control':'no-cache'}).end(JSON.stringify(cardIndex))
 if(req.url==='/figures.json')return res.writeHead(200,{'Content-Type':mime['.json'],'Cache-Control':'no-cache'}).end(JSON.stringify(figures))
 if(!path)return res.writeHead(404).end()
 readFile(resourcePath(path),(err,data)=>{
  if(err)return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':path.startsWith('private/art/')?'private,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});res.end(data)
 })
})
const ws=new WebSocketServer({server,path:'/mesa',maxPayload:12000,verifyClient:({origin,req})=>origin===`http://${req.headers.host}`||origin===`https://${req.headers.host}`})
function send(socket,msg){if(socket.readyState===1)socket.send(JSON.stringify(msg))}
ws.on('connection',socket=>{
 const session=openSession(db,msg=>send(socket,msg),file=>readFileSync(cardFile(file)).toString('base64'))
 let window=0,num=0
 socket.alive=true
 socket.on('pong',()=>socket.alive=true)
 socket.on('error',()=>socket.terminate())
 socket.on('message',raw=>{
  if(Date.now()-window>1000){window=Date.now();num=0}
  if(++num>=100)return send(socket,{error:'Muitos pedidos'})
  let message
  try{message=JSON.parse(raw)}catch{return send(socket,{error:'Não foi possível processar o pedido'})}
  session.receive(message)
 })
 socket.on('close',session.close)
})
setInterval(()=>{for(const c of ws.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},25000).unref()
const host=process.env.HOST||'127.0.0.1'
server.listen(Number(process.env.PORT||4173),host,()=>console.log(`Arkham Experimental · http://${host}:${server.address().port}`))
