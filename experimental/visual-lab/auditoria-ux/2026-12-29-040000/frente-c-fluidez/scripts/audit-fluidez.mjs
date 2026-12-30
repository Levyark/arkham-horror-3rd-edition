import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync,readdirSync,rmSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import net from 'node:net'

const here=dirname(fileURLToPath(import.meta.url))
const rootDir=resolve(here,'..')
const repoDir=resolve(rootDir,'../../../../..')
const seeds=JSON.parse(readFileSync(resolve(rootDir,'db/seeds.json'),'utf8'))
const dbPath=seeds.benchDbPath
const videosDir=resolve(rootDir,'videos')
const shotsDir=resolve(rootDir,'shots')
const tracesDir=resolve(rootDir,'traces')
mkdirSync(videosDir,{recursive:true})
mkdirSync(shotsDir,{recursive:true})
mkdirSync(tracesDir,{recursive:true})

if(!existsSync(dbPath))throw Error('Banco SQLite ausente: '+dbPath)

function startServer(dbFile){
 return new Promise((resolveReady,reject)=>{
  const proc=spawn(process.execPath,['server/main.js'],{
   cwd:repoDir,
   env:{...process.env,HOST:'127.0.0.1',PORT:'0',ARKHAM_DB:dbFile},
   stdio:['ignore','pipe','pipe'],
  })
  let buf='',errBuf=''
  const timer=setTimeout(()=>{proc.kill();reject(Error('Timeout iniciando servidor: '+errBuf))},15000)
  proc.stdout.on('data',d=>{
   buf+=d.toString()
   const m=buf.match(/http:\/\/127\.0\.0\.1:(\d+)/)
   if(m){clearTimeout(timer);resolveReady({proc,port:Number(m[1]),url:`http://127.0.0.1:${m[1]}`})}
  })
  proc.stderr.on('data',d=>{errBuf+=d.toString()})
  proc.on('exit',code=>{if(!buf.match(/http:\/\/127\.0\.0\.1:(\d+)/)){clearTimeout(timer);reject(Error(`Servidor saiu (${code}): ${errBuf}`))}})
 })
}

function isPortFree(port){
 return new Promise(res=>{
  const s=net.createConnection({host:'127.0.0.1',port})
  s.once('connect',()=>{s.destroy();res(false)})
  s.once('error',()=>res(true))
 })
}

async function stopServer(proc,port){
 if(proc&&!proc.killed){
  const exited=new Promise(r=>proc.once('exit',r))
  proc.kill()
  await Promise.race([exited,new Promise(r=>setTimeout(r,4000))])
 }
 await new Promise(r=>setTimeout(r,300))
 return {pid:proc?.pid,port,portFree:await isPortFree(port)}
}

// Instrumentação SOMENTE-LEITURA (não altera comportamento visual nem estilos)
const PASSIVE_PROBE_SCRIPT=`(() => {
 const state={
  active:false,
  rafTs:[],
  glClears:0,
  glClearTs:[],
  glDraws:0,
  noticeEvents:[],
  classEvents:[],
  modalEvents:[],
 };
 const origRAF=window.requestAnimationFrame.bind(window);
 let rafRunning=false;
 function tick(now){
  if(state.active) state.rafTs.push(now);
  origRAF(tick);
 }
 function ensureLoop(){
  if(!rafRunning){rafRunning=true;origRAF(tick);}
 }
 ensureLoop();

 // Contar clears e draws WebGL2/WebGL sem alterar renderização
 for(const Proto of [globalThis.WebGL2RenderingContext?.prototype, globalThis.WebGLRenderingContext?.prototype]){
  if(!Proto) continue;
  const origClear=Proto.clear;
  if(origClear){
   Proto.clear=function(...args){
    if(state.active){
     state.glClears++;
     if(state.glClearTs.length<10000) state.glClearTs.push(performance.now());
    }
    return origClear.apply(this,args);
   };
  }
  const origDrawEl=Proto.drawElements;
  if(origDrawEl){
   Proto.drawElements=function(...args){
    if(state.active) state.glDraws++;
    return origDrawEl.apply(this,args);
   };
  }
  const origDrawArr=Proto.drawArrays;
  if(origDrawArr){
   Proto.drawArrays=function(...args){
    if(state.active) state.glDraws++;
    return origDrawArr.apply(this,args);
   };
  }
 }

 // Observar #notice, classes cenaMapa/cenaCheia e #modal[open]
 const startObservers=()=>{
  const notice=document.getElementById('notice');
  if(notice){
   const nObs=new MutationObserver(()=>{
    state.noticeEvents.push({t:performance.now(),text:notice.textContent.trim()});
   });
   nObs.observe(notice,{childList:true,characterData:true,subtree:true});
  }
  let lastMapa=document.body.classList.contains('cenaMapa');
  let lastCheia=document.body.classList.contains('cenaCheia');
  const bObs=new MutationObserver(()=>{
   const m=document.body.classList.contains('cenaMapa');
   const c=document.body.classList.contains('cenaCheia');
   const t=performance.now();
   if(m!==lastMapa){lastMapa=m;state.classEvents.push({t,cls:'cenaMapa',on:m});}
   if(c!==lastCheia){lastCheia=c;state.classEvents.push({t,cls:'cenaCheia',on:c});}
  });
  bObs.observe(document.body,{attributes:true,attributeFilter:['class']});
  const modal=document.getElementById('modal');
  if(modal){
   let lastOpen=modal.open;
   const mObs=new MutationObserver(()=>{
    if(modal.open!==lastOpen){lastOpen=modal.open;state.modalEvents.push({t:performance.now(),open:modal.open,opacity:getComputedStyle(modal).opacity});}
   });
   mObs.observe(modal,{attributes:true,attributeFilter:['open']});
  }
 };
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',startObservers,{once:true});
 else startObservers();

 window.__perfProbe={
  start(){
   state.rafTs=[];state.glClears=0;state.glClearTs=[];state.glDraws=0;
   state.startTime=performance.now();
   state.active=true;
  },
  stop(){
   state.active=false;
   const end=performance.now();
   const dur=end-(state.startTime||end);
   const dts=[];
   for(let i=1;i<state.rafTs.length;i++) dts.push(state.rafTs[i]-state.rafTs[i-1]);
   dts.sort((a,b)=>a-b);
   const q=p=>dts.length?+dts[Math.min(dts.length-1,Math.floor(dts.length*p))].toFixed(2):null;
   const pauses50=dts.filter(x=>x>50).length;
   const pauses100=dts.filter(x=>x>100).length;
   // Estimar quadros WebGL reais agrupando clears próximos (< 8 ms)
   let glFrames=0,lastT=-100;
   for(const t of state.glClearTs){if(t-lastT>8){glFrames++;lastT=t;}}
   return {
    durationMs:+dur.toFixed(1),
    rafCount:state.rafTs.length,
    rafFps:dur>0?+((state.rafTs.length/(dur/1000))).toFixed(2):0,
    rafMedianMs:q(0.5),
    rafP95Ms:q(0.95),
    rafMaxMs:dts.length?+dts.at(-1).toFixed(2):null,
    pausesOver50ms:pauses50,
    pausesOver100ms:pauses100,
    glClears:state.glClears,
    glClearsPerSec:dur>0?+(state.glClears/(dur/1000)).toFixed(2):0,
    glFramesEst:glFrames,
    glFramesPerSec:dur>0?+(glFrames/(dur/1000)).toFixed(2):0,
    glDraws:state.glDraws,
    glDrawsPerSec:dur>0?+(state.glDraws/(dur/1000)).toFixed(2):0,
   };
  },
  resetLogs(){
   state.noticeEvents=[];state.classEvents=[];state.modalEvents=[];
  },
  getLogs(){
   return {noticeEvents:[...state.noticeEvents],classEvents:[...state.classEvents],modalEvents:[...state.modalEvents]};
  },
 };
 try{
  if(sessionStorage.getItem('__probeAutoStart')==='1'){
   sessionStorage.removeItem('__probeAutoStart');
   window.__perfProbe.start();
  }
 }catch{}
})();`

