import {test,expect} from 'playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {apply,view} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
const byId=(n,scenario)=>Object.keys(cards).find(k=>cards[k].tts===n)||([97500,71700].includes(n)?`scen-${scenario}-ev-${n}`:'tts-'+n)
function seed(id,spot,change=()=>{},scenario='approach_of_azathoth'){
 const db=store(database)
 try{
  const a=db.enter({a:'create',scenario,name:'Aurora'}),room=a.room
  const b=db.enter({a:'join',code:room.game.code,name:'Breno'})
  room.game.players[0].hero='agnes-baker';room.game.players[1].hero='daniela-reyes'
  const g=apply(room.game,0,{a:'start',expanded:true}),key=byId(id,scenario)
  if(!key)throw Error('Carta ausente '+id)
  g.table.forEach(c=>{if(c.zone==='Mapa'){c.engaged=null;c.exhausted=true}})
  for(const pile of Object.values(g.piles)){const at=pile.indexOf(key);if(at>=0)pile.splice(at,1)}
  g.phase=2;g.turn=0;g.players[0].spot=spot;g.players[0].encounter=true
  g.table.push({key,id:'enc',zone:'Mão',owner:0,side:'front',spot:null,angle:0,damage:0,engaged:null,exhausted:false,encounter:spot})
  change(g);db.save(room,g)
  return [a,b].map((e,seat)=>({code:room.game.code,token:e.token,seat,name:g.players[seat].name}))
 }finally{db.close()}
}
function saved(entry){
 const db=new DatabaseSync(database,{readOnly:true})
 db.exec('PRAGMA busy_timeout=3000')
 try{return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(entry.code).data).game}finally{db.close()}
}
async function open(p,entry){
 await p.addInitScript(entry=>{
  localStorage.player=entry.name;localStorage.rooms=JSON.stringify({[entry.code]:entry})
  localStorage.motion='off';localStorage.figures='off';localStorage.quality='low'
 },entry)
 await p.goto('/?e2e#'+entry.code);await expect(p.locator('#world canvas')).toBeVisible()
}
const modal=p=>p.locator('#modal'),main=p=>p.locator('#modal .encounterActions .primary').first()
const resume=async p=>{if(!await modal(p).isVisible())await p.getByRole('button',{name:'Retomar encontro',exact:true}).click()}
async function roll(p){
 await main(p).click();await modal(p).locator('[data-cmd=throw]').click()
 await expect(modal(p).locator('.stakes .now')).toBeVisible()
}
const screens=[['celular 360x780',{viewport:{width:360,height:780},isMobile:true,hasTouch:true}],['celular 412x915',{viewport:{width:412,height:915},isMobile:true,hasTouch:true}],['computador 1440x900',{viewport:{width:1440,height:900}}]]
for(const [name,use] of screens)test.describe(name,()=>{
 test.use(use)
 test('Leo de Luca: um só botão de teste, resultado aplicado e mostrado',async({page:p})=>{
  const [a]=seed(31600,'Ilha Não Visitada');await open(p,a);await resume(p)
  await expect(modal(p)).toContainText('Ilha Não Visitada');await expect(modal(p)).toContainText('LEO DE LUCA')
  await expect(main(p)).toHaveText(/^Fazer o teste de Conhecimento \(\d+ dados\)$/)
  await expect(modal(p).locator('.encounterOptions [data-cmd]').first()).not.toBeVisible()
  // Opções é o último bloco da janela.
  expect(await modal(p).locator('.encounterWindow').evaluate(e=>e.lastElementChild.matches('details.encounterOptions'))).toBe(true)
  const box=await main(p).boundingBox(),screen=p.viewportSize()
  expect(box.height).toBeGreaterThanOrEqual(44);expect(box.y+box.height).toBeLessThanOrEqual(screen.height);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(screen.width)
  await modal(p).locator('.encounterOptions summary').click()
  for(const v of ['flip','public','top','bottom','give'])await expect(modal(p).locator('.encounterOptions [data-cmd=use][data-v='+v+']')).toBeVisible()
  expect(await modal(p).evaluate(m=>m.scrollWidth<=m.clientWidth)).toBe(true)
  // O botão principal segue à vista mesmo com Opções aberta e a janela rolada.
  const seen=await main(p).boundingBox();expect(seen.y+seen.height).toBeLessThanOrEqual(screen.height)
  await p.waitForTimeout(350) // fim da animação de abertura
  if(use.isMobile)for(const b of await modal(p).locator('button:visible,summary:visible').all())expect((await b.boundingBox()).height,await b.textContent()).toBeGreaterThanOrEqual(43.5)
  await roll(p);const pass=saved(a).roll.hits>0
  await expect(main(p)).toHaveText(pass?'Aplicar: receber Leo de Luca':'Aplicar: nada acontece')
  await main(p).click()
  await expect(modal(p)).toContainText('Encontro concluído');await expect(modal(p)).toContainText(pass?'Leo de Luca se juntou a você':'Nada mudou na sua ficha')
  const g=saved(a);expect(g.table.some(c=>c.encounter)).toBe(false)
  expect(view(g,0).table.some(c=>c.owner===0&&c.name==='Leo de Luca')).toBe(pass)
 })
 test('entregue a si mesmo continua na mesma janela e pode ser resolvido',async({page:p})=>{
  const [a]=seed(31600,'Ilha Não Visitada');await open(p,a);await resume(p)
  await modal(p).locator('.encounterOptions summary').click()
  await modal(p).locator('#give').selectOption('0');await modal(p).locator('[data-cmd=use][data-v=give]').click()
  await expect(main(p)).toHaveText(/Fazer o teste/);await roll(p);await main(p).click()
  await expect(modal(p)).toContainText('Encontro concluído');expect(saved(a).table.some(c=>c.encounter)).toBe(false)
 })
 test('entregue a outra pessoa, quem fez o encontro ainda o resolve',async({page:p})=>{
  const [a]=seed(31600,'Ilha Não Visitada');await open(p,a);await resume(p)
  await modal(p).locator('.encounterOptions summary').click()
  await modal(p).locator('#give').selectOption('1');await modal(p).locator('[data-cmd=use][data-v=give]').click()
  await expect.poll(()=>saved(a).table.find(c=>c.encounter)?.owner).toBe(1)
  await resume(p);await expect(modal(p)).toContainText('carta com Breno');await roll(p);await main(p).click()
  await expect(modal(p)).toContainText('Encontro concluído');expect(saved(a).table.some(c=>c.encounter)).toBe(false)
 })
 test('devolver sem resolver avisa e só vale com confirmação',async({page:p})=>{
  const [a]=seed(31600,'Ilha Não Visitada');await open(p,a);await resume(p)
  let said='',accept=false;p.on('dialog',d=>{said=d.message();return accept?d.accept():d.dismiss()})
  await modal(p).locator('.encounterOptions summary').click()
  const back=modal(p).locator('[data-cmd=use][data-v=discard]')
  await back.click();expect(said).toContain('ainda não foi resolvido');expect(saved(a).table.some(c=>c.encounter)).toBe(true)
  accept=true;await back.click();await expect.poll(()=>saved(a).table.some(c=>c.encounter)).toBe(false)
 })
})

