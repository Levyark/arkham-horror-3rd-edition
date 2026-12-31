// A cena do Amuleto Roubado e o "+1 ação" só aparecem depois da escolha do pagamento. Usa os efeitos de verdade (?teste).
import {test,expect} from 'playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
function seed(){
 const db=store(database)
 try{
  const a=db.enter({a:'create',name:'Aurora'}),room=a.room,b=db.enter({a:'join',code:room.game.code,name:'Breno'})
  let g=apply(room.game,0,{a:'hero',hero:'diana-stanley',choice:1});g=apply(g,1,{a:'hero',hero:'agnes-baker',choice:0});g=apply(g,0,{a:'start'})
  g.table.forEach(c=>{if(c.zone==='Mapa'){c.engaged=null;c.exhausted=true}})
  db.save(room,g);return [a,b].map((e,seat)=>({code:g.code,token:e.token,seat,name:g.players[seat].name}))
 }finally{db.close()}
}
const saved=e=>{const db=new DatabaseSync(database,{readOnly:true});db.exec('PRAGMA busy_timeout=3000');try{return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(e.code).data).game}finally{db.close()}}
async function open(context,e){
 const p=await context.newPage()
 await p.addInitScript(e=>{
  localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e});localStorage.quality='low'
  window.cenas=[];addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const c=document.body.classList.contains('cenaMapa');if(c!==window.emCena){window.emCena=c;if(c)window.cenas.push(1)}}).observe(document.body,{attributes:true}))
 },e)
 await p.goto('/?teste#'+e.code);await expect(p.locator('#world canvas')).toBeVisible()
 await expect.poll(()=>p.evaluate(()=>!!globalThis.palcoDoJogo?.completo),{timeout:60000}).toBe(true)
 return p
}
test('Amuleto Roubado: menu, pagamento, cena e ação extra, nesta ordem, também depois de recarregar',async({browser})=>{
 test.setTimeout(170000)
 const [a,b]=seed(),ca=await browser.newContext({viewport:{width:1100,height:760}}),cb=await browser.newContext({viewport:{width:700,height:500}})
 const p=await open(ca,a),q=await open(cb,b)
 await p.evaluate(()=>mesaDoJogo.send({a:'activate',id:'base:Amuleto Roubado'}))
 await expect(p.locator('#modal')).toContainText('Práticas Proibidas')
 await p.waitForTimeout(1500)
 expect(await p.evaluate(()=>cenas)).toEqual([]);expect((saved(a).players[0].effects||[]).length).toBe(0)
 await p.reload();await expect(p.locator('#modal')).toContainText('Práticas Proibidas')
 await expect.poll(()=>p.evaluate(()=>!!globalThis.palcoDoJogo?.completo&&[...palcoDoJogo.pessoas.values()].some(q=>q.corpo?.vivo)),{timeout:60000}).toBe(true)
 expect(await p.evaluate(()=>cenas)).toEqual([])
 await p.locator('#modal [data-cmd=pick][data-v="0"]').click()
 await expect.poll(()=>p.evaluate(()=>cenas.length),{timeout:30000}).toBe(1)
 await p.screenshot({path:'artifacts/amuleto-cena.png'})
 // O ganho só aparece quando a cena termina.
 expect(await p.locator('body').textContent()).toContain('2 de 2')
 await expect.poll(()=>p.evaluate(()=>document.body.classList.contains('cenaMapa')),{timeout:60000}).toBe(false)
 await expect(p.locator('body')).toContainText('3 de 3')
 expect(await q.evaluate(()=>cenas)).toEqual([])
 await ca.close();await cb.close()
})
