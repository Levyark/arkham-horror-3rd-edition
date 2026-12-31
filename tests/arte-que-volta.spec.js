// A arte das peças volta sozinha quando a rede ou o contexto gráfico falham. Enquanto falta, aparece o nome da carta.
import {test,expect} from 'playwright/test'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
const CELULAR={viewport:{width:360,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2}
function seed(){
 const db=store(database)
 try{
  const a=db.enter({a:'create',name:'Aurora'}),room=a.room
  let g=apply(room.game,0,{a:'hero',hero:'agnes-baker',choice:0});g=apply(g,0,{a:'start'})
  db.save(room,g);return {code:g.code,token:a.token,seat:0,name:'Aurora',monstro:g.table.find(c=>c.zone==='Mapa'&&c.spot).id}
 }finally{db.close()}
}
// Abre a mesa e guarda a cena desenhada, para olhar a textura de cada peça.
async function abre(browser,e,{antes,modo='e2e'}={}){
 const c=await browser.newContext(CELULAR),p=await c.newPage()
 await p.addInitScript(e=>{localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e});localStorage.quality='low';localStorage.figures='off'},e)
 await antes?.(p)
 await p.goto('/?'+modo+'#'+e.code);await expect(p.locator('#world canvas')).toBeVisible()
 if(modo==='e2e'){
  await p.waitForFunction(()=>window.__arkhamTest)
  await p.evaluate(()=>__arkhamTest.setRenderProbe((r,s,c)=>{Object.assign(window,{desenhista:r,cena:s,ultima:c});r.render(s,c)}))
 }
 return p
}
const face=(p,id)=>p.evaluate(id=>{
 let achou=null;window.cena?.traverse(o=>{if(o.userData?.key===id)for(const m of o.children)if(m.geometry?.type==='PlaneGeometry')achou=m.material})
 if(!achou)return null
 const im=achou.map?.image;return {cor:achou.color.getHexString(),imagem:!im?'nada':im.tagName==='CANVAS'?'nome':im.width>0?'arte':'nada'}
},id)

test('A conexão cai com a arte do monstro a caminho: mostra o nome e depois a arte volta sozinha',async({browser})=>{
 const e=seed();let corta=true,servidor,tela
 const p=await abre(browser,e,{antes:p=>p.routeWebSocket('**/mesa',ws=>{
  tela=ws;servidor=ws.connectToServer();servidor.onMessage(m=>{if(corta&&String(m).includes('"picture":'))return;ws.send(m)})
 })})
 await expect.poll(async()=>(await face(p,e.monstro))?.cor).toBeTruthy()
 await p.waitForTimeout(400)
 await tela.close();await p.waitForTimeout(300)
 await p.screenshot({path:'artifacts/arte-sem-imagem.png'})
 const sem=await face(p,e.monstro);corta=false
 await expect.poll(async()=>(await face(p,e.monstro))?.imagem,{timeout:15000}).toBe('arte')
 await p.screenshot({path:'artifacts/arte-de-volta.png'})
 expect(sem).toEqual({cor:'ffffff',imagem:'nome'})
})
test('Uma imagem de /art interrompida é pedida de novo, sem recarregar as outras',async({browser})=>{
 const e=seed(),pedidos={};let falhas=2
 const p=await abre(browser,e,{antes:p=>p.route('**/art/**',r=>{const u=r.request().url().split('/art/')[1];pedidos[u]=(pedidos[u]||0)+1;return /stand/.test(u)&&falhas-->0?r.abort():r.continue()})})
 await expect.poll(()=>face(p,'p0').then(f=>f?.imagem),{timeout:20000}).toBe('arte')
 const alvo=Object.keys(pedidos).find(u=>/stand/.test(u));expect(pedidos[alvo]).toBe(3)
 const antes={...pedidos}
 await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(1500)
 expect(pedidos).toEqual(antes)
})
test('Contexto gráfico perdido e devolvido: as texturas sobem de novo',async({browser})=>{
 const e=seed(),p=await abre(browser,e)
 await expect.poll(()=>face(p,e.monstro).then(f=>f?.imagem),{timeout:15000}).toBe('arte')
 await p.waitForTimeout(1500)
 const amostra=()=>p.evaluate(()=>{
  desenhista.render(cena,ultima);const gl=desenhista.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,b=new Uint8Array(w*h*4),out=[]
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b)
  for(let y=0;y<40;y++)for(let x=0;x<40;x++){const i=4*(Math.floor((y+.5)*h/40)*w+Math.floor((x+.5)*w/40));out.push(b[i],b[i+1],b[i+2])}
  return out
 })
 const a=await amostra(),n=await p.evaluate(()=>desenhista.info.memory.textures)
 await p.evaluate(()=>new Promise(ok=>{const x=desenhista.getContext().getExtension('WEBGL_lose_context');x.loseContext();setTimeout(()=>{x.restoreContext();setTimeout(ok,1200)},400)}))
 const b=await amostra(),dif=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
 expect(a.some(v=>v>60)).toBe(true);expect(dif).toBeLessThan(1.5)
 expect(await p.evaluate(()=>desenhista.info.memory.textures)).toBeLessThanOrEqual(n)
})
test('Contexto perdido com os efeitos ligados: a mesa volta igual',async({browser})=>{
 const e=seed(),p=await abre(browser,e,{modo:'teste',antes:p=>p.addInitScript(()=>{
  const velho=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){const c=velho.call(this,t,...a);if(/webgl/.test(t)&&c)window.gl=c;return c}
 })})
 await expect.poll(()=>p.evaluate(()=>!!globalThis.palcoDoJogo?.completo),{timeout:60000}).toBe(true)
 await p.waitForTimeout(2500)
 const tela=async nome=>{const b=await p.locator('#world').screenshot({path:'artifacts/'+nome+'.png'});return p.evaluate(async u=>{
  const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas'),q=c.getContext('2d');c.width=c.height=40;q.drawImage(i,0,0,40,40);return [...q.getImageData(0,0,40,40).data].filter((v,j)=>j%4!==3)
 },'data:image/png;base64,'+b.toString('base64'))}
 const a=await tela('contexto-antes')
 await p.evaluate(()=>new Promise(ok=>{const x=gl.getExtension('WEBGL_lose_context');x.loseContext();setTimeout(()=>{window.perdeu=gl.isContextLost()&&gl.canvas===document.querySelector('#world canvas');x.restoreContext();setTimeout(ok,4000)},400)}))
 const b=await tela('contexto-depois'),dif=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
 expect(await p.evaluate(()=>perdeu)).toBe(true);expect(dif).toBeLessThan(4)
})
