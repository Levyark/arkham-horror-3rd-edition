import {test,expect} from 'playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {store} from '../server/store.js'
import {apply} from '../server/engine.js'
import {monster,hand} from '../revisao/faq/mesa.mjs'

const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
function seed(hero='stella-clark',prepare=g=>g,scenario='approach_of_azathoth'){
 const db=store(database)
 try{
  const {room,token}=db.enter({a:'create',scenario,name:'Alice'})
  const join=db.enter({a:'join',code:room.game.code,name:'Bruno'})
  const g=join.room.game
  g.players[0].hero=hero
  g.players[1].hero='michael-mcglen'
  db.save(join.room,prepare(apply(g,0,{a:'start',expanded:true})))
  return [token,join.token].map((t,seat)=>({token:t,seat,code:g.code,name:g.players[seat].name}))
 }finally{db.close()}
}
function saved(entry){
 const db=new DatabaseSync(database,{readOnly:true,timeout:5000})
 try{return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(entry.code).data).game}
 finally{db.close()}
}
async function open(page,entry,mode='?e2e'){
 await page.addInitScript(entry=>{
  localStorage.rooms=JSON.stringify({[entry.code]:entry})
  localStorage.player=entry.name
  localStorage.motion='off'
  localStorage.figures='off'
 },entry)
 await page.goto('/'+mode+'#'+entry.code)
 await expect(page.locator('#world canvas').first()).toBeVisible()
}
test('Fluxo · pagamento, leitura persistente e descarte único',async({page})=>{
 const [entry]=seed('jenny-barnes',g=>{
  g.phase=2
  g.players[0].spot='Manicômio de Arkham'
  return hand(g,964600,0,{encounter:g.players[0].spot,side:'back'})
 })
 await open(page,entry)
 await page.locator('#turnBox [data-cmd=encounter]').click()
 const cash=saved(entry).players[0].stats.Dinheiro
 for(const value of ['pay','Força','Observação'])await page.locator('#modal [data-v="'+value+'"][data-cmd=storyChoice]').click()
 const done=page.getByRole('button',{name:'Leitura finalizada'})
 await expect(done).toBeVisible()
 await page.reload()
 await expect(done).toBeVisible()
 await expect(page.locator('.encounterText')).toContainText('enfermeira')
 expect(saved(entry).table.some(c=>c.id==='mao-964600')).toBeTruthy()
 await done.click()
 await expect.poll(()=>saved(entry).story).toBeFalsy()
 expect(saved(entry).table.some(c=>c.id==='mao-964600')).toBeFalsy()
 expect(saved(entry).players[0].stats.Dinheiro).toBe(cash-1)
})
test('Fluxo · ativar Byakhee pelo mapa, avisar omissão e mover',async({page})=>{
 const [entry]=seed('jenny-barnes',g=>{
  g.phase=1;g.table=g.table.filter(c=>c.zone!=='Mapa')
  return monster(g,952400,{engaged:null,spot:'Cemitério'})
 })
 await open(page,entry)
 let warning=''
 page.once('dialog',async d=>{warning=d.message();await d.dismiss()})
 await page.locator('#turnBox [data-cmd=next]').click()
 expect(warning).toContain('Byakhee')
 await page.locator('button.mapName[data-spot="Cemitério"]').click()
 await page.locator('#mapPrompt button').filter({hasText:'Mover'}).click()
 await expect(page.locator('#mapPrompt strong')).toContainText('Byakhee')
 for(let i=0;i<4;i++){
  const state=saved(entry)
  if(!state.question||state.question.monsterStep)break
  const destination=state.question.options[0][0]
  await page.locator('button.mapName[data-spot="'+destination+'"]').click()
  await expect.poll(()=>saved(entry).revision).toBeGreaterThan(state.revision)
 }
 expect(saved(entry).table.find(c=>c.id==='m1').spot).not.toBe('Cemitério')
})
test('Fluxo · dois ataques no mesmo espaço, um por confirmação',async({page})=>{
 const [entry]=seed('jenny-barnes',g=>{
  g.phase=1;g.table=g.table.filter(c=>c.zone!=='Mapa')
  monster(g,952400)
  return monster(g,950400,{id:'m2'})
 })
 await open(page,entry)
 const starting=saved(entry).players[0].stats.Vida
 const pin=page.locator('button.mapName')
 await expect(pin).toHaveAccessibleName(/Byakhee/)
 await pin.click()
 await page.screenshot({path:'artifacts/fluxos-ataque.png'})
 await page.locator('#mapPrompt button').filter({hasText:'Atacar Alice'}).click()
 await page.getByRole('button',{name:'Confirmar distribuição'}).click()
 await expect(pin).toHaveAccessibleName(/Declan/)
 expect(saved(entry).players[0].stats.Vida).toBe(starting-1)
 await page.reload()
 await expect(pin).toHaveAccessibleName(/Declan/)
 await pin.click()
 await page.locator('#mapPrompt button').filter({hasText:'Atacar Alice'}).click()
 await page.getByRole('button',{name:'Confirmar distribuição'}).click()
 await expect(page.locator('#mapPrompt')).toHaveCount(0)
 await expect.poll(()=>saved(entry).steps.length).toBe(0)
})
test('Fluxo · voltar da carta ao Códice',async({page})=>{
 const [entry]=seed('jenny-barnes')
 await open(page,entry)
 await page.keyboard.press('x')
 await page.locator('#modal [data-cmd=card]').first().click()
 await page.locator('[data-cmd=returnPanel]').click()
 await expect(page.locator('#modal .objective')).toBeVisible()
})
test('Fluxo · terceira perdição abre ruas no mapa e traz a carta 5',async({page})=>{
 const [entry]=seed('jenny-barnes',g=>{g.track.Perdição=3;return g})
 await open(page,entry)
 await expect(page.locator('#mapPrompt')).toContainText('Carta 3')
 await page.locator('button.mapName').first().click()
 await expect(page.locator('#feed')).toContainText('carta 5')
})
test('Stella do lobby à primeira ação com a mesa 3D normal',async({page})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setViewportSize({width:1600,height:950})
 await page.goto('/')
 await page.locator('[data-cmd=open][data-v=create]').first().click()
 await page.fill('#name','Aurora')
 await page.locator('#connect button.primary').click()
 const stella=page.locator('[data-cmd=choose][data-v=stella-clark]')
 await stella.click()
 await expect(stella).toHaveClass(/active/)
 await page.locator('[data-cmd=start]').click()
 await expect(page.locator('#mapPrompt')).toContainText('A Trabalho')
 await expect(page.locator('#modal')).not.toBeVisible()
 await expect(page.locator('#world')).toHaveClass(/comPalco/)
 await expect(page.locator('#world canvas').first()).toHaveAttribute('data-model','stella-clark',{timeout:25000})
 await page.waitForFunction(()=>Number(document.querySelector('#world canvas').dataset.loaded)>4)
 // Dar tempo para as imagens das cartas enviadas por WebSocket entrarem na captura.
 await page.waitForTimeout(2000)
 await page.screenshot({path:'artifacts/mapa-partida.png'})
 await page.locator('button.mapName[data-spot="Docas do Rio"]').click()
 await expect(page.locator('#side small').first()).toHaveText('Docas do Rio')
 await expect(page.locator('#turnBox')).toContainText('2 de 2')
 expect(errors).toEqual([])
})
test('Stella escolhe no tabuleiro, inclusive ao retomar a partida',async({page})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const [entry]=seed()
 await open(page,entry)
 const pins=page.locator('button.mapName')
 await expect(page.locator('#mapPrompt')).toContainText('A Trabalho')
 await expect(page.locator('#modal')).not.toBeVisible()
 await expect(pins).toHaveCount(saved(entry).question.options.length-1)
 await page.waitForFunction(()=>window.__arkhamTest.settled()&&Number(document.querySelector('#world canvas').dataset.loaded)>3)
 await page.waitForTimeout(900)
 await page.screenshot({path:'artifacts/mapa-stella.png'})
 await page.reload()
 const dest='Cemitério'
 await page.locator('button.mapName[data-spot="'+dest+'"]').click()
 await expect.poll(()=>saved(entry).players[0].spot).toBe(dest)
 await expect(pins).toHaveCount(0)
 expect(saved(entry).players[0].used).toEqual([])
 await expect(page.locator('#mapPrompt')).toHaveCount(0)
 await page.waitForFunction(()=>window.__arkhamTest.settled()&&Number(document.querySelector('#world canvas').dataset.loaded)>3)
 await expect(page.locator('.mapLabels span[data-spot="Cemitério"] span')).toBeVisible()
 await page.screenshot({path:'artifacts/mapa-depois.png'})
 expect(errors).toEqual([])
})
test('A Trabalho fica só com Stella e permite passar com o palco ligado',async({page,browser})=>{
 const [owner,guest]=seed()
 const other=await browser.newPage()
 try{
  await open(other,guest)
  await open(page,owner,'?e2e&teste')
  await expect(page.locator('#world')).toHaveClass(/comPalco/)
  await page.waitForFunction(()=>window.palcoDoJogo?.pronto,null,{timeout:35000})
  const center=await page.evaluate(()=>window.__arkhamTest.project('Cemitério'))
  const pin=await page.locator('button.mapName[data-spot="Cemitério"]').boundingBox()
  expect(Math.abs(pin.x+pin.width/2-center.x)).toBeLessThan(2)
  expect(Math.abs(pin.y+pin.height/2-center.y)).toBeLessThan(2)
  await expect(other.locator('button.mapName')).toHaveCount(0)
  const before=saved(owner).players[0].spot
  await page.getByRole('button',{name:'Passar',exact:true}).click()
  await expect(page.locator('#mapPrompt')).toHaveCount(0)
  expect(saved(owner).players[0].spot).toBe(before)
  expect(saved(owner).question).toBeFalsy()
 }finally{await other.close()}
})
test('Caminho Oculto acompanha a posição móvel em O Lamento dos Mortos',async({page})=>{
 const [entry]=seed('stella-clark',g=>{g.scenarioState.hiddenPathPos=3;return g},'dead_cry_out')
 await open(page,entry)
 const pin=page.locator('button.mapName[data-spot="Caminho Oculto"]')
 await expect(pin).toBeVisible()
 const pos=await pin.boundingBox()
 const center=await page.locator('#world').boundingBox()
 expect(pos.y+pos.height/2).toBeGreaterThan(center.y+center.height/2)
 await pin.click()
 await expect.poll(()=>saved(entry).players[0].spot).toBe('Caminho Oculto')
})
test.describe('toque',()=>{
 test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 test('Stella escolhe por toque',async({page})=>{
  const [owner]=seed()
  await open(page,owner)
  await page.screenshot({path:'artifacts/mapa-toque.png'})
  await page.locator('button.mapName[data-spot="Cemitério"]').tap()
  await expect.poll(()=>saved(owner).players[0].spot).toBe('Cemitério')
 })
})
test('encontro permite retirar perdição de dois espaços distintos sem mover o peão',async({page})=>{
 const [owner]=seed('jenny-barnes',g=>{
  const j=g.piles.eventos.findIndex(k=>k.endsWith('-1808'))
  expect(j).toBeGreaterThanOrEqual(0)
  const [key]=g.piles.eventos.splice(j,1)
  g.players[0].spot='Observatório'
  g.phase=2
  g.tokens=['Observatório','Estação Ferroviária'].map((spot,i)=>({id:'d'+i,type:'Perdição',spot}))
  g.table.push({owner:0,zone:'Mão',side:'front',encounter:'Observatório',key,id:'ev'})
  return apply(g,0,{a:'story',id:'ev'})
 },'veil_of_twilight')
 await open(page,owner)
 const pins=page.locator('button.mapName')
 await expect(pins).toHaveCount(2)
 await page.locator('button.mapName[data-spot="Observatório"]').click()
 await expect(pins).toHaveCount(1)
 await expect(page.locator('#modal')).not.toBeVisible()
 await pins.click()
 await expect.poll(()=>saved(owner).tokens.filter(t=>t.type==='Perdição')).toHaveLength(0)
 expect(saved(owner).players[0].spot).toBe('Observatório')
})
test('feitiço preserva a prévia e permite cancelar o destino sem custo',async({page})=>{
 const [owner]=seed('jenny-barnes',g=>{g.players[0].assets=['Chame a Tempestade'];return g})
 await open(page,owner)
 const before=saved(owner).revision
 await page.keyboard.press('e')
 const cast=page.locator('#modal .activation[data-id="base:Chame a Tempestade"] button[data-cmd=activate]')
 await cast.click()
 await page.locator('#mapPrompt').getByText('Cancelar').click()
 await cast.click()
 await page.locator('button.mapName[data-spot="Cemitério"]').click()
 await expect(page.locator('#modal')).toContainText('Chame a Tempestade')
 await expect(page.locator('#mapPrompt')).toHaveCount(0)
 expect(saved(owner).revision).toBe(before)
})
