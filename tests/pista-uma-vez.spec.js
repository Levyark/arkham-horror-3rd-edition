// A pista que a ficha do Mito coloca aparece uma vez só. Duas pistas de verdade aparecem duas vezes. Usa os efeitos de verdade (?teste).
import {test,expect} from 'playwright/test'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
test('Ficha de pista do Mito: a pista e o terror aparecem uma vez só',async({page:p})=>{
 test.setTimeout(110000)
 const db=store(database);let e
 try{
  const a=db.enter({a:'create',name:'Aurora'}),g=apply(apply(a.room.game,0,{a:'hero',hero:'zoey-samaras',choice:0}),0,{a:'start'})
  Object.assign(g,{phase:3,turn:0,done:[],question:null,steps:[],story:null,bag:[2,2,2]});g.players[0].myth=0
  db.save(a.room,g);e={code:g.code,token:a.token,seat:0,name:'Aurora'}
 }finally{db.close()}
 await p.addInitScript(e=>{localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e});localStorage.quality='low'},e)
 await p.goto('/?teste#'+e.code)
 await expect.poll(()=>p.evaluate(()=>!!globalThis.palcoDoJogo?.completo&&[...palcoDoJogo.pessoas.values()].some(q=>q.corpo?.vivo)),{timeout:60000}).toBe(true)
 // O facho de lanterna acende uma vez por pista. pousa('Terror') avulso só acontece fora da ficha do Mito.
 await p.evaluate(()=>{
  const {mapa}=palcoDoJogo.peca,f=mapa.o.facho,pousa=mapa.pousa;window.vezes={pista:0,terror:0};let v=f.visible
  Object.defineProperty(f,'visible',{configurable:true,get:()=>v,set(x){if(x&&!v)vezes.pista++;v=x}})
  mapa.pousa=(t,...r)=>{if(t==='Terror')vezes.terror++;return pousa(t,...r)}
  window.ensaia=async(mito,novas)=>{
   window.vezes={pista:0,terror:0};const g=palcoDoJogo.noMapa.ver(),fichas=novas.map(([type,spot],i)=>({id:'nova'+i+Math.random(),type,spot,angle:0}))
   const toca=palcoDoJogo.noMapa.prepara({patch:{lastAction:{code:mito==null?'answer':'myth'},lastMyth:mito??g.lastMyth,tokens:[...g.tokens,...fichas]}},null);await toca(()=>{});return vezes}
 })
 const bairro=await p.evaluate(()=>palcoDoJogo.noMapa.ver().tokens.find(t=>t.type==='Pista')?.spot||'zona_norte')
 // De verdade: retirar a ficha de pista.
 await p.evaluate(()=>mesaDoJogo.send({a:'myth'}))
 await expect.poll(()=>p.evaluate(()=>palcoDoJogo.noMapa.tocando),{timeout:15000}).toBe(true)
 await p.waitForTimeout(3300);await p.screenshot({path:'artifacts/pista-cena.png'})
 await expect.poll(()=>p.evaluate(()=>palcoDoJogo.noMapa.tocando),{timeout:40000}).toBe(false)
 expect(await p.evaluate(()=>vezes.pista)).toBe(1)
 await p.evaluate(()=>{palcoDoJogo.mov.velocidade=4})
 expect(await p.evaluate(b=>ensaia(null,[['Pista',b],['Pista',b]]),bairro)).toMatchObject({pista:2})
 expect(await p.evaluate(b=>ensaia(8,[['Terror',b]]),bairro)).toMatchObject({pista:0,terror:0})
})
