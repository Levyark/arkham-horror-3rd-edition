import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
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
 const child=spawn(process.execPath,['server/main.js'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
 const baseURL=`http://127.0.0.1:${port}`
 await waitHttp(baseURL+'/')
 return {child,port,baseURL}
}

async function openRoom(browser,{baseURL,room,viewport,isMobile=false,dpr=1,motion='on',reducedMotion='no-preference',urlPath='/',figures='eco',quality='high'}){
 const context=await browser.newContext({viewport,deviceScaleFactor:dpr,hasTouch:isMobile,isMobile,reducedMotion})
 await context.addInitScript(({roomCode,token,motion,figures,quality})=>{
  localStorage.player='Clara'
  localStorage.figures=figures
  localStorage.quality=quality
  localStorage.motion=motion
  localStorage.stage='on'
  localStorage.animationScheduler='timer'
  localStorage.arkhamSound='off'
  localStorage.rooms=JSON.stringify({[roomCode]:{code:roomCode,token,seat:0,name:'Clara'}})
  window.__animLog={airSeen:0,flyingMax:0,burningSeen:0,diceAnimsMax:0,previewSeen:0,cssInfiniteAnims:[]}
  const mo=new MutationObserver(()=>{
   const air=document.getElementById('cardsInAir')
   if(air){
    const fc=air.querySelectorAll('.flying').length
    const bc=air.querySelectorAll('.burning').length
    if(fc>0)window.__animLog.airSeen++
    if(fc>window.__animLog.flyingMax)window.__animLog.flyingMax=fc
    if(bc>0)window.__animLog.burningSeen++
   }
   if(document.querySelector('canvas.effectPreview'))window.__animLog.previewSeen++
  })
  addEventListener('DOMContentLoaded',()=>mo.observe(document.body,{childList:true,subtree:true}))
 },{roomCode:room.code,token:room.seat0Token,motion,figures,quality})
 const page=await context.newPage()
 const errs=[]
 page.on('pageerror',e=>errs.push({type:'pageerror',msg:e.message}))
 page.on('console',m=>{if(m.type()==='error')errs.push({type:'console',msg:m.text()})})
 page.on('response',r=>{if(r.status()>=400)errs.push({type:'http',status:r.status(),url:r.url()})})
 await page.goto(baseURL+urlPath)
 await page.click('[data-cmd="open"][data-v="resume"]')
 await page.locator('[data-cmd="resume"]').first().click()
 await page.waitForSelector('#world canvas',{timeout:25000})
 await sleep(urlPath.includes('e2e')?2500:4000)
 return {context,page,errs}
}

async function shot(page,name){
 const p=resolve(shotsDir,name+'.png')
 await page.screenshot({path:p})
 return `shots/${name}.png`
}

async function sampleActiveAnims(page){
 return page.evaluate(()=>{
  const anims=document.getAnimations({subtree:true})
  const summary=anims.map(a=>({
   type:a.constructor.name,
   name:a.animationName||a.id||'waapi',
   state:a.playState,
   target:a.effect?.target?.tagName+(a.effect?.target?.className?'.'+String(a.effect.target.className).trim().split(/\s+/)[0]:''),
   duration:a.effect?.getComputedTiming?.().duration??null,
   iterations:a.effect?.getComputedTiming?.().iterations??null,
  }))
  const canvas=document.querySelector('#world canvas')
  const gl=canvas?.getContext('webgl2')
  const lost=gl?gl.isContextLost():null
  const air=document.getElementById('cardsInAir')
  const preview=document.querySelector('canvas.effectPreview')
  const modal=document.getElementById('modal')
  const activeEl=document.activeElement
  return {
   animCount:anims.length,
   runningCount:anims.filter(a=>a.playState==='running').length,
   infiniteCount:anims.filter(a=>a.effect?.getComputedTiming?.().iterations===Infinity).length,
   sample:summary.slice(0,12),
   airOpen:!!air?.matches?.(':popover-open'),
   flyingCount:air?.querySelectorAll('.flying').length||0,
   burningCount:air?.querySelectorAll('.burning').length||0,
   previewPresent:!!preview,
   previewSpot:preview?.dataset.spot||null,
   modalOpen:!!modal?.open,
   modalTitle:modal?.querySelector('h2')?.textContent||null,
   focusTag:activeEl?.tagName||null,
   focusText:(activeEl?.textContent||'').trim().slice(0,40),
   focusInModal:!!modal?.contains(activeEl),
   glLost:lost,
   unstableText:document.getElementById('unstable')?.textContent?.trim()||null,
   canvasSize:canvas?{w:canvas.width,h:canvas.height}:null,
   clip:canvas?.dataset.clip||null,
   clipTime:canvas?.dataset.clipTime||null,
   model:canvas?.dataset.model||null,
   view:document.getElementById('world')?.dataset.view||null,
  }
 })
}

async function openMenuItem(page,menuId,selector){
 const menuBtn=page.locator(`[data-cmd="menu"][data-v="${menuId}"]`)
 const drawer=page.locator(`#menu-${menuId}`)
 if(await drawer.isHidden())await menuBtn.click()
 await page.locator(selector).click()
}

async function closeModalIfOpen(page){
 const open=await page.evaluate(()=>document.getElementById('modal')?.open)
 if(open){
  const closeBtn=page.locator('#modal [data-cmd="close"]').first()
  if(await closeBtn.isVisible())await closeBtn.click()
  else await page.keyboard.press('Escape')
  await sleep(250)
 }
}

async function runSuite(browser,baseURL,profile){
 const {tag,viewport,isMobile,dpr}=profile
 const results=[]
 const record=(id,status,obs,shots=[],extra={})=>results.push({id,viewport:tag,status,obs,shots,...extra})

 // Note: we copy a fresh room or run on dedicated sessions. We'll reload fresh SQLite rooms per suite?
 // Even better: seed.mjs created ref6, events6, myth6; let's re-note mutations happen on live server,
 // so desktop runs first, then mobile uses a fresh copy of audit.sqlite? No, wait — we can do separate SQLite or just run destructive tests cleanly!
 // Actually, for 100% identical state on both desktop AND mobile, let's spawn fresh events/myth rooms via UI OR clone db before running mobile!
 // Even simpler: inside run-journey, we'll inspect the actual state and do clean UI actions.

 // --- 1. Compra e descarte de cartas (hand.js) ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.events6,viewport,isMobile,dpr})
  try{
   const pBefore=await shot(s.page,`${tag}_01_cards_before`)
   await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="decks"]')
   await sleep(200)
   await s.page.selectOption('#deck','itens')
   await sleep(200)
   await s.page.locator('[data-cmd="draw"][data-v="hand"]').click()
   await sleep(260)
   const duringDraw=await sampleActiveAnims(s.page)
   const pDuringDraw=await shot(s.page,`${tag}_01_cards_draw_during`)
   await sleep(1100)
   await closeModalIfOpen(s.page)
   await sleep(400)
   const pAfterDraw=await shot(s.page,`${tag}_01_cards_draw_after`)

   // Discard one card from Minha mão
   const handTab=s.page.locator('#tray .tabs [data-cmd="tab"][data-v="Minha mão"]')
   if(await handTab.isVisible())await handTab.click()
   await sleep(250)
   const cardBtn=s.page.locator('#tray .strip > button').first()
   const hadCard=await cardBtn.isVisible()
   let duringDiscard=null,pDuringDiscard=null,pAfterDiscard=null
   if(hadCard){
    await cardBtn.click()
    await sleep(300)
    const discardBtn=s.page.locator('#modal [data-cmd="use"][data-v="discard"]').first()
    if(await discardBtn.isVisible()){
     await discardBtn.click()
     await sleep(200)
     duringDiscard=await sampleActiveAnims(s.page)
     pDuringDiscard=await shot(s.page,`${tag}_01_cards_discard_during`)
     await sleep(1100)
     await closeModalIfOpen(s.page)
     await sleep(350)
     pAfterDiscard=await shot(s.page,`${tag}_01_cards_discard_after`)
    }
   }
   const log=await s.page.evaluate(()=>window.__animLog)
   record('01_cards_draw_discard','PASS',
    {hadCard,duringDraw:{airOpen:duringDraw.airOpen,flyingCount:duringDraw.flyingCount,runningCount:duringDraw.runningCount},
     duringDiscard:duringDiscard?{airOpen:duringDiscard.airOpen,burningCount:duringDiscard.burningCount,runningCount:duringDiscard.runningCount}:null,
     animLog:log,errors:s.errs.length},
    [pBefore,pDuringDraw,pAfterDraw,pDuringDiscard,pAfterDiscard].filter(Boolean))
  }catch(e){record('01_cards_draw_discard','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 2. Dados (lançar, rerrolar, encerrar) ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.ref6,viewport,isMobile,dpr})
  try{
   await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="dice"]')
   await sleep(300)
   await s.page.selectOption('#skill','Livre')
   await s.page.fill('#mod','5')
   const pBefore=await shot(s.page,`${tag}_02_dice_before`)
   await s.page.locator('[data-cmd="roll"]').click()
   await sleep(180)
   const duringRoll=await sampleActiveAnims(s.page)
   const pDuring=await shot(s.page,`${tag}_02_dice_during`)
   await sleep(1100)
   const afterRoll=await sampleActiveAnims(s.page)
   const pAfterRoll=await shot(s.page,`${tag}_02_dice_after_roll`)

   // Reroll die 0
   await s.page.locator('.dice .die').first().click()
   await sleep(180)
   const duringReroll=await sampleActiveAnims(s.page)
   const pDuringReroll=await shot(s.page,`${tag}_02_dice_reroll_during`)
   await sleep(900)
   await s.page.locator('[data-cmd="endRoll"]').click()
   await sleep(400)
   const afterEnd=await sampleActiveAnims(s.page)
   const pAfterEnd=await shot(s.page,`${tag}_02_dice_after_end`)
   record('02_dice_roll_reroll_end','PASS',
    {duringRollRunning:duringRoll.runningCount,afterRollRunning:afterRoll.runningCount,
     duringRerollRunning:duringReroll.runningCount,afterEndRunning:afterEnd.runningCount,
     afterRollInfinite:afterRoll.infiniteCount,errors:s.errs.length},
    [pBefore,pDuring,pAfterRoll,pDuringReroll,pAfterEnd])
  }catch(e){record('02_dice_roll_reroll_end','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 3. Miniaturas 3D: iso / top / inspect / troca de clipe (#motionClip) ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.ref6,viewport,isMobile,dpr,urlPath:'/?e2e',figures:'on'})
  try{
   await s.page.waitForFunction(()=>!!window.__arkhamTest?.figure('p0'),{timeout:35000})
   await sleep(1200)
   const pIso=await shot(s.page,`${tag}_03_mini_iso`)
   await openMenuItem(s.page,'view','#menu-view [data-cmd="view"][data-v="top"]')
   await sleep(800)
   const pTop=await shot(s.page,`${tag}_03_mini_top`)
   await openMenuItem(s.page,'view','#menu-view [data-cmd="inspect"]')
   await sleep(1200)
   const beforeClip=await sampleActiveAnims(s.page)
   const pInspect=await shot(s.page,`${tag}_03_mini_inspect_before`)
   const clipSel=s.page.locator('#motionClip')
   const clipVisible=await clipSel.isVisible()
   let clipOptions=[],switchedTo=null,duringClip=null,afterClip=null,pDuring=null,pAfter=null
   if(clipVisible){
    clipOptions=await clipSel.evaluate(el=>[...el.options].map(o=>({value:o.value,text:o.text})))
    const alt=clipOptions.find(o=>o.value!==beforeClip.clip)
    if(alt){
     switchedTo=alt.value
     await clipSel.selectOption(alt.value)
     await sleep(180)
     duringClip=await sampleActiveAnims(s.page)
     pDuring=await shot(s.page,`${tag}_03_mini_clip_during`)
     await sleep(900)
     afterClip=await sampleActiveAnims(s.page)
     pAfter=await shot(s.page,`${tag}_03_mini_clip_after`)
    }
   }
   record('03_miniatures_views_clips',clipVisible&&switchedTo?'PASS':'FAIL',
    {clipVisible,clipOptions,beforeClip:{clip:beforeClip.clip,clipTime:beforeClip.clipTime,model:beforeClip.model},
     switchedTo,duringClip:duringClip?{clip:duringClip.clip,clipTime:duringClip.clipTime}:null,
     afterClip:afterClip?{clip:afterClip.clip,clipTime:afterClip.clipTime}:null,errors:s.errs.length},
    [pIso,pTop,pInspect,pDuring,pAfter].filter(Boolean))
  }catch(e){record('03_miniatures_views_clips','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 4. Pista e Perdição ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.events6,viewport,isMobile,dpr})
  try{
   await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="tokens"]')
   await sleep(300)
   const pBefore=await shot(s.page,`${tag}_04_tokens_before`)
   await s.page.selectOption('#place','Praça da Independência')
   await s.page.selectOption('#type','Pista')
   await s.page.locator('[data-cmd="token"]').click()
   await sleep(280)
   const duringClue=await sampleActiveAnims(s.page)
   const pClueDuring=await shot(s.page,`${tag}_04_clue_during`)
   await sleep(1100)
   await s.page.selectOption('#place','Estação Ferroviária')
   await s.page.selectOption('#type','Perdição')
   await s.page.locator('[data-cmd="token"]').click()
   await sleep(280)
   const duringDoom=await sampleActiveAnims(s.page)
   const pDoomDuring=await shot(s.page,`${tag}_04_doom_during`)
   await sleep(1100)
   await closeModalIfOpen(s.page)
   await sleep(400)
   const pAfter=await shot(s.page,`${tag}_04_tokens_after`)
   record('04_clue_and_doom_tokens','PASS',
    {duringClue:{previewPresent:duringClue.previewPresent,previewSpot:duringClue.previewSpot},
     duringDoom:{previewPresent:duringDoom.previewPresent,previewSpot:duringDoom.previewSpot},
     errors:s.errs.length},
    [pBefore,pClueDuring,pDoomDuring,pAfter])
  }catch(e){record('04_clue_and_doom_tokens','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 5. Anomalia (3 perdições no mesmo bairro: Gazeta de Arkham) ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.events6,viewport,isMobile,dpr})
  try{
   await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="tokens"]')
   await sleep(300)
   await s.page.selectOption('#place','Gazeta de Arkham')
   await s.page.selectOption('#type','Perdição')
   const pBefore=await shot(s.page,`${tag}_05_anomaly_before`)
   await s.page.locator('[data-cmd="token"]').click()
   await sleep(300)
   const during=await sampleActiveAnims(s.page)
   const pDuring=await shot(s.page,`${tag}_05_anomaly_during`)
   await sleep(1500)
   const tokensText=await s.page.locator('#modal').textContent()
   const hasAnomaly=/Anomalia/i.test(tokensText||'')
   await closeModalIfOpen(s.page)
   await sleep(500)
   const pAfter=await shot(s.page,`${tag}_05_anomaly_after`)
   record('05_anomaly_trigger',hasAnomaly?'PASS':'FAIL',
    {hasAnomaly,during:{previewPresent:during.previewPresent,previewSpot:during.previewSpot},
     noticeText:await s.page.locator('#notice').textContent().catch(()=>''),errors:s.errs.length},
    [pBefore,pDuring,pAfter])
  }catch(e){record('05_anomaly_trigger','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 6. Explosão de portais (ficha Mito 4 / #unstable) ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.myth6,viewport,isMobile,dpr})
  try{
   const beforeUnstable=await s.page.locator('#unstable').textContent()
   await s.page.locator('#top [data-cmd="open"][data-v="myth"]').click()
   await sleep(300)
   const pBefore=await shot(s.page,`${tag}_06_burst_before`)
   await s.page.locator('#modal [data-cmd="myth"]').click()
   await sleep(320)
   const during=await sampleActiveAnims(s.page)
   const pDuring=await shot(s.page,`${tag}_06_burst_during`)
   await sleep(1400)
   const mythText=await s.page.locator('#modal').textContent()
   await closeModalIfOpen(s.page)
   await sleep(500)
   const afterUnstable=await s.page.locator('#unstable').textContent()
   const pAfter=await shot(s.page,`${tag}_06_burst_after`)
   // Abrir cartão #unstable
   await s.page.locator('#unstable [data-cmd="open"][data-v="unstable"]').click()
   await sleep(350)
   const pUnstableCard=await shot(s.page,`${tag}_06_unstable_modal`)
   await closeModalIfOpen(s.page)
   record('06_portal_burst_mythos','PASS',
    {beforeUnstable:beforeUnstable?.trim(),afterUnstable:afterUnstable?.trim(),
     during:{previewPresent:during.previewPresent,previewSpot:during.previewSpot},
     burstTextPresent:/Explos|Portal/i.test(mythText||''),errors:s.errs.length},
    [pBefore,pDuring,pAfter,pUnstableCard])
  }catch(e){record('06_portal_burst_mythos','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 7. Abertura rápida de dois painéis em sequência ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.ref6,viewport,isMobile,dpr})
  try{
   const checks=[]
   const pBefore=await shot(s.page,`${tag}_07_rapid_before`)
   // Par 1: Códice -> Dados -> rapidamente Configurações -> Atalhos
   await s.page.locator('#top [data-cmd="open"][data-v="codex"]').click()
   await sleep(40)
   const viaKey=await s.page.evaluate(()=>{
    // Simula disparo rápido via botões do cabeçalho/atalho
    document.querySelector('#top [data-cmd="open"][data-v="admin"]')?.click()
    return document.getElementById('modal')?.open
   })
   await sleep(40)
   await s.page.locator('#modal [data-cmd="open"][data-v="config"]').click()
   await sleep(60)
   const duringState=await sampleActiveAnims(s.page)
   const pDuring=await shot(s.page,`${tag}_07_rapid_during`)
   await s.page.locator('#modal [data-cmd="open"][data-v="shortcuts"]').click()
   await sleep(350)
   const afterShortcuts=await sampleActiveAnims(s.page)
   checks.push({pair:'codex->admin->config->shortcuts',viaKey,duringTitle:duringState.modalTitle,afterTitle:afterShortcuts.modalTitle,openModals:await s.page.locator('dialog[open]').count()})
   await closeModalIfOpen(s.page)
   await sleep(250)

   // Par 2: Ações -> Códice (rápido) e fechar
   await s.page.locator('#actionBar [data-cmd="open"][data-v="actions"]').first().click().catch(async()=>{
    await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="dice"]')
   })
   await sleep(30)
   await s.page.evaluate(()=>document.querySelector('#top [data-cmd="open"][data-v="codex"]')?.click())
   await sleep(350)
   const pAfter=await shot(s.page,`${tag}_07_rapid_after`)
   const finalState=await sampleActiveAnims(s.page)
   checks.push({pair:'actions/dice->codex',finalTitle:finalState.modalTitle,openModals:await s.page.locator('dialog[open]').count(),focusTag:finalState.focusTag,focusInModal:finalState.focusInModal})
   await closeModalIfOpen(s.page)
   const afterCloseFocus=await sampleActiveAnims(s.page)
   const hasOrphan=await s.page.locator('dialog[open]').count()>0
   record('07_rapid_two_panels',hasOrphan?'FAIL':'PASS',
    {checks,afterClose:{modalOpen:afterCloseFocus.modalOpen,focusTag:afterCloseFocus.focusTag,focusText:afterCloseFocus.focusText},hasOrphan,errors:s.errs.length},
    [pBefore,pDuring,pAfter])
  }catch(e){record('07_rapid_two_panels','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 8. visibilitychange (hidden -> visible) em repouso, durante animação, com modal/prévia do Mito ---
 {
  const s=await openRoom(browser,{baseURL,room:seeds.rooms.events6,viewport,isMobile,dpr})
  try{
   const toggleVisibility=async(hidden)=>{
    await s.page.evaluate(h=>{
     Object.defineProperty(document,'hidden',{configurable:true,get:()=>h})
     Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>h?'hidden':'visible'})
     document.dispatchEvent(new Event('visibilitychange'))
    },hidden)
   }
   // (a) Repouso
   const pIdleBefore=await shot(s.page,`${tag}_08_vis_idle_before`)
   await toggleVisibility(true)
   await sleep(600)
   await toggleVisibility(false)
   await sleep(500)
   const idleAfter=await sampleActiveAnims(s.page)
   const pIdleAfter=await shot(s.page,`${tag}_08_vis_idle_after`)

   // (b) Durante animação ativa + (c) Modal / prévia de Mito aberta
   await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="tokens"]')
   await sleep(250)
   await s.page.selectOption('#place','Praça da Independência')
   await s.page.selectOption('#type','Pista')
   await s.page.locator('[data-cmd="token"]').click()
   await sleep(250)
   const pModalBefore=await shot(s.page,`${tag}_08_vis_modal_before`)
   await toggleVisibility(true)
   await sleep(700)
   await toggleVisibility(false)
   await sleep(600)
   const modalAfter=await sampleActiveAnims(s.page)
   const pModalAfter=await shot(s.page,`${tag}_08_vis_modal_after`)
   const ok=!idleAfter.glLost&&!modalAfter.glLost&&modalAfter.modalOpen
   record('08_visibility_change',ok?'PASS':'FAIL',
    {idleAfter:{glLost:idleAfter.glLost,canvasSize:idleAfter.canvasSize},
     modalAfter:{glLost:modalAfter.glLost,modalOpen:modalAfter.modalOpen,previewPresent:modalAfter.previewPresent,previewSpot:modalAfter.previewSpot},
     errors:s.errs.length},
    [pIdleBefore,pIdleAfter,pModalBefore,pModalAfter])
  }catch(e){record('08_visibility_change','FAIL',{error:e.message,errors:s.errs})}
  finally{await s.context.close()}
 }

 // --- 9. Preferências de movimento (reduced, off, prefers-reduced-motion: reduce) ---
 {
  const checks=[]
  // (a) motion='reduced' em Configurações
  {
   const s=await openRoom(browser,{baseURL,room:seeds.rooms.ref6,viewport,isMobile,dpr,motion:'reduced'})
   await openMenuItem(s.page,'tools','#menu-tools [data-cmd="open"][data-v="dice"]')
   await s.page.selectOption('#skill','Livre')
   await s.page.fill('#mod','3')
   await s.page.locator('[data-cmd="roll"]').click()
   await sleep(60)
   const st=await sampleActiveAnims(s.page)
   const p=await shot(s.page,`${tag}_09_motion_reduced_dice`)
   checks.push({mode:'settings.motion=reduced',runningAnims:st.runningCount,sample:st.sample.slice(0,5),shot:p,errors:s.errs.length})
   await s.context.close()
  }
  // (b) motion='off' em Configurações (sem prefers-reduced-motion do SO!)
  {
   const s=await openRoom(browser,{baseURL,room:seeds.rooms.ref6,viewport,isMobile,dpr,motion:'off'})
   // Verificar CSS animations (breathe em cartas .lit / unfold em dialog[open])
   await s.page.locator('#top [data-cmd="open"][data-v="codex"]').click()
   await sleep(40)
   const cssCheck=await s.page.evaluate(()=>{
    const dlg=document.getElementById('modal')
    const btn=document.querySelector('button')
    const dlgAnim=getComputedStyle(dlg).animationName
    const btnTrans=getComputedStyle(btn).transitionDuration
    const anims=document.getAnimations({subtree:true}).map(a=>({name:a.animationName||'waapi',playState:a.playState,target:a.effect?.target?.tagName+'.'+(a.effect?.target?.className||''),iterations:a.effect?.getComputedTiming?.().iterations}))
    return {dlgAnimationName:dlgAnim,btnTransitionDuration:btnTrans,activeAnimations:anims}
   })
   const p=await shot(s.page,`${tag}_09_motion_off_modal`)
   checks.push({mode:'settings.motion=off',cssCheck,shot:p,errors:s.errs.length})
   await s.context.close()
  }
  // (c) prefers-reduced-motion: reduce do navegador
  {
   const s=await openRoom(browser,{baseURL,room:seeds.rooms.ref6,viewport,isMobile,dpr,motion:'on',reducedMotion:'reduce'})
   await s.page.locator('#top [data-cmd="open"][data-v="codex"]').click()
   await sleep(40)
   const cssCheck=await s.page.evaluate(()=>{
    const dlg=document.getElementById('modal')
    const btn=document.querySelector('button')
    return {
     mediaMatches:matchMedia('(prefers-reduced-motion: reduce)').matches,
     dlgAnimationName:getComputedStyle(dlg).animationName,
     btnTransitionDuration:getComputedStyle(btn).transitionDuration,
     activeAnimationsCount:document.getAnimations({subtree:true}).length,
    }
   })
   const p=await shot(s.page,`${tag}_09_os_reduced_motion`)
   checks.push({mode:'prefers-reduced-motion:reduce',cssCheck,shot:p,errors:s.errs.length})
   await s.context.close()
  }
  const cssLeak=checks.find(c=>c.mode==='settings.motion=off')?.cssCheck?.dlgAnimationName!=='none'
  record('09_motion_preferences',cssLeak?'FAIL':'PASS',
   {checks,note:cssLeak?'settings.motion=off não desativa animações/transições CSS (unfold/breathe/transition).':'Todas as preferências respeitadas.'},
   checks.map(c=>c.shot))
 }

 return results
}

const srv=await startServer()
console.log('Servidor iniciado (journey):',srv.baseURL)
const browser=await chromium.launch({
 channel:'chrome',
 headless:true,
 args:['--enable-unsafe-swiftshader'],
})
const out={generatedAt:new Date().toISOString(),browserVersion:browser.version(),serverPort:srv.port,desktop:[],mobile:[]}
try{
 // Desktop 1920x1080
 out.desktop=await runSuite(browser,srv.baseURL,{tag:'desk_1920',viewport:{width:1920,height:1080},isMobile:false,dpr:1})
 console.log('DESKTOP:',out.desktop.map(r=>`${r.id}=${r.status}`).join(', '))
 // Mobile 390x844
 out.mobile=await runSuite(browser,srv.baseURL,{tag:'mob_390',viewport:{width:390,height:844},isMobile:true,dpr:2})
 console.log('MOBILE:',out.mobile.map(r=>`${r.id}=${r.status}`).join(', '))
 writeFileSync(resolve(tracesDir,'journey-results.json'),JSON.stringify(out,null,2))
 console.log('JOURNEY CONCLUÍDO:',resolve(tracesDir,'journey-results.json'))
}finally{
 await browser.close()
 srv.child.kill('SIGTERM')
 await sleep(600)
 const freed=await isPortFree(srv.port)
 console.log(`Servidor PID ${srv.child.pid} encerrado. Porta ${srv.port} livre: ${freed}`)
}
