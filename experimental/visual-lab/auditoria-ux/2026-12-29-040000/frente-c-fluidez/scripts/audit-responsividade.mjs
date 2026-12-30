import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import net from 'node:net'

const here=dirname(fileURLToPath(import.meta.url))
const rootDir=resolve(here,'..')
const repoDir=resolve(rootDir,'../../../../..')
const seeds=JSON.parse(readFileSync(resolve(rootDir,'db/seeds.json'),'utf8'))
const dbPath=seeds.respDbPath
const shotsDir=resolve(rootDir,'shots')
const tracesDir=resolve(rootDir,'traces')
mkdirSync(shotsDir,{recursive:true})
mkdirSync(tracesDir,{recursive:true})

if(!existsSync(dbPath))throw Error('Banco SQLite ausente: '+dbPath)

const RESOLUTIONS=[
 {name:'1366x768',width:1366,height:768},
 {name:'1920x1080',width:1920,height:1080},
 {name:'2560x1440',width:2560,height:1440},
]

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
 const free=await isPortFree(port)
 return {pid:proc?.pid,port,portFree:free}
}

async function openRoom(page,url,room,seat=0){
 const code=room.code,token=room.seatTokens[seat],name=room.players[seat].name
 await page.goto(`${url}/#${code}`,{waitUntil:'domcontentloaded'})
 await page.evaluate(({code,token,seat,name})=>{
  localStorage.clear()
  localStorage.player=name
  localStorage.figures='on'
  localStorage.quality='high'
  localStorage.motion='on'
  localStorage.animationScheduler='timer'
  localStorage.stage='on'
  localStorage.rooms=JSON.stringify({[code]:{code,token,seat,name}})
 },{code,token,seat,name})
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.querySelector('.lobby')||document.querySelector('#top'),{timeout:20000})
 await page.waitForTimeout(1200)
}

function attachListeners(page,bucket){
 page.on('console',msg=>{if(msg.type()==='error')bucket.consoleErrors.push(msg.text())})
 page.on('pageerror',err=>bucket.pageErrors.push(String(err)))
 page.on('response',res=>{if(res.status()>=400)bucket.httpErrors.push({url:res.url().replace(/\?.*$/,''),status:res.status()})})
}

async function getGpuInfo(page){
 return await page.evaluate(()=>{
  const c=document.createElement('canvas')
  const gl=c.getContext('webgl2')||c.getContext('webgl')
  if(!gl)return {webgl:false}
  const dbg=gl.getExtension('WEBGL_debug_renderer_info')
  return {
   webgl:true,
   version:gl.getParameter(gl.VERSION),
   vendor:dbg?gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),
   renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
   dpr:window.devicePixelRatio,
   outerW:window.outerWidth,
   innerW:window.innerWidth,
   innerH:window.innerHeight,
   ua:navigator.userAgent,
  }
 })
}

async function waitStageReady(page){
 await page.waitForSelector('#world canvas',{timeout:20000})
 // Dar tempo para o palco e as 6 miniaturas inicializarem
 await page.waitForTimeout(3500)
}

