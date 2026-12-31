import {resourcePath,databasePath} from './paths.js'
import {createServer} from 'node:http'
import {createWriteStream,existsSync,readFile,readFileSync,readdirSync,unlinkSync} from 'node:fs'
import {extname,join} from 'node:path'
import {WebSocketServer} from 'ws'
import {publicArt,cardArtStems,bibCards,setCardResolver} from './library.js'
import {catalog,cardIndex,cards} from './engine.js'
import {openSession} from './session.js'
import {store} from './store.js'
import {createAssetManager} from './assets.js'
import {createMultiplayerManager} from './multiplayer.js'

const db=store(databasePath())
const rules=existsSync(resourcePath('private/rules.json'))
 ?JSON.parse(readFileSync(resourcePath('private/rules.json'),'utf8'))
 :{pages:[],glossary:[]}
const assets=createAssetManager({catalog,cards,rules,bibCards,cardArtStems,publicArt})
setCardResolver(assets.resolveCardImage)

const files=new Map([['/','client/index.html'],['/rules.json','private/rules.json']])
for(const name of ['app.js','platform.js','board.js','map-choice.js','turn.js','effects.js','presentation.js','styles.css','visual.css','hand.js','stats.js','setup.js'])files.set('/'+name,'client/'+name)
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
for(const kind of ['postprocessing','shaders','loaders','utils'])expose('node_modules/three/examples/jsm/'+kind,'/three-addons/'+kind+'/',/^[A-Za-z0-9]+\.js$/)

const mime={'.woff2':'font/woff2','.ogg':'audio/ogg','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json; charset=utf-8','.webp':'image/webp','.pdf':'application/pdf','.obj':'text/plain','.txt':'text/plain; charset=utf-8'}
const secHeaders={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'}

function isLocalHostOnly(req){
 const addr=req.socket?.remoteAddress||''
 const loopback=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(addr)
 if(!loopback)return false
 for(const h of ['cf-connecting-ip','x-forwarded-for','x-real-ip','forwarded','true-client-ip']){
  if(req.headers[h])return false
 }
 const host=String(req.headers.host||'')
 return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host)
}

function sendJSON(res,status,body){
 res.writeHead(status,{'Content-Type':mime['.json'],'Cache-Control':'no-store',...secHeaders})
 res.end(JSON.stringify(body))
}

function readJsonBody(req,maxBytes=64*1024*1024){
 return new Promise((resolve,reject)=>{
  let total=0
  const chunks=[]
  req.on('data',chunk=>{
   total+=chunk.length
   if(total>maxBytes){reject(Object.assign(new Error('Corpo da requisição excede o limite.'),{status:413}));req.destroy();return}
   chunks.push(chunk)
  })
  req.on('end',()=>{
   if(!chunks.length)return resolve({})
   try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}
   catch{reject(Object.assign(new Error('JSON inválido.'),{status:400}))}
  })
  req.on('error',reject)
 })
}

function streamBodyToFile(req,destPath,maxBytes=2500*1024*1024){
 return new Promise((resolve,reject)=>{
  let total=0,failed=false
  const out=createWriteStream(destPath)
  const fail=err=>{
   if(failed)return
   failed=true
   out.destroy()
   try{unlinkSync(destPath)}catch{}
   reject(err)
  }
  req.on('data',chunk=>{
   total+=chunk.length
   if(total>maxBytes){
    fail(Object.assign(new Error('Arquivo excede o limite permitido (2,5 GB).'),{status:413}))
    req.destroy()
   }
  })
  req.on('error',fail)
  out.on('error',fail)
  out.on('finish',()=>{if(!failed)resolve(total)})
  req.pipe(out)
 })
}

function serveFile(res,fullPath,contentType,cachePrivate=false){
 readFile(fullPath,(err,data)=>{
  if(err)return res.writeHead(404).end()
  res.writeHead(200,{
   'Content-Type':contentType||mime[extname(fullPath).toLowerCase()]||'application/octet-stream',
   'Cache-Control':cachePrivate?'private,max-age=86400':'no-cache',
   ...secHeaders,
  })
  res.end(data)
 })
}

let activePort=Number(process.env.PORT||4173)
const lanServers=[]
const wss=new WebSocketServer({noServer:true,maxPayload:12000})

