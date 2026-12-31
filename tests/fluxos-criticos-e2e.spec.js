import {press,begin,finish} from './menus.js'
import {test,expect} from 'playwright/test'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {apply,view} from '../server/engine.js'
import {store} from '../server/store.js'
import {DEAD_PHYLACTERY_CARDS,KEY_ELDER_CARDS} from '../server/scenarios-data.js'

const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
const names=['Aurora','Breno','Cris']
const allowed=['agnes-baker','daniela-reyes','calvin-wright','jenny-barnes','patrice-hathaway']
const button=(p,cmd,value)=>p.locator('[data-cmd="'+cmd+'"]'+(value===undefined?'':'[data-v="'+value+'"]')).first()
const click=(...args)=>press(button(...args))
const modal=p=>p.locator('#modal')
const command=(g,a,data={},seat=0)=>apply(g,seat,{a,...data})
const chapter=(g,step,options={})=>command(g,'chapter',{step,...options})
const cardFor=n=>Object.keys(cards).find(k=>cards[k].name===String(n)&&cards[k].deck==='arquivo')||
 Object.keys(cards).find(k=>cards[k].name===String(n)&&k.startsWith('arquivo-'))
function place(g,key,id,{zone='Códice',owner=null,side='front',spot=null}={}){
 if(!key)throw Error('Carta ausente para '+id)
 for(const pile of Object.values(g.piles)){
  const at=pile.indexOf(key)
  if(at>=0)pile.splice(at,1)
 }
 const card={key,id,zone,owner,side,spot,angle:0,damage:0,engaged:null,exhausted:false}
 g.table.push(card)
 return card
}
const archive=(g,num,options)=>g.table.find(c=>c.key===cardFor(num))||place(g,cardFor(num),'c'+num,options)
function seed(scenario,heroes,prepare){
 if(!heroes.every(h=>allowed.includes(h)))throw Error('Investigador fora da escalação aprovada')
 const db=store(database)
 try{
  const entries=[]
  let room
  heroes.forEach((hero,i)=>{
   const entry=db.enter(i?{a:'join',code:room.game.code,name:names[i]}:{a:'create',scenario,name:names[i]})
   room=entry.room
   entries.push({code:room.game.code,token:entry.token,seat:i,name:names[i]})
   room.game.players[i].hero=hero
  })
  let g=command(room.game,'start',{expanded:true})
  g.table.forEach(c=>{if(c.zone==='Mapa'){c.engaged=null;c.exhausted=true}})
  expect(g.question).toBeFalsy()
  db.save(room,prepare(g)??g)
  return entries
 }finally{db.close()}
}
function saved(entry){
 const db=new DatabaseSync(database,{readOnly:true})
 try{return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(entry.code).data).game}
 finally{db.close()}
}
async function open(p,entry,{mobile=false}={}){
 p.on('dialog',d=>d.accept())
 await p.addInitScript(({entry,mobile})=>{
  localStorage.player=entry.name
  localStorage.rooms=JSON.stringify({[entry.code]:entry})
  localStorage.motion='off'
  localStorage.figures='off'
  if(mobile)localStorage.quality='low'
 },{entry,mobile})
 await p.goto('/?e2e#'+entry.code)
 await expect(p.locator('#world canvas')).toBeVisible()
}
async function choose(p,label){
 const choice=modal(p).locator('[data-cmd="pick"]').filter({hasText:label})
 await expect(choice).toHaveCount(1)
 await choice.click()
}
async function resolve(p){
 const target=modal(p).locator('[data-cmd="resolve"]').first()
 if(!await target.isVisible()){
  if(await modal(p).isVisible())await click(p,'close')
  await click(p,'open','actions')
 }
 await target.click()
}
const stat=(p,scope,which,delta=1)=>click(p,'stat',scope+'|'+which+'|'+delta)
const fixedRoll=(g,pass)=>{g.roll={...g.roll,dice:pass?[6,6]:[2,2],hits:pass?2:0};return g}
const actorPair=['agnes-baker','daniela-reyes']
function doomAt(g,spot,id=spot){g.tokens.push({id,type:'Perdição',spot,angle:0})}
function myth(g,bag){g.phase=3;g.turn=0;g.players[0].myth=0;g.bag=bag}
async function drawMyth(p){await click(p,'open','myth');await click(p,'myth')}

for(const branch of ['gatilho','sucesso','falha'])test('Lanterna Fria #90 · '+branch,async({page:p})=>{
 const [s]=seed('the_pale_lantern',actorPair,g=>{
  g.players[0].stats.Vida=1
  g.players[1].spot=g.players[0].spot
  archive(g,90,{zone:'Mão',owner:0})
  return branch==='gatilho'?g:fixedRoll(command(g,'stat',{key:'Vida',delta:-1,player:0}),branch==='sucesso')
 })
 await open(p,s)
 if(branch==='gatilho')await stat(p,0,'Vida',-1)
 await expect.poll(()=>saved(s).test?.name).toContain('Luz Moribunda')
 expect(saved(s).table.find(c=>c.id==='c90')).toMatchObject({zone:'Códice',owner:null})
 if(branch==='gatilho')return
 await resolve(p)
 await expect.poll(()=>saved(s).test?.name??null).toBeNull()
 const g=saved(s)
 if(branch==='sucesso')expect(g.table.find(c=>c.id==='c90')).toMatchObject({zone:'Mão',owner:1})
 else{
  expect(g.track.Perdição).toBeGreaterThanOrEqual(8)
  expect(g.piles.arquivo).toContain(cardFor(90))
 }
})