async function auditLobby(page,res,url){
 await openRoom(page,url,seeds.resp.lobby6,0)
 await page.waitForSelector('button[data-cmd="start"]',{timeout:10000})
 await page.waitForTimeout(600)
 const m=await page.evaluate(()=>{
  const btn=document.querySelector('button[data-cmd="start"]')
  const br=btn.getBoundingClientRect()
  const lbl=document.querySelector('label:has(>input#expanded)')||document.querySelector('#expanded')?.closest('label')
  const lr=lbl?.getBoundingClientRect()
  const lobby=document.querySelector('.lobby')
  const lbr=lobby?.getBoundingClientRect()
  const row=btn.closest('.row')
  const rr=row?.getBoundingClientRect()
  return {
   vw:innerWidth,vh:innerHeight,
   docScrollW:document.documentElement.scrollWidth,
   docScrollH:document.documentElement.scrollHeight,
   lobbyRect:lbr?{x:Math.round(lbr.x),y:Math.round(lbr.y),w:Math.round(lbr.width),h:Math.round(lbr.height),r:Math.round(lbr.right)}:null,
   sideMargins:lbr?{left:Math.round(lbr.left),right:Math.round(innerWidth-lbr.right),total:Math.round(lbr.left+(innerWidth-lbr.right))}:null,
   startBtn:{
    text:btn.textContent.trim(),
    x:Math.round(br.x),y:Math.round(br.y),w:Math.round(br.width),h:Math.round(br.height),r:Math.round(br.right),b:Math.round(br.bottom),
    scrollW:btn.scrollWidth,clientW:btn.clientWidth,
    truncated:btn.scrollWidth>btn.clientWidth+1,
    belowFold:br.bottom>innerHeight,
    partiallyBelowFold:br.top<innerHeight&&br.bottom>innerHeight,
    fullyBelowFold:br.top>=innerHeight,
   },
   expandedCheckboxLabel:lr?{
    text:lbl.textContent.trim(),
    x:Math.round(lr.x),y:Math.round(lr.y),w:Math.round(lr.width),h:Math.round(lr.height),
    sameRowAsStart:rr?Math.abs(lr.top-br.top)<150:false,
   }:null,
   expandedChecked:!!document.querySelector('#expanded')?.checked,
   rowRect:rr?{w:Math.round(rr.width),h:Math.round(rr.height),flexWrap:getComputedStyle(row).flexWrap}:null,
   seatsCount:document.querySelectorAll('.seat').length,
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-01-lobby.png`),fullPage:false})
 return m
}

async function auditMesa(page,res,url){
 await openRoom(page,url,seeds.resp.mesa6,0)
 await waitStageReady(page)
 const m=await page.evaluate(()=>{
  const rect=el=>{if(!el)return null;const r=el.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}}
  const top=document.querySelector('#top')
  const players=document.querySelector('#top .players')
  const avatars=[...document.querySelectorAll('#top .players button, #top .players .avatar')]
  const pr=players?.getBoundingClientRect()
  const sixth=avatars[5]
  const sixthR=sixth?.getBoundingClientRect()
  const counters=[...document.querySelectorAll('#top .scenario .counter, #top .scenario [data-key]')].map(el=>({
   text:el.textContent.trim().replace(/\s+/g,' '),
   smallVisible:(()=>{const sm=el.querySelector('small,label,span');return sm?getComputedStyle(sm).display!=='none'&&sm.getBoundingClientRect().width>0:false})()
  }))
  const unstable=document.querySelector('#unstable')
  const actionBar=document.querySelector('#actionBar')
  const tray=document.querySelector('#tray')
  const tr=tray?.getBoundingClientRect()
  const trayItems=[...document.querySelectorAll('#tray button, #tray .card, #tray .strip > *, #tray .tabs')].filter(el=>el.getBoundingClientRect().width>0)
  const dock=document.querySelector('#dock')
  const side=document.querySelector('#side')
  const turnBox=document.querySelector('#turnBox')
  const skillCtrl=[...document.querySelectorAll('.skillCtrl button')]
  const skills=document.querySelector('.skills, .skillTray, #side .skills')
  const brand=document.querySelector('#top .brand')
  const tools=document.querySelector('[data-cmd="menu"][data-v="tools"]')
  const admin=document.querySelector('[data-cmd="open"][data-v="admin"]')
  // Estimar área ocupada dentro do #tray (ignorando .tabs)
  let trayContentRight=tr?tr.left:0
  const strip=document.querySelector('#tray .strip, #tray .hand, #tray .cards')
  const stripKids=[...document.querySelectorAll('#tray .strip > *, #tray .hand > *')]
  if(stripKids.length){
   for(const k of stripKids){const kr=k.getBoundingClientRect();if(kr.right>trayContentRight)trayContentRight=kr.right}
  }
  const trayEmptyRatio=(tr&&stripKids.length)?+Math.max(0,(tr.right-trayContentRight)/tr.width).toFixed(3):null
  const endTurnBtn=document.querySelector('#turnBox button[data-cmd="next"]')
  const brandR=brand?.getBoundingClientRect()
  const toolsR=tools?.getBoundingClientRect()
  const adminR=admin?.getBoundingClientRect()
  const docScrollW=document.documentElement.scrollWidth
  const docScrollH=document.documentElement.scrollHeight
  return {
   vw:innerWidth,vh:innerHeight,
   docOverflowX:docScrollW>innerWidth,
   docOverflowY:docScrollH>innerHeight,
   docScrollW,docScrollH,
   comPalco:!!document.querySelector('#world.comPalco'),
   top:{
    rect:rect(top),
    scrollW:top?.scrollWidth,clientW:top?.clientWidth,
    overflows:top?top.scrollWidth>top.clientWidth+1:false,
    brandTruncated:brand?brand.scrollWidth>brand.clientWidth+1:false,
    brandText:brand?.textContent.trim(),
    toolsInViewport:toolsR?toolsR.right<=innerWidth+1&&toolsR.left>=0:false,
    adminInViewport:adminR?adminR.right<=innerWidth+1&&adminR.left>=0:false,
   },
   players:{
    count:avatars.length,
    rect:rect(players),
    scrollW:players?.scrollWidth,clientW:players?.clientWidth,
    overflowPx:players?Math.max(0,players.scrollWidth-players.clientWidth):0,
    sixthAvatarRect:sixthR?{x:Math.round(sixthR.x),r:Math.round(sixthR.right),w:Math.round(sixthR.width),clippedPx:pr?Math.max(0,Math.round(sixthR.right-pr.right)):0}:null,
   },
   counters,
   unstable:{rect:rect(unstable)},
   actionBar:{rect:rect(actionBar),overflowX:actionBar?actionBar.scrollWidth>actionBar.clientWidth+1:false},
   tray:{
    rect:rect(tray),
    stripChildCount:stripKids.length,
    trayEmptyRatio,
    tabsOverflowX:(()=>{const t=document.querySelector('#tray .tabs');return t?t.scrollWidth>t.clientWidth+1:false})(),
    visibleItems:trayItems.length,
   },
   dock:{
    rect:rect(dock),
    sideScrollOverflowY:side?side.scrollHeight>side.clientHeight+1:false,
    sideScrollH:side?.scrollHeight,sideClientH:side?.clientHeight,
    skillsInViewport:skills?skills.getBoundingClientRect().bottom<=(dock?.getBoundingClientRect().bottom||innerHeight)+1:null,
    turnBoxRect:rect(turnBox),
    turnBoxBelowFold:turnBox?turnBox.getBoundingClientRect().bottom>innerHeight+1:false,
    endTurnBtn:endTurnBtn?{text:endTurnBtn.textContent.trim(),disabled:endTurnBtn.disabled,className:endTurnBtn.className}:null,
    skillCtrlCount:skillCtrl.length,
    skillCtrlSampleOpacity:skillCtrl[0]?getComputedStyle(skillCtrl[0]).opacity:null,
   },
   missingAriaLabels:[...document.querySelectorAll('button')].filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')&&!b.getAttribute('title')).map(b=>b.outerHTML.slice(0,80)),
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-02-mesa.png`),fullPage:false})
 // Também testar gaveta Vista sobre #unstable
 await page.click('[data-cmd="menu"][data-v="view"]')
 await page.waitForTimeout(250)
 const vistaOverlap=await page.evaluate(()=>{
  const u=document.querySelector('#unstable')?.getBoundingClientRect()
  const d=document.querySelector('#menu-view')?.getBoundingClientRect()
  if(!u||!d)return null
  const ix=Math.max(0,Math.min(u.right,d.right)-Math.max(u.left,d.left))
  const iy=Math.max(0,Math.min(u.bottom,d.bottom)-Math.max(u.top,d.top))
  const inter=ix*iy,area=u.width*u.height
  return {interArea:Math.round(inter),unstableArea:Math.round(area),fraction:area?+(inter/area).toFixed(3):0}
 })
 await page.click('[data-cmd="menu"][data-v="view"]')
 await page.waitForTimeout(150)
 m.vistaOverlapUnstable=vistaOverlap
 return m
}

