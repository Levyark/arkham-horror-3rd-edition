import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createConnection} from 'node:net'
import {setTimeout as sleep} from 'node:timers/promises'

const here=dirname(fileURLToPath(import.meta.url))
const root=resolve(here,'../../../../../..')
const outDir=resolve(here,'..')
const dbPath=resolve(outDir,'db/audit.sqlite')
const seeds=JSON.parse(readFileSync(resolve(outDir,'db/seeds.json'),'utf8'))
const shotsDir=resolve(outDir,'shots')
const tracesDir=resolve(outDir,'traces')

const pct=(arr,p)=>{
 if(!arr.length)return null
 const s=[...arr].sort((a,b)=>a-b)
 return s[Math.max(0,Math.ceil(s.length*p)-1)]
}
const round2=v=>v==null||!Number.isFinite(v)?null:Math.round(v*100)/100
const stats=arr=>{
 if(!arr.length)return {count:0,min:null,median:null,p95:null,max:null,mean:null}
 const sum=arr.reduce((a,b)=>a+b,0)
 return {count:arr.length,min:round2(Math.min(...arr)),median:round2(pct(arr,0.5)),p95:round2(pct(arr,0.95)),max:round2(Math.max(...arr)),mean:round2(sum/arr.length)}
}

async function isPortFree(port){
 return new Promise(res=>{
  const s=createConnection({host:'127.0.0.1',port})
  s.once('connect',()=>{s.destroy();res(false)})
  s.once('error',()=>res(true))
 })
}
async function pickPort(){
 if(await isPortFree(4414))return 4414
 for(let p=4440;p<=4449;p++)if(await isPortFree(p))return p
 throw Error('Nenhuma porta livre em 4414 ou 4440-4449')
}
async function waitHttp(url,timeoutMs=15000){
 const start=Date.now()
 while(Date.now()-start<timeoutMs){
  try{const r=await fetch(url);if(r.ok)return true}catch{}
  await sleep(200)
 }
 throw Error('Servidor não respondeu em '+url)
}