test('Lanterna Fria #88 · escolhe espaço, limpa anomalia e devolve fichas',async({page:p})=>{
 const [s]=seed('the_pale_lantern',actorPair,g=>{
  archive(g,88);g=chapter(g,'pale88Choose',{mode:'nodens'})
  g.tokens=[];doomAt(g,'Colégio Hall','doom-a');doomAt(g,'Docas do Rio','doom-b')
  g.tokens.push({id:'anom',type:'Anomalia',spot:'central',angle:0})
  myth(g,[5]);g.drawn=Array(6).fill(6)
  return g
 })
 await open(p,s);await drawMyth(p)
 await expect(modal(p).locator('h2')).toHaveText(/qual efeito resolver primeiro|Ajuda de Nodens/i)
 if(/qual efeito resolver primeiro/i.test(await modal(p).locator('h2').innerText()))await choose(p,/Carta 88 · Ajuda de Nodens/)
 await choose(p,/Sofrer horror para limpar/)
 await choose(p,/^Colégio Hall$/)
 await expect.poll(()=>saved(s).scenarioState.codex88Horror).toBe(1)
 expect(saved(s).tokens.map(t=>t.id)).toContain('doom-b')
 expect(saved(s).tokens.map(t=>t.id)).not.toContain('doom-a')
 expect(saved(s).tokens.map(t=>t.id)).not.toContain('anom')
 expect(saved(s).bag.filter(x=>x===6)).toHaveLength(6)
})

for(const pay of ['concentração','horror'])test("R’lyeh #114 · proteção com "+pay,async({page:p})=>{
 const [s]=seed('dreams_of_rlyeh',actorPair,g=>{
  archive(g,114);g.players[0].focus=['Determinação']
  g.tokens=[];doomAt(g,g.players[0].spot,'d1');doomAt(g,g.players[0].spot,'d2')
  return fixedRoll(command(g,'guided',{name:'Defender'}),true)
 })
 const sanity=saved(s).players[0].stats.Sanidade
 await open(p,s);await resolve(p)
 await choose(p,pay==='horror'?/^Sofrer 1 horror$/:/^Descartar concentração/)
 await expect.poll(()=>saved(s).question??null).toBeNull()
 const p0=saved(s).players[0]
 expect(p0.focus).toEqual(pay==='horror'?['Determinação']:[])
 expect(p0.stats.Sanidade).toBe(sanity-(pay==='horror'?1:0))
})

for(const focus of [true,false])test("R’lyeh #114 · desfecho "+(focus?'com':'sem')+' concentração',async({page:p})=>{
 const [s]=seed('dreams_of_rlyeh',actorPair,g=>{
  g.track.Perdição=4
  g=chapter(g,'rlyeh107Flip',{branch:118})
  g.track.Perdição=9
  if(focus)g.players[0].focus=['Determinação']
  return chapter(g,'rlyehSpawnDoomCard')
 })
 await open(p,s);await stat(p,'board','Perdição')
 if(!focus){await expect.poll(()=>saved(s).status).toBe('Derrota');return}
 await choose(p,/Aurora · gastar Determinação/)
 await expect.poll(()=>saved(s).test?.name).toBe('Carta 114')
 const g=saved(s),wins=g.roll.hits>(g.scenarioState.rlyehBranchDoom||0)
 expect(g.players[0].focus).toEqual([])
 await resolve(p)
 await expect.poll(()=>saved(s).test??null).toBeNull()
 expect(saved(s).status).toBe(wins?'game':'Derrota')
 if(wins)expect(saved(s).track.Perdição).toBe(9)
})

for(const pass of [true,false])test('R’lyeh #114 · resultado final '+(pass?'contém o despertar':'derrota'),async({page:p})=>{
 const [s]=seed('dreams_of_rlyeh',actorPair,g=>{
  g.track.Perdição=4
  g=chapter(g,'rlyeh107Flip',{branch:118})
  g.track.Perdição=10
  g.players[0].focus=['Determinação']
  g=chapter(g,'rlyehSpawnDoomCard')
  g=command(g,'answer',{nonce:g.question.nonce,value:'0:Determinação'})
  return fixedRoll(g,pass)
 })
 await open(p,s);await resolve(p)
 await expect.poll(()=>saved(s).test??null).toBeNull()
 const g=saved(s)
 if(pass){
  expect(g.status).toBe('game')
  expect(g.track.Perdição).toBe(9)
  expect(g.scenarioState.rlyehBranchDoom).toBe(1)
 }else expect(g.status).toBe('Derrota')
})

for(const [color,route] of [['Vermelho','feitiços'],['Vermelho','talento'],['Verde','itens'],['Azul','perdas']])test('Obrigados #123 · '+color+' '+route,async({page:p})=>{
 const [s]=seed('bound_to_serve',actorPair,g=>{
  archive(g,123);archive(g,128)
  g.players[0].spot='A Casa da Bruxa';g.players[0].assets=['Sangue de Bruxa','Mente Analítica']
  g.track.Pistas=3
  g.tokens.push({id:'deal',type:color,boundDeal:true,spot:g.players[0].spot,angle:0})
  if(color==='Vermelho'){
   place(g,g.piles.feiticos[0],'sp-1',{zone:'Mão',owner:0})
   if(route==='feitiços')place(g,g.piles.feiticos[0],'sp-2',{zone:'Mão',owner:0})
  }
  if(color==='Verde'){
   place(g,'tts-45100','cost-mag',{zone:'Mão',owner:0})
   place(g,g.piles.itens.find(k=>k!=='tts-45100'),'cost-other',{zone:'Mão',owner:0})
  }
  return g
 })
 const before=saved(s).players[0].stats
 await open(p,s);await click(p,'open','codex');await click(p,'chapter','bound123Deal:'+color)
 if(route==='feitiços'){
  await modal(p).locator('[data-cmd="pick"]').filter({hasText:/Feitiço \(1\/2\)/}).first().click()
  await choose(p,/Feitiço \(2\/2\)/)
  await expect.poll(()=>saved(s).table.filter(c=>['sp-1','sp-2'].includes(c.id)).length).toBe(0)
 }else if(route==='talento'){
  await expect(modal(p).locator('[data-cmd="pick"]').filter({hasText:/Feitiço/})).toHaveCount(0)
  await choose(p,/Talento · Sangue de Bruxa/)
  await expect.poll(()=>saved(s).players[0].assets).not.toContain('Sangue de Bruxa')
 }else if(route==='itens'){
  await choose(p,/Mágica Verdadeira/)
  await expect.poll(()=>saved(s).table.some(c=>c.id==='cost-mag')).toBe(false)
 }
 await expect.poll(()=>saved(s).tokens.some(t=>t.id==='deal')).toBe(false)
 expect(saved(s).scenarioMarkers).toBe(1)
 if(color==='Azul')expect(saved(s).players[0].stats).toMatchObject({Vida:before.Vida-4,Sanidade:before.Sanidade-4})
})