async function auditCartaAmpliada(page,res){
 // Reaproveita mesa6 já aberta com carta na mão de Clara
 const cardBtn=page.locator('#tray button[data-cmd="card"], #tray .card button, #tray [data-v]').first()
 // Encontrar botão que abre carta da mão
 const handBtn=page.locator('#tray [data-cmd="card"]').first()
 let opened=false
 if(await handBtn.count()>0){
  await handBtn.click()
  opened=true
 }else{
  // Tentar via #unstable se tiver evento
  const un=page.locator('#unstable button[data-cmd="open"]')
  if(await un.count()>0){await un.click();opened=true}
 }
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.waitForTimeout(450)
 const beforeZoom=await page.evaluate(()=>{
  const modal=document.querySelector('#modal')
  const img=modal.querySelector('img.read')
  const zb=modal.querySelector('button[data-cmd="zoom"]')
  return {
   title:modal.querySelector('h2')?.textContent.trim(),
   hasZoomBtn:!!zb,
   zoomBtnText:zb?.textContent.trim()||null,
   modalClientH:modal.clientHeight,
   modalScrollH:modal.scrollHeight,
   imgNat:img?{w:img.naturalWidth,h:img.naturalHeight}:null,
   imgRect:img?{w:Math.round(img.getBoundingClientRect().width),h:Math.round(img.getBoundingClientRect().height)}:null,
  }
 })
 let afterZoom=null
 const zoomBtn=page.locator('#modal button[data-cmd="zoom"]')
 if(await zoomBtn.count()>0){
  await zoomBtn.click()
  await page.waitForTimeout(400)
  afterZoom=await page.evaluate(()=>{
   const modal=document.querySelector('#modal')
   const mr=modal.getBoundingClientRect()
   const img=modal.querySelector('.reader.zoomed img.read, img.read')
   const ir=img?.getBoundingClientRect()
   const zb=modal.querySelector('button[data-cmd="zoom"]')
   const allBtns=[...modal.querySelectorAll('button')].filter(b=>!b.closest('.dialoghead'))
   const outsideBtns=allBtns.filter(b=>b.getBoundingClientRect().bottom>mr.bottom+1)
   return {
    isZoomedClass:!!modal.querySelector('.reader.zoomed'),
    modalClientH:modal.clientHeight,
    modalScrollH:modal.scrollHeight,
    modalScrollW:modal.scrollWidth,
    modalClientW:modal.clientWidth,
    imgRect:ir?{x:Math.round(ir.x),y:Math.round(ir.y),w:Math.round(ir.width),h:Math.round(ir.height),b:Math.round(ir.bottom)}:null,
    imgExceedsModalH:ir?ir.height>modal.clientHeight:false,
    zoomBtnTextAfter:zb?.textContent.trim()||null,
    toggledToReduzir:zb?/reduzir|diminuir|normal/i.test(zb.textContent):false,
    bodyButtonsTotal:allBtns.length,
    bodyButtonsOutsideFold:outsideBtns.length,
    outsideButtonLabels:outsideBtns.map(b=>b.textContent.trim()).slice(0,12),
   }
  })
 }
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-03-carta-ampliada.png`),fullPage:false})
 // Testar alternância de volta clicando novamente (via scroll se necessário, clique normal sem force)
 if(afterZoom?.hasZoomBtn!==false&&await zoomBtn.count()>0){
  try{
   await zoomBtn.scrollIntoViewIfNeeded()
   await zoomBtn.click()
   await page.waitForTimeout(250)
   afterZoom.zoomRemovedOnSecondClick=await page.evaluate(()=>!document.querySelector('#modal .reader.zoomed'))
  }catch(e){
   afterZoom.secondClickError=String(e.message)
  }
 }
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(200)
 return {opened,beforeZoom,afterZoom}
}

async function auditDecisaoLonga(page,res,url){
 // Abrir decisao6 como Helena (seat 2), dona da pergunta "A Trabalho" (23 opções!)
 await openRoom(page,url,seeds.resp.decisao6,2)
 await waitStageReady(page)
 // A pergunta deve abrir automaticamente ou via botão "Decisão pendente"
 if(!(await page.locator('#modal[open]').count())){
  const decBtn=page.locator('button[data-cmd="open"][data-v="decision"]').first()
  if(await decBtn.count()>0)await decBtn.click()
 }
 await page.waitForSelector('#modal[open]',{timeout:10000})
 await page.waitForTimeout(500)
 const m=await page.evaluate(()=>{
  const modal=document.querySelector('#modal')
  const mr=modal.getBoundingClientRect()
  const btns=[...modal.querySelectorAll('button')].filter(b=>!b.closest('.dialoghead'))
  const belowFold=btns.filter(b=>b.getBoundingClientRect().bottom>mr.bottom+1)
  const closeBtn=modal.querySelector('button[data-cmd="close"]')
  const cr=closeBtn?.getBoundingClientRect()
  const lastBtn=btns.at(-1)
  const lbr=lastBtn?.getBoundingClientRect()
  return {
   title:modal.querySelector('h2')?.textContent.trim(),
   modalRect:{x:Math.round(mr.x),y:Math.round(mr.y),w:Math.round(mr.width),h:Math.round(mr.height)},
   modalClientH:modal.clientHeight,
   modalScrollH:modal.scrollHeight,
   modalScrollW:modal.scrollWidth,
   modalClientW:modal.clientWidth,
   hasVerticalScroll:modal.scrollHeight>modal.clientHeight+1,
   hasHorizontalScroll:modal.scrollWidth>modal.clientWidth+1,
   buttonCount:btns.length,
   buttonsOutsideFold:belowFold.length,
   closeBtnInView:cr?cr.top>=mr.top-1&&cr.bottom<=mr.bottom+1:false,
   lastButtonLabel:lastBtn?.textContent.trim()||null,
   lastButtonBottom:lbr?Math.round(lbr.bottom):null,
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-04-decisao-longa.png`),fullPage:false})
 // Testar rolagem até o último botão e foco via Tab
 const lastBtn=page.locator('#modal button:not([data-cmd="close"])').last()
 let lastAccessible=false
 if(await lastBtn.count()>0){
  await lastBtn.scrollIntoViewIfNeeded()
  await page.waitForTimeout(150)
  const box=await lastBtn.boundingBox()
  lastAccessible=!!box&&box.y>=0&&box.y+box.height<=res.height+1
 }
 m.lastButtonScrollAccessible=lastAccessible
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-04b-decisao-fim.png`),fullPage:false})
 // Fechar e conferir retorno
 await page.keyboard.press('Escape')
 await page.waitForTimeout(250)
 m.closedWithEsc=!(await page.locator('#modal[open]').count())
 if(!m.closedWithEsc){await page.click('#modal button[data-cmd="close"]');await page.waitForTimeout(200)}
 return m
}

async function auditCombate(page,res,url){
 const room=seeds.resp.combat6ByRes?.[res.name]||seeds.resp.combat6
 await openRoom(page,url,room,0)
 await waitStageReady(page)
 // Clicar em Atacar na barra de ações
 const actionBtns=await page.evaluate(()=>[...document.querySelectorAll('#actionBar button')].map(b=>({text:b.textContent.trim(),cmd:b.dataset.cmd,v:b.dataset.v})))
 let prepareModal=null,diceShotTaken=false,monstersModal=null
 // Tentar abrir popover ou clicar direto em Atacar
 const atkBtn=page.locator('#actionBar button').filter({hasText:/Atacar/i}).first()
 if(await atkBtn.count()>0){
  await atkBtn.click()
  await page.waitForTimeout(350)
  const execBtn=page.locator('.actionPopover button').filter({hasText:/Executar/i}).first()
  if(await execBtn.count()>0){
   // Registrar contraste/visibilidade do botão Executar no popover
   const popInfo=await page.evaluate(()=>{
    const p=document.querySelector('.actionPopover')
    const b=p?.querySelector('button.primary, button[data-cmd="act"], button[data-cmd="exec"], button:not([data-cmd="closePop"])')
    const all=[...p?.querySelectorAll('button')||[]].map(x=>({text:x.textContent.trim(),color:getComputedStyle(x).color,bg:getComputedStyle(x).backgroundImage||getComputedStyle(x).backgroundColor,disabled:x.disabled}))
    return {text:p?.textContent.trim().slice(0,180),buttons:all}
   })
   prepareModal={popover:popInfo}
   await execBtn.click()
   await page.waitForTimeout(600)
  }
 }
 // Verificar se abriu Preparar · Atacar ou modal de teste
 if(await page.locator('#modal[open]').count()){
  const pm=await page.evaluate(()=>{
   const modal=document.querySelector('#modal')
   const mr=modal.getBoundingClientRect()
   return {
    title:modal.querySelector('h2')?.textContent.trim(),
    modalClientH:modal.clientHeight,
    modalScrollH:modal.scrollHeight,
    overflowY:modal.scrollHeight>modal.clientHeight+1,
    overflowX:modal.scrollWidth>modal.clientWidth+1,
    modalRect:{x:Math.round(mr.x),y:Math.round(mr.y),w:Math.round(mr.width),h:Math.round(mr.height)},
    primaryBtn:modal.querySelector('button.primary')?.textContent.trim()||null,
   }
  })
  prepareModal={...prepareModal,...pm}
  await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-05-combate-preparar.png`),fullPage:false})
  // Lançar dados se houver botão
  const throwBtn=page.locator('#modal button[data-cmd="throw"], #modal button[data-cmd="roll"]').first()
  if(await throwBtn.count()>0){
   await throwBtn.click()
   await page.waitForTimeout(900)
   await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-05b-combate-dados.png`),fullPage:false})
   diceShotTaken=true
  }
  await page.click('#modal button[data-cmd="close"]')
  await page.waitForTimeout(250)
 }else{
  await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-05-combate-preparar.png`),fullPage:false})
 }
 // Abrir modal Monstros via Ferramentas -> Monstros
 await page.click('[data-cmd="menu"][data-v="tools"]')
 await page.waitForTimeout(200)
 await page.click('#menu-tools button[data-v="monsters"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.waitForTimeout(400)
 monstersModal=await page.evaluate(()=>{
  const modal=document.querySelector('#modal')
  const mr=modal.getBoundingClientRect()
  return {
   title:modal.querySelector('h2')?.textContent.trim(),
   modalClientH:modal.clientHeight,
   modalScrollH:modal.scrollHeight,
   overflowY:modal.scrollHeight>modal.clientHeight+1,
   overflowX:modal.scrollWidth>modal.clientWidth+1,
   modalRect:{x:Math.round(mr.x),y:Math.round(mr.y),w:Math.round(mr.width),h:Math.round(mr.height)},
   monsterCount:modal.querySelectorAll('.cardRow, [data-cmd="card"], [data-cmd="piece"]').length,
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-05c-monstros.png`),fullPage:false})
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(200)
 return {actionBtns,prepareModal,diceShotTaken,monstersModal}
}

async function auditCodex(page,res,url){
 await openRoom(page,url,seeds.resp.codex6,0)
 await waitStageReady(page)
 await page.click('#top button[data-cmd="open"][data-v="codex"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.waitForTimeout(400)
 const listInfo=await page.evaluate(()=>{
  const modal=document.querySelector('#modal')
  const mr=modal.getBoundingClientRect()
  const cards=[...modal.querySelectorAll('[data-cmd="card"]')]
  return {
   title:modal.querySelector('h2')?.textContent.trim(),
   modalClientH:modal.clientHeight,
   modalScrollH:modal.scrollHeight,
   overflowY:modal.scrollHeight>modal.clientHeight+1,
   overflowX:modal.scrollWidth>modal.clientWidth+1,
   modalRect:{x:Math.round(mr.x),y:Math.round(mr.y),w:Math.round(mr.width),h:Math.round(mr.height)},
   cardCount:cards.length,
   cardLabels:cards.map(c=>c.textContent.trim().slice(0,40)).slice(0,10),
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-06-codice-lista.png`),fullPage:false})
 let cardInfo=null
 // Clicar em uma carta de Arquivo (pular a Ficha do Cenário se houver Arquivo)
 const archiveBtn=page.locator('#modal [data-cmd="card"]').filter({hasText:/Arquivo|^#?\d/i}).first()
 const targetCard=(await archiveBtn.count()>0)?archiveBtn:page.locator('#modal [data-cmd="card"]').nth(1)
 const fallbackCard=page.locator('#modal [data-cmd="card"]').first()
 const chosen=(await targetCard.count()>0)?targetCard:fallbackCard
 if(await chosen.count()>0){
  await chosen.click()
  await page.waitForTimeout(500)
  cardInfo=await page.evaluate(()=>{
   const modal=document.querySelector('#modal')
   const mr=modal.getBoundingClientRect()
   const img=modal.querySelector('img.read')
   return {
    title:modal.querySelector('h2')?.textContent.trim(),
    modalClientH:modal.clientHeight,
    modalScrollH:modal.scrollHeight,
    overflowY:modal.scrollHeight>modal.clientHeight+1,
    overflowX:modal.scrollWidth>modal.clientWidth+1,
    imgNat:img?{w:img.naturalWidth,h:img.naturalHeight}:null,
    imgRect:img?{w:Math.round(img.getBoundingClientRect().width),h:Math.round(img.getBoundingClientRect().height)}:null,
    hasZoomBtn:!!modal.querySelector('button[data-cmd="zoom"]'),
   }
  })
  await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-06b-codice-carta.png`),fullPage:false})
 }
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(200)
 return {listInfo,cardInfo}
}

async function auditConfigAtalhos(page,res){
 // Abrir Sala (☰) -> Configurações
 await page.click('[data-cmd="open"][data-v="admin"]')
 await page.waitForSelector('#modal[open]',{timeout:8000})
 await page.waitForTimeout(250)
 await page.click('#modal button[data-cmd="open"][data-v="config"]')
 await page.waitForTimeout(350)
 const configInfo=await page.evaluate(()=>{
  const modal=document.querySelector('#modal')
  const mr=modal.getBoundingClientRect()
  const controls=[...modal.querySelectorAll('select, button')].filter(el=>!el.closest('.dialoghead'))
  const hasShadowToggle=/sombra|shadow/i.test(modal.textContent)
  return {
   title:modal.querySelector('h2')?.textContent.trim(),
   modalClientH:modal.clientHeight,
   modalScrollH:modal.scrollHeight,
   overflowY:modal.scrollHeight>modal.clientHeight+1,
   overflowX:modal.scrollWidth>modal.clientWidth+1,
   modalRect:{x:Math.round(mr.x),y:Math.round(mr.y),w:Math.round(mr.width),h:Math.round(mr.height)},
   selects:[...modal.querySelectorAll('select')].map(s=>({id:s.id,value:s.value,options:[...s.options].map(o=>({v:o.value,t:o.text}))})),
   hasShadowToggle,
   controlCount:controls.length,
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-07-config.png`),fullPage:false})
 // Testar Atalhos
 await page.click('#modal button[data-cmd="open"][data-v="shortcuts"]')
 await page.waitForTimeout(300)
 const shortcutsInfo=await page.evaluate(()=>{
  const modal=document.querySelector('#modal')
  return {
   title:modal.querySelector('h2')?.textContent.trim(),
   modalClientH:modal.clientHeight,
   modalScrollH:modal.scrollHeight,
   overflowY:modal.scrollHeight>modal.clientHeight+1,
   overflowX:modal.scrollWidth>modal.clientWidth+1,
   mentionsQuestionMark:/\?/.test(modal.textContent),
   textSample:modal.textContent.trim().slice(0,260),
  }
 })
 await page.screenshot({path:resolve(shotsDir,`resp-${res.name}-07b-atalhos.png`),fullPage:false})
 await page.click('#modal button[data-cmd="close"]')
 await page.waitForTimeout(200)
 return {configInfo,shortcutsInfo}
}