const mp=createMultiplayerManager({
 getPort:()=>activePort,
 binDir:join(assets.artRoot,'bin'),
 onLanToggle:async(enable,addresses)=>{
  await closeLanServers()
  if(!enable)return
  for(const info of addresses){
   await new Promise((resolve,reject)=>{
    const srv=createServer(handleRequest)
    srv.on('upgrade',handleUpgrade)
    srv.on('error',err=>{
     if(err.code==='EADDRINUSE'||err.code==='EADDRNOTAVAIL')return resolve()
     reject(err)
    })
    srv.listen(activePort,info.address,()=>{lanServers.push(srv);resolve()})
   })
  }
 },
})

function closeLanServers(){
 const pending=lanServers.splice(0).map(srv=>new Promise(res=>{
  try{srv.close(()=>res())}catch{res()}
 }))
 return Promise.all(pending)
}

async function handleApi(req,res,pathname,url){
 const method=req.method||'GET'

 // Status público (seguro): não expõe caminhos do disco nem controles administrativos.
 if(pathname==='/api/assets/status'&&method==='GET'){
  const s=assets.getStatus()
  return sendJSON(res,200,{...s,isHostClient:isLocalHostOnly(req)})
 }

 // A partir daqui, apenas o anfitrião local (loopback sem cabeçalhos de túnel/proxy).
 if(!isLocalHostOnly(req)){
  return sendJSON(res,403,{error:'Acesso permitido apenas no computador anfitrião (localhost).'})
 }

 try{
  if(pathname==='/api/assets/manifest'&&method==='GET'){
   return sendJSON(res,200,assets.getManifest({
    category:url.searchParams.get('category')||'',
    query:url.searchParams.get('query')||'',
    missingOnly:url.searchParams.get('missing')==='1',
    limit:Number(url.searchParams.get('limit')||150),
    offset:Number(url.searchParams.get('offset')||0),
   }))
  }
  if(pathname==='/api/assets/guide'&&method==='GET'){
   const fmt=url.searchParams.get('format')||'txt'
   if(fmt==='json'){
    res.writeHead(200,{'Content-Type':mime['.json'],'Content-Disposition':'attachment; filename="manifesto-artes-arkham.json"','Cache-Control':'no-store',...secHeaders})
    return res.end(JSON.stringify(assets.getGuideJson(),null,2))
   }
   res.writeHead(200,{'Content-Type':mime['.txt'],'Content-Disposition':'attachment; filename="guia-artes-arkham.txt"','Cache-Control':'no-store',...secHeaders})
   return res.end(assets.getGuideText())
  }
  if(pathname==='/api/assets/upload-zip'&&method==='POST'){
   const overwrite=url.searchParams.get('overwrite')!=='0'
   const tmpZip=assets.getPackTempZipPath()
   if(typeof req.setTimeout==='function')req.setTimeout(0)
   const bytes=await streamBodyToFile(req,tmpZip)
   if(bytes<22){
    try{unlinkSync(tmpZip)}catch{}
    return sendJSON(res,400,{error:'Arquivo ZIP vazio ou inválido.'})
   }
   const job=assets.startZipJob(tmpZip,{overwrite})
   return sendJSON(res,202,{jobId:job.id,job})
  }
  if(pathname.startsWith('/api/assets/job/')&&method==='GET'){
   const id=pathname.slice('/api/assets/job/'.length)
   const job=assets.getJob(id)
   if(!job)return sendJSON(res,404,{error:'Tarefa não encontrada.'})
   return sendJSON(res,200,job)
  }
  if(pathname==='/api/assets/upload-batch'&&method==='POST'){
   const body=await readJsonBody(req)
   const out=assets.installBatch(Array.isArray(body.files)?body.files:[],{overwrite:body.overwrite!==false})
   return sendJSON(res,200,out)
  }
  if(pathname==='/api/assets/import-folder'&&method==='POST'){
   const body=await readJsonBody(req,64*1024)
   const job=assets.startFolderJob(body.path,{overwrite:body.overwrite!==false})
   return sendJSON(res,202,{jobId:job.id,job})
  }
  if(pathname==='/api/assets/rescan'&&method==='POST'){
   return sendJSON(res,200,assets.rescan())
  }
  if(pathname==='/api/assets/clear'&&method==='POST'){
   const body=await readJsonBody(req,64*1024)
   return sendJSON(res,200,assets.clearPack(body.category||null))
  }

  // Controle nativo de multiplayer do anfitrião
  if(pathname==='/api/host/status'&&method==='GET'){
   return sendJSON(res,200,mp.getStatus())
  }
  if(pathname==='/api/host/tunnel/start'&&method==='POST'){
   return sendJSON(res,200,await mp.startTunnel())
  }
  if(pathname==='/api/host/tunnel/stop'&&method==='POST'){
   return sendJSON(res,200,mp.stopTunnel())
  }
  if(pathname==='/api/host/install-cloudflared'&&method==='POST'){
   return sendJSON(res,200,await mp.installBinary())
  }
  if(pathname==='/api/host/lan/toggle'&&method==='POST'){
   const body=await readJsonBody(req,16*1024)
   return sendJSON(res,200,await mp.toggleLan(body.enabled))
  }
  if(pathname==='/api/host/rooms'&&method==='GET'){
   return sendJSON(res,200,{rooms:db.listRooms()})
  }
  if(pathname==='/api/host/reopen'&&method==='POST'){
   const body=await readJsonBody(req,16*1024)
   return sendJSON(res,200,db.reopenHost(body.code))
  }
  if(pathname==='/api/host/rejoin'&&method==='POST'){
   const body=await readJsonBody(req,16*1024)
   return sendJSON(res,200,db.issueRejoin(body.code,body.seat??0))
  }
  return sendJSON(res,404,{error:'Rota não encontrada.'})
 }catch(err){
  return sendJSON(res,err.status||400,{error:err.message||'Falha ao processar o pedido.'})
 }
}

