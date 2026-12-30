import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import net from 'node:net'

const here=dirname(fileURLToPath(import.meta.url))
const rootDir=resolve(here,'..')
const repoDir=resolve(rootDir,'../../../../..')
const seeds=JSON.parse(readFileSync(resolve(rootDir,'db/seeds.json'),'utf8'))
const dbPath=seeds.benchDbPath
const tracesDir=resolve(rootDir,'traces')

// Registrar tamanhos reais em disco dos GLBs de private/art e client/investigadores
const glbSizes={}
for(const f of ['agnes-baker-anim.glb','rex-murphy-r2-anim.glb','tommy-muldoon-r2-anim.glb','tommy-muldoon-r2-eco-anim.glb','stella-clark-r2-anim.glb','stella-clark-r2-eco-anim.glb','diana-stanley-r2-anim.glb','diana-stanley-r2-eco-anim.glb','mark-harrigan-r2-anim.glb','mark-harrigan-r2-eco-anim.glb']){
 const p=resolve(repoDir,'private/art',f)
 if(existsSync(p))glbSizes[f]=statSync(p).size
}

function startServer(dbFile){
 return new Promise((resolveReady,reject)=>{
  const proc=spawn(process.execPath,['server/main.js'],{
   cwd:repoDir,
   env:{...process.env,HOST:'127.0.0.1',PORT:'0',ARKHAM_DB:dbFile},
   stdio:['ignore','pipe','pipe'],
  })
  let buf='',errBuf=''
  const timer=setTimeout(()=>{proc.kill();reject(Error('Timeout: '+errBuf))},15000)
  proc.stdout.on('data',d=>{buf+=d.toString();const m=buf.match(/http:\/\/127\.0\.0\.1:(\d+)/);if(m){clearTimeout(timer);resolveReady({proc,port:Number(m[1]),url:m[0]})}})
  proc.stderr.on('data',d=>{errBuf+=d.toString()})
 })
}
function isPortFree(port){
 return new Promise(res=>{const s=net.createConnection({host:'127.0.0.1',port});s.once('connect',()=>{s.destroy();res(false)});s.once('error',()=>res(true))})
}
async function stopServer(proc,port){
 if(proc&&!proc.killed){const ex=new Promise(r=>proc.once('exit',r));proc.kill();await Promise.race([ex,new Promise(r=>setTimeout(r,4000))])}
 await new Promise(r=>setTimeout(r,300))
 return {pid:proc?.pid,port,portFree:await isPortFree(port)}
}

const PROBE=`(()=>{
 const s={active:false,raf:[],clears:0,clearTs:[],draws:0,notices:[],classes:[]};
 const orig=window.requestAnimationFrame.bind(window);
 function loop(t){if(s.active)s.raf.push(t);orig(loop)} orig(loop);
 for(const P of [globalThis.WebGL2RenderingContext?.prototype,globalThis.WebGLRenderingContext?.prototype]){
  if(!P)continue;
  const oc=P.clear; if(oc)P.clear=function(...a){if(s.active){s.clears++;if(s.clearTs.length<10000)s.clearTs.push(performance.now())}return oc.apply(this,a)};
  const od=P.drawElements; if(od)P.drawElements=function(...a){if(s.active)s.draws++;return od.apply(this,a)};
 }
 const obs=()=>{
  const n=document.getElementById('notice');
  if(n)new MutationObserver(()=>s.notices.push({t:performance.now(),text:n.textContent.trim()})).observe(n,{childList:true,characterData:true,subtree:true});
  let lm=document.body.classList.contains('cenaMapa'),lc=document.body.classList.contains('cenaCheia');
  new MutationObserver(()=>{const t=performance.now(),m=document.body.classList.contains('cenaMapa'),c=document.body.classList.contains('cenaCheia');if(m!==lm){lm=m;s.classes.push({t,cls:'cenaMapa',on:m})}if(c!==lc){lc=c;s.classes.push({t,cls:'cenaCheia',on:c})}}).observe(document.body,{attributes:true,attributeFilter:['class']});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',obs,{once:true});else obs();
 window.__p={
  start(){s.raf=[];s.clears=0;s.clearTs=[];s.draws=0;s.t0=performance.now();s.active=true},
  stop(){
   s.active=false;const dur=performance.now()-s.t0;
   const dts=[];for(let i=1;i<s.raf.length;i++)dts.push(s.raf[i]-s.raf[i-1]);dts.sort((a,b)=>a-b);
   const q=p=>dts.length?+dts[Math.min(dts.length-1,Math.floor(dts.length*p))].toFixed(2):null;
   let gf=0,lt=-100;for(const t of s.clearTs)if(t-lt>8){gf++;lt=t}
   return {durationMs:+dur.toFixed(1),rafCount:s.raf.length,rafFps:+(s.raf.length/(dur/1000)).toFixed(2),rafMedianMs:q(0.5),rafP95Ms:q(0.95),rafMaxMs:dts.length?+dts.at(-1).toFixed(2):null,pausesOver50ms:dts.filter(x=>x>50).length,pausesOver100ms:dts.filter(x=>x>100).length,glClears:s.clears,glFramesEst:gf,glFramesPerSec:+(gf/(dur/1000)).toFixed(2),glDraws:s.draws};
  },
  reset(){s.notices=[];s.classes=[]},
  logs(){return {notices:[...s.notices],classes:[...s.classes]}},
 };
})();`