async function startServer(){
 const port=await pickPort()
 const env={...process.env,HOST:'127.0.0.1',PORT:String(port),ARKHAM_DB:dbPath}
 if(!env.HOST||!env.PORT||!env.ARKHAM_DB)throw Error('Env vars inválidas')
 if(!existsSync(dbPath))throw Error('SQLite não encontrado: '+dbPath)
 const child=spawn(process.execPath,['server/main.js'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
 const logs=[]
 child.stdout.on('data',d=>logs.push(d.toString()))
 child.stderr.on('data',d=>logs.push('[stderr] '+d.toString()))
 const baseURL=`http://127.0.0.1:${port}`
 await waitHttp(baseURL+'/')
 return {child,port,baseURL,logs,envCheck:{HOST:env.HOST,PORT:env.PORT,ARKHAM_DB_EXISTS:existsSync(dbPath)}}
}

async function seedLocalStorage(context,{room,figures='on',quality='high',motion='on',stage='on',scheduler='timer'}){
 await context.addInitScript(({roomCode,token,figures,quality,motion,stage,scheduler})=>{
  localStorage.player='Clara'
  localStorage.figures=figures
  localStorage.quality=quality
  localStorage.motion=motion
  localStorage.stage=stage
  localStorage.animationScheduler=scheduler
  localStorage.arkhamSound='off'
  localStorage.rooms=JSON.stringify({[roomCode]:{code:roomCode,token,seat:0,name:'Clara'}})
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
 },{roomCode:room.code,token:room.seat0Token,figures,quality,motion,stage,scheduler})
}

async function waitForRoomLoaded(page,heroes){
 await page.click('[data-cmd="open"][data-v="resume"]')
 await page.locator('[data-cmd="resume"]').first().click()
 await page.waitForSelector('#world canvas',{timeout:25000})
 await page.waitForFunction(ids=>ids.every((id,j)=>window.__arkhamTest?.figure('p'+j)?.hero===id),heroes,{timeout:60000})
 await sleep(1500)
}

async function measureE2ECell(page,{label,durationMs=9000,mode,scheduler,viewport}){
 await page.evaluate(({scheduler})=>{
  window.__arkhamTest.setAnimationScheduler(scheduler)
 }, {scheduler})
 await sleep(1800)

 const beforeMem=await page.evaluate(()=>performance.memory?{
  usedJSHeapSize:performance.memory.usedJSHeapSize,
  totalJSHeapSize:performance.memory.totalJSHeapSize,
  jsHeapSizeLimit:performance.memory.jsHeapSizeLimit,
 }:null)

 const raw=await page.evaluate(async({durationMs})=>{
  const gl=document.querySelector('#world canvas')?.getContext('webgl2')
  const extTimer=gl?.getExtension('EXT_disjoint_timer_query_webgl2')||null
  const extDebug=gl?.getExtension('WEBGL_debug_renderer_info')||null
  const rendererName=extDebug?gl.getParameter(extDebug.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER)

  const browserRaf=[]
  let rafRunning=true
  let rafId=0
  const start=performance.now()
  function tick(){
   if(!rafRunning)return
   browserRaf.push(performance.now())
   rafId=requestAnimationFrame(tick)
  }
  rafId=requestAnimationFrame(tick)

  const renderFrames=[],cpuCallMs=[],sched=[]
  window.__arkhamTest.setRenderProbe((renderer,scene,camera,timing)=>{
   const t0=performance.now()
   renderer.render(scene,camera)
   const elapsed=performance.now()-t0
   renderFrames.push(timing?.frameStartedAt??t0)
   cpuCallMs.push(elapsed)
   if(timing){
    const {frameStartedAt,requestedAt,animation}=timing
    sched.push({
     rafWaitMs:requestedAt===null?null:frameStartedAt-requestedAt,
     animationMs:animation?animation.finishedAt-animation.startedAt:null,
     animationToFrameMs:animation?frameStartedAt-animation.finishedAt:null,
     timerWaitMs:animation?.timerWaitMs??null,
     updates:animation?.updates??0,
    })
   }
  },true)

  await new Promise(r=>setTimeout(r,durationMs))
  rafRunning=false
  cancelAnimationFrame(rafId)
  window.__arkhamTest.setRenderProbe(null)
  const end=performance.now()
  const rs=window.__arkhamTest.renderStats()
  const mem=performance.memory?{
   usedJSHeapSize:performance.memory.usedJSHeapSize,
   totalJSHeapSize:performance.memory.totalJSHeapSize,
   jsHeapSizeLimit:performance.memory.jsHeapSizeLimit,
  }:null
  return {
   durationMs:end-start,
   rendererName,
   hasGpuTimerExt:!!extTimer,
   renderStats:rs,
   browserRaf,
   renderFrames,
   cpuCallMs,
   sched,
   mem,
  }
 },{durationMs})

 const browserIntervals=raw.browserRaf.slice(1).map((t,i)=>t-raw.browserRaf[i])
 const renderIntervals=raw.renderFrames.slice(1).map((t,i)=>t-raw.renderFrames[i])
 const animMs=raw.sched.map(x=>x.animationMs).filter(v=>v!==null)
 const timerWaitMs=raw.sched.map(x=>x.timerWaitMs).filter(v=>v!==null)
 const rafWaitMs=raw.sched.map(x=>x.rafWaitMs).filter(v=>v!==null)
 const animToFrameMs=raw.sched.map(x=>x.animationToFrameMs).filter(v=>v!==null)
 const totalUpdates=raw.sched.reduce((a,x)=>a+(x.updates||0),0)

 const glbLoaded=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.glb')).map(e=>new URL(e.name).pathname.split('/').at(-1)))

 return {
  label,
  viewport,
  mode,
  scheduler,
  durationMs:round2(raw.durationMs),
  rendererName:raw.rendererName,
  hasGpuTimerExt:raw.hasGpuTimerExt,
  renderStats:raw.renderStats,
  glbLoaded:[...new Set(glbLoaded)].sort(),
  browserRaf:{
   samples:raw.browserRaf.length,
   approxFps:raw.durationMs?round2(raw.browserRaf.length/(raw.durationMs/1000)):null,
   intervals:stats(browserIntervals),
  },
  webglRender:{
   samples:raw.renderFrames.length,
   approxFps:raw.durationMs?round2(raw.renderFrames.length/(raw.durationMs/1000)):null,
   intervals:stats(renderIntervals),
   renderCallCpuMs:stats(raw.cpuCallMs),
   note:'renderCallCpuMs mede tempo CPU/driver de renderer.render(), NÃO tempo de GPU.',
  },
  scheduling:{
   animationMs:stats(animMs),
   timerWaitMs:stats(timerWaitMs),
   rafWaitMs:stats(rafWaitMs),
   animationToFrameMs:stats(animToFrameMs),
   updatesTotal:totalUpdates,
  },
  memory:{
   beforeMB:beforeMem?round2(beforeMem.usedJSHeapSize/1048576):null,
   afterMB:raw.mem?round2(raw.mem.usedJSHeapSize/1048576):null,
   deltaMB:beforeMem&&raw.mem?round2((raw.mem.usedJSHeapSize-beforeMem.usedJSHeapSize)/1048576):null,
  }
 }
}

async function measureIdleE2E(page,label,waitMs=3500){
 return page.evaluate(async({label,waitMs})=>{
  let renders=0,rafCount=0,active=true,rafId=0
  const t0=performance.now()
  const rafTick=()=>{if(!active)return;rafCount++;rafId=requestAnimationFrame(rafTick)}
  rafId=requestAnimationFrame(rafTick)
  window.__arkhamTest.setRenderProbe((r,s,c)=>{renders++;r.render(s,c)},false)
  await new Promise(r=>setTimeout(r,waitMs))
  active=false;cancelAnimationFrame(rafId)
  window.__arkhamTest.setRenderProbe(null)
  const dur=performance.now()-t0
  return {label,durationMs:Math.round(dur),webglRenders:renders,browserRafTicks:rafCount,renderStats:window.__arkhamTest.renderStats()}
 },{label,waitMs})
}

async function measureIdleStage(page,label,waitMs=3500){
 return page.evaluate(async({label,waitMs})=>{
  window.__glProbe.active=true
  window.__glProbe.clears=0
  window.__glProbe.frames=[]
  let rafCount=0,active=true,rafId=0
  const t0=performance.now()
  const rafTick=()=>{if(!active)return;rafCount++;rafId=requestAnimationFrame(rafTick)}
  rafId=requestAnimationFrame(rafTick)
  await new Promise(r=>setTimeout(r,waitMs))
  active=false;cancelAnimationFrame(rafId)
  window.__glProbe.active=false
  const dur=performance.now()-t0
  const intervals=window.__glProbe.frames.slice(1).map((t,i)=>t-window.__glProbe.frames[i])
  return {
   label,
   durationMs:Math.round(dur),
   webglClears:window.__glProbe.clears,
   webglFrameCount:window.__glProbe.frames.length,
   webglMedianMs:intervals.length?Math.round([...intervals].sort((a,b)=>a-b)[Math.floor(intervals.length*0.5)]*100)/100:null,
   browserRafTicks:rafCount,
  }
 },{label,waitMs})
}

const srv=await startServer()
console.log('Servidor iniciado:',srv.baseURL,srv.envCheck)
const browser=await chromium.launch({
 channel:'chrome',
 headless:true,
 args:['--enable-unsafe-swiftshader'],
})
const heroes=seeds.party.map(p=>p.hero)
const glbSizes={}
for(const h of heroes){
 for(const suffix of ['-r2-anim.glb','-r2-eco-anim.glb','-anim.glb']){
  const p=resolve(root,'private/art',h+suffix)
  if(existsSync(p))glbSizes[h+suffix]=statSync(p).size
 }
}

const report={
 generatedAt:new Date().toISOString(),
 environment:{
  node:process.version,
  platform:process.platform,
  arch:process.arch,
  browserVersion:browser.version(),
  launchArgs:['--enable-unsafe-swiftshader'],
  serverPort:srv.port,
  dbPath,
 },
 heroAssets:glbSizes,
 e2eComparativeDesktop:[],
 e2eComparativeMobile:[],
 idlenessE2E:[],
 idlenessStageNormal:[],
 errors:[],
}

try{
 // ---- 1. Desktop 1920x1080 (/?e2e, stage off so board.js probe is clean) ----
 for(const mode of ['on','eco']){
  const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:'no-preference'})
  await seedLocalStorage(context,{room:seeds.rooms.bench6,figures:mode,quality:'high',motion:'on',stage:'on',scheduler:'timer'})
  const page=await context.newPage()
  page.on('pageerror',e=>report.errors.push({where:`desk-e2e-${mode}`,type:'pageerror',msg:e.message}))
  page.on('console',m=>{if(m.type()==='error')report.errors.push({where:`desk-e2e-${mode}`,type:'console',msg:m.text()})})
  page.on('response',r=>{if(r.status()>=400)report.errors.push({where:`desk-e2e-${mode}`,type:'http',status:r.status(),url:r.url()})})
  await page.goto(srv.baseURL+'/?e2e')
  await waitForRoomLoaded(page,heroes)

  // Put camera in inspect on p0 (Estação Ferroviária, Agnes Baker)
  const vistaBtn=page.locator('[data-cmd="menu"][data-v="view"]')
  await vistaBtn.click()
  await page.locator('[data-cmd="inspect"]').click()
  await sleep(1200)

  if(mode==='on'){
   await page.screenshot({path:resolve(shotsDir,'bench_1920_on_inspect.png')})
  }else{
   await page.screenshot({path:resolve(shotsDir,'bench_1920_eco_inspect.png')})
  }

  for(const scheduler of ['timer','raf30']){
   const cell=await measureE2ECell(page,{label:`1920×1080 · ${mode} + ${scheduler}`,durationMs:9000,mode,scheduler,viewport:'1920×1080'})
   report.e2eComparativeDesktop.push(cell)
   console.log('BENCH:',cell.label,'rAF=',cell.browserRaf.approxFps,'fps','render=',cell.webglRender.approxFps,'fps','p95=',cell.webglRender.intervals.p95,'ms','cpu=',cell.webglRender.renderCallCpuMs.median,'ms')
  }

  if(mode==='on'){
   // Idle checks on E2E (iso, after dice roll, motion=off in inspect)
   await page.locator('[data-cmd="menu"][data-v="view"]').click()
   await page.locator('[data-cmd="view"][data-v="iso"]').click()
   await sleep(1200)
   report.idlenessE2E.push(await measureIdleE2E(page,'e2e_1920_iso_idle_3.5s',3500))

   // Dice roll then endRoll then idle
   await page.locator('[data-cmd="menu"][data-v="tools"]').click()
   await page.locator('#menu-tools [data-cmd="open"][data-v="dice"]').click()
   await page.selectOption('#skill','Livre')
   await page.fill('#mod','5')
   await page.locator('[data-cmd="roll"]').click()
   await page.locator('[data-cmd="endRoll"]').waitFor({state:'visible'})
   await sleep(1000)
   await page.locator('[data-cmd="endRoll"]').click()
   await page.locator('[data-cmd="close"]').click()
   await sleep(1200)
   report.idlenessE2E.push(await measureIdleE2E(page,'e2e_1920_iso_post_dice_3.5s',3500))

   // Switch back to inspect, set motion=off in Config
   await page.locator('[data-cmd="menu"][data-v="view"]').click()
   await page.locator('[data-cmd="inspect"]').click()
   await sleep(600)
   report.idlenessE2E.push(await measureIdleE2E(page,'e2e_1920_inspect_motion_on_3.5s',3500))
   await page.locator('[data-cmd="open"][data-v="admin"]').click()
   await page.locator('[data-cmd="open"][data-v="config"]').click()
   await page.selectOption('#motion','off')
   await page.locator('[data-cmd="close"]').click()
   await sleep(1200)
   report.idlenessE2E.push(await measureIdleE2E(page,'e2e_1920_inspect_motion_off_3.5s',3500))
  }

  await context.close()
 }

 // ---- 2. Mobile 390x844 (/?e2e, eco+timer vs eco+raf30 + idle) ----
 {
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
  await seedLocalStorage(context,{room:seeds.rooms.bench6,figures:'eco',quality:'high',motion:'on',stage:'on',scheduler:'timer'})
  const page=await context.newPage()
  page.on('pageerror',e=>report.errors.push({where:'mob-e2e-eco',type:'pageerror',msg:e.message}))
  page.on('console',m=>{if(m.type()==='error')report.errors.push({where:'mob-e2e-eco',type:'console',msg:m.text()})})
  page.on('response',r=>{if(r.status()>=400)report.errors.push({where:'mob-e2e-eco',type:'http',status:r.status(),url:r.url()})})
  await page.goto(srv.baseURL+'/?e2e')
  await waitForRoomLoaded(page,heroes)
  await page.locator('[data-cmd="menu"][data-v="view"]').click()
  await page.locator('[data-cmd="inspect"]').click()
  await sleep(1200)
  await page.screenshot({path:resolve(shotsDir,'bench_390_eco_inspect.png')})

  for(const scheduler of ['timer','raf30']){
   const cell=await measureE2ECell(page,{label:`390×844 · eco + ${scheduler}`,durationMs:8000,mode:'eco',scheduler,viewport:'390×844'})
   report.e2eComparativeMobile.push(cell)
   console.log('BENCH:',cell.label,'rAF=',cell.browserRaf.approxFps,'fps','render=',cell.webglRender.approxFps,'fps','p95=',cell.webglRender.intervals.p95,'ms')
  }
  await page.locator('[data-cmd="menu"][data-v="view"]').click()
  await page.locator('[data-cmd="view"][data-v="iso"]').click()
  await sleep(1200)
  report.idlenessE2E.push(await measureIdleE2E(page,'e2e_390_iso_idle_3.5s',3500))
  await context.close()
 }

 // ---- 3. Normal / (with palco-jogo.js active) idle vs motion='off' ----
 {
  const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:'no-preference'})
  await seedLocalStorage(context,{room:seeds.rooms.ref6,figures:'on',quality:'high',motion:'on',stage:'on',scheduler:'timer'})
  const page=await context.newPage()
  page.on('pageerror',e=>report.errors.push({where:'desk-stage',type:'pageerror',msg:e.message}))
  page.on('console',m=>{if(m.type()==='error')report.errors.push({where:'desk-stage',type:'console',msg:m.text()})})
  page.on('response',r=>{if(r.status()>=400)report.errors.push({where:'desk-stage',type:'http',status:r.status(),url:r.url()})})
  await page.goto(srv.baseURL+'/')
  await page.click('[data-cmd="open"][data-v="resume"]')
  await page.locator('[data-cmd="resume"]').first().click()
  await page.waitForSelector('#world canvas',{timeout:25000})
  await sleep(4500) // aguardar palco-jogo.js montar e passar de mexeu+900ms
  report.idlenessStageNormal.push(await measureIdleStage(page,'stage_1920_iso_idle_motion_on_3.5s',3500))

  // Agora motion='off' em Configurações
  await page.locator('[data-cmd="open"][data-v="admin"]').click()
  await page.locator('[data-cmd="open"][data-v="config"]').click()
  await page.selectOption('#motion','off')
  await page.locator('[data-cmd="close"]').click()
  await sleep(1800)
  report.idlenessStageNormal.push(await measureIdleStage(page,'stage_1920_iso_idle_motion_off_3.5s',3500))
  await context.close()
 }

 writeFileSync(resolve(tracesDir,'bench-results.json'),JSON.stringify(report,null,2))
 console.log('BENCH CONCLUÍDO:',resolve(tracesDir,'bench-results.json'))
 console.log('IDLENESS E2E:',JSON.stringify(report.idlenessE2E,null,2))
 console.log('IDLENESS STAGE NORMAL:',JSON.stringify(report.idlenessStageNormal,null,2))
 console.log('ERROS:',report.errors.length)
}finally{
 await browser.close()
 srv.child.kill('SIGTERM')
 await sleep(600)
 const freed=await isPortFree(srv.port)
 console.log(`Servidor PID ${srv.child.pid} encerrado. Porta ${srv.port} livre: ${freed}`)
}
