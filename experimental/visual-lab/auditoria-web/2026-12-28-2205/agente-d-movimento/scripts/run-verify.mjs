import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createConnection} from 'node:net'
import {setTimeout as sleep} from 'node:timers/promises'
import {store} from '../../../../../../server/store.js'
import {apply} from '../../../../../../server/engine.js'

const here=dirname(fileURLToPath(import.meta.url))
const root=resolve(here,'../../../../../..')
const outDir=resolve(here,'..')
const dbPath=resolve(outDir,'db/audit-verify.sqlite')
const shotsDir=resolve(outDir,'shots')
const tracesDir=resolve(outDir,'traces')

const PARTY=[
 {name:'Clara',hero:'agnes-baker'},
 {name:'Bruno',hero:'tommy-muldoon'},
 {name:'Helena',hero:'stella-clark'},
 {name:'Lucas',hero:'mark-harrigan'},
 {name:'Sofia',hero:'diana-stanley'},
 {name:'Mateus',hero:'rex-murphy'},
]

// Criar banco limpo só para as repetições de confirmação (2/2) sem poluir audit.sqlite
function createVerifySeeds(){
 const db=store(dbPath)
 const make=(label,fn)=>{
  const f=db.enter({a:'create',name:PARTY[0].name,scenario:'approach_of_azathoth'})
  const code=f.room.game.code
  for(let i=1;i<PARTY.length;i++)db.enter({a:'join',code,name:PARTY[i].name})
  let g=f.room.game
  for(let i=0;i<PARTY.length;i++)g=apply(g,i,{a:'hero',hero:PARTY[i].hero})
  g=apply(g,0,{a:'start'})
  g.steps=[];g.question=null
  if(fn)g=fn(g)||g
  db.save(f.room,g)
  return {label,code,seat0Token:f.token}
 }
 const mythMob=make('myth_mob',g=>{g.phase=3;g.players.forEach(p=>p.myth=0);g.bag=[0,2,1,4];return g})
 const burnDesk=make('burn_desk',g=>apply(g,0,{a:'draw',deck:'itens',hand:true}))
 const burnMob=make('burn_mob',g=>apply(g,0,{a:'draw',deck:'itens',hand:true}))
 const stageIdle=make('stage_idle',g=>g)
 const postDice=make('post_dice',g=>g)
 db.close()
 return {mythMob,burnDesk,burnMob,stageIdle,postDice}
}

async function isPortFree(port){
 return new Promise(res=>{
  const s=createConnection({host:'127.0.0.1',port})
  s.once('connect',()=>{s.destroy();res(false)})
  s.once('error',()=>res(true))
 })
}
async function startServer(){
 const port=(await isPortFree(4414))?4414:4441
 const env={...process.env,HOST:'127.0.0.1',PORT:String(port),ARKHAM_DB:dbPath}
 const child=spawn(process.execPath,['server/main.js'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
 const baseURL=`http://127.0.0.1:${port}`
 const t0=Date.now()
 while(Date.now()-t0<15000){try{const r=await fetch(baseURL+'/');if(r.ok)break}catch{};await sleep(200)}
 return {child,port,baseURL}
}

async function openRoom(browser,{baseURL,room,viewport,isMobile=false,dpr=1,urlPath='/',motion='on'}){
 const context=await browser.newContext({viewport,deviceScaleFactor:dpr,hasTouch:isMobile,isMobile,reducedMotion:'no-preference'})
 await context.addInitScript(({code,token,motion})=>{
  localStorage.player='Clara'
  localStorage.figures='eco'
  localStorage.quality='high'
  localStorage.motion=motion
  localStorage.stage='on'
  localStorage.animationScheduler='timer'
  localStorage.arkhamSound='off'
  localStorage.rooms=JSON.stringify({[code]:{code,token,seat:0,name:'Clara'}})
  window.__glProbe={active:false,clears:0,frames:[]}
  let lastT
  const origClear=WebGL2RenderingContext.prototype.clear
  WebGL2RenderingContext.prototype.clear=function(mask){
   if(window.__glProbe.active&&this.canvas.parentElement?.id==='world'){
    window.__glProbe.clears++
    const t=document.timeline.currentTime
    if(t!==lastT){lastT=t;window.__glProbe.frames.push(performance.now())}
   }
   return origClear.call(this,mask)
  }
  window.__burnMax=0
  const mo=new MutationObserver(()=>{
   const n=document.querySelectorAll('#cardsInAir .burning').length
   if(n>window.__burnMax)window.__burnMax=n
  })
  addEventListener('DOMContentLoaded',()=>mo.observe(document.body,{childList:true,subtree:true}))
 },{code:room.code,token:room.seat0Token,motion})
 const page=await context.newPage()
 const errs=[]
 page.on('pageerror',e=>errs.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())})
 await page.goto(baseURL+urlPath)
 await page.click('[data-cmd="open"][data-v="resume"]')
 await page.locator('[data-cmd="resume"]').first().click()
 await page.waitForSelector('#world canvas',{timeout:25000})
 return {context,page,errs}
}