async function openRoom(page,url,room,{figures='on',motion='on',quality='high',scheduler='timer'}={}){
 const code=room.code,token=room.seatTokens[0],name=room.players[0].name
 await page.goto(`${url}/#${code}`,{waitUntil:'domcontentloaded'})
 await page.evaluate(({code,token,name,figures,motion,quality,scheduler})=>{
  localStorage.clear();localStorage.player=name;localStorage.figures=figures;localStorage.motion=motion;localStorage.quality=quality;localStorage.animationScheduler=scheduler;localStorage.stage='on';
  localStorage.rooms=JSON.stringify({[code]:{code,token,seat:0,name}});
 },{code,token,name,figures,motion,quality,scheduler})
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>!!document.querySelector('#world.comPalco'),{timeout:25000})
 // Esperar até palco começar efetivamente a renderizar (fim da compilação) + estabilizar
 for(let i=0;i<25;i++){
  await page.evaluate(()=>window.__p.start())
  await page.waitForTimeout(300)
  const sample=await page.evaluate(()=>window.__p.stop())
  if(sample.glClears>50)break
 }
 await page.waitForTimeout(1200)
}

async function main(){
 const {proc,port,url}=await startServer(dbPath)
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--enable-webgl','--ignore-gpu-blocklist']})
 const out={generatedAt:new Date().toISOString(),port,glbDiskSizes:glbSizes,errors:[]}
 try{
  // 1) Steady-state run1b_on idle 4s (comparável a run2/3/4)
  {
   const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
   await ctx.addInitScript(PROBE)
   const pg=await ctx.newPage()
   pg.on('console',m=>{if(m.type()==='error')out.errors.push(m.text())})
   await openRoom(pg,url,seeds.bench.anims,{figures:'on',motion:'on'})
   await pg.evaluate(()=>window.__p.start())
   await pg.waitForTimeout(4000)
   out.run1b_on_steady_idle=await pg.evaluate(()=>window.__p.stop())
   await ctx.close()
  }
  // 2) 2ª repetição motion='off' na URL normal / (>= 2/2!)
  {
   const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
   await ctx.addInitScript(PROBE)
   const pg=await ctx.newPage()
   pg.on('console',m=>{if(m.type()==='error')out.errors.push(m.text())})
   await openRoom(pg,url,seeds.bench.motion_off,{figures:'on',motion:'off'})
   await pg.evaluate(()=>window.__p.start())
   await pg.waitForTimeout(4000)
   out.motion_off_rep2_idle4s=await pg.evaluate(()=>window.__p.stop())
   await pg.click('#top button[data-cmd="open"][data-v="codex"]')
   await pg.waitForTimeout(60)
   out.motion_off_rep2_css=await pg.evaluate(()=>{
    const m=document.getElementById('modal'),b=m?.querySelector('button'),t=document.getElementById('top')
    return {
     modalAnim:m?getComputedStyle(m).animationName:null,
     modalTransition:m?getComputedStyle(m).transitionDuration:null,
     topTransition:t?getComputedStyle(t).transitionDuration:null,
     btnTransition:b?getComputedStyle(b).transitionDuration:null,
     animsCount:document.getAnimations({subtree:true}).length,
     anims:document.getAnimations({subtree:true}).map(a=>a.animationName||'transition'),
    }
   })
   await ctx.close()
  }
  // 3) Burst scene + Dice WAAPI + Toast overwrite (< 1 s)
  {
   const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
   await ctx.addInitScript(PROBE)
   const pg=await ctx.newPage()
   pg.on('console',m=>{if(m.type()==='error')out.errors.push(m.text())})
   await openRoom(pg,url,seeds.bench.anims,{figures:'on',motion:'on'})

   // 3a) Real Explosão de portais via Códice -> Explosão
   await pg.evaluate(()=>window.__p.reset())
   await pg.click('#top button[data-cmd="open"][data-v="codex"]')
   await pg.waitForSelector('#modal[open]',{timeout:8000})
   const tB=Date.now()
   await pg.click('#modal button[data-cmd="event"][data-v="burst"]')
   await pg.waitForTimeout(500)
   for(let i=0;i<220;i++){
    const busy=await pg.evaluate(()=>document.body.classList.contains('cenaMapa')||document.body.classList.contains('cenaCheia'))
    if(!busy&&i>6)break
    await pg.waitForTimeout(50)
   }
   await pg.waitForTimeout(250)
   const bLogs=await pg.evaluate(()=>window.__p.logs())
   const mOn=bLogs.classes.find(e=>e.cls==='cenaMapa'&&e.on),mOff=bLogs.classes.find(e=>e.cls==='cenaMapa'&&!e.on)
   const cOn=bLogs.classes.find(e=>e.cls==='cenaCheia'&&e.on),cOff=bLogs.classes.find(e=>e.cls==='cenaCheia'&&!e.on)
   out.scene_burst={
    totalWallMs:Date.now()-tB,
    cenaMapaDurationMs:(mOn&&mOff)?+(mOff.t-mOn.t).toFixed(1):null,
    cenaCheiaDurationMs:(cOn&&cOff)?+(cOff.t-cOn.t).toFixed(1):null,
    classes:bLogs.classes,
    notices:bLogs.notices,
   }
   if(await pg.locator('#modal[open]').count())await pg.click('#modal button[data-cmd="close"]')
   await pg.waitForTimeout(300)

   // 3b) Real Dice WAAPI animations
   await pg.click('[data-cmd="menu"][data-v="tools"]')
   await pg.waitForTimeout(120)
   await pg.click('#menu-tools button[data-v="dice"]')
   await pg.waitForSelector('#modal[open]',{timeout:8000})
   await pg.click('#modal button[data-cmd="roll"]')
   const tD=Date.now()
   let peak=0,names=new Set(),dur=0
   for(let i=0;i<80;i++){
    const info=await pg.evaluate(()=>{
     const as=document.getAnimations({subtree:true}).filter(a=>a.effect?.target?.closest?.('.dice, .die, .cube, .face'))
     return {n:as.length,names:as.map(a=>a.animationName||a.id||'waapi')}
    })
    if(info.n>peak)peak=info.n
    for(const nm of info.names)names.add(nm)
    if(info.n===0&&i>4){dur=Date.now()-tD;break}
    await pg.waitForTimeout(35)
   }
   if(!dur)dur=Date.now()-tD
   out.dice_waapi={peakAnimations:peak,durationMs:dur,names:[...names]}
   await pg.click('#modal button[data-cmd="close"]')
   await pg.waitForTimeout(300)

   // 3c) Real Toast Overwrite: 2 compras privadas em < 500 ms (sem .cenaMapa!)
   await pg.evaluate(()=>window.__p.reset())
   await pg.click('[data-cmd="menu"][data-v="tools"]')
   await pg.waitForTimeout(120)
   await pg.click('#menu-tools button[data-v="decks"]')
   await pg.waitForSelector('#modal[open]',{timeout:8000})
   await pg.selectOption('#modal select#deck','itens')
   await pg.click('#modal button[data-cmd="draw"][data-v="hand"]')
   await pg.waitForTimeout(350)
   await pg.selectOption('#modal select#deck','aliados')
   await pg.click('#modal button[data-cmd="draw"][data-v="hand"]')
   await pg.waitForTimeout(5400)
   const tLogs=await pg.evaluate(()=>window.__p.logs())
   const nonEmpty=tLogs.notices.filter(x=>x.text)
   const cleared=tLogs.notices.find(x=>!x.text&&nonEmpty.length&&x.t>nonEmpty.at(-1).t)
   out.toast_overwrite_real={
    events:tLogs.notices.map(x=>({t:+x.t.toFixed(1),text:x.text})),
    firstToastVisibleMs:(nonEmpty.length>=2)?+(nonEmpty[1].t-nonEmpty[0].t).toFixed(1):null,
    lastToastVisibleMs:(cleared&&nonEmpty.length)?+(cleared.t-nonEmpty.at(-1).t).toFixed(1):null,
   }
   await ctx.close()
  }
 }finally{
  await browser.close()
  out.cleanup=await stopServer(proc,port)
 }
 writeFileSync(resolve(tracesDir,'fluidez-extra.json'),JSON.stringify(out,null,2))
 console.log(JSON.stringify(out,null,2))
}
main().catch(e=>{console.error(e);process.exit(1)})
