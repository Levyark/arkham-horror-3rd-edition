// Executar da raiz. Apenas a preparação inicial escreve diretamente na sala.
import {chromium,expect} from 'playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {store} from '../../server/store.js'
import {press} from '../../tests/menus.js'
import {play,reset,monster,EST,GAZ} from './mesa.mjs'
const dir=mkdtempSync(resolve('artifacts','faq-dupla-')),dbFile=resolve(dir,'mesa.sqlite')
const db=store(dbFile),entradas=[]
let room
for(const [i,name] of ['Aurora','Breno'].entries()){
 const entry=db.enter(i?{a:'join',code:room.game.code,name}:{a:'create',name})
 room=entry.room
 entradas.push({name,token:entry.token,seat:i,code:room.game.code})
 room.game.players[i].hero=['jenny-barnes','michael-mcglen'][i]
}
let g=reset(play(room.game,'start',{expanded:true}))
monster(g,952400)
monster(g,950400,{id:'declan',engaged:null,spot:'Botica de Curiosidades'})
monster(g,91500,{id:'hidden',engaged:null,spot:'La Bella Luna'})
db.save(room,g);db.close()
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',ARKHAM_DB:dbFile},stdio:['ignore','pipe','inherit']})
const report={rodadas:[],erros:[],console:[],telas:[]},pares=[]
const record=(caso,info)=>{report.rodadas.push({caso,...info});console.log(caso,info)}
const estado=(j,id)=>j.s.table?.find(c=>c.id===id)
const cmd=(p,key,v)=>p.locator('[data-cmd="'+key+'"]'+(v?'[data-v="'+v+'"]':'')).first()
const topo=async p=>{
 await press(cmd(p,'view','top'))
 await p.waitForFunction(()=>window.__arkhamTest?.settled())
}
async function abrir(entry,url){
 const ctx=await browser.newContext({viewport:{width:1500,height:960}})
 const p=await ctx.newPage(),j={p,s:{},i:entry.seat}
 p.setDefaultTimeout(8500)
 p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.reset)j.s={}
  if(m.patch)Object.assign(j.s,m.patch)
  if(m.error||m.review)report.erros.push({i:j.i,erro:m.error,review:m.review})
 }))
 p.on('pageerror',e=>report.console.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.console.push(m.text().slice(0,150))})
 await p.addInitScript(e=>{
  localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e})
  localStorage.motion='off';localStorage.figures='off'
 },entry)
 await p.goto(url+'/?e2e#'+entry.code)
 await p.locator('#world canvas').waitFor()
 await topo(p)
 return j
}
async function foto(j,nome){
 await j.p.screenshot({path:resolve(dir,nome+'.jpg'),quality:83});report.telas.push(nome)
}
async function pos(p,id){
 await p.waitForFunction(k=>window.__arkhamTest?.settled()&&window.__arkhamTest.piece(k),id)
 return p.evaluate(k=>window.__arkhamTest.piece(k),id)
}
async function leitura(j,id){
 const p=j.p,xy=await pos(p,id)
 await p.mouse.click(xy.x,xy.y)
 const img=p.locator('#modal img.read[data-card="'+id+'"]')
 await expect(img).toBeVisible()
 await expect.poll(()=>img.evaluate(e=>e.naturalWidth)).toBeGreaterThan(0)
 return img
}
const hash=async img=>createHash('sha256').update(await img.getAttribute('src')).digest('hex').slice(0,14)
const fechar=async p=>{await p.keyboard.press('Escape');await expect(p.locator('#modal')).not.toBeVisible()}
async function virar(j,id){
 const antes=j.s.revision,n=report.erros.length
 await cmd(j.p.locator('#modal'),'use','flip').click()
 await expect.poll(()=>report.erros.length>n||pares.every(x=>x.s.revision>antes)).toBeTruthy()
 record('Virar '+id,{por:j.i,antes,depois:pares.map(x=>[x.s.revision,estado(x,id).side]),resposta:report.erros.slice(n)})
}
let browser
try{
 const url=await new Promise((ok,fail)=>{
  server.once('exit',n=>fail(Error('Servidor '+n)))
  server.stdout.on('data',d=>{const u=String(d).match(/http:\/\/127\.0\.0\.1:\d+/);if(u)ok(u[0])})
 })
 report.url=url;console.log(dir,url)
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 report.chrome=browser.version()
 pares.push(...await Promise.all(entradas.map(e=>abrir(e,url))))
 const [a,b]=pares
 expect(pares.map(j=>j.s.seat)).toEqual([0,1])
 await expect.poll(()=>a.s.online?.length).toBe(2)
 for(const id of ['declan','hidden','m1']){
  const imgs=await Promise.all(pares.map(j=>leitura(j,id)))
  const h=await Promise.all(imgs.map(hash))
  const inicial=a.s.revision
  expect(h[0]).toBe(h[1])
  await cmd(b.p.locator('#modal'),'zoom').click()
  await expect(b.p.locator('.reader.zoomed')).toBeVisible()
  record('Consulta '+id,{hash:h,zoom:await hash(imgs[1]),revisoes:[inicial,b.s.revision],lado:estado(a,id).side})
  expect(await hash(imgs[1])).toEqual(h[1])
  expect(b.s.revision).toEqual(inicial)
  await foto(b,id+'-zoom')
  await cmd(b.p.locator('#modal'),'zoom').click()
  await virar(b,id)
  if(id==='m1'){
   await expect.poll(async()=>Promise.all(imgs.map(hash))).not.toEqual(h)
   await expect.poll(async()=>await hash(imgs[0])===await hash(imgs[1])).toBeTruthy()
   record('Faces após virar',{hash:await Promise.all(imgs.map(hash))})
   await virar(a,id)
  }
  for(const j of pares)await fechar(j.p)
 }
 for(const j of [b,a]){
  const from=await pos(j.p,'m1'),dest=j.i?GAZ:EST
  const to=await j.p.evaluate(s=>window.__arkhamTest.project(s),dest)
  const rev=j.s.revision,n=report.erros.length
  await j.p.mouse.move(from.x,from.y);await j.p.mouse.down()
  await j.p.mouse.move(to.x,to.y,{steps:12});await j.p.mouse.up()
  await expect.poll(()=>report.erros.length>n||pares.every(x=>x.s.revision>rev)).toBeTruthy()
  record('Arrasto',{por:j.i,destino:dest,estados:pares.map(x=>[x.s.revision,estado(x,'m1').spot,estado(x,'m1').engaged,x.s.players.map(p=>p.spot)]),aviso:report.erros.slice(n)})
  expect(estado(a,'m1')).toEqual(estado(b,'m1'))
  for(const x of pares)expect(x.s.players.map(p=>p.spot)).toEqual([EST,GAZ])
  await foto(j,'arrasto-'+j.i)
 }
 const sql=new DatabaseSync(dbFile,{readOnly:true})
 const fim=JSON.parse(sql.prepare('SELECT data FROM rooms WHERE code=?').get(g.code).data).game
 sql.close()
 record('SQLite',{rev:fim.revision,monstro:fim.table.find(c=>c.id==='m1').spot})
 b.s={}
 await b.p.reload()
 await expect.poll(()=>b.s.revision).toBe(fim.revision)
 await topo(b.p)
 await leitura(b,'m1')
 expect(estado(b,'m1')).toEqual(estado(a,'m1'))
 expect(estado(b,'m1').spot).toBe(fim.table.find(c=>c.id==='m1').spot)
 record('Reconexão',{rev:b.s.revision,local:estado(b,'m1').spot,engajado:estado(b,'m1').engaged})
 console.log('console',report.console)
}catch(e){
 for(const j of pares){await foto(j,'falha-'+j.i);console.log((await j.p.locator('#modal').innerText().catch(()=>'' )).slice(0,180))}
 throw e
}finally{
 writeFileSync(resolve(dir,'resultado.json'),JSON.stringify(report,null,2))
 server.kill()
 await browser?.close()
}