async function main(){
 const {proc,port,url}=await startServer(dbPath)
 console.log(`Servidor responsividade iniciado em ${url} (PID ${proc.pid})`)
 const browser=await chromium.launch({
  channel:'chrome',
  headless:true,
  args:['--use-gl=angle','--enable-webgl','--ignore-gpu-blocklist'],
 })
 const results={
  generatedAt:new Date().toISOString(),
  url,
  port,
  dbPath,
  scenario:seeds.scenario,
  expandedDefault:seeds.expandedDefault,
  party:seeds.party,
  gpu:null,
  resolutions:{},
  errors:{consoleErrors:[],pageErrors:[],httpErrors:[]},
  cleanup:null,
 }
 try{
  for(const res of RESOLUTIONS){
   console.log(`\n=== Resolução ${res.name} ===`)
   const context=await browser.newContext({viewport:{width:res.width,height:res.height},deviceScaleFactor:1})
   const page=await context.newPage()
   const bucket={consoleErrors:[],pageErrors:[],httpErrors:[]}
   attachListeners(page,bucket)
   if(!results.gpu){
    await page.goto(url,{waitUntil:'domcontentloaded'})
    results.gpu=await getGpuInfo(page)
    console.log('GPU:',results.gpu.renderer,'| DPR:',results.gpu.dpr)
   }
   const entry={}
   entry.lobby=await auditLobby(page,res,url)
   console.log(`  lobby: startBtn=${entry.lobby.startBtn.w}x${entry.lobby.startBtn.h} y=${entry.lobby.startBtn.y} trunc=${entry.lobby.startBtn.truncated} belowFold=${entry.lobby.startBtn.belowFold}`)
   entry.mesa=await auditMesa(page,res,url)
   console.log(`  mesa: topOv=${entry.mesa.top.overflows} playersOv=${entry.mesa.players.overflowPx}px trayEmpty=${entry.mesa.tray.trayEmptyRatio} vistaOvUnstable=${entry.mesa.vistaOverlapUnstable?.fraction}`)
   entry.cartaAmpliada=await auditCartaAmpliada(page,res)
   console.log(`  cartaAmpliada: zoomed=${entry.cartaAmpliada.afterZoom?.imgRect?.w}x${entry.cartaAmpliada.afterZoom?.imgRect?.h} clientH=${entry.cartaAmpliada.afterZoom?.modalClientH} outBtns=${entry.cartaAmpliada.afterZoom?.bodyButtonsOutsideFold}/${entry.cartaAmpliada.afterZoom?.bodyButtonsTotal} toggled=${entry.cartaAmpliada.afterZoom?.toggledToReduzir}`)
   entry.decisaoLonga=await auditDecisaoLonga(page,res,url)
   console.log(`  decisaoLonga: "${entry.decisaoLonga.title}" btns=${entry.decisaoLonga.buttonCount} out=${entry.decisaoLonga.buttonsOutsideFold} scrollY=${entry.decisaoLonga.hasVerticalScroll} escClose=${entry.decisaoLonga.closedWithEsc}`)
   entry.combate=await auditCombate(page,res,url)
   console.log(`  combate: prepare=${entry.combate.prepareModal?.title||'none'} dice=${entry.combate.diceShotTaken} monsters=${entry.combate.monstersModal?.monsterCount}`)
   entry.codice=await auditCodex(page,res,url)
   console.log(`  codice: list=${entry.codice.listInfo?.cardCount} card="${entry.codice.cardInfo?.title}"`)
   entry.configAtalhos=await auditConfigAtalhos(page,res)
   console.log(`  config: shadowToggle=${entry.configAtalhos.configInfo.hasShadowToggle} selects=${entry.configAtalhos.configInfo.selects.length}`)
   entry.errors=bucket
   results.errors.consoleErrors.push(...bucket.consoleErrors)
   results.errors.pageErrors.push(...bucket.pageErrors)
   results.errors.httpErrors.push(...bucket.httpErrors)
   results.resolutions[res.name]=entry
   await context.close()
  }
 }finally{
  await browser.close()
  results.cleanup=await stopServer(proc,port)
  console.log('\nCleanup:',results.cleanup)
 }
 writeFileSync(resolve(tracesDir,'responsividade.json'),JSON.stringify(results,null,2))
 console.log('Salvo em traces/responsividade.json')
}
main().catch(e=>{console.error(e);process.exit(1)})