function calcStats(arr){
 const s=[...arr].filter(x=>typeof x==='number').sort((a,b)=>a-b)
 if(!s.length)return null
 const avg=s.reduce((a,b)=>a+b,0)/s.length
 const q=p=>s[Math.min(s.length-1,Math.floor(s.length*p))]
 return {n:s.length,min:+s[0].toFixed(2),mean:+avg.toFixed(2),median:+q(0.5).toFixed(2),p95:+q(0.95).toFixed(2),max:+s.at(-1).toFixed(2)}
}

async function prepContext(browser,{width=1920,height=1080,recordVideoDir=null}={}){
 const opts={viewport:{width,height},deviceScaleFactor:1}
 if(recordVideoDir)opts.recordVideo={dir:recordVideoDir,size:{width,height}}
 const context=await browser.newContext(opts)
 await context.addInitScript(PASSIVE_PROBE_SCRIPT)
 const page=await context.newPage()
 const cdp=await context.newCDPSession(page)
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
 return {context,page,cdp}
}

function attachNetworkAndErrors(page,glbRequests,errors){
 page.on('console',msg=>{if(msg.type()==='error')errors.consoleErrors.push(msg.text())})
 page.on('pageerror',err=>errors.pageErrors.push(String(err)))
 page.on('response',async res=>{
  const u=res.url()
  if(res.status()>=400)errors.httpErrors.push({url:u.replace(/\?.*$/,''),status:res.status()})
  if(u.endsWith('.glb')){
   const path=new URL(u).pathname
   const len=Number(res.headers()['content-length']||0)
   glbRequests.push({path,status:res.status(),bytes:len,t:Date.now()})
  }
 })
}

async function setupStorage(page,url,room,{figures='on',quality='high',motion='on',scheduler='timer',stage='on'}={}){
 const code=room.code,token=room.seatTokens[0],name=room.players[0].name
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.evaluate(({code,token,name,figures,quality,motion,scheduler,stage})=>{
  localStorage.clear()
  localStorage.player=name
  localStorage.figures=figures
  localStorage.quality=quality
  localStorage.motion=motion
  localStorage.animationScheduler=scheduler
  localStorage.stage=stage
  localStorage.rooms=JSON.stringify({[code]:{code,token,seat:0,name}})
 },{code,token,name,figures,quality,motion,scheduler,stage})
}

