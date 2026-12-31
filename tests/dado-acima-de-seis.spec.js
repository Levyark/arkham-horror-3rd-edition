// Com a Faca de Chefe de Cozinha, um 6 rerrolado vira 7 (ACEITACAO.md). A janela do teste quebrava e a vez travava.
import {test,expect} from 'playwright/test'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
for(const [tela,viewport] of [['computador',{width:1440,height:900}],['celular',{width:360,height:780}]])test('Teste com um dado 7 abre e se resolve · '+tela,async({page:p})=>{
 await p.setViewportSize(viewport)
 const db=store(database);let e
 try{
  const a=db.enter({a:'create',name:'Aurora'})
  let g=apply(apply(a.room.game,0,{a:'hero',hero:'zoey-samaras',choice:0}),0,{a:'start'})
  g.players[0].assets=['Faca de Chefe de Cozinha']
  g.table.push({id:'cao',key:'monstros-2-81b50d',zone:'Mapa',owner:null,spot:g.players[0].spot,side:'front',angle:0,damage:0,engaged:0,exhausted:false})
  g=apply(g,0,{a:'guided',name:'Atacar',id:'cao',selected:['base:Faca de Chefe de Cozinha']});g.roll.dice[0]=7
  db.save(a.room,g);e={code:g.code,token:a.token,seat:0,name:'Aurora'}
 }finally{db.close()}
 const erros=[];p.on('pageerror',x=>erros.push(x.message))
 await p.addInitScript(e=>{localStorage.player=e.name;localStorage.rooms=JSON.stringify({[e.code]:e})},e)
 await p.goto('/?e2e#'+e.code)
 await expect(p.locator('#modal .dice .die').first()).toHaveAttribute('aria-label',/Dado 1 · 7 · sucesso/)
 await p.locator('#modal [data-cmd=resolve]').first().click()
 await expect.poll(()=>{const db=store(database);try{return db.enter({a:'resume',code:e.code,token:e.token}).room.game.test}finally{db.close()}}).toBeNull()
 expect(erros).toEqual([])
})