test('Obrigados #123 verso · concluir quebra do selo',async({page:p})=>{
 const [s]=seed('bound_to_serve',actorPair,g=>{
  archive(g,123,{side:'back'})
  g.track.Pistas=1
  g.tokens.push({id:'selo',type:'Oculto',chapter:130,secret:'Azul',spot:g.players[0].spot,angle:0})
  return fixedRoll(chapter(g,'bound123Seal',{id:'selo'}),true)
 })
 await open(p,s);await resolve(p)
 await expect.poll(()=>saved(s).tokens.some(t=>t.id==='selo')).toBe(false)
 expect(saved(s).scenarioState.seals123).toContain('Azul')
 await choose(p,/^Gastar 1 pista do cenário$/)
 await expect.poll(()=>saved(s).question??null).toBeNull()
 expect(saved(s).track.Pistas).toBe(0)
})

test('Tiros #52 · Amuleto previne horror, aliado imune permanece e vítima conta',async({page:p})=>{
 const [s]=seed('shots_in_the_dark',['calvin-wright','daniela-reyes'],g=>{
  archive(g,47)
  g.players[0].assets.push('Amuleto da Mamãe')
  for(let i=0;i<2;i++)place(g,g.piles.aliados[0],'ally-'+i,{zone:'Mão',owner:0})
  const allies=view(g,0).resources
  for(let i=0;i<2;i++){
   const r=allies.find(x=>x.id==='ally-'+i)
   expect(r?.san).toBeGreaterThan(0)
   g.table.find(c=>c.id===r.id).horror=r.san-1
  }
  const immune=allies.find(r=>r.name==='Até o Fim dos Tempos')
  g.players[0].gear[immune.id]={horror:immune.san,damage:immune.hp}
  g.steps=[{type:'allyHarm',i:0,damage:0,horror:1,source:'Sombra da Morte (Carta 52)'}]
  return command(g,'stat',{key:'Dinheiro',player:0,delta:1})
 })
 const before=saved(s).scenarioState.victims||0
 await open(p,s)
 const option=modal(p).locator('[data-cmd="pick"]').filter({hasText:/Amuleto da Mamãe · evitar 1 horror/})
 const name=cards[saved(s).table.find(c=>c.id==='ally-0').key]?.name
 if(name)await option.filter({hasText:name}).click()
 else await option.nth(1).click()
 await expect.poll(()=>saved(s).scenarioState.victims).toBe(before+1)
 expect(saved(s).players[0].assets).toContain('Até o Fim dos Tempos')
 expect(saved(s).table.filter(c=>c.owner===0&&c.id.startsWith('ally-'))).toHaveLength(1)
})

test('Tiros #46 verso · falha aplica dano e horror ao aliado',async({page:p})=>{
 const [s]=seed('shots_in_the_dark',actorPair,g=>{
  archive(g,46,{side:'back'})
  g.scenarioState.gangDamage=2
  g.scenarioState.gangHorror=0
  place(g,g.piles.aliados[0],'ally-46',{zone:'Mão',owner:0})
  return fixedRoll(chapter(g,'shots46BackTest'),false)
 })
 const key=saved(s).table.find(c=>c.id==='ally-46').key
 const victimsBefore=saved(s).scenarioState.victims||0
 await open(p,s);await resolve(p)
 const harm=modal(p).locator('[data-cmd="allocate"][data-v=""]')
 await expect(harm.or(modal(p).locator('[data-cmd="pick"]').filter({hasText:/Aplicar a todos/}))).toBeVisible()
 if(await harm.isVisible())await harm.click()
 await choose(p,/Aplicar a todos/)
 await expect.poll(()=>saved(s).question?.seat??null).not.toBe(0)
 const g=saved(s)
 const ally=g.table.find(c=>c.id==='ally-46')
 if(ally){
  expect(ally).toMatchObject({damage:1,horror:1})
  expect(g.scenarioState.victims||0).toBe(victimsBefore)
 }else{
  expect(g.piles.aliados).toContain(key)
  expect(g.scenarioState.victims).toBe(victimsBefore+1)
 }
})