const seeds=createVerifySeeds()
const srv=await startServer()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const results={generatedAt:new Date().toISOString(),serverPort:srv.port}

try{
 // 1. Confirmar palco-jogo.js ocioso com motion=on E motion=off (esperando montar!)
 {
  const s=await openRoom(browser,{baseURL:srv.baseURL,room:seeds.stageIdle,viewport:{width:1920,height:1080},motion:'on'})
  // Esperar até palco-jogo.js realmente começar a desenhar (clears > 0)
  await s.page.waitForFunction(async()=>{
   window.__glProbe.active=true;window.__glProbe.clears=0
   await new Promise(r=>setTimeout(r,400))
   return window.__glProbe.clears>0
  },null,{timeout:45000}).catch(()=>{})
  await sleep(1500)
  const sample=async(label)=>s.page.evaluate(async(label)=>{
   window.__glProbe.active=true;window.__glProbe.clears=0;window.__glProbe.frames=[]
   const t0=performance.now()
   await new Promise(r=>setTimeout(r,3500))
   window.__glProbe.active=false
   const dur=performance.now()-t0
   const ints=window.__glProbe.frames.slice(1).map((t,i)=>t-window.__glProbe.frames[i]).sort((a,b)=>a-b)
   return {label,durationMs:Math.round(dur),webglClears:window.__glProbe.clears,webglFrames:window.__glProbe.frames.length,
    medianMs:ints.length?Math.round(ints[Math.floor(ints.length/2)]*100)/100:null,
    stageMounted:document.getElementById('world')?.classList.contains('comPalco')||false}
  },label)
  const onIdle=await sample('stage_1920_iso_idle_motion_on_confirmed')
  await s.page.locator('[data-cmd="open"][data-v="admin"]').click()
  await s.page.locator('[data-cmd="open"][data-v="config"]').click()
  await s.page.selectOption('#motion','off')
  await s.page.locator('[data-cmd="close"]').click()
  await sleep(1500)
  const offIdle=await sample('stage_1920_iso_idle_motion_off_confirmed')
  results.stageIdleRepeat={onIdle,offIdle,errs:s.errs}
  await s.context.close()
  console.log('STAGE IDLE REPEAT:',JSON.stringify(results.stageIdleRepeat))
 }

 // 2. Mobile 390x844 — 06_portal_burst_mythos em sala limpa
 {
  const s=await openRoom(browser,{baseURL:srv.baseURL,room:seeds.mythMob,viewport:{width:390,height:844},isMobile:true,dpr:2})
  await sleep(3000)
  const beforeUnstable=await s.page.locator('#unstable').textContent()
  await s.page.locator('#top [data-cmd="open"][data-v="myth"]').click()
  await sleep(300)
  await s.page.screenshot({path:resolve(shotsDir,'mob_390_06_burst_before.png')})
  await s.page.locator('#modal [data-cmd="myth"]').click()
  await sleep(300)
  await s.page.screenshot({path:resolve(shotsDir,'mob_390_06_burst_during.png')})
  const during=await s.page.evaluate(()=>({
   preview:!!document.querySelector('canvas.effectPreview'),
   previewSpot:document.querySelector('canvas.effectPreview')?.dataset.spot||null,
   cenaCheia:document.body.classList.contains('cenaCheia'),
  }))
  await sleep(1400)
  const mythText=await s.page.locator('#modal').textContent()
  await s.page.locator('#modal [data-cmd="close"]').first().click()
  await sleep(500)
  await s.page.screenshot({path:resolve(shotsDir,'mob_390_06_burst_after.png')})
  await s.page.locator('#unstable [data-cmd="open"][data-v="unstable"]').click()
  await sleep(350)
  await s.page.screenshot({path:resolve(shotsDir,'mob_390_06_unstable_modal.png')})
  results.mobBurst={beforeUnstable:beforeUnstable?.trim(),afterUnstable:(await s.page.locator('#unstable').textContent())?.trim(),during,burstText:/Explos|Portal/i.test(mythText||''),errs:s.errs}
  await s.context.close()
  console.log('MOB BURST:',JSON.stringify(results.mobBurst))
 }

 // 3. Descarte de carta (burn canvas) — desktop & mobile clicando na carta comprada (não base)
 for(const [tag,room,vp,mob,dpr] of [
  ['desk_1920',seeds.burnDesk,{width:1920,height:1080},false,1],
  ['mob_390',seeds.burnMob,{width:390,height:844},true,2],
 ]){
  const s=await openRoom(browser,{baseURL:srv.baseURL,room,viewport:vp,isMobile:mob,dpr})
  await sleep(3000)
  const cardBtn=s.page.locator('#tray .strip > button[data-cmd="card"]').first()
  const found=await cardBtn.isVisible()
  let burnMax=0,afterShot=false
  if(found){
   await cardBtn.click()
   await sleep(250)
   const discard=s.page.locator('#modal [data-cmd="use"][data-v="discard"]').first()
   if(await discard.isVisible()){
    await discard.click()
    await sleep(300)
    await s.page.screenshot({path:resolve(shotsDir,`${tag}_01_discard_during.png`)})
    await sleep(1100)
    burnMax=await s.page.evaluate(()=>window.__burnMax)
    if(await s.page.evaluate(()=>document.getElementById('modal')?.open))await s.page.locator('#modal [data-cmd="close"]').first().click()
    await sleep(350)
    await s.page.screenshot({path:resolve(shotsDir,`${tag}_01_discard_after.png`)})
    afterShot=true
   }
  }
  results['burn_'+tag]={found,burnMax,afterShot,errs:s.errs}
  await s.context.close()
  console.log('BURN '+tag+':',JSON.stringify(results['burn_'+tag]))
 }

 // 4. Repetir e2e post-dice: janela 1s após endRoll vs janela 4.5s após endRoll (confirmar parada)
 {
  const s=await openRoom(browser,{baseURL:srv.baseURL,room:seeds.postDice,viewport:{width:1920,height:1080},urlPath:'/?e2e'})
  await s.page.waitForFunction(()=>!!window.__arkhamTest?.figure('p0'),{timeout:45000})
  await sleep(1200)
  await s.page.locator('[data-cmd="menu"][data-v="tools"]').click()
  await s.page.locator('#menu-tools [data-cmd="open"][data-v="dice"]').click()
  await s.page.selectOption('#skill','Livre')
  await s.page.fill('#mod','5')
  await s.page.locator('[data-cmd="roll"]').click()
  await s.page.locator('[data-cmd="endRoll"]').waitFor({state:'visible'})
  await sleep(1000)
  await s.page.locator('[data-cmd="endRoll"]').click()
  await s.page.locator('[data-cmd="close"]').click()
  const countRenders=async(label)=>s.page.evaluate(async(label)=>{
   let renders=0
   window.__arkhamTest.setRenderProbe((r,sc,c)=>{renders++;r.render(sc,c)},false)
   await new Promise(r=>setTimeout(r,3500))
   window.__arkhamTest.setRenderProbe(null)
   return {label,renders,clip:document.querySelector('#world canvas')?.dataset.clip}
  },label)
  await sleep(1000)
  const early=await countRenders('post_dice_1s_to_4.5s')
  const late=await countRenders('post_dice_4.5s_to_8s')
  results.postDiceRepeat={early,late,errs:s.errs}
  await s.context.close()
  console.log('POST DICE REPEAT:',JSON.stringify(results.postDiceRepeat))
 }

 // 5. Repetir verificar CSS motion=off e transição cenaCheia com modal aberto (2/2)
 {
  const s=await openRoom(browser,{baseURL:srv.baseURL,room:seeds.stageIdle,viewport:{width:1920,height:1080},motion:'off'})
  await sleep(1500)
  await s.page.locator('#top [data-cmd="open"][data-v="codex"]').click()
  await sleep(30)
  const cssOffRepeat=await s.page.evaluate(()=>({
   motionSetting:localStorage.motion,
   dlgAnimationName:getComputedStyle(document.getElementById('modal')).animationName,
   btnTransitionDuration:getComputedStyle(document.querySelector('button')).transitionDuration,
   runningAnims:document.getAnimations({subtree:true}).filter(a=>a.playState==='running').length,
  }))
  results.cssOffRepeat=cssOffRepeat
  await s.context.close()
  console.log('CSS OFF REPEAT:',JSON.stringify(cssOffRepeat))
 }

 writeFileSync(resolve(tracesDir,'verify-results.json'),JSON.stringify(results,null,2))
 console.log('VERIFY CONCLUÍDO!')
}finally{
 await browser.close()
 srv.child.kill('SIGTERM')
 await sleep(600)
 console.log(`Servidor PID ${srv.child.pid} encerrado. Porta ${srv.port} livre: ${await isPortFree(srv.port)}`)
}
