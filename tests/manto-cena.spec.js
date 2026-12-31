// Depois da cena do Manto Esfarrapado, o monstro que é só carta continua na mesa. Usa os efeitos de verdade (?teste).
import {test,expect} from 'playwright/test'
import {readFileSync} from 'node:fs'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
const {cards}=JSON.parse(readFileSync('private/game.json','utf8')),keyOf=tts=>Object.keys(cards).find(k=>cards[k].tts===tts)||'reserve-'+tts
test('Sumo Sacerdote continua visível depois da cena do Manto Esfarrapado',async({page:p})=>{
 test.setTimeout(110000)
 const db=store(database);let e
 try{
  const a=db.enter({a:'create',name:'Aurora'});let g=apply(apply(a.room.game,0,{a:'hero',hero:'zoey-samaras',choice:0}),0,{a:'start'})
  g.table=g.table.filter(c=>!['Mapa','Mão'].includes(c.zone));const spot=g.players[0].spot
  g.table.push({id:'manto',key:keyOf(565002),zone:'Mão',owner:0,side:'front',spot:null,angle:0},{id:'sumo',key:keyOf(952900),zone:'Mapa',owner:null,spot,angle:0,damage:0,side:'back'})
  db.save(a.room,g);e={code:g.code,token:a.token,seat:0,name:'Aurora'}
 }finally{db.close()}
 await p.addInitScript(e=>{
  localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e});localStorage.quality='low'
  // Guarda a mesa que o jogo desenha, para olhar a peça.
  window.cenas=0;addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const c=document.body.classList.contains('cenaMapa');if(c&&!window.emCena)window.cenas++;window.emCena=c}).observe(document.body,{attributes:true}))
 },e)
 await p.goto('/?teste#'+e.code)
 await expect.poll(()=>p.evaluate(()=>!!globalThis.palcoDoJogo?.completo&&[...palcoDoJogo.pessoas.values()].some(q=>q.corpo?.vivo)),{timeout:60000}).toBe(true)
 const peca=()=>p.evaluate(()=>palcoDoJogo.naMesa?.('sumo'))
 expect(await peca()).toBe(true)
 await p.evaluate(()=>mesaDoJogo.send({a:'next'}))
 await expect.poll(()=>p.evaluate(()=>window.cenas),{timeout:30000}).toBe(1)
 await expect.poll(peca).toBe(false)
 await expect.poll(()=>p.evaluate(()=>window.emCena),{timeout:60000}).toBe(false)
 await expect.poll(peca).toBe(true)
})
