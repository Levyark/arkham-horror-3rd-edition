import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {writeFileSync,rmSync,existsSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import net from 'node:net'
import {store} from '../../../../../../server/store.js'
import {apply} from '../../../../../../server/engine.js'

const here=dirname(fileURLToPath(import.meta.url))
const rootDir=resolve(here,'..')
const repoDir=resolve(rootDir,'../../../../..')
const dbPath=resolve(rootDir,'db/burst-toast.sqlite')
const tracesDir=resolve(rootDir,'traces')
mkdirSync(dirname(dbPath),{recursive:true})
for(const ext of ['','-wal','-shm'])if(existsSync(dbPath+ext))rmSync(dbPath+ext)

const PARTY=[
 {name:'Clara',hero:'agnes-baker'},{name:'Bruno',hero:'tommy-muldoon'},{name:'Helena',hero:'stella-clark'},
 {name:'Lucas',hero:'mark-harrigan'},{name:'Sofia',hero:'diana-stanley'},{name:'Mateus',hero:'rex-murphy'},
]
const db=store(dbPath)
const first=db.enter({a:'create',name:PARTY[0].name,scenario:'approach_of_azathoth'})
const code=first.room.game.code,tokens=[first.token]
for(let i=1;i<PARTY.length;i++)tokens.push(db.enter({a:'join',code,name:PARTY[i].name}).token)
let g=first.room.game
for(let i=0;i<PARTY.length;i++)g=apply(g,i,{a:'hero',hero:PARTY[i].hero})
g=apply(g,0,{a:'start',expanded:true})
g.steps=[];g.question=null
g.phase=3;g.players.forEach(p=>{p.myth=0});g.bag=[0,2,1,4] // 4 = Explosão de portais
db.save(first.room,g)
db.close()

// Verify 0 forbidden heroes
const raw=readFileSync(dbPath).toString('latin1')
const forbidden={'nathaniel-cho':(raw.match(/nathaniel-cho/g)||[]).length,'bob-jenkins':(raw.match(/bob-jenkins/g)||[]).length}

function startServer(){
 return new Promise((res,rej)=>{
  const proc=spawn(process.execPath,['server/main.js'],{cwd:repoDir,env:{...process.env,HOST:'127.0.0.1',PORT:'0',ARKHAM_DB:dbPath},stdio:['ignore','pipe','pipe']})
  let b='';const t=setTimeout(()=>{proc.kill();rej(Error('timeout'))},15000)
  proc.stdout.on('data',d=>{b+=d;const m=b.match(/http:\/\/127\.0\.0\.1:(\d+)/);if(m){clearTimeout(t);res({proc,port:+m[1],url:m[0]})}})
 })
}
function isPortFree(port){return new Promise(r=>{const s=net.createConnection({host:'127.0.0.1',port});s.once('connect',()=>{s.destroy();r(false)});s.once('error',()=>r(true))})}

const PROBE=`(()=>{
 const s={notices:[],classes:[]};
 const obs=()=>{
  const n=document.getElementById('notice');
  if(n)new MutationObserver(()=>s.notices.push({t:performance.now(),text:n.textContent.trim()})).observe(n,{childList:true,characterData:true,subtree:true});
  let lm=document.body.classList.contains('cenaMapa'),lc=document.body.classList.contains('cenaCheia');
  new MutationObserver(()=>{const t=performance.now(),m=document.body.classList.contains('cenaMapa'),c=document.body.classList.contains('cenaCheia');if(m!==lm){lm=m;s.classes.push({t,cls:'cenaMapa',on:m})}if(c!==lc){lc=c;s.classes.push({t,cls:'cenaCheia',on:c})}}).observe(document.body,{attributes:true,attributeFilter:['class']});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',obs,{once:true});else obs();
 window.__bt={reset(){s.notices=[];s.classes=[]},logs(){return {notices:[...s.notices],classes:[...s.classes]}}};
})();`

async function main(){
 const {proc,port,url}=await startServer()
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--enable-webgl','--ignore-gpu-blocklist']})
 const out={dbPath,port,forbidden,errors:[]}
 try{
  const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  await ctx.addInitScript(PROBE)
  const pg=await ctx.newPage()
  pg.on('console',m=>{if(m.type()==='error')out.errors.push(m.text())})
  await pg.goto(`${url}/#${code}`,{waitUntil:'domcontentloaded'})
  await pg.evaluate(({code,token,name})=>{
   localStorage.clear();localStorage.player=name;localStorage.figures='on';localStorage.quality='high';localStorage.motion='on';localStorage.animationScheduler='timer';localStorage.stage='on';
   localStorage.rooms=JSON.stringify({[code]:{code,token,seat:0,name}});
  },{code,token:tokens[0],name:'Clara'})
  await pg.reload({waitUntil:'domcontentloaded'})
  await pg.waitForFunction(()=>!!document.querySelector('#world.comPalco'),{timeout:25000})
  await pg.waitForTimeout(3000)

  // 1) Two DISTINCT toasts < 500ms apart (Comprar em segredo: Itens -> Aliados)
  await pg.evaluate(()=>window.__bt.reset())
  await pg.click('[data-cmd="menu"][data-v="tools"]')
  await pg.waitForTimeout(120)
  await pg.click('#menu-tools button[data-v="decks"]')
  await pg.waitForSelector('#modal[open]',{timeout:8000})
  await pg.selectOption('#modal select#deck','itens')
  await pg.click('#modal button[data-cmd="draw"][data-v="hand"]')
  await pg.waitForTimeout(420)
  await pg.selectOption('#modal select#deck','aliados')
  await pg.click('#modal button[data-cmd="draw"][data-v="hand"]')
  await pg.waitForTimeout(5400)
  const tLogs=await pg.evaluate(()=>window.__bt.logs())
  const ne=tLogs.notices.filter(x=>x.text)
  const clr=tLogs.notices.find(x=>!x.text&&ne.length&&x.t>ne.at(-1).t)
  out.toast_distinct_overwrite={
   events:tLogs.notices.map(x=>({t:+x.t.toFixed(1),text:x.text})),
   firstToastText:ne[0]?.text||null,
   secondToastText:ne[1]?.text||null,
   firstToastVisibleMs:(ne.length>=2)?+(ne[1].t-ne[0].t).toFixed(1):null,
   lastToastVisibleMs:(clr&&ne.length)?+(clr.t-ne.at(-1).t).toFixed(1):null,
  }
  await pg.click('#modal button[data-cmd="close"]')
  await pg.waitForTimeout(300)

  // 2) Real Explosão de portais via Mito ficha #4
  await pg.evaluate(()=>window.__bt.reset())
  await pg.click('#top button[data-cmd="open"][data-v="myth"]')
  await pg.waitForSelector('#modal[open]',{timeout:8000})
  const t0=Date.now()
  await pg.click('#modal button[data-cmd="myth"]')
  await pg.waitForTimeout(600)
  for(let i=0;i<260;i++){
   const busy=await pg.evaluate(()=>document.body.classList.contains('cenaMapa')||document.body.classList.contains('cenaCheia'))
   if(!busy&&i>8)break
   await pg.waitForTimeout(50)
  }
  await pg.waitForTimeout(300)
  const bLogs=await pg.evaluate(()=>window.__bt.logs())
  const mOn=bLogs.classes.find(e=>e.cls==='cenaMapa'&&e.on),mOff=bLogs.classes.find(e=>e.cls==='cenaMapa'&&!e.on)
  const cOn=bLogs.classes.find(e=>e.cls==='cenaCheia'&&e.on),cOff=bLogs.classes.find(e=>e.cls==='cenaCheia'&&!e.on)
  out.scene_burst_myth4={
   totalWallMs:Date.now()-t0,
   cenaMapaDurationMs:(mOn&&mOff)?+(mOff.t-mOn.t).toFixed(1):null,
   cenaCheiaDurationMs:(cOn&&cOff)?+(cOff.t-cOn.t).toFixed(1):null,
   classes:bLogs.classes.map(e=>({t:+e.t.toFixed(1),cls:e.cls,on:e.on})),
   notices:bLogs.notices.map(e=>({t:+e.t.toFixed(1),text:e.text})),
  }
  await ctx.close()
 }finally{
  await browser.close()
  if(!proc.killed){const ex=new Promise(r=>proc.once('exit',r));proc.kill();await Promise.race([ex,new Promise(r=>setTimeout(r,4000))])}
  await new Promise(r=>setTimeout(r,300))
  out.cleanup={pid:proc.pid,port,portFree:await isPortFree(port)}
 }
 writeFileSync(resolve(tracesDir,'burst-toast.json'),JSON.stringify(out,null,2))
 console.log(JSON.stringify(out,null,2))
}
main().catch(e=>{console.error(e);process.exit(1)})