for(const accept of [true,false])test('Cidade dos Gugs: '+(accept?'inspecionar':'não inspecionar'),async({page:p})=>{
 const [a]=seed(97500,'Cidade dos Gugs',g=>{g.tokens=g.tokens.filter(t=>t.type!=='Pista');g.tokens.push({id:'pista',type:'Pista',spot:'underworld'})},'dead_cry_out')
 await open(p,a);await resume(p)
 await expect(modal(p)).toContainText('Receba um espólio')
 await expect(main(p)).toHaveText('Receber 1 espólio, e depois escolher');await main(p).click()
 const sim=modal(p).getByRole('button',{name:'Sofrer 1 dano para receber 1 pista',exact:true}),nao=modal(p).getByRole('button',{name:'Não inspecionar',exact:true})
 await expect(sim).toBeVisible();await expect(nao).toBeVisible()
 if(!accept)await p.screenshot({path:'artifacts/janela-encontro/gugs.png'})
 const life=saved(a).players[0].stats.Vida
 await (accept?sim:nao).click()
 await expect.poll(()=>{const s=saved(a).players[0].stats;return [s.Espólios,s.Pistas,s.Vida-life]}).toEqual(accept?[1,1,-1]:[1,0,0])
})
// Os quatro textos corrigidos na base de 31/12/2026.
test('Textos corrigidos: concentração descartada e outro investigador se move',async({browser})=>{
 for(const [id,spot,scenario] of [[35600,'Morro do Carrasco','key_and_the_gate'],[71700,'A Vedra Botica de Magia','key_and_the_gate'],[975400,'Farol da Ponta Norte','the_pale_lantern'],[975600,'Farol da Ponta Norte','the_pale_lantern']]){
  const [a]=seed(id,spot,g=>{g.players[0].focus=['Força','Influência'];g.players[1].spot=spot},scenario)
  const context=await browser.newContext(),p=await context.newPage()
  await open(p,a);await resume(p)
  if(id===35600){
   await main(p).click()
   const answer=modal(p).locator('.encounterActions button').first()
   await expect.poll(async()=>{if(saved(a).story&&await answer.isVisible())await answer.click();const q=saved(a).players[0];return [q.stats.Espólios,q.focus.length]}).toEqual([2,1])
  }else if(id===71700)await expect(modal(p).locator('.stakes')).toContainText(/2 concentrações/)
  else if(id===975400){await main(p).click();await expect(modal(p)).toContainText('Outro investigador pode mover 1 espaço');await expect(modal(p).getByRole('button',{name:/^Breno/})).toBeVisible()}
  else await expect(modal(p).locator('.stakes')).toContainText('Mover outro investigador 1 espaço')
  await context.close()
 }
})