test('Tsathoggua #58 · perdição move, remove peças 3D e termina no Morro',async({page:p})=>{
 const [s]=seed('silence_of_tsathoggua',actorPair,g=>{
  archive(g,58)
  g.players[0].spot='Estação Ferroviária';g.players[1].spot='Gazeta de Arkham'
  place(g,cardFor(60),'tsath',{zone:'Mapa',spot:'Botica de Curiosidades'})
  g.track.Perdição=0
  return g
 })
 await open(p,s)
 const canvas=p.locator('#world canvas')
 await expect(canvas).toHaveAttribute('data-tiles',/^[1-9]\d*$/)
 const tiles=Number(await canvas.getAttribute('data-tiles'))
 expect(tiles).toBeGreaterThan(1)
 await stat(p,'board','Perdição')
 await expect.poll(()=>saved(s).table.find(c=>c.id==='tsath')?.spot).toBe('Estação Ferroviária')
 await stat(p,'board','Perdição')
 await expect.poll(()=>saved(s).scenarioState.removedTiles).toContain('zona_norte')
 await expect.poll(async()=>Number(await canvas.getAttribute('data-tiles'))).toBeLessThan(tiles)
 await click(p,'open','monsters');await click(p,'piece','tsath')
 await p.selectOption('#place','Morro do Carrasco');await click(p,'move','tsath')
 await expect.poll(()=>saved(s).status).toBe('Derrota')
 await expect(modal(p)).toContainText(/Arkham Devorada|Derrota/)
})

test('Trocar concentração · cancelar e confirmar no limite',async({page:p})=>{
 const [s]=seed('approach_of_azathoth',actorPair,g=>{
  g.players[0].focus=['Força','Determinação']
 })
 await open(p,s)
 const plus=p.locator('.skillPanel [data-v="Conhecimento|1"]')
 await plus.click();await expect(modal(p)).toContainText('Trocar concentração')
 await click(p,'close')
 expect(saved(s).players[0].focus).toEqual(['Força','Determinação'])
 await plus.click();await click(p,'confirmSwapFocus','Força')
 await expect.poll(()=>saved(s).players[0].focus).toEqual(['Determinação','Conhecimento'])
})

async function openGuest(browser,baseURL,entry){
 const context=await browser.newContext({baseURL})
 try{
  const page=await context.newPage()
  await open(page,entry)
  return {context,page}
 }catch(e){await context.close();throw e}
}
test('Trocar dinheiro · recusa fora do espaço e sincroniza entrega válida',async({page:p,browser,baseURL})=>{
 const [s,peer]=seed('approach_of_azathoth',[...actorPair,'jenny-barnes'],g=>{
  g.players[1].spot=g.players[0].spot
  g.players[2].spot='Gazeta de Arkham'
 })
 const guest=await openGuest(browser,baseURL,peer)
 try{
  const before=saved(s).players.map(p=>p.stats.Dinheiro)
  await open(p,s);await click(p,'open','actions')
  await p.selectOption('#recipient','2');await click(p,'trade','Trocar')
  await expect(modal(p)).toContainText('O destinatário está fora do alcance da troca')
  await click(p,'rejectRule')
  expect(saved(s).players.map(p=>p.stats.Dinheiro)).toEqual(before)
  if(!await p.locator('#recipient').isVisible())await click(p,'open','actions')
  await p.selectOption('#recipient','1');await click(p,'trade','Trocar')
  await expect.poll(()=>saved(s).players.map(p=>p.stats.Dinheiro)).toEqual([before[0]-1,before[1]+1,before[2]])
  await expect(guest.page.locator('#feed')).toContainText('Entregou 1 de Dinheiro')
 }finally{await guest.context.close()}
})

test('Amigo de Verdade · transfere dano e horror entre dois jogadores',async({page:p,browser,baseURL})=>{
 const [s,peer]=seed('approach_of_azathoth',['calvin-wright','daniela-reyes'],g=>{
  g.players[1].stats.Vida-=2;g.players[1].stats.Sanidade-=2
 })
 const guest=await openGuest(browser,baseURL,peer)
 try{
  const before=saved(s).players.map(p=>p.stats)
  await open(p,s);await click(p,'open','actions')
  await p.selectOption('#partner','1');await p.fill('#transferD','1');await p.fill('#transferH','1')
  await click(p,'exchange')
  await expect(guest.page.locator('#feed')).toContainText('Amigo de Verdade · troca com Breno')
  expect(saved(s).players.map(p=>[p.stats.Vida,p.stats.Sanidade])).toEqual([
   [before[0].Vida-1,before[0].Sanidade-1],[before[1].Vida+1,before[1].Sanidade+1],
  ])
 }finally{await guest.context.close()}
})

test('Amigo de Verdade · destinatário escolhe o aliado',async({page:p,browser,baseURL})=>{
 const [s,peer]=seed('approach_of_azathoth',['calvin-wright','daniela-reyes'],g=>{
  const ally=place(g,g.piles.aliados[0],'ally-trade',{zone:'Mão',owner:1})
  ally.damage=1
 })
 const guest=await openGuest(browser,baseURL,peer)
 try{
  const before=saved(s).players[0].stats.Vida
  await open(p,s);await click(p,'open','actions')
  await p.selectOption('#partner','a1');await p.fill('#transferD','1')
  await click(p,'exchange')
  await expect(modal(guest.page)).toContainText('Calvin recebe 1 dano')
  await choose(guest.page,/1\/\d+ dano/)
  await expect.poll(()=>saved(s).players[0].stats.Vida).toBe(before-1)
  expect(saved(s).table.find(c=>c.id==='ally-trade').damage).toBe(0)
 }finally{await guest.context.close()}
})

test('Solo · limite de cinco assentos e remoção no lobby',async({page:p})=>{
 await p.goto('/?e2e')
 await click(p,'open','create');await p.fill('#name','Aurora');await p.locator('#connect button').click()
 await expect(p.locator('.multiSeatBar')).toContainText('1/5')
 for(let n=2;n<=5;n++){
  await click(p,'addSeat')
  await expect(p.locator('.multiSeatBar')).toContainText(n+'/5')
 }
 await expect(button(p,'addSeat')).toHaveCount(0)
 await click(p,'removeSeat','4')
 await expect(p.locator('.multiSeatBar')).toContainText('4/5')
 await expect(button(p,'addSeat')).toBeVisible()
})