function handleRequest(req,res){
 let url,pathname
 try{
  url=new URL(req.url||'/',`http://${req.headers.host||'127.0.0.1'}`)
  pathname=decodeURIComponent(url.pathname)
 }catch{
  return res.writeHead(400).end()
 }
 if(pathname.startsWith('/api/')){
  handleApi(req,res,pathname,url)
  return
 }
 if(pathname==='/catalog.json')return sendJSON(res,200,catalog)
 if(pathname==='/cards.json')return sendJSON(res,200,cardIndex)
 if(pathname==='/figures.json')return sendJSON(res,200,assets.listFigures())
 if(pathname.startsWith('/art/')){
  const hit=assets.resolvePublicArt(pathname.slice(5))
  if(!hit)return res.writeHead(404).end()
  return serveFile(res,hit.path,hit.mime,true)
 }
 if(pathname.startsWith('/investigadores/')){
  const hit=assets.resolveModel('investigadores',pathname.slice('/investigadores/'.length))
  if(!hit)return res.writeHead(404).end()
  return serveFile(res,hit.path,hit.mime,true)
 }
 if(pathname.startsWith('/monstros/')){
  const hit=assets.resolveModel('monstros',pathname.slice('/monstros/'.length))
  if(!hit)return res.writeHead(404).end()
  return serveFile(res,hit.path,hit.mime,true)
 }
 const mapped=files.get(pathname)
 if(!mapped)return res.writeHead(404).end()
 const full=resourcePath(mapped)
 const norm=full.replaceAll('\\','/')
 const cachePrivate=/\/private\/(art|art-pack|cards|biblioteca\/faces)\//.test(norm)
 serveFile(res,full,mime[extname(full).toLowerCase()],cachePrivate)
}

function handleUpgrade(req,socket,head){
 const pathname=(req.url||'').split('?')[0]
 const origin=req.headers.origin
 const host=req.headers.host
 const okOrigin=origin===`http://${host}`||origin===`https://${host}`
 if(pathname!=='/mesa'||!okOrigin){
  socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
  socket.destroy()
  return
 }
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
}

function send(socket,msg){if(socket.readyState===1)socket.send(JSON.stringify(msg))}
wss.on('connection',socket=>{
 const session=openSession(db,msg=>send(socket,msg),file=>{
  const hit=assets.resolveCardImage(file)
  if(!hit)return ''
  return {data:readFileSync(hit.path).toString('base64'),mime:hit.mime}
 })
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
setInterval(()=>{for(const c of wss.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},25000).unref()

const server=createServer(handleRequest)
server.on('upgrade',handleUpgrade)
const host=process.env.HOST||'127.0.0.1'
server.listen(activePort,host,()=>{
 activePort=server.address().port
 console.log(`Arkham Experimental · http://${host}:${activePort}`)
})

const cleanup=()=>{
 mp.shutdown()
 closeLanServers().catch(()=>{})
}
process.on('SIGINT',()=>{cleanup();process.exit(0)})
process.on('SIGTERM',()=>{cleanup();process.exit(0)})
process.on('exit',()=>{try{mp.shutdown()}catch{}})
