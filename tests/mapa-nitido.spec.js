// Mapa legível de longe: pontos suficientes no celular e nomes nítidos que não cobrem peças, fichas nem uns aos outros.
import {test,expect} from 'playwright/test'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
function seed(){
 const db=store(database)
 try{
  const a=db.enter({a:'create',name:'Aurora'}),room=a.room
  let g=apply(room.game,0,{a:'hero',hero:'agnes-baker',choice:0});g=apply(g,0,{a:'start'})
  db.save(room,g);return {code:g.code,token:a.token,seat:0,name:'Aurora',pecas:[...g.table.filter(c=>c.zone==='Mapa'&&c.spot).map(c=>c.id),...g.tokens.map(t=>t.id),'p0']}
 }finally{db.close()}
}
async function abre(browser,{largura,altura,celular,economica}){
 const e=seed(),c=await browser.newContext({viewport:{width:largura,height:altura},...(celular?{deviceScaleFactor:3,isMobile:true,hasTouch:true}:{})}),p=await c.newPage()
 await p.addInitScript(([e,eco])=>{localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e});localStorage.figures='off';if(eco)localStorage.quality='low'},[e,economica])
 await p.goto('/?e2e#'+e.code);await expect(p.locator('#world canvas')).toBeVisible();await p.waitForFunction(()=>window.__arkhamTest);await p.waitForTimeout(900)
 return {p,e}
}
const nomes=p=>p.evaluate(()=>[...document.querySelectorAll('.mapLabels:not([hidden]) .mapName:not([hidden]):not(.pinOnly)>span')].map(n=>{const r=n.getBoundingClientRect();return {nome:n.textContent.replace('\n',' '),x:r.x,y:r.y,w:r.width,h:r.height}}))
for(const [largura,altura,celular] of [[1440,900],[1920,1080],[360,780,true],[412,915,true]])test('Nomes de longe em '+largura+'x'+altura,async({browser})=>{
 const {p,e}=await abre(browser,{largura,altura,celular})
 for(const vista of ['inicial','longe']){
  if(vista==='longe'){const m=await p.locator('#world').boundingBox();await p.mouse.move(m.x+m.width/2,m.y+m.height/2);for(let k=0;k<4;k++){await p.mouse.wheel(0,300);await p.waitForTimeout(40)}await p.waitForTimeout(400)}
  const l=await nomes(p);expect(l.length).toBeGreaterThanOrEqual(celular?13:15)
  for(const [i,a] of l.entries())for(const b of l.slice(i+1))expect(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,vista+': '+a.nome+' sobre '+b.nome).toBe(false)
  if(vista==='inicial')for(const id of e.pecas){
   const q=await p.evaluate(id=>__arkhamTest.piece(id),id);if(!q)continue
   expect(l.filter(a=>q.x>a.x&&q.x<a.x+a.w&&q.y>a.y&&q.y<a.y+a.h).map(a=>a.nome),'nome sobre a peça '+id).toEqual([])
  }
 }
 expect(await p.evaluate(()=>getComputedStyle(document.querySelector('.mapName>span')).pointerEvents)).toBe('none')
})
test('Celular: tela densa na qualidade alta, leve na econômica; nomes somem de perto e pelo menu Vista',async({browser})=>{
 const {p}=await abre(browser,{largura:360,altura:780,celular:true})
 expect(await p.evaluate(()=>__arkhamTest.renderStats().pixelRatio)).toBe(2)
 await p.evaluate(()=>document.querySelector('[data-cmd=names]').click());await expect.poll(()=>nomes(p).then(l=>l.length)).toBe(0)
 await p.evaluate(()=>document.querySelector('[data-cmd=names]').click());await expect.poll(()=>nomes(p).then(l=>l.length)).toBeGreaterThanOrEqual(13)
 const m=await p.locator('#world').boundingBox();await p.mouse.move(m.x+m.width/2,m.y+m.height/2)
 for(let k=0;k<30;k++){await p.mouse.wheel(0,-300);await p.waitForTimeout(40)}
 await expect.poll(()=>nomes(p).then(l=>l.length)).toBe(0)
 const eco=await abre(browser,{largura:360,altura:780,celular:true,economica:true})
 expect(await eco.p.evaluate(()=>__arkhamTest.renderStats().pixelRatio)).toBe(1)
})