test('Turno com três jogadores · recusa, cede e recupera a vez',async({page:p,browser,baseURL})=>{
 const [s,b,c]=seed('approach_of_azathoth',[...actorPair,'jenny-barnes'],g=>{g.players[0].used=['Coletar recursos']})
 const guests=[]
 try{
  for(const entry of [b,c])guests.push(await openGuest(browser,baseURL,entry))
  await open(p,s)
  const [second,third]=guests.map(g=>g.page)
  await click(second,'requestTurn')
  await expect(p.locator('.turnReqBox')).toContainText('Breno pediu a vez')
  await click(p,'answerTurnRequest','no')
  await expect(third.locator('#feed')).toContainText('recusou o pedido')
  expect(saved(s).turn).toBe(0)
  await click(third,'requestTurn')
  await expect(p.locator('.turnReqBox')).toContainText('Cris pediu a vez')
  await click(p,'answerTurnRequest','yes')
  await expect(second.locator('#turnBox')).toContainText('Vez de Cris')
  await click(third,'yieldTurn','pick')
  await click(third,'yieldTurn','0')
  for(const page of [p,second,third])await expect(page.locator('#turnBox')).toContainText('Vez de Aurora')
  expect(saved(s).players[0].used).toContain('Coletar recursos')
 }finally{await Promise.all(guests.map(g=>g.context.close()))}
})

test('Mobile · pan e pinça no canvas preservam a posição do peão',async({browser,baseURL})=>{
 const [s]=seed('approach_of_azathoth',actorPair,g=>g)
 const c=await browser.newContext({baseURL,viewport:{width:844,height:390},isMobile:true,hasTouch:true})
 try{
  const p=await c.newPage();await open(p,s,{mobile:true})
  await click(p,'locate')
  const cdp=await c.newCDPSession(p)
  const dispatch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  const board=p.locator('#world canvas')
  const pawn=()=>p.evaluate(()=>window.__arkhamTest.piece('p0'))
  const point=await pawn(),pointAt=(x,y,id)=>({x:Math.round(x),y:Math.round(y),id})
  const spot=saved(s).players[0].spot
  await dispatch('touchStart',[pointAt(point.x,point.y,1)])
  for(let i=1;i<=6;i++)await dispatch('touchMove',[pointAt(point.x+9*i,point.y-3*i,1)])
  await dispatch('touchEnd',[])
  await expect.poll(async()=>Math.abs((await pawn()).x-point.x)).toBeGreaterThan(8)
  const rect=await board.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
  const separation=()=>p.evaluate(()=>{
   const a=window.__arkhamTest.project('Estação Ferroviária'),b=window.__arkhamTest.project('Botica de Curiosidades')
   return Math.hypot(a.x-b.x,a.y-b.y)
  })
  const before=await separation()
  await dispatch('touchStart',[pointAt(x-24,y,1),pointAt(x+24,y,2)])
  for(let i=1;i<=6;i++)await dispatch('touchMove',[pointAt(x-24-i*5,y+i,1),pointAt(x+24+i*5,y-i,2)])
  await dispatch('touchEnd',[])
  await expect.poll(async()=>Math.abs(await separation()-before)).toBeGreaterThan(4)
  expect(saved(s).players[0].spot).toBe(spot)
  expect(saved(s).players[0].used).toEqual([])
  await expect(p.locator('#modal')).not.toBeVisible()
 }finally{await c.close()}
})

test('Mobile · duas fichas do Mito atualizam prévia após retorno',async({browser,baseURL})=>{
 const [s]=seed('approach_of_azathoth',actorPair,g=>{g.tokens=[];myth(g,[0,4])})
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 try{
  const p=await c.newPage();await open(p,s,{mobile:true});await drawMyth(p)
  const preview=p.locator('#modal canvas.effectPreview[data-spot]')
  await expect(preview).toHaveCount(1)
  const first=await preview.getAttribute('data-spot')
  await expect.poll(()=>saved(s).lastMyth).toBe(4)
  await p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true})
   document.dispatchEvent(new Event('visibilitychange'))
   delete document.hidden
   document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(preview).toHaveAttribute('data-spot',first)
  await expect.poll(()=>preview.evaluate(canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(x=>x>0))).toBe(true)
  await click(p,'myth')
  await expect.poll(()=>saved(s).lastMyth).toBe(0)
  await expect(preview).toHaveCount(1)
  await expect(preview).not.toHaveAttribute('data-spot',first)
 }finally{await c.close()}
})

test('Mobile · fecha e retoma a mesma carta de encontro',async({browser,baseURL})=>{
 const [s]=seed('bound_to_serve',actorPair,g=>{
  const spot='A Casa da Bruxa'
  g.phase=2;g.players[0].spot=spot
  const card=place(g,'tts-94100','encontro-retomado',{zone:'Mão',owner:0})
  card.encounter=spot
 })
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 try{
  const p=await c.newPage();await open(p,s,{mobile:true})
  await click(p,'encounter');await begin(p)
  await expect(modal(p)).toHaveAttribute('data-story','encontro-retomado')
  await expect(modal(p).locator('[data-card="encontro-retomado"]')).toBeVisible()
  await click(p,'close')
  await expect(modal(p)).not.toBeVisible()
  const before=saved(s).table.filter(c=>c.owner===0&&c.encounter).map(c=>c.id)
  await p.getByRole('button',{name:'Retomar encontro',exact:true}).click()
  await expect(modal(p)).toHaveAttribute('data-story','encontro-retomado')
  await expect(modal(p).locator('[data-card="encontro-retomado"]')).toBeVisible()
  expect(saved(s).table.filter(c=>c.owner===0&&c.encounter).map(c=>c.id)).toEqual(before)
 }finally{await c.close()}
})