async function runBenchmarkPass(browser,url,room,mode,{width=1920,height=1080,label}){
 const {context,page}=await prepContext(browser,{width,height})
 const glbRequests=[],errors={consoleErrors:[],pageErrors:[],httpErrors:[]}
 attachNetworkAndErrors(page,glbRequests,errors)

 await setupStorage(page,url,room,{figures:mode,quality:'high',motion:'on',scheduler:'timer',stage:'on'})

 // 1) CARREGAMENTO (até online + palco pronto + 6 GLBs de heróis)
 const loadStart=Date.now()
 await page.goto(`${url}/#${room.code}`,{waitUntil:'domcontentloaded'})
 await page.evaluate(()=>{sessionStorage.setItem('__probeAutoStart','1')})
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForSelector('#top',{timeout:20000})
 await page.waitForFunction(()=>!!document.querySelector('#world.comPalco'),{timeout:25000})
 // Aguardar as 6 miniaturas de heróis terminarem de baixar em /art/*.glb (ou até 12s)
 const waitGlbStart=Date.now()
 while(Date.now()-waitGlbStart<12000){
  const heroGlbs=glbRequests.filter(r=>r.path.startsWith('/art/')&&r.status===200)
  if(heroGlbs.length>=6)break
  await page.waitForTimeout(200)
 }
 await page.waitForTimeout(800)
 const loadMetrics=await page.evaluate(()=>window.__perfProbe.stop())
 const loadWallMs=Date.now()-loadStart
 const artGlbs=glbRequests.filter(r=>r.path.startsWith('/art/'))
 const palcoGlbs=glbRequests.filter(r=>!r.path.startsWith('/art/'))
 const totalArtBytes=artGlbs.reduce((s,x)=>s+x.bytes,0)

 // 2) OCIOSIDADE (4 s sem interação, motion='on')
 await page.waitForTimeout(1200) // passar do threshold mexeu+900ms de palco-jogo.js
 await page.evaluate(()=>window.__perfProbe.start())
 await page.waitForTimeout(4000)
 const idleMetrics=await page.evaluate(()=>window.__perfProbe.stop())

 // 3) MOVIMENTAÇÃO (Superior -> Isométrica -> Meu local + mover Clara se possível)
 await page.evaluate(()=>window.__perfProbe.start())
 await page.click('[data-cmd="menu"][data-v="view"]')
 await page.waitForTimeout(150)
 await page.click('#menu-view button[data-v="top"]')
 await page.waitForTimeout(750)
 await page.click('[data-cmd="menu"][data-v="view"]')
 await page.waitForTimeout(150)
 await page.click('#menu-view button[data-v="iso"]')
 await page.waitForTimeout(750)
 await page.click('button[data-cmd="locate"]')
 await page.waitForTimeout(700)
 // Tentar mover Clara via botão Mover na barra de ação
 const moveBtn=page.locator('#actionBar button').filter({hasText:/Mover/i}).first()
 let movedInvestigator=false
 if(await moveBtn.count()>0){
  await moveBtn.click()
  await page.waitForTimeout(200)
  const exec=page.locator('.actionPopover button').filter({hasText:/Executar/i}).first()
  if(await exec.count()>0){
   await exec.click()
   await page.waitForTimeout(300)
   const dest=page.locator('#modal button[data-cmd="choose"], #modal button.primary').first()
   if(await dest.count()>0){await dest.click();movedInvestigator=true}
   else if(await page.locator('#modal button[data-cmd="close"]').count()){await page.click('#modal button[data-cmd="close"]')}
  }
 }
 await page.waitForTimeout(1200)
 const moveMetrics=await page.evaluate(()=>window.__perfProbe.stop())

 // 4) EFEITOS SIMULTÂNEOS (clue + doom -> anomaly + dice + card draw)
 await page.evaluate(()=>window.__perfProbe.start())
 // 4a) Criar pista via Códice/Peças
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(120)
 await page.click('#menu-tools button[data-v="tokens"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.selectOption('#modal select#type','Pista')
 await page.click('#modal button[data-cmd="token"]')
 await page.waitForTimeout(450)
 // 4b) Adicionar Perdição em Gazeta de Arkham (3ª -> Anomalia!)
 if(await page.locator('#modal[open]').count()){
  await page.selectOption('#modal select#place','Gazeta de Arkham')
  await page.selectOption('#modal select#type','Perdição')
  await page.click('#modal button[data-cmd="token"]')
  await page.waitForTimeout(500)
 }
 // 4c) Comprar carta (hand.js)
 if(await page.locator('#modal[open]').count()){await page.click('#modal button[data-cmd="close"]');await page.waitForTimeout(150)}
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(120)
 await page.click('#menu-tools button[data-v="decks"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.click('#modal button[data-cmd="draw"][data-v="hand"]')
 await page.waitForTimeout(350)
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(150)
 // 4d) Rolar dados
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(120)
 await page.click('#menu-tools button[data-v="dice"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.click('#modal button[data-cmd="roll"]')
 await page.waitForTimeout(1200)
 const fxMetrics=await page.evaluate(()=>window.__perfProbe.stop())

 const diag=await page.evaluate(()=>({
  comPalco:!!document.querySelector('#world.comPalco'),
  settings:{figures:localStorage.figures,quality:localStorage.quality,motion:localStorage.motion,scheduler:localStorage.animationScheduler},
 }))

 await context.close()
 return {
  label,mode,width,height,
  methodology:'1 página com 6 peças',
  surface:'/',
  shadows:'on (quality=high)',
  scheduler:'timer',
  loadWallMs,
  artGlbs:artGlbs.map(x=>({path:x.path,bytes:x.bytes})),
  palcoGlbs:palcoGlbs.map(x=>({path:x.path,bytes:x.bytes})),
  totalArtBytes,
  ecoCount:artGlbs.filter(x=>x.path.includes('-eco')).length,
  fallbackCount:artGlbs.filter(x=>!x.path.includes('-eco')).length,
  movedInvestigator,
  stages:{
   load:loadMetrics,
   idle_motion_on:idleMetrics,
   move:moveMetrics,
   fx_simultaneous:fxMetrics,
  },
  diag,
  errors,
 }
}

async function runMotionOffRegression(browser,url,room){
 const {context,page}=await prepContext(browser,{width:1920,height:1080})
 const glbRequests=[],errors={consoleErrors:[],pageErrors:[],httpErrors:[]}
 attachNetworkAndErrors(page,glbRequests,errors)

 await setupStorage(page,url,room,{figures:'on',quality:'high',motion:'off',scheduler:'timer',stage:'on'})
 await page.goto(`${url}/#${room.code}`,{waitUntil:'domcontentloaded'})
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForSelector('#top',{timeout:20000})
 await page.waitForFunction(()=>!!document.querySelector('#world.comPalco'),{timeout:25000})
 await page.waitForTimeout(2500) // garantir término da montagem e threshold parada

 await page.evaluate(()=>window.__perfProbe.start())
 await page.waitForTimeout(4000)
 const idle4s=await page.evaluate(()=>window.__perfProbe.stop())

 // Abrir Códice para verificar se CSS unfold/dim/transition continuam rodando com motion='off'
 await page.click('#top button[data-cmd="open"][data-v="codex"]')
 await page.waitForTimeout(60)
 const cssCheck=await page.evaluate(()=>{
  const modal=document.getElementById('modal')
  const top=document.getElementById('top')
  const btn=modal?.querySelector('button')
  const anims=document.getAnimations({subtree:true}).map(a=>({
   name:a.animationName||a.id||'transition',
   playState:a.playState,
   duration:a.effect?.getTiming?.().duration,
   target:a.effect?.target?.tagName+'#'+(a.effect?.target?.id||'')+'.'+(a.effect?.target?.className||''),
  }))
  return {
   motionSetting:localStorage.motion,
   comPalco:!!document.querySelector('#world.comPalco'),
   modalAnimationName:modal?getComputedStyle(modal).animationName:null,
   modalTransitionDuration:modal?getComputedStyle(modal).transitionDuration:null,
   topTransitionDuration:top?getComputedStyle(top).transitionDuration:null,
   btnTransitionDuration:btn?getComputedStyle(btn).transitionDuration:null,
   runningAnimationsCount:anims.length,
   runningAnimations:anims.slice(0,12),
  }
 })
 await page.screenshot({path:resolve(shotsDir,'fluidez-motion-off-modal.png'),fullPage:false})
 await context.close()
 return {surface:'/',motion:'off',idle4s,cssCheck,errors}
}

async function runE2ERenderStats(browser,url,room){
 const out={}
 for(const mode of ['on','eco']){
  const {context,page}=await prepContext(browser,{width:1920,height:1080})
  const glbRequests=[],errors={consoleErrors:[],pageErrors:[],httpErrors:[]}
  attachNetworkAndErrors(page,glbRequests,errors)
  await setupStorage(page,url,room,{figures:mode,quality:'high',motion:'on',scheduler:'timer',stage:'on'})
  await page.goto(`${url}/?e2e&shadows=on#${room.code}`,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#top',{timeout:20000})
  await page.waitForTimeout(3500)
  const stats=await page.evaluate(()=>window.__arkhamTest?.renderStats?.()||null)
  await page.waitForTimeout(1000)
  await page.evaluate(()=>window.__perfProbe.start())
  await page.waitForTimeout(3500)
  const idleOn=await page.evaluate(()=>window.__perfProbe.stop())
  // Agora motion='off' no /?e2e para comparar com /
  await page.evaluate(()=>{localStorage.motion='off';document.querySelector('[data-cmd="open"][data-v="admin"]')?.click()})
  await page.waitForTimeout(200)
  await page.evaluate(()=>{document.querySelector('#modal [data-v="config"]')?.click()})
  await page.waitForTimeout(200)
  if(await page.locator('#modal select#motion').count()){await page.selectOption('#modal select#motion','off')}
  if(await page.locator('#modal button[data-cmd="close"]').count())await page.click('#modal button[data-cmd="close"]')
  await page.waitForTimeout(1000)
  await page.evaluate(()=>window.__perfProbe.start())
  await page.waitForTimeout(3500)
  const idleOff=await page.evaluate(()=>window.__perfProbe.stop())
  out[mode]={
   surface:'/?e2e&shadows=on',
   renderStats:stats,
   idle_motion_on_3_5s:idleOn,
   idle_motion_off_3_5s:idleOff,
   artGlbs:glbRequests.filter(r=>r.path.startsWith('/art/')).map(r=>({path:r.path,bytes:r.bytes})),
   errors,
  }
  await context.close()
 }
 return out
}

async function runAnimationDurationsAndVideo(browser,url,roomFx,roomMoveOn,roomMoveEco){
 // 1) Vídeo + medições de transições, efeitos, toasts e gavetas em 1920x1080
 const tmpVidDir=resolve(videosDir,'_tmp_fx')
 mkdirSync(tmpVidDir,{recursive:true})
 const {context,page}=await prepContext(browser,{width:1920,height:1080,recordVideoDir:tmpVidDir})
 const glbRequests=[],errors={consoleErrors:[],pageErrors:[],httpErrors:[]}
 attachNetworkAndErrors(page,glbRequests,errors)

 await setupStorage(page,url,roomFx,{figures:'on',quality:'high',motion:'on',scheduler:'timer',stage:'on'})
 await page.goto(`${url}/#${roomFx.code}`,{waitUntil:'domcontentloaded'})
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForSelector('#top',{timeout:20000})
 await page.waitForFunction(()=>!!document.querySelector('#world.comPalco'),{timeout:25000})
 await page.waitForTimeout(2200)

 const measurements={}

 // (a) Gaveta Vista abrir/fechar
 await page.evaluate(()=>window.__perfProbe.resetLogs())
 const tVista=Date.now()
 await page.click('[data-cmd="menu"][data-v="view"]')
 await page.waitForTimeout(250)
 const vistaOpenMs=Date.now()-tVista
 const vistaAnim=await page.evaluate(()=>{const d=document.querySelector('#menu-view');return {hidden:d?.hidden,display:d?getComputedStyle(d).display:null,transition:d?getComputedStyle(d).transitionDuration:null,animName:d?getComputedStyle(d).animationName:null}})
 await page.click('[data-cmd="menu"][data-v="view"]')
 await page.waitForTimeout(200)
 measurements.drawer_vista={openTransition:vistaAnim.transition,openAnim:vistaAnim.animName,sampleMs:vistaOpenMs}

 // (b) Gaveta Ferramentas + Modal Códice
 const toolsAnim=await page.evaluate(async()=>{
  document.querySelector('[data-cmd="menu"][data-v="tools"]')?.click()
  const d=document.querySelector('#menu-tools')
  return {transition:d?getComputedStyle(d).transitionDuration:null,animName:d?getComputedStyle(d).animationName:null}
 })
 await page.waitForTimeout(250)
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(150)
 measurements.drawer_tools=toolsAnim

 await page.click('#top button[data-cmd="open"][data-v="codex"]')
 await page.waitForTimeout(40)
 const modalAnim=await page.evaluate(()=>{
  const m=document.getElementById('modal')
  return {animName:m?getComputedStyle(m).animationName:null,animDuration:m?getComputedStyle(m).animationDuration:null,transition:m?getComputedStyle(m).transitionDuration:null}
 })
 await page.waitForTimeout(450)
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(250)
 measurements.modal_codex=modalAnim

 // (c) Compra e descarte de carta (hand.js)
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(150)
 await page.click('#menu-tools button[data-v="decks"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 const tDraw=Date.now()
 await page.click('#modal button[data-cmd="draw"][data-v="hand"]')
 let flyingMax=0,flyingDur=0,tFlyStart=0
 for(let i=0;i<60;i++){
  const n=await page.evaluate(()=>document.querySelectorAll('#cardsInAir > *').length)
  if(n>0){if(!tFlyStart)tFlyStart=Date.now();if(n>flyingMax)flyingMax=n}
  else if(tFlyStart){flyingDur=Date.now()-tFlyStart;break}
  await page.waitForTimeout(35)
 }
 if(tFlyStart&&!flyingDur)flyingDur=Date.now()-tFlyStart
 measurements.card_draw={flyingMax,flyingDurationMs:flyingDur,wallFromClickMs:Date.now()-tDraw}
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(400)

 // Descarte da 1ª carta da mão
 let burnDur=0,burnSeen=false
 const handCard=page.locator('#tray button[data-cmd="card"]').first()
 if(await handCard.count()>0){
  await handCard.click()
  await page.waitForSelector('#modal[open]',{timeout:8000})
  await page.waitForTimeout(200)
  const discBtn=page.locator('#modal button[data-cmd="use"][data-v="discard"]').first()
  if(await discBtn.count()>0){
   await discBtn.click()
   let tB=0
   for(let i=0;i<60;i++){
    const has=await page.evaluate(()=>document.querySelectorAll('canvas.burn, #cardsInAir canvas').length>0||!!document.querySelector('#cardsInAir > *'))
    if(has){burnSeen=true;if(!tB)tB=Date.now()}
    else if(tB){burnDur=Date.now()-tB;break}
    await page.waitForTimeout(35)
   }
   if(tB&&!burnDur)burnDur=Date.now()-tB
  }
  if(await page.locator('#modal[open]').count())await page.click('#modal button[data-cmd="close"]')
 }
 await page.waitForTimeout(400)
 measurements.card_discard={burnSeen,burnDurationMs:burnDur}

 // (d) Rolagem de dados
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(150)
 await page.click('#menu-tools button[data-v="dice"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.click('#modal button[data-cmd="roll"]')
 const tDice=Date.now()
 let diceAnimPeak=0,diceAnimDur=0
 for(let i=0;i<60;i++){
  const n=await page.evaluate(()=>document.querySelectorAll('.dice .die').length&&document.getAnimations({subtree:true}).filter(a=>a.effect?.target?.closest?.('.dice')).length)
  if(n>diceAnimPeak)diceAnimPeak=n
  if(n===0&&i>5){diceAnimDur=Date.now()-tDice;break}
  await page.waitForTimeout(40)
 }
 if(!diceAnimDur)diceAnimDur=Date.now()-tDice
 measurements.dice_roll={peakAnimations:diceAnimPeak,durationMs:diceAnimDur}
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(500)

 // (e) Cenas .cenaMapa / .cenaCheia: clue, doom, anomaly
 const runSceneMeasure=async(label,fn)=>{
  await page.evaluate(()=>window.__perfProbe.resetLogs())
  const t0=Date.now()
  await fn()
  // Esperar terminar cenaMapa/cenaCheia (máx 8s)
  await page.waitForTimeout(450)
  for(let i=0;i<160;i++){
   const busy=await page.evaluate(()=>document.body.classList.contains('cenaMapa')||document.body.classList.contains('cenaCheia'))
   if(!busy&&i>6)break
   await page.waitForTimeout(50)
  }
  await page.waitForTimeout(250)
  const logs=await page.evaluate(()=>window.__perfProbe.getLogs())
  const mapaOn=logs.classEvents.find(e=>e.cls==='cenaMapa'&&e.on)
  const mapaOff=logs.classEvents.find(e=>e.cls==='cenaMapa'&&!e.on)
  const cheiaOn=logs.classEvents.find(e=>e.cls==='cenaCheia'&&e.on)
  const cheiaOff=logs.classEvents.find(e=>e.cls==='cenaCheia'&&!e.on)
  return {
   label,
   totalWallMs:Date.now()-t0,
   cenaMapaDurationMs:(mapaOn&&mapaOff)?+(mapaOff.t-mapaOn.t).toFixed(1):null,
   cenaCheiaDurationMs:(cheiaOn&&cheiaOff)?+(cheiaOff.t-cheiaOn.t).toFixed(1):null,
   classEvents:logs.classEvents,
   noticeEvents:logs.noticeEvents,
  }
 }

 measurements.scene_clue=await runSceneMeasure('clue',async()=>{
  await page.click('[data-cmd="menu"][data-v="tools"]')
  await page.waitForTimeout(120)
  await page.click('#menu-tools button[data-v="tokens"]')
  await page.waitForSelector('#modal[open]',{timeout:8000})
  await page.selectOption('#modal select#type','Pista')
  await page.click('#modal button[data-cmd="token"]')
 })
 await page.waitForTimeout(300)

 // 3ª Perdição em Gazeta de Arkham dispara Anomalia!
 measurements.scene_doom_anomaly=await runSceneMeasure('doom_and_anomaly',async()=>{
  if(!(await page.locator('#modal[open]').count())){
   await page.click('[data-cmd="menu"][data-v="tools"]')
   await page.waitForTimeout(120)
   await page.click('#menu-tools button[data-v="tokens"]')
   await page.waitForSelector('#modal[open]',{timeout:8000})
  }
  await page.selectOption('#modal select#place','Gazeta de Arkham')
  await page.selectOption('#modal select#type','Perdição')
  await page.click('#modal button[data-cmd="token"]')
 })
 await page.waitForTimeout(300)

 // Explosão de portais
 measurements.scene_burst=await runSceneMeasure('burst',async()=>{
  if(!(await page.locator('#modal[open]').count())){
   await page.click('#top button[data-cmd="open"][data-v="codex"]')
   await page.waitForSelector('#modal[open]',{timeout:8000})
  }else{
   await page.click('#modal button[data-cmd="close"]')
   await page.waitForTimeout(150)
   await page.click('#top button[data-cmd="open"][data-v="codex"]')
   await page.waitForSelector('#modal[open]',{timeout:8000})
  }
  const bBtn=page.locator('#modal button[data-cmd="event"][data-v="burst"]').first()
  if(await bBtn.count()>0)await bBtn.click()
 })
 if(await page.locator('#modal[open]').count()){await page.click('#modal button[data-cmd="close"]');await page.waitForTimeout(200)}

 // (f) Toasts #notice: 2 eventos em < 1 s (medir sobrescrita!)
 await page.evaluate(()=>window.__perfProbe.resetLogs())
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(120)
 await page.click('#menu-tools button[data-v="tokens"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.selectOption('#modal select#type','Pista')
 await page.click('#modal button[data-cmd="token"]')
 await page.waitForTimeout(350) // < 1 segundo depois!
 await page.selectOption('#modal select#type','Perdição')
 await page.click('#modal button[data-cmd="token"]')
 await page.waitForTimeout(5400) // esperar expiração completa do 2º toast (~4600 ms)
 const toastLogs=await page.evaluate(()=>window.__perfProbe.getLogs())
 const nonEmpty=toastLogs.noticeEvents.filter(e=>e.text)
 const overwriteGap=(nonEmpty.length>=2)?+(nonEmpty[1].t-nonEmpty[0].t).toFixed(1):null
 const clearedEvt=toastLogs.noticeEvents.find(e=>!e.text&&nonEmpty.length&&e.t>nonEmpty.at(-1).t)
 measurements.toast_overwrite={
  events:toastLogs.noticeEvents.map(e=>({t:+e.t.toFixed(1),text:e.text})),
  firstToastVisibleMs:overwriteGap,
  lastToastVisibleMs:(clearedEvt&&nonEmpty.length)?+(clearedEvt.t-nonEmpty.at(-1).t).toFixed(1):null,
 }
 if(await page.locator('#modal[open]').count()){await page.click('#modal button[data-cmd="close"]');await page.waitForTimeout(200)}

 // (g) Troca de fase / turno
 const tTurn=Date.now()
 await page.click('#turnBox button[data-cmd="next"]')
 await page.waitForTimeout(600)
 measurements.turn_change={wallMs:Date.now()-tTurn,afterText:await page.locator('#turnBox small').textContent()}

 await context.close()
 // Mover vídeo gerado para videos/transicoes-e-efeitos-1920x1080.webm
 const fxFiles=readdirSync(tmpVidDir).filter(f=>f.endsWith('.webm'))
 if(fxFiles.length){
  renameSync(resolve(tmpVidDir,fxFiles[0]),resolve(videosDir,'transicoes-e-efeitos-1920x1080.webm'))
 }
 rmSync(tmpVidDir,{recursive:true,force:true})

 // 2) Vídeo comparativo fiel vs eco movimento (câmera + deslocamento)
 const tmpMoveDir=resolve(videosDir,'_tmp_move')
 mkdirSync(tmpMoveDir,{recursive:true})
 const mCtx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,recordVideo:{dir:tmpMoveDir,size:{width:1920,height:1080}}})
 const mPage=await mCtx.newPage()
 for(const [mode,rm] of [['on',roomMoveOn],['eco',roomMoveEco]]){
  await setupStorage(mPage,url,rm,{figures:mode,quality:'high',motion:'on',scheduler:'timer',stage:'on'})
  await mPage.goto(`${url}/#${rm.code}`,{waitUntil:'domcontentloaded'})
  await mPage.reload({waitUntil:'domcontentloaded'})
  await mPage.waitForSelector('#top',{timeout:20000})
  await mPage.waitForFunction(()=>!!document.querySelector('#world.comPalco'),{timeout:25000})
  await mPage.waitForTimeout(2200)
  await mPage.click('[data-cmd="menu"][data-v="view"]')
  await mPage.waitForTimeout(150)
  await mPage.click('#menu-view button[data-v="top"]')
  await mPage.waitForTimeout(900)
  await mPage.click('[data-cmd="menu"][data-v="view"]')
  await mPage.waitForTimeout(150)
  await mPage.click('#menu-view button[data-v="iso"]')
  await mPage.waitForTimeout(900)
  await mPage.click('button[data-cmd="locate"]')
  await mPage.waitForTimeout(900)
 }
 await mCtx.close()
 const mvFiles=readdirSync(tmpMoveDir).filter(f=>f.endsWith('.webm'))
 if(mvFiles.length){
  renameSync(resolve(tmpMoveDir,mvFiles[0]),resolve(videosDir,'fiel-vs-eco-movimento.webm'))
 }
 rmSync(tmpMoveDir,{recursive:true,force:true})

 return {measurements,errors}
}

async function main(){
 const {proc,port,url}=await startServer(dbPath)
 console.log(`Servidor fluidez iniciado em ${url} (PID ${proc.pid})`)
 const browser=await chromium.launch({
  channel:'chrome',
  headless:true,
  args:['--use-gl=angle','--enable-webgl','--ignore-gpu-blocklist'],
 })
 const results={
  generatedAt:new Date().toISOString(),
  url,port,dbPath,
  scenario:seeds.scenario,
  expandedDefault:seeds.expandedDefault,
  party:seeds.party,
  methodology:'1 página com 6 peças (sem abas concorrentes; cache HTTP desativado via CDP em cada execução para carga comparável)',
  gpu:null,
  alternatingRuns:[],
  aggregatedByMode:{},
  motionOffRegression:null,
  resolutionCompare2560:null,
  e2eRenderStats:null,
  animationsAndToasts:null,
  cleanup:null,
 }
 try{
  // Capturar GPU info
  const gCtx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  const gPage=await gCtx.newPage()
  await gPage.goto(url,{waitUntil:'domcontentloaded'})
  results.gpu=await gPage.evaluate(()=>{
   const c=document.createElement('canvas')
   const gl=c.getContext('webgl2')||c.getContext('webgl')
   const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
   return {
    version:gl?.getParameter(gl.VERSION),
    vendor:dbg?gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL):null,
    renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):null,
    dpr:window.devicePixelRatio,
    ua:navigator.userAgent,
   }
  })
  await gCtx.close()
  console.log('GPU:',results.gpu.renderer)

  // A) Sequência alternada obrigatória: on -> eco -> eco -> on
  const plan=[
   ['run1_on','on',seeds.bench.run1_on],
   ['run2_eco','eco',seeds.bench.run2_eco],
   ['run3_eco','eco',seeds.bench.run3_eco],
   ['run4_on','on',seeds.bench.run4_on],
  ]
  for(const [label,mode,room] of plan){
   console.log(`\n[Bench] ${label} (figures=${mode}, shadows=on, timer, 1920x1080)`)
   const r=await runBenchmarkPass(browser,url,room,mode,{width:1920,height:1080,label})
   console.log(`  load=${r.loadWallMs}ms artGLBs=${r.artGlbs.length} (eco=${r.ecoCount}, fb=${r.fallbackCount}, ${(r.totalArtBytes/1048576).toFixed(2)}MiB)`)
   console.log(`  idle: raf=${r.stages.idle_motion_on.rafFps}fps (p95=${r.stages.idle_motion_on.rafP95Ms}ms) glClears=${r.stages.idle_motion_on.glClears} (${r.stages.idle_motion_on.glFramesEst} estFrames)`)
   console.log(`  move: raf=${r.stages.move.rafFps}fps (p95=${r.stages.move.rafP95Ms}ms) glClears=${r.stages.move.glClears} invMoved=${r.movedInvestigator}`)
   console.log(`  fx:   raf=${r.stages.fx_simultaneous.rafFps}fps (p95=${r.stages.fx_simultaneous.rafP95Ms}ms) pauses>50=${r.stages.fx_simultaneous.pausesOver50ms} >100=${r.stages.fx_simultaneous.pausesOver100ms}`)
   results.alternatingRuns.push(r)
  }

  for(const mode of ['on','eco']){
   const runs=results.alternatingRuns.filter(r=>r.mode===mode)
   results.aggregatedByMode[mode]={
    runs:runs.length,
    loadWallMs:calcStats(runs.map(r=>r.loadWallMs)),
    totalArtMiB:calcStats(runs.map(r=>+(r.totalArtBytes/1048576).toFixed(2))),
    idle_rafFps:calcStats(runs.map(r=>r.stages.idle_motion_on.rafFps)),
    idle_rafMedianMs:calcStats(runs.map(r=>r.stages.idle_motion_on.rafMedianMs)),
    idle_rafP95Ms:calcStats(runs.map(r=>r.stages.idle_motion_on.rafP95Ms)),
    idle_glClears:calcStats(runs.map(r=>r.stages.idle_motion_on.glClears)),
    idle_glFramesEst:calcStats(runs.map(r=>r.stages.idle_motion_on.glFramesEst)),
    move_rafFps:calcStats(runs.map(r=>r.stages.move.rafFps)),
    move_rafMedianMs:calcStats(runs.map(r=>r.stages.move.rafMedianMs)),
    move_rafP95Ms:calcStats(runs.map(r=>r.stages.move.rafP95Ms)),
    move_glClears:calcStats(runs.map(r=>r.stages.move.glClears)),
    fx_rafFps:calcStats(runs.map(r=>r.stages.fx_simultaneous.rafFps)),
    fx_rafMedianMs:calcStats(runs.map(r=>r.stages.fx_simultaneous.rafMedianMs)),
    fx_rafP95Ms:calcStats(runs.map(r=>r.stages.fx_simultaneous.rafP95Ms)),
    fx_pauses50:calcStats(runs.map(r=>r.stages.fx_simultaneous.pausesOver50ms)),
    fx_pauses100:calcStats(runs.map(r=>r.stages.fx_simultaneous.pausesOver100ms)),
   }
  }

  // B) Regressão dedicada motion='off' na URL normal /
  console.log('\n[Regressão] motion=off em / (1920x1080)')
  results.motionOffRegression=await runMotionOffRegression(browser,url,seeds.bench.motion_off)
  console.log(`  motion=off idle 4s: glClears=${results.motionOffRegression.idle4s.glClears} glFrames=${results.motionOffRegression.idle4s.glFramesEst} raf=${results.motionOffRegression.idle4s.rafFps}fps modalAnim=${results.motionOffRegression.cssCheck.modalAnimationName}`)

  // C) Comparativo 2560x1440 (on e eco)
  console.log('\n[Comparativo] 2560x1440 on & eco')
  results.resolutionCompare2560={
   on:await runBenchmarkPass(browser,url,seeds.bench.res_2560_on,'on',{width:2560,height:1440,label:'res_2560_on'}),
   eco:await runBenchmarkPass(browser,url,seeds.bench.res_2560_eco,'eco',{width:2560,height:1440,label:'res_2560_eco'}),
  }
  console.log(`  2560 on idle: raf=${results.resolutionCompare2560.on.stages.idle_motion_on.rafFps}fps glFrames=${results.resolutionCompare2560.on.stages.idle_motion_on.glFramesEst}`)
  console.log(`  2560 eco idle: raf=${results.resolutionCompare2560.eco.stages.idle_motion_on.rafFps}fps glFrames=${results.resolutionCompare2560.eco.stages.idle_motion_on.glFramesEst}`)

  // D) Checagem separada /?e2e renderStats
  console.log('\n[Separado] /?e2e renderStats (on e eco)')
  results.e2eRenderStats=await runE2ERenderStats(browser,url,seeds.bench.e2e_stats)
  console.log('  e2e on:',results.e2eRenderStats.on.renderStats,'idleOff clears:',results.e2eRenderStats.on.idle_motion_off_3_5s.glClears)
  console.log('  e2e eco:',results.e2eRenderStats.eco.renderStats,'idleOff clears:',results.e2eRenderStats.eco.idle_motion_off_3_5s.glClears)

  // E) Durações de animações/transições/toasts + vídeos WebM
  console.log('\n[Fluidez & Vídeos] animações, toasts e WebM')
  results.animationsAndToasts=await runAnimationDurationsAndVideo(
   browser,url,seeds.bench.video_fx,seeds.bench.video_move_on,seeds.bench.video_move_eco
  )
  console.log('  card_draw:',results.animationsAndToasts.measurements.card_draw)
  console.log('  card_discard:',results.animationsAndToasts.measurements.card_discard)
  console.log('  dice_roll:',results.animationsAndToasts.measurements.dice_roll)
  console.log('  toast_overwrite:',results.animationsAndToasts.measurements.toast_overwrite.firstToastVisibleMs,'ms')
  console.log('  scene_clue:',results.animationsAndToasts.measurements.scene_clue.cenaMapaDurationMs,'ms')
  console.log('  scene_doom_anomaly:',results.animationsAndToasts.measurements.scene_doom_anomaly.cenaMapaDurationMs,'ms')
  console.log('  scene_burst:',results.animationsAndToasts.measurements.scene_burst.cenaMapaDurationMs,'ms')
 }finally{
  await browser.close()
  results.cleanup=await stopServer(proc,port)
  console.log('\nCleanup:',results.cleanup)
 }
 writeFileSync(resolve(tracesDir,'fluidez.json'),JSON.stringify(results,null,2))
 console.log('Salvo em traces/fluidez.json')
}
main().catch(e=>{console.error(e);process.exit(1)})