test.describe('Continuação crítica',()=>{
 async function addDoom(p,spot){
  if(!await p.locator('#modal [data-cmd="token"]').isVisible())await click(p,'open','tokens')
  await p.selectOption('#place',spot)
  await p.selectOption('#type','Perdição')
  await click(p,'token')
 }
 const handCard=async(p,id)=>{
  await click(p,'tab','Minha mão')
  await click(p,'card',id)
 }
 const discard=async(p,id)=>{
  await handCard(p,id)
  await click(p,'use','discard')
 }
 const reconnectable=async p=>{
  const connections=[]
  await p.routeWebSocket(url=>url.pathname==='/mesa',socket=>{
   socket.connectToServer()
   connections.push(socket)
  })
  return async()=>{
   const before=connections.length
   expect(before).toBeGreaterThan(0)
   await connections.at(-1).close({code:4001,reason:'Interrupção de teste'})
   await expect.poll(()=>connections.length).toBeGreaterThan(before)
  }
 }

 test('vizinhança expandida · Casa Alta cria anomalia em Kingsport Central e a limpa ao zerar',async({page:p})=>{
  const spot='Insólita Casa Alta'
  const [s]=seed('the_pale_lantern',actorPair,g=>{g.tokens=[];g.players[0].spot=spot})
  await open(p,s)
  for(let i=1;i<=3;i++){
   await addDoom(p,spot)
   await expect.poll(()=>saved(s).tokens.filter(t=>t.type==='Perdição'&&t.spot===spot).length).toBe(i)
  }
  expect(saved(s).tokens.filter(t=>t.type==='Anomalia').map(t=>t.spot)).toEqual(['central'])
  for(const token of saved(s).tokens.filter(t=>t.type==='Perdição')){
   if(!await button(p,'piece',token.id).isVisible())await click(p,'open','tokens')
   await click(p,'piece',token.id);await click(p,'remove',token.id)
   await expect.poll(()=>saved(s).tokens.some(t=>t.id===token.id)).toBe(false)
  }
  expect(saved(s).tokens).toEqual([])
 })

 test('vizinhança expandida · Recife soma a sexta perdição da Costa',async({page:p})=>{
  const [s]=seed('tyrants_of_ruin',actorPair,g=>{
   g.tokens=[]
   for(let i=0;i<5;i++)doomAt(g,i<3?'Hospedaria Gilman':'Ponta do Falcão','pre-'+i)
  })
  const initial=saved(s).track.Perdição
  await open(p,s);await addDoom(p,'Recife do Diabo')
  await choose(p,/^Hospedaria Gilman$/)
  await expect.poll(()=>saved(s).tokens.some(t=>t.type==='Terror'&&t.spot==='shore')).toBe(true)
  const g=saved(s)
  expect(g.track.Perdição).toBe(initial+1)
  expect(g.terrorAttached.shore).toHaveLength(1)
  expect(g.tokens.some(t=>t.type==='Perdição'&&t.spot==='Recife do Diabo')).toBe(true)
  expect(g.tokens.some(t=>t.type==='Perdição'&&t.spot==='Hospedaria Gilman')).toBe(false)
 })

 test('vizinhança expandida · surto no bairro da Costa no ramo de Innsmouth',async({page:p})=>{
  const spot='Hospedaria Gilman'
  const [s]=seed('dreams_of_rlyeh',actorPair,g=>{
   g.track.Perdição=4
   g=chapter(g,'rlyeh107Flip',{branch:117})
   g.tokens=[]
   for(let i=0;i<3;i++)doomAt(g,spot,'shore-'+i)
   return g
  })
  const before=saved(s).track.Perdição
  await open(p,s);await addDoom(p,spot)
  await expect.poll(()=>saved(s).track.Perdição).toBe(before+1)
  const places=saved(s).tokens.filter(t=>t.type==='Perdição').map(t=>t.spot)
  expect(places.filter(x=>x===spot)).toHaveLength(1)
  expect(places).toContain('Ponta do Falcão')
 })

 test('vizinhança expandida · encontro extra da Casa Alta usa anomalia e limpa perdição em Kingsport Central',async({page:p})=>{
  const spot='Insólita Casa Alta',central='Colégio Hall',outside='Farol da Ponta Norte'
  const [s]=seed('the_pale_lantern',actorPair,g=>{
   g.players[0].spot=spot
   g.players[0].assets.push('Persiga o Furo')
   g.players[0].focus=['Determinação']
   g.tokens=[{id:'parent-anomaly',type:'Anomalia',spot:'central',angle:0}]
   doomAt(g,central,'parent-doom');doomAt(g,outside,'outside-doom')
   const key=g.piles.anomalias.find(k=>k.endsWith('971200'))
   expect(key).toBeTruthy()
   g.piles.anomalias=[key,...g.piles.anomalias.filter(k=>k!==key)]
  })
  await open(p,s)
  await click(p,'open','resources')
  await modal(p).locator('[data-cmd="opportunity"][data-v^="712600:"]').click()
  await expect.poll(()=>saved(s).story?.spot).toBe(spot)
  const encounter=saved(s).table.find(c=>c.id===saved(s).story.id)
  expect(encounter).toMatchObject({extraEncounter:true,encounterDoom:0})
  expect(encounter.key).toContain('971200')
  const chooseWard=modal(p).locator('[data-cmd="storyChoice"][data-v="'+central+'"]')
  const allocation=modal(p).locator('[data-cmd="allocate"][data-v=""]')
  await expect(chooseWard.or(allocation)).toBeVisible()
  if(await allocation.isVisible())await allocation.click()
  await expect(chooseWard).toBeVisible()
  await expect(modal(p).locator('[data-cmd="storyChoice"][data-v="'+outside+'"]')).toHaveCount(0)
  await chooseWard.click()
  await expect.poll(()=>saved(s).story??null).toBeNull()
  expect(saved(s).tokens.map(t=>t.id)).toEqual(['outside-doom'])
 })

 for(const inDistrict of [true,false])test('vizinhança expandida · condicional de monstro '+(inDistrict?'em Kingsport Central':'fora de Kingsport Central'),async({page:p})=>{
  const spot='Insólita Casa Alta'
  const [s]=seed('the_pale_lantern',actorPair,g=>{
   g.phase=2;g.players[0].spot=spot;g.players[0].encounter=true;g.track.Pistas=0
   // Fixture do operador. A partida não atribui este programa à carta do acervo.
   const card=place(g,g.piles.high_house[0],'operator-card',{zone:'Mão',owner:0})
   card.encounter=spot
   g.table=g.table.filter(c=>c.zone!=='Mapa')
   place(g,g.piles.monstros[0],'operator-monster',{zone:'Mapa',spot:inDistrict?'Colégio Hall':'Farol da Ponta Norte'})
   g.story={id:card.id,i:0,spot,common:true,notes:[],got:false,passedTest:false,steps:[
    {op:'newsPick',title:'Conferir vizinhança',routes:[['check','Conferir monstro',[{op:'if',when:'se_monstros_vizinhanca',then:[{op:'boardClue'}]}]]]},
   ]}
  })
  await open(p,s)
  if(!await modal(p).isVisible())await click(p,'encounter')
  await click(p,'storyChoice','check')
  await expect.poll(()=>saved(s).story??null).toBeNull()
  expect(saved(s).track.Pistas).toBe(Number(inDistrict))
 })

 for(const [number,skill,side] of [[78,'Observação','back'],[79,'Determinação','front'],[79,'Observação','back'],[81,'Conhecimento','back']])test('Códice · Acerto #'+number+' '+side,async({page:p})=>{
  const [s]=seed('the_pale_lantern',actorPair,g=>{
   archive(g,number,{side})
   g.tokens=[];myth(g,[5])
   g=command(g,'myth')
   if(g.question?.options.some(([,title])=>title.includes('Carta '+number))){
    const [value]=g.question.options.find(([,title])=>title.includes('Carta '+number))
    g=command(g,'answer',{nonce:g.question.nonce,value},g.question.seat)
   }
   expect(g.test?.name).toBe('Carta '+number+' · Acerto')
   expect(g.roll.skill).toBe(skill)
   if(number===79&&side==='front')expect(g.roll.mod).toBe(-1)
   return fixedRoll(g,false)
  })
  const initial=saved(s).players[0]
  await open(p,s);await resolve(p)
  await expect.poll(()=>saved(s).tokens.some(t=>t.type==='Perdição'&&t.spot===initial.spot)).toBe(true)
  expect(saved(s).players[0].stats.Dinheiro).toBe(initial.stats.Dinheiro+Number(number===79&&side==='front'))
 })

 for(const {number,match} of Object.values(DEAD_PHYLACTERY_CARDS))test('Códice · descarte do filactério #'+number,async({page:p,browser,baseURL})=>{
  const [s,other]=seed('dead_cry_out',actorPair,g=>{
   archive(g,142);g.track.Pistas=2
   place(g,cardFor(number),'phylactery',{zone:'Mão',owner:0}).encounter=match
  })
  const guest=await openGuest(browser,baseURL,other)
  try{
   await open(p,s);await discard(p,'phylactery')
   await choose(p,/Gastar 1 pista do cenário/)
   await choose(guest.page,/Gastar 1 pista do cenário/)
   await expect.poll(()=>saved(s).question??null).toBeNull()
   expect(saved(s).piles.arquivo).toContain(cardFor(number))
   expect(saved(s).scenarioMarkers).toBe(1)
   expect(saved(s).track.Pistas).toBe(0)
   expect(saved(s).table.find(c=>c.key===cardFor(144))?.zone).toBe('Códice')
  }finally{await guest.context.close()}
 })

 test('Códice · Antigos #161–165 e sussurro #159',async({page:p})=>{
  const [s]=seed('key_and_the_gate',actorPair,g=>{
   g.players[0].spot='A Inominável'
   g.track.Pistas=2
   g=chapter(g,'key151Find')
   archive(g,157)
   const whisper=archive(g,159,{side:'back'})
   whisper.whisperOwner=0
   for(const {number,nb} of Object.values(KEY_ELDER_CARDS)){
    place(g,cardFor(number),'ancient-'+number,{zone:'Mão',owner:0}).encounter=nb
   }
   return g
  })
  await open(p,s)
  const numbers=[161,162,163,164,165]
  for(const [i,number] of numbers.entries()){
   await discard(p,'ancient-'+number)
   await expect.poll(()=>saved(s).scenarioMarkers).toBe(i+1)
   expect(saved(s).piles.arquivo).toContain(cardFor(number))
  }
  await click(p,'open','actions');await click(p,'action','Coletar recursos')
  await expect(modal(p)).toContainText('Carta 159')
  await choose(p,/Colocar 1 perdição na carta/)
  await expect.poll(()=>saved(s).table.find(c=>c.key===cardFor(159))?.whisperDoom).toBe(1)
 })

 test('reconexão no encontro · preserva a mesma carta e permite concluir',async({page:p})=>{
  const [s]=seed('bound_to_serve',actorPair,g=>{
   const spot='A Casa da Bruxa';g.phase=2;g.players[0].spot=spot
   place(g,'tts-94100','reconnect-encounter',{zone:'Mão',owner:0}).encounter=spot
  })
  const reconnect=await reconnectable(p)
  await open(p,s);await click(p,'encounter');await begin(p)
  await expect(modal(p)).toHaveAttribute('data-story','reconnect-encounter')
  await modal(p).locator('[data-cmd=storyChoice]').first().click()
  await expect.poll(()=>saved(s).story?.steps?.length??0).toBeGreaterThan(0)
  const op=saved(s).story.steps[0].op
  await reconnect()
  if(!await modal(p).isVisible())await p.getByRole('button',{name:'Retomar encontro',exact:true}).click()
  await expect(modal(p)).toHaveAttribute('data-story','reconnect-encounter')
  expect(saved(s).story).toMatchObject({id:'reconnect-encounter',i:0})
  expect(saved(s).story.steps[0].op).toBe(op)
  await modal(p).locator('.encounterOptions summary').click()
  await click(p,'storyManual')
  await expect.poll(()=>saved(s).story??null).toBeNull()
 })

 test('reconexão no teste de dados · preserva o resultado e não repete a ação',async({page:p})=>{
  const [s]=seed('approach_of_azathoth',actorPair,g=>{
   g.tokens=[];doomAt(g,g.players[0].spot,'reconnect-doom')
   return fixedRoll(command(g,'guided',{name:'Defender'}),true)
  })
  const reconnect=await reconnectable(p)
  await open(p,s)
  const before=saved(s)
  await resolveVisible(p)
  await reconnect()
  await resolveVisible(p)
  expect(saved(s).roll.dice).toEqual(before.roll.dice)
  expect(saved(s).players[0].used).toEqual(before.players[0].used)
  await resolve(p)
  await expect.poll(()=>saved(s).test??null).toBeNull()
  expect(saved(s).tokens.some(t=>t.id==='reconnect-doom')).toBe(false)
 })
 async function resolveVisible(p){
  if(!await modal(p).locator('[data-cmd="resolve"]').count()&&!await modal(p).isVisible())await click(p,'open','actions')
  await expect(modal(p).locator('[data-cmd="resolve"]').first()).toBeVisible()
 }

 test('reconexão no Códice · mantém escolha privada e aplica só uma vez',async({page:p,browser,baseURL})=>{
  const [s,other]=seed('bound_to_serve',actorPair,g=>{
   archive(g,123);g.players[0].spot='A Casa da Bruxa';g.players[0].assets=['Sangue de Bruxa','Mente Analítica']
   g.track.Pistas=3;g.tokens.push({id:'reconnect-deal',type:'Vermelho',boundDeal:true,spot:g.players[0].spot,angle:0})
  })
  const reconnect=await reconnectable(p)
  const guest=await openGuest(browser,baseURL,other)
  try{
   await open(p,s);await click(p,'open','codex');await click(p,'chapter','bound123Deal:Vermelho')
   await expect(modal(p)).toContainText('Talento · Sangue de Bruxa')
   const nonce=saved(s).question.nonce
   await reconnect()
   await expect(modal(p)).toContainText('Talento · Sangue de Bruxa')
   expect(saved(s).question.nonce).toBe(nonce)
   await expect(guest.page.getByText('Talento · Sangue de Bruxa',{exact:true})).toHaveCount(0)
   await choose(p,/Talento · Sangue de Bruxa/)
   await expect.poll(()=>saved(s).scenarioMarkers).toBe(1)
   expect(saved(s).track.Pistas).toBe(2)
   expect(saved(s).players[0].assets).toEqual(['Mente Analítica'])
  }finally{await guest.context.close()}
 })

 test('reconexão e desfazer · reverte deslocamento do monstro engajado e ajuste anterior',async({page:p})=>{
  const origin='Estação Ferroviária',target='Botica de Curiosidades'
  const [s]=seed('approach_of_azathoth',actorPair,g=>{
   g.players[0].spot=origin
   g.table=g.table.filter(c=>c.zone!=='Mapa')
   place(g,g.piles.monstros[0],'engaged-undo',{zone:'Mapa',spot:origin}).engaged=0
  })
  const reconnect=await reconnectable(p)
  await open(p,s)
  const initial=saved(s).players[0].stats.Dinheiro
  await stat(p,0,'Dinheiro')
  await expect.poll(()=>saved(s).players[0].stats.Dinheiro).toBe(initial+1)
  await click(p,'view','top')
  await p.waitForFunction(()=>window.__arkhamTest.settled())
  const coords=await p.evaluate(spot=>[window.__arkhamTest.piece('p0'),window.__arkhamTest.project(spot)],target)
  await p.keyboard.down('Alt')
  await p.mouse.move(coords[0].x,coords[0].y);await p.mouse.down()
  await p.mouse.move(coords[1].x,coords[1].y,{steps:8});await p.mouse.up()
  await p.keyboard.up('Alt')
  await click(p,'acceptRule')
  await expect.poll(()=>saved(s).players[0].spot).toBe(target)
  expect(saved(s).table.find(c=>c.id==='engaged-undo')).toMatchObject({spot:target,engaged:0})
  await reconnect()
  const undo=p.locator('#top .undoTop')
  await expect(undo).toBeEnabled()
  await undo.click()
  await expect.poll(()=>saved(s).players[0].spot).toBe(origin)
  expect(saved(s).table.find(c=>c.id==='engaged-undo')).toMatchObject({spot:origin,engaged:0})
  await expect(undo).toBeEnabled()
  await undo.click()
  await expect.poll(()=>saved(s).players[0].stats.Dinheiro).toBe(initial)
  await expect(p.locator('#notice')).not.toContainText(/trapaça|descompasso/i)
 })
})
