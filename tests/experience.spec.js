import {press,begin,finish} from './menus.js'
import {test,expect} from 'playwright/test'
import {existsSync,readFileSync} from 'node:fs'
import {store} from '../server/store.js'
import {apply,view} from '../server/engine.js'
const button=(p,cmd,value)=>p.locator('[data-cmd="'+cmd+'"]'+(value?'[data-v="'+value+'"]':'')).first()
const click=(...args)=>press(button(...args))
async function create(p,hero){
 await p.goto('/?e2e')
 await click(p,'open','create');await p.fill('#name','Aurora');await p.locator('#connect button.primary').click()
 await expect(p.locator('.lobby')).toBeVisible()
 await click(p,'choose',hero)
 await expect(button(p,'choose',hero)).toHaveClass(/active/)
}
const shot=(p,name)=>p.screenshot({path:'artifacts/'+name+'.jpg',quality:90})
// Só a preparação é semeada. Cada interação subsequente usa a sala via WebSocket.
function seededRoom(setup,count=1,expanded=false){
 const db=store(process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite')
 try{
  const {room,seat,token}=db.enter({a:'create',name:'Aurora'})
  const code=room.game.code,sessions=[{code,seat,token}]
  for(let i=1;i<count;i++){
   const {seat,token}=db.enter({a:'join',code,name:'Convidado '+i})
   sessions.push({code,seat,token})
  }
  db.save(room,setup(apply(room.game,0,{a:'start',expanded})))
  return sessions
 }finally{db.close()}
}
async function resume(p,session){
 await p.goto('/')
 await p.evaluate(s=>localStorage.rooms=JSON.stringify({[s.code]:s}),session)
 await p.goto('/?e2e#'+session.code)
 await expect(p.locator('#side')).toBeVisible()
}
async function startEvent(p,tts,spot,count=1,origin){
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const [owner,...others]=seededRoom(g=>{
  const key=decks.eventos.find(k=>cards[k].tts===tts),nb=cards[key].nb
  if(origin)g=apply(g,0,{a:'hero',hero:'peter-chamine',choice:1})
  g.phase=2;g.players[0].spot=origin||spot;g.players[0].stats.Dinheiro=9
  g.tokens=[{type:'Pista',spot:nb,id:'pista'}]
  for(const piles of [g.piles,g.discards])for(const name in piles)piles[name]=piles[name].filter(k=>k!==key)
  g.piles[nb].unshift(key)
  const slot=g.table.find(c=>c.zone==='Vitrine')
  const index=g.piles.itens.indexOf(decks.itens[0])
  if(index>=0)[slot.key,g.piles.itens[index]]=[g.piles.itens[index],slot.key]
  return g
 },count)
 await resume(p,owner)
 await click(p,'encounter')
 if(origin){
  await expect(p.locator('#mapPrompt')).toContainText('Andarilho')
  await shot(p,'andarilho');await p.locator('.mapLabels').getByRole('button',{name:spot,exact:true}).click()
 }
 await begin(p)
 return others
}
async function errors(p,list){
 p.on('pageerror',e=>list.push(e.message))
 p.on('console',m=>{if(m.type()==='error')list.push(m.text())})
}
for(const [hero,source,idle] of [['patrice-hathaway','patrice-hathaway','Playing'],['dexter-drake-re','dexter-drake','idle'],['nathaniel-cho','nathaniel-cho','Nathaniel_Idle']]){
 test('Miniatura integrada '+hero,async({page:p})=>{
  test.skip(!existsSync('private/art/'+source+'-anim.glb'),'Acervo local ausente')
  const log=[];await errors(p,log)
  await create(p,hero)
  const suffix=existsSync('private/art/'+source+'-r2-anim.glb')?'-r2-anim.glb':'-anim.glb'
  const loaded=p.waitForResponse(r=>new URL(r.url()).pathname==='/art/'+source+suffix&&r.ok())
  await click(p,'start')
  await loaded
  const canvas=p.locator('#world>canvas')
  await expect(canvas).toHaveAttribute('data-model',hero)
  if(hero==='dexter-drake-re'&&await p.getByRole('heading',{name:/Molly Maxwell/}).isVisible())
   await p.getByRole('button',{name:'Passar',exact:true}).click()
  await click(p,'inspect')
  await expect(p.locator('#motionClip')).toHaveValue(idle)
  await p.waitForFunction(()=>Number(document.querySelector('#world canvas').dataset.clipTime)>.1)
  await shot(p,'mesa-'+hero)
  expect(log).toEqual([])
 })
}
test('Miniaturas R2 · caixa da Daniela e modo econômico',async({page:p},info)=>{
 test.skip(!existsSync('private/art/daniela-reyes-r2-anim.glb'),'Acervo R2 ausente')
 const log=[];await errors(p,log)
 await create(p,'daniela-reyes')
 const faithful=p.waitForResponse(r=>r.url().endsWith('/daniela-reyes-r2-anim.glb')&&r.ok())
 await click(p,'start');await faithful
 await inspectRevised(p,'daniela-reyes')
 await expect.poll(()=>propVisible(p,'Box Wood')).toBe(false)
 await p.selectOption('#motionClip','Sitting')
 await expect.poll(()=>propVisible(p,'Box Wood')).toBe(true)
 await p.screenshot({path:info.outputPath('daniela-sitting.jpg')})
 await p.selectOption('#motionClip','Idle')
 await expect.poll(()=>propVisible(p,'Box Wood')).toBe(false)
 await click(p,'open','admin');await click(p,'open','config')
 const eco=p.waitForResponse(r=>r.url().endsWith('/daniela-reyes-r2-eco-anim.glb')&&r.ok())
 await p.selectOption('#figures','eco');await eco
 await click(p,'close')
 await inspectRevised(p,'daniela-reyes')
 await expect.poll(()=>propVisible(p,'Box Wood')).toBe(false)
 expect(log).toEqual([])
})
async function inspectRevised(p,hero){
 await p.waitForFunction(id=>window.__arkhamTest.figure('p0')?.hero===id,hero)
 await click(p,'inspect')
 await expect(p.locator('#motionClip')).toBeVisible()
}
async function propVisible(p,name){
 const nodes=await p.evaluate(n=>window.__arkhamTest.figure('p0',n),name)
 return nodes?.length?nodes.some(n=>n.visible):null
}
for(const hero of ['minh-thi-phan-re','peter-chamine','winifred-habbamock']){
 test('Miniaturas R2 · '+hero,async({page:p},info)=>{
  const source=hero==='minh-thi-phan-re'?'minh-thi-phan':hero
  test.skip(!existsSync('private/art/'+source+'-r2-anim.glb'),'Acervo R2 ausente')
  const log=[];await errors(p,log)
  await create(p,hero)
  const loaded=p.waitForResponse(r=>r.url().endsWith('/'+source+'-r2-anim.glb')&&r.ok())
  await click(p,'start');await loaded
  if(await p.locator('#modal').isVisible())await click(p,'close')
  await inspectRevised(p,hero)
  if(hero==='minh-thi-phan-re'){
   await expect.poll(()=>propVisible(p,'Poems')).toBe(true)
   await p.selectOption('#motionClip','death')
   await expect.poll(()=>propVisible(p,'Poems')).toBe(false)
   await p.selectOption('#motionClip','idle')
   await expect.poll(()=>propVisible(p,'Poems')).toBe(true)
  }else if(hero==='peter-chamine'){
   await expect.poll(()=>propVisible(p,'RaiderDog_Mesh')).toBe(true)
   await expect.poll(()=>propVisible(p,'guitar')).toBe(false)
   await p.selectOption('#motionClip','idle2')
   await expect.poll(()=>propVisible(p,'guitar')).toBe(true)
   await p.selectOption('#motionClip','death')
   await expect.poll(()=>propVisible(p,'RaiderDog_Mesh')).toBe(false)
   await expect.poll(()=>propVisible(p,'guitar')).toBe(false)
  }else{
   await p.waitForFunction(()=>window.__arkhamTest.figure('p0','').some(node=>node.morph?.Piscar>.5),null,{timeout:10000})
   const nodes=await p.evaluate(()=>window.__arkhamTest.figure('p0',''))
   expect(nodes.some(node=>node.morph&&'Expressao' in node.morph)).toBe(true)
  }
  await p.screenshot({path:info.outputPath(hero+'.jpg')})
  expect(log).toEqual([])
 })
}
test('Agnes em GLB, modo econômico e standee, dados e relógio',async({page:p})=>{
 const log=[];await errors(p,log)
 await p.setViewportSize({width:1440,height:900})
 await create(p,'agnes-baker')
 await click(p,'start')
 const canvas=p.locator('#world>canvas')
 await expect(canvas).toHaveAttribute('data-tiles','12')
 if(existsSync('private/art/agnes-baker.glb')){
  await expect(canvas).toHaveAttribute('data-model','agnes-baker')
  const animated=existsSync('private/art/agnes-baker-anim.glb')
  await expect(canvas).toHaveAttribute('data-clip',animated?'idle':'Respiracao_local')
  await click(p,'inspect')
  await p.waitForFunction(()=>document.querySelector('canvas').dataset.loaded>=15)
  await shot(p,'agnes-glb')
  if(animated){
   for(const clip of ['trigger','insanity','delayed','death','idle']){
    await p.selectOption('#motionClip',clip)
    await expect(canvas).toHaveAttribute('data-clip',clip)
    await p.waitForFunction(n=>Number(document.querySelector('#world canvas').dataset.clipTime)>n,clip==='delayed'?.02:clip==='death'?2.9:1)
    await shot(p,'agnes-'+clip)
   }
  }
  const box=await canvas.boundingBox()
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2)
  await expect(p.locator('#modal')).toBeVisible()
  await click(p,'close')
 }
 await click(p,'open','admin');await click(p,'open','config')
 await p.selectOption('#figures','off');await p.selectOption('#motion','reduced')
 await click(p,'quality','low')
 await expect(canvas).not.toHaveAttribute('data-model','agnes-baker')
 await click(p,'close')
 await click(p,'view','iso')
 await click(p,'fold','side');await expect(p.locator('#side')).toBeHidden()
 await click(p,'fold','side');await p.locator('#profile summary').click()
 await shot(p,'mesa-agnes')
 await p.keyboard.press('r');await click(p,'roll')
 await expect(p.locator('.pool')).toBeVisible()
 await click(p,'throw');await expect(p.locator('.die').first()).toBeVisible()
 await click(p,'reroll','0')
 await click(p,'close')
 await click(p,'open','timeline');await expect(p.locator('#modal [data-clock]')).not.toHaveText('00:00:00')
 await expect(p.locator('#modal')).toContainText('não apaga o que os jogadores viram')
 await shot(p,'historico')
 await p.setViewportSize({width:390,height:844})
 await click(p,'close')
 await expect(p.locator('#world')).toBeVisible()
 await shot(p,'mesa-compacta')
 expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
 expect(log).toEqual([])
})
test('Dois contextos · confirmação e desfazer sincronizado',async({browser,baseURL})=>{
 const log=[]
 const contexts=await Promise.all([1280,1080].map(width=>browser.newContext({baseURL,viewport:{width,height:780}})))
 try{
  const [a,b]=await Promise.all(contexts.map(c=>c.newPage()))
  for(const p of [a,b])await errors(p,log)
  await create(a,'diana-stanley');await click(a,'choice','1')
  await b.goto(a.url());await b.fill('#name','Bento');await b.locator('#connect button').click()
  await expect(a.locator('.lobby')).toContainText('Bento')
  await click(a,'start');await expect(b.locator('#side')).toBeVisible()
  await a.keyboard.press('e')
  await a.locator('.resource').filter({hasText:'Amuleto Roubado'}).locator('[data-cmd=activate]').click()
  await expect(a.locator('#modal')).toContainText('Práticas Proibidas')
  await expect(b.locator('#last')).toContainText('Aguardando')
  await click(a,'pick','1')
  await expect(a.locator('#turnBox')).toContainText('3 de 3')
  await click(a,'close')
  await a.keyboard.press('r');await click(a,'roll');await shot(a,'preparar')
  await click(a,'throw')
  await expect(b.locator('#last')).toContainText('Força')
  await expect(a.locator('#last button').first()).toHaveText(await b.locator('#last button').first().textContent())
  await expect(a.locator('.cube').first()).toBeVisible()
  await shot(a,'dados')
  await click(a,'close');await click(a,'open','timeline')
  a.once('dialog',d=>d.accept());await click(a,'undo')
  await expect(b.locator('#last')).not.toContainText('Força')
  await expect(b.locator('#feed')).toContainText('Desfez')
  await b.reload();await expect(b.locator('#feed')).toContainText('Desfez')
  expect(log).toEqual([])
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})
test('Botica · retomar compra pela metade e receber a pista uma vez',async({page:p})=>{
 const log=[];await errors(p,log)
 await startEvent(p,1915,'Botica de Curiosidades')
 await expect(p.locator('#modal')).toContainText('metade')
 await p.reload()
 await expect(p.locator('#modal .storyReader img').first()).toHaveAttribute('src',/^data:/)
 const lupa=p.locator('.storyReader label').filter({hasText:'Lupa'}).locator('input[name=acquire]')
 await lupa.check()
 await shot(p,'evento-botica')
 await click(p,'storyShop')
 await expect(p.locator('#modal .encounterChanges')).toContainText(/Lupa/)
 await finish(p)
 await expect(p.locator('#feed')).toContainText('pista recebida')
 await expect(p.locator('#modal')).not.toBeVisible()
 await expect(p.locator('#unstable')).toContainText('Zona Norte')
 await click(p,'open','timeline')
 await expect(p.locator('#modal')).toContainText('Lupa · −$1 · 1 pista')
 await click(p,'close')
 await p.keyboard.press('e')
 await expect(p.locator('.resource').filter({hasText:'Lupa'})).toHaveCount(1)
 expect(log).toEqual([])
})
test('Estação · preparar os dados e concluir o evento após recarregar o teste',async({page:p})=>{
 const log=[];await errors(p,log)
 await startEvent(p,1914,'Estação Ferroviária')
 await click(p,'storyChoice','test')
 await expect(p.locator('#modal')).toContainText('Influência')
 await click(p,'throw')
 await expect(p.locator('#modal #cost')).toBeVisible()
 const result=await p.locator('#last button').first().textContent()
 await p.reload()
 await expect(p.locator('#modal #cost')).toBeVisible()
 await expect(p.locator('#last button').first()).toHaveText(result)
 await click(p,'resolve')
 await finish(p)
 await expect(p.locator('#feed')).toContainText(/pista recebida|evento reinserido/)
 await expect(p.locator('#modal')).not.toBeVisible()
 expect(log).toEqual([])
})

test('Seis assentos · sigilo, seleção durante o chat e descarte sincronizado',async({browser,baseURL})=>{
 test.setTimeout(140000)
 const log=[],contexts=[]
 try{
  const pages=[]
  for(let i=0;i<6;i++){
   const context=await browser.newContext({baseURL,viewport:{width:1280,height:800}})
   contexts.push(context)
   await context.addInitScript(()=>{localStorage.quality='low';localStorage.motion='off';localStorage.figures='off'})
   const p=await context.newPage();await errors(p,log);pages.push(p)
  }
  const [a,...guests]=pages
  const sessions=await startEvent(a,1915,'Botica de Curiosidades',6)
  const lupa=a.locator('.storyReader label').filter({hasText:'Lupa'}).locator('input[name=acquire]')
  await lupa.check()
  const id=await a.locator('.storyReader img').getAttribute('data-card')
  await Promise.all(guests.map((p,j)=>resume(p,sessions[j])))
  for(const p of pages)await expect(p.locator('#top .avatar .live')).toHaveCount(6)
  for(const p of guests){
   await expect(p.locator('#tray')).toContainText('Aguardando resolução')
   await expect(p.locator('[data-card="'+id+'"]')).toHaveCount(0)
  }
  const [b]=guests
  await click(b,'feed','chat');await b.fill('#message','Prontos para a compra');await b.press('#message','Enter')
  await expect(b.locator('#feed')).toContainText('Prontos para a compra')
  await click(b,'feed','log');await b.reload()
  await expect(b.locator('#tray')).toContainText('Aguardando resolução')
  await expect(lupa).toBeChecked()
  await click(a,'storyShop')
  for(const p of pages){
   await expect(p.locator('#feed')).toContainText('pista recebida')
   await expect(p.locator('#unstable')).toContainText('Zona Norte')
   await expect(p.locator('#unstable img')).toHaveAttribute('src',/^data:/)
  }
  const discard=await a.locator('#unstable img').getAttribute('data-card')
  for(const p of guests)await expect(p.locator('#unstable img')).toHaveAttribute('data-card',discard)
  await click(b,'open','timeline')
  await expect(b.locator('#modal .seat')).toHaveCount(6)
  await expect(b.locator('#modal')).not.toContainText('Lupa · −$1')
  await expect(b.locator('#modal .seat').last()).toBeInViewport({ratio:1})
  await shot(b,'seis-assentos')
  expect(log).toEqual([])
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})
test('Seis miniaturas · troca RAF30, ociosidade e eventos sincronizados',async({browser,baseURL},testInfo)=>{
 test.setTimeout(160000)
 const heroes=['agnes-baker','daniela-reyes','jenny-barnes','zoey-samaras','patrice-hathaway','agatha-crane']
 test.skip(!heroes.every(id=>existsSync('private/art/'+id+'-anim.glb')),'Acervo local ausente')
 const contexts=[],pages=[],log=[]
 const figure=(p,seat)=>p.evaluate(i=>window.__arkhamTest.figure('p'+i),seat)
 const waitClip=(p,seat,clip)=>p.waitForFunction(([i,c])=>{
  const m=window.__arkhamTest.figure('p'+i)
  return m?.clip===c&&m.time>.04
 },[seat,clip])
 const stat=(p,seat,key,delta)=>press(p.locator('#side [data-cmd="stat"][data-v="'+[seat,key,delta].join('|')+'"]'))
 try{
  for(const hero of heroes){
   const c=await browser.newContext({baseURL,viewport:{width:1180,height:760},reducedMotion:'no-preference'})
   contexts.push(c)
   const p=await c.newPage();await errors(p,log);pages.push(p)
  }
  const [host,daniela,jenny]=pages
  await create(host,heroes[0])
  const code=new URL(host.url()).hash.slice(1)
  for(const [i,p] of pages.entries()){
   if(!i)continue
   await p.goto('/?e2e')
   await click(p,'open','join')
   await p.fill('#name','Jogador '+(i+1));await p.fill('#code',code)
   await p.locator('#connect button').click()
   await expect(p.locator('.lobby')).toBeVisible()
   await click(p,'choose',heroes[i])
   await expect(button(p,'choose',heroes[i])).toHaveClass(/active/)
  }
  await click(host,'start')
  await Promise.all(pages.map(async p=>{
   await expect(p.locator('#top .avatar .live')).toHaveCount(6)
   await p.waitForFunction(ids=>ids.every((id,i)=>window.__arkhamTest?.figure('p'+i)?.hero===id),heroes)
  }))
  const scheduler=p=>p.evaluate(()=>window.__arkhamTest.renderStats().scheduler)
  const settings=async(key,value)=>{
   await click(host,'open','admin');await click(host,'open','config')
   await host.selectOption('#'+key,value)
   await click(host,'close')
  }
  expect(await Promise.all(pages.map(scheduler))).toEqual(Array(6).fill('timer'))
  await settings('animationScheduler','raf30')
  expect(await Promise.all(pages.map(scheduler))).toEqual(['raf30',...Array(5).fill('timer')])
  await host.reload()
  await expect(host.locator('#top .avatar .live')).toHaveCount(6)
  await host.waitForFunction(ids=>ids.every((id,i)=>window.__arkhamTest?.figure('p'+i)?.hero===id),heroes)
  expect(await scheduler(host)).toBe('raf30')
  await click(host,'open','admin');await click(host,'open','config')
  await expect(host.getByLabel('Cadência das miniaturas')).toHaveValue('raf30')
  await host.screenshot({path:testInfo.outputPath('cadencia-configuracoes.jpg')})
  await click(host,'close')

  await host.evaluate(()=>{
   const stats={frames:0,lastAt:performance.now()}
   window.__cadenceTest=stats
   window.__arkhamTest.setRenderProbe((renderer,scene,camera)=>{
    stats.frames++;stats.lastAt=performance.now()
    renderer.render(scene,camera)
   })
  })
  const frameCount=()=>host.evaluate(()=>window.__cadenceTest.frames)
  const expectDrawing=async()=>{
   const before=await frameCount()
   await expect.poll(frameCount).toBeGreaterThan(before+6)
  }
  const expectQuiet=async()=>{
   await expect.poll(()=>host.evaluate(()=>performance.now()-window.__cadenceTest.lastAt)).toBeGreaterThan(1800)
  }
  await click(host,'view','iso')
  await expectQuiet()
  await click(host,'inspect')
  await expectDrawing()
  await settings('motion','off')
  await expectQuiet()
  await settings('motion','on')
  await expectDrawing()
  await settings('animationScheduler','timer')
  expect(await scheduler(host)).toBe('timer')
  await expectDrawing()
  await settings('animationScheduler','raf30')
  expect(await scheduler(host)).toBe('raf30')
  await expectDrawing()

  await click(host,'locate')
  await host.screenshot({path:testInfo.outputPath('seis-miniaturas.jpg')})
  await dragPlayer(host,'p0','Botica de Curiosidades')
  await Promise.all(pages.map(p=>expect.poll(async()=> (await figure(p,0))?.spot).toBe('Botica de Curiosidades')))

  await click(host,'open','dice')
  await host.selectOption('#skill','Livre')
  await host.fill('#mod','2')
  await click(host,'roll')
  await Promise.all([waitClip(host,0,'trigger'),waitClip(jenny,0,'trigger')])
  const pose=(await figure(jenny,0)).pose
  await expect.poll(async()=> (await figure(jenny,0))?.pose).not.toEqual(pose)
  await click(host,'endRoll')
  await click(host,'close')
  await expect.poll(async()=> (await figure(jenny,0))?.clip).toBe('idle')
  await expectQuiet()

  await stat(daniela,1,'Atraso',1)
  await Promise.all([waitClip(daniela,1,'Sitting'),waitClip(host,1,'Sitting')])
  await stat(daniela,1,'Atraso',-1)
  await expect.poll(async()=> (await figure(host,1))?.clip).toBe('Idle')

  await click(jenny,'open','injury')
  await jenny.fill('#damage','0');await jenny.fill('#horror','1')
  await jenny.locator('[data-field="direct"]').check({timeout:10000})
  await click(jenny,'injury')
  await Promise.all([waitClip(jenny,2,'agony'),waitClip(host,2,'agony')])
  await expect.poll(async()=> (await figure(host,2))?.clip).toBe('idle')

  await click(jenny,'open','injury')
  await jenny.fill('#damage','99')
  await jenny.locator('[data-field="direct"]').check({timeout:10000})
  await click(jenny,'injury')
  await Promise.all([waitClip(jenny,2,'death'),waitClip(host,2,'death')])
  expect((await figure(host,2)).departing).toBe(true)
  await Promise.all(pages.map(p=>expect.poll(()=>figure(p,2)).toBeNull()))
  await expect(jenny.locator('#side')).toContainText('Derrotado')
  expect(log).toEqual([])
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})
test('Miniatura da Zoey usa o clipe de combate em ataque guiado',async({page:p})=>{
 test.skip(!existsSync('private/art/zoey-samaras-anim.glb'),'Acervo local ausente')
 const [s]=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'zoey-samaras'})
  const c=g.table.find(c=>c.zone==='Mapa')
  c.spot=g.players[0].spot;c.engaged=0;c.side='front';c.exhausted=false
  return g
 })
 const log=[];await errors(p,log)
 await resume(p,s)
 await p.waitForFunction(()=>window.__arkhamTest.figure('p0')?.hero==='zoey-samaras')
 await p.keyboard.press('f')
 await click(p,'guided','Atacar');await click(p,'throw')
 await p.waitForFunction(()=>{
  const m=window.__arkhamTest.figure('p0')
  return m?.clip==='combat'&&m.time>.04
 })
 expect(log).toEqual([])
})

test('Violino coletivo e Bonnie na preparação de um teste com a Voz da Autoridade',async({browser,baseURL})=>{
 const log=[],contexts=[]
 const choose=(p,label)=>p.locator('#modal .decision button').filter({hasText:label}).click()
 try{
  for(let i=0;i<2;i++)contexts.push(await browser.newContext({baseURL,viewport:{width:1280,height:800}}))
  const [a,b]=await Promise.all(contexts.map(c=>c.newPage()))
  for(const p of [a,b])await errors(p,log)
  await create(a,'patrice-hathaway')
  await b.goto(a.url());await b.fill('#name','Bento');await b.locator('#connect button').click()
  await click(b,'choose','charlie-kane')
  await expect(button(b,'choose','charlie-kane')).toHaveClass(/active/)
  await click(a,'start')
  await expect(a.locator('#side')).toBeVisible()
  await a.keyboard.press('f');await click(a,'action','Coletar recursos')
  await expect(a.locator('#modal')).toContainText('Violino de Patrice')
  await choose(a,'Escolher Conhecimento');await choose(a,'Passar')
  await expect(b.locator('#modal')).toContainText('Violino de Patrice')
  await b.reload()
  await choose(b,'Concentrar · Conhecimento')
  await expect(b.locator('#side')).toContainText('Foco 1/1')
  await b.keyboard.press('r');await click(b,'roll')
  await b.selectOption('#beforeFocus','Força|Conhecimento')
  await click(b,'replaceSkill','base:Voz da Autoridade')
  await expect(b.locator('#modal .pool')).toContainText('Influência')
  await shot(b,'bonnie')
  await click(b,'cancelPlan')
  await click(b,'roll')
  await expect(b.locator('#beforeFocus')).toHaveValue('')
  await b.selectOption('#beforeFocus','Força|Conhecimento')
  await click(b,'replaceSkill','base:Voz da Autoridade')
  await expect(b.locator('#modal .pool')).toContainText('Influência')
  await click(b,'throw')
  await expect(a.locator('#last')).toContainText('Influência')
  await click(b,'close')
  await b.keyboard.press('e')
  await expect(b.locator('.resource').filter({hasText:'Bonnie Walsh'})).toContainText('Usado nesta rodada')
  expect(log).toEqual([])
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})
test('Peter resolve o violão e a Pechincha na ordem escolhida',async({page:p})=>{
 const log=[];await errors(p,log)
 await create(p,'peter-chamine');await click(p,'start')
 await expect(p.locator('#side')).toContainText('Pechincha')
 await p.keyboard.press('f');await click(p,'action','Coletar recursos')
 const choose=label=>p.locator('#modal .decision button').filter({hasText:label}).click()
 await expect(p.locator('#modal h2')).toContainText(/próximo efeito|Violão do Peter/)
 if((await p.locator('#modal h2').textContent()).includes('próximo efeito'))await choose('Violão do Peter')
 await choose('Convidar Aurora')
 await choose('Concentrar · Observação')
 await expect(p.locator('#side')).toContainText('Foco 1/3')
 await expect(p.locator('#feed')).toContainText('Concentrar · Observação')
 expect(log).toEqual([])
})

async function dragPlayer(p,key,spot,adjust=false){
 await click(p,'view','top')
 await p.waitForFunction(()=>window.__arkhamTest.settled())
 const [from,to]=await p.evaluate(([k,s])=>[window.__arkhamTest.piece(k),window.__arkhamTest.project(s)],[key,spot])
 if(await p.locator('.mapName.dragOrigin').count())await p.waitForFunction(({x,y})=>document.elementFromPoint(x,y)?.tagName==='CANVAS',from)
 if(adjust)await p.keyboard.down('Alt')
 await p.mouse.move(from.x,from.y);await p.mouse.down()
 await p.mouse.move(to.x,to.y,{steps:8});await p.mouse.up()
 if(adjust){await p.keyboard.up('Alt');await click(p,'acceptRule')}
}
test('Arrasto pago e decisão de exceção no menu aberto',async({page:p})=>{
 const [owner]=seededRoom(g=>{
  g.players[0].stats.Dinheiro=4
  g.table=g.table.filter(c=>c.zone!=='Mapa')
  return g
 })
 await resume(p,owner)
 await dragPlayer(p,'p0','La Bella Luna')
 await expect(p.locator('.rulePanel')).toContainText('gastará $1')
 await click(p,'rejectRule')
 await expect(p.locator('#side small').first()).toHaveText('Estação Ferroviária')
 await dragPlayer(p,'p0','La Bella Luna')
 await click(p,'acceptRule')
 await expect(p.locator('#side small').first()).toHaveText('La Bella Luna')
 await p.keyboard.press('f')
 await expect(p.locator('#route')).toHaveCount(0)
 await expect(p.locator('.actionGrid .option')).toHaveCount(9)
 await expect(p.locator('#modal .restricted').filter({hasText:'Mover'})).toContainText('repetida')
 await shot(p,'acoes-abertas')
 await click(p,'action','Coletar recursos')
 await expect(p.locator('#modal h2')).toContainText('2/2')
 await click(p,'action','Coletar recursos')
 await expect(p.locator('.rulePanel')).toContainText('repetida')
 await shot(p,'acao-restrita')
 await click(p,'acceptRule')
 await expect(p.locator('#modal h2')).toContainText('3/2')
 await expect(p.locator('#feed')).toContainText('Regra da mesa')
})
test('Patrice engajada defende com Melodia enquanto a coleta pede confirmação',async({page:p})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const [s]=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'patrice-hathaway',choice:0})
  const c=g.table.find(c=>c.zone==='Mapa')
  c.key=decks.monstros.find(k=>cards[k].tts===952400)
  c.spot=g.players[0].spot;c.engaged=0;c.side='front'
  g.tokens=[]
  return g
 })
 await resume(p,s);await p.keyboard.press('f')
 await expect(p.locator('#modal .restricted').filter({hasText:'Coletar'})).toContainText('Engajado')
 await expect(p.locator('#modal .restricted').filter({hasText:'Defender'})).toHaveCount(0)
 await click(p,'guided','Defender')
 await expect(p.locator('.pool')).toContainText('Conhecimento')
})
test('Veludo Esfumaçado oferece Defender a Patrice engajada sem perdição local',async({browser,baseURL})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const sessions=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'marie-lambeau',choice:0})
  g=apply(g,0,{a:'hero',hero:'patrice-hathaway',player:1,choice:0})
  const c=g.table.find(c=>c.zone==='Mapa')
  c.key=decks.monstros.find(k=>cards[k].tts===952400)
  c.spot=g.players[1].spot='Gazeta de Arkham'
  c.engaged=1;c.side='front';c.exhausted=false
  g.tokens=[{type:'Perdição',spot:g.players[0].spot,id:'local'}]
  return g
 },2)
 const contexts=await Promise.all(sessions.map(()=>browser.newContext({baseURL,viewport:{width:1440,height:900}})))
 try{
  const log=[],[a,b]=await Promise.all(contexts.map(c=>c.newPage()))
  for(const [i,p] of [a,b].entries()){
   await errors(p,log);await resume(p,sessions[i])
  }
  await a.keyboard.press('f')
  await click(a,'guided','Defender')
  await click(a,'throw')
  await click(a,'resolve')
  await expect(a.locator('#modal')).toContainText('Veludo Esfumaçado · Defender')
  await expect(a.locator('[data-cmd=pick]').first()).toHaveText('Convidado 1')
  await click(a,'pick','0')
  await expect(b.locator('#modal')).toContainText('Veludo Esfumaçado')
  await expect(b.locator('#modal')).toContainText('Cada sucesso pode esgotar')
  await expect(b.locator('#modal [data-cmd=clear]')).toHaveCount(0)
  await expect(a.locator('#modal')).toContainText('Aguardando Convidado 1')
  await expect(a.locator('#modal .actionGrid')).toHaveCount(0)
  await expect(b.locator('.actionGrid .option')).toHaveCount(1)
  await expect(b.locator('.actionGrid .restricted')).toHaveCount(0)
  await expect(button(b,'guided','Defender')).toHaveText('Defender · Melodia')
  await shot(b,'marie-patrice')
  await click(b,'guided','Defender')
  await expect(b.locator('.pool')).toContainText('Conhecimento')
  await click(b,'throw')
  await expect(b.locator('#amount')).toHaveValue('0')
  if(await b.locator('.melody input').count())await b.locator('.melody input').first().check()
  await click(b,'resolve')
  await expect(b.locator('#turnBox')).toContainText('2 de 3')
  await expect(a.locator('#feed')).toContainText('Convidado 1')
  await expect(a.locator('#turnBox')).toContainText('1 de 2')
  expect(log).toEqual([])
 }finally{for(const c of contexts)await c.close()}
})
function prepareEnding(g,key){
 const act=(a,data={})=>g=apply(g,0,{a,...data})
 const chapter=(step,data={})=>act('chapter',{step,...data})
 const clearMonsters=()=>{
  for(const c of view(g,0).table)if(c.monster)act('card',{id:c.id,op:'top'})
 }
 g.track.Perdição=key==='protect'?3:7
 g.track.Pistas=8
 chapter('early',{spot:view(g,0).leaderStreets[0]})
 clearMonsters()
 if(key==='protect'){
  chapter('markers')
  for(const secret of ['Vermelho','Azul']){
   const t=g.tokens.find(t=>t.secret===secret)
   g.players[0].spot=t.spot;act('clear')
   chapter('reveal',{id:t.id})
   if(secret==='Vermelho')act('answer',{nonce:g.question.nonce,value:g.question.destinations[0]})
  }
  clearMonsters()
  chapter('ritual')
  act('clear');g.players[0].spot=g.epicenter
 }else{
  chapter('future')
  if(key==='loss')g.track.Perdição=12
  else{
   g.players[0].spot=g.epicenter
   chapter('enterFuture')
   g.futureClues=4;g.track.Pistas=1
   chapter('transfer')
   // Partida salva após rolar. A última reação e o resultado são confirmados na tela.
   g.roll.dice.fill(6);g.roll.hits=g.roll.dice.length
  }
 }
 return g
}
for(const [key,result,title,number] of [
 ['protect','Vitória','Proteção sobre Arkham',5],
 ['loss','Derrota','Caos Cego',9],
 ['future','Vitória','Perdido no Tempo',9]
])test('Desfecho · '+title,async({page:p})=>{
 const log=[];await errors(p,log)
 const [session]=seededRoom(g=>prepareEnding(g,key))
 await resume(p,session)
 if(key==='protect'){await click(p,'open','codex');await click(p,'chapter','protect')}
 else if(key==='loss')await click(p,'stat','board|Perdição|1')
 else await click(p,'resolve')
 await expect(p.locator('#top .round')).toContainText(result)
 await expect(p.locator('#modal .objective')).toContainText(title)
 const card=p.locator('#modal [data-cmd=card]').filter({hasText:'Arquivo #'+number})
 await card.click()
 await expect(p.locator('.finale h3')).toHaveText(title)
 await expect(p.locator('.finale')).toContainText(key==='protect'?'verso da carta 5':'verso da carta 9')
 await expect(p.locator('#modal [data-cmd=use]')).toHaveCount(0)
 await expect(p.locator('#modal .reader img').first()).toHaveAttribute('src',/^data:/)
 await shot(p,'desfecho-'+key)
 await p.reload()
 await expect(p.locator('#top .round')).toContainText(result)
 await expect(p.locator('#tray')).toContainText(title)
 expect(log).toEqual([])
})
test('Molly mantém as duas cartas após recarregar',async({page:p})=>{
 await create(p,'dexter-drake-re');await click(p,'start')
 await expect(p.locator('#modal')).toContainText('Molly Maxwell')
 await click(p,'pick','0')
 const cards=p.locator('.spellChoice img')
 await expect(cards).toHaveCount(2)
 const names=await cards.evaluateAll(xs=>xs.map(x=>x.alt))
 await p.reload()
 await expect(cards).toHaveCount(2)
 await expect.poll(()=>cards.evaluateAll(xs=>xs.every(x=>x.naturalWidth>0))).toBeTruthy()
 expect(await cards.evaluateAll(xs=>xs.map(x=>x.alt))).toEqual(names)
 await shot(p,'molly');await click(p,'pick','1')
 await expect(p.locator('.spellChoice')).toHaveCount(0)
 await expect(p.locator('#turnBox')).toContainText('2 de 2')
})
test('Favores testa Influência no início sem gastar ação',async({page:p})=>{
 await create(p,'charlie-kane');await click(p,'choice','1');await click(p,'start')
 await expect(p.locator('#modal')).toContainText('Cobrando Favores')
 await expect(p.locator('#modal')).toContainText('Influência')
 await shot(p,'favores');await click(p,'resolve')
 await expect(button(p,'resolve')).toHaveCount(0)
 await expect(p.locator('#turnBox')).toContainText('2 de 2')
})
test('Andarilho visita a estação a partir da rua e aplica a penalidade',async({page:p})=>{
 await startEvent(p,1914,'Estação Ferroviária',1,'Rua Arborizada 2')
 await click(p,'storyChoice','test')
 await expect(p.locator('#modal')).toContainText('Andarilho · −1 dado')
 await click(p,'throw');await expect(p.locator('#cost')).toBeVisible()
 await p.reload();await click(p,'resolve')
 await expect(p.locator('#feed')).toContainText(/pista recebida|evento reinserido/)
 await expect(p.locator('#side')).toContainText('Rua Arborizada 2')
})
async function neighborhood(p,nb,tts,spot){
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const key=decks[nb].find(k=>cards[k].tts===tts)
 const [s]=seededRoom(g=>{
  g.phase=2;g.players[0].spot=spot;g.players[0].stats.Dinheiro=6;g.players[0].stats.Espólios=2
  g.tokens=[]
  g.piles[nb]=[key,...g.piles[nb].filter(k=>k!==key)]
  return g
 })
 await resume(p,s)
 await click(p,'encounter')
 await begin(p)
}
test('Bairros · Gazeta, Docas e Delegacia resolvem prêmio, venda e faixa de preço',async({page:p})=>{
 const log=[];await errors(p,log)
 await neighborhood(p,'zona_norte',963300,'Gazeta de Arkham')
 await finish(p)
 await expect(p.locator('#modal')).not.toBeVisible()
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await click(p,'open','timeline');await expect(p.locator('#modal')).toContainText('Bico como Repórter')
 await neighborhood(p,'distrito_comercial',961600,'Docas do Rio')
 await expect(p.locator('#modal')).toContainText('2 por $4')
 await shot(p,'docas-venda');await click(p,'storyChoice','2')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await neighborhood(p,'zona_leste',965800,'Delegacia de Polícia')
 await expect(p.locator('#modal')).toContainText('até $3')
 await click(p,'storyChoice','deck')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 expect(log).toEqual([])
})
test('Bairros · Manicômio mantém as decisões e Armazém ilumina carona',async({page:p})=>{
 const log=[];await errors(p,log)
 await neighborhood(p,'centro',964600,'Manicômio de Arkham')
 await click(p,'storyChoice','pay')
 await click(p,'storyChoice','Força')
 await expect(p.locator('#modal')).toContainText('Concentração · Força')
 await p.reload()
 await expect(p.locator('#modal')).toContainText('Concentração · Força')
 await click(p,'storyChoice','Observação')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await neighborhood(p,'ribeira',966200,'Armazém')
 await click(p,'storyChoice','skip')
 await expect(p.locator('#world>canvas')).toHaveAttribute('data-destinations',/^[1-9]/)
 await shot(p,'carona')
 await dragPlayer(p,'p0','Estação Ferroviária')
 await expect(p.locator('.rulePanel')).toContainText(/alcance|barreira/)
 await click(p,'rejectRule')
 await dragPlayer(p,'p0','Rua Residencial 3')
 await expect(p.locator('#side small').first()).toHaveText('Rua Residencial 3')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 expect(log).toEqual([])
})
test('A ficha vermelha alerta, cancela e registra a exceção só na confirmação',async({page:p})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const spot='Gazeta de Arkham'
 const [s]=seededRoom(g=>{
  g.epicenter=spot
  const key=decks.arquivo.find(k=>cards[k].name==='7')
  g.piles.arquivo=g.piles.arquivo.filter(k=>k!==key)
  g.table.push({zone:'Códice',side:'front',id:'barreira',key,owner:null,angle:0})
  g.tokens.push({type:'Vermelho',spot,id:'epicentro',angle:0,chapter:4})
  return g
 })
 const log=[];await errors(p,log);await resume(p,s)
 await dragPlayer(p,'p0',spot)
 await expect(p.locator('.rulePanel')).toContainText('ficha vermelha')
 await shot(p,'barreira')
 await click(p,'rejectRule')
 await expect(p.locator('#turnBox')).toContainText('2 de 2')
 await dragPlayer(p,'p0',spot)
 await click(p,'acceptRule')
 await expect(p.locator('#side small').first()).toHaveText(spot)
 await expect(p.locator('#turnBox')).toContainText('1 de 2')
 await expect(p.locator('#feed')).toContainText('Regra da mesa')
 expect(log).toEqual([])
})
test('Observador permite coletar e o Ritualista só engaja depois do ataque',async({page:p})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const log=[];await errors(p,log)
 function monster(tts,engaged){
  return seededRoom(g=>{
   const c=g.table.find(c=>c.zone==='Mapa')
   c.key=decks.monstros.find(k=>cards[k].tts===tts)
   c.spot=engaged?g.players[0].spot:'Gazeta de Arkham'
   c.engaged=engaged?0:null;c.side=engaged?'front':'back'
   return g
  })[0]
 }
 await resume(p,monster(953600,true))
 await p.keyboard.press('f')
 await expect(p.locator('#modal')).toContainText('não restringe suas ações')
 await click(p,'action','Coletar recursos')
 await expect(p.locator('#modal h2')).toContainText('1/2')
 await resume(p,monster(954500,false))
 await dragPlayer(p,'p0','Gazeta de Arkham')
 await expect(p.locator('#side small').first()).toHaveText('Gazeta de Arkham')
 await p.keyboard.press('f')
 await expect(p.locator('#modal')).toContainText('Elusivo')
 await expect(p.locator('.restricted').filter({hasText:'Coletar'})).toHaveCount(0)
 await click(p,'guided','Atacar');await click(p,'throw')
 await expect(p.locator('#cost')).toBeVisible()
 await p.keyboard.press('Escape');await click(p,'open','monsters')
 await expect(p.locator('.monsterList section').filter({hasText:'Ritualista do Oculto'})).toContainText('Engajado a Aurora')
 expect(log).toEqual([])
})
test('O crédito de Charlie paga o arrasto sem dinheiro na ficha',async({page:p})=>{
 const [s]=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'charlie-kane',choice:1})
  g.players[0].stats.Dinheiro=0
  g.players[0].counters['Cobrando Favores']=2
  g.table=g.table.filter(c=>c.zone!=='Mapa')
  return g
 })
 await resume(p,s)
 await expect(p.locator('#side')).toContainText('Cobrando Favores · 2')
 await dragPlayer(p,'p0','La Bella Luna')
 await expect(p.locator('.rulePanel')).toContainText('gastará $1')
 await expect(p.locator('.rulePanel')).not.toContainText('Falta dinheiro')
 await click(p,'acceptRule')
 await expect(p.locator('#side')).toContainText('Cobrando Favores · 1')
 await expect(p.locator('#side small').first()).toHaveText('La Bella Luna')
})
test('Erratas · Agnes e dez bens no navegador, Stella decide sem ver a ficha',async({page:p})=>{
 const log=[];await errors(p,log)
 await create(p,'agnes-baker')
 await expect(p.locator('.heroSheet')).toHaveAttribute('src',/errata-700100-/)
 await p.waitForFunction(()=>document.querySelector('.heroSheet').naturalWidth===1500)
 await click(p,'sheet','agnes-baker')
 await expect(p.locator('#modal img').first()).toHaveAttribute('src',/errata-700100-/)
 await shot(p,'agnes-corrigida')
 await p.keyboard.press('Escape')
 const data=await p.evaluate(async()=>{
  const c=await (await fetch('/catalog.json')).json()
  const assets=Object.values(c.assets).filter(a=>a.image.startsWith('errata-'))
  return {eye:c.people['agnes-baker'].skills.Observação,ids:await Promise.all(assets.map(async a=>{
   const img=new Image();img.src='/art/'+a.image;await img.decode()
   return img.naturalWidth===484&&img.naturalHeight===756?a.tts:null
  }))}
 })
 expect(data.eye).toBe(2)
 expect(data.ids.sort()).toEqual([700800,705800,706200,706400,706500,707900,710600,710700,710900,712100])
 const [s]=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'stella-clark',choice:1})
  g.phase=3;g.bag=[4]
  return g
 })
 await resume(p,s)
 await click(p,'open','myth');await click(p,'myth')
 await expect(p.locator('#modal')).toContainText('antes da compra')
 await expect(p.locator('#modal')).not.toContainText('Explosão')
 await p.reload()
 await click(p,'pick','0')
 await expect(p.locator('#tray')).toContainText('1/2 fichas')
 await expect(p.locator('#tray')).toContainText('1 no repositório')
 expect(log).toEqual([])
})
test('Explosão na Ribeira · decidir a ordem após recarga e sincronizar o descarte',async({browser,baseURL})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const sessions=seededRoom(g=>{
  const key=decks.eventos.find(k=>cards[k].nb==='ribeira')
  g.tokens=['Caverna Negra','Caverna Negra','Cemitério'].map((spot,j)=>({id:'ordem'+j,type:'Perdição',spot,angle:0}))
  g.piles.eventos=[key]
  g.discards.eventos=[decks.eventos.find(k=>cards[k].nb!=='ribeira')]
  return g
 },2)
 const contexts=await Promise.all(sessions.map(()=>browser.newContext({baseURL,viewport:{width:1360,height:840}})))
 try{
  const log=[],[a,b]=await Promise.all(contexts.map(c=>c.newPage()))
  for(const [j,p] of [a,b].entries()){
   await errors(p,log)
   await resume(p,sessions[j])
  }
  await a.keyboard.press('x')
  await click(a,'event','burst')
  await expect(a.locator('#modal')).toContainText('Ordem da perdição em Ribeira')
  await expect(b.locator('#last')).toContainText('Aguardando')
  await a.reload()
  const choices=a.locator('#modal [data-cmd=pick]')
  await expect(choices).toHaveCount(4)
  await shot(a,'ordem-perdicao')
  await choices.filter({hasText:'Cemitério → Caverna Negra'}).click()
  for(const p of [a,b]){
   await expect(p.locator('#unstable .emptyStack')).toBeVisible()
   await expect(p.locator('#unstable')).toContainText('Estação Ferroviária')
   await expect(p.locator('#feed')).toContainText('1 para a ficha do cenário')
  }
  expect(log).toEqual([])
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})
test('Vista superior · descarte não intercepta o arrasto na Lanchonete da Velma',async({page:p})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const place='Lanchonete da Velma'
 const [owner]=seededRoom(g=>{
  g.players[0].spot=place
  g.tokens=[{type:'Azul',spot:place,id:'blue',angle:0},{type:'Perdição',spot:place,id:'doom',angle:0}]
  for(const c of g.table.filter(t=>t.zone==='Mapa')){
   c.spot=place
   c.engaged=0
  }
  g.discards.eventos=[decks.eventos.find(k=>cards[k].doom.includes('Botica de Curiosidades'))]
  return g
 })
 await resume(p,owner)
 await click(p,'view','top')
 await expect(p.locator('#unstable')).toContainText('Botica de Curiosidades')
 for(const [width,height] of [[1280,768],[1440,900]]){
  await p.setViewportSize({width,height})
  await click(p,'view','top')
  await p.waitForFunction(()=>window.__arkhamTest.settled())
  const hit=await p.evaluate(()=>{
   const {x,y}=window.__arkhamTest.piece('p0')
   const node=document.elementFromPoint(x,y)
   return {tag:node.tagName,x,y,blocked:!!node.closest('#unstable')}
  })
  expect(hit).toMatchObject({tag:'CANVAS',blocked:false})
 }
 await shot(p,'lanchonete-descarte')
 await dragPlayer(p,'p0','Caverna Negra',true)
 await expect(p.locator('#side small').first()).toHaveText('Caverna Negra')
})
test('Fissura Temporal · faixa impressa, teste modificado e custo que persiste',async({page:p})=>{
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 const spot='Estação Ferroviária',other='Gazeta de Arkham'
 const log=[];await errors(p,log)
 async function deal(tts,doom){
  const [session]=seededRoom(g=>{
   const key=decks.anomalias.find(k=>cards[k].tts===tts)
   g.phase=2
   g.players[0].spot=spot
   g.players[0].assets=[]
   g.players[0].stats.Espólios=1
   g.piles.anomalias=[key,...g.piles.anomalias.filter(k=>k!==key)]
   g.tokens=[{type:'Anomalia',id:'aa',angle:0,spot:'zona_norte'},{type:'Perdição',id:'bb',angle:0,spot:other}]
   for(let j=0;j<doom;j++)g.tokens.push({type:'Perdição',id:'f'+j,angle:0,spot})
   return g
  })
  await resume(p,session)
  await click(p,'encounter')
 }
 await deal(960100,2)
 await expect(p.locator('.anomalyBand')).toContainText('Leia a faixa 2')
 await begin(p)
 await expect(p.locator('#modal')).toContainText('Conhecimento −1')
 await expect(p.locator('.storyReader img').first()).toHaveAttribute('src',/^data:/)
 await shot(p,'fissura-temporal')
 await click(p,'storyChoice','test')
 await click(p,'throw')
 await expect(p.locator('#cost')).toBeVisible()
 await p.reload()
 await click(p,'resolve')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await deal(960900,1)
 await expect(p.locator('.anomalyBand')).toContainText('Leia a faixa 1')
 await begin(p)
 await click(p,'storyChoice','pay')
 await expect(p.locator('button.mapName[data-spot="'+other+'"]')).toBeVisible()
 await p.reload()
 await expect(button(p,'storyChoice','pay')).toHaveCount(0)
 await p.locator('button.mapName[data-spot="'+other+'"]').click()
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await click(p,'open','tokens')
 await expect(p.locator('#modal [data-cmd=piece]')).toHaveText(['Agnes Baker · Estação Ferroviária'])
 expect(log).toEqual([])
})
test('Ruas · compra, devolução da mercadoria, cesta de frutas e movimento sem ação',async({page:p})=>{
 const log=[];await errors(p,log)
 await neighborhood(p,'ruas',963700,'Rua Residencial 1')
 await expect(p.locator('#modal')).toContainText('metade do preço')
 await click(p,'storyChoice','skip')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await neighborhood(p,'ruas',964300,'Rua com Ponte 1')
 await expect(p.locator('#modal')).toContainText('Devolver a mercadoria')
 await click(p,'storyChoice','left')
 await click(p,'storyChoice','self')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await neighborhood(p,'ruas',964400,'Rua Arborizada 1')
 await expect(p.locator('#modal')).toContainText('Comer sem pagar')
 await shot(p,'rua-frutas')
 await p.reload()
 await click(p,'encounter')
 await click(p,'storyChoice','pay')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 await neighborhood(p,'ruas',964200,'Rua Arborizada 2')
 await expect(p.locator('#world>canvas')).toHaveAttribute('data-destinations',/^[1-9]/)
 await dragPlayer(p,'p0','Estação Ferroviária')
 await expect(p.locator('#side small').first()).toHaveText('Estação Ferroviária')
 await finish(p)
 await expect(p.locator('#feed')).toContainText('carta ao fundo')
 expect(log).toEqual([])
})
function headlineRoom(ids,setup=()=>{},seats=1){
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 return seededRoom(g=>{
  g.players[0].assets=[]
  g.players[0].spot='Estação Ferroviária'
  g.phase=3;g.bag=ids.map(()=>3)
  g.piles.manchetes=ids.map(id=>decks.manchetes.find(k=>cards[k].tts===id))
  setup(g)
  return g
 },seats)
}
test('Manchetes · resultados graduados, dado avulso persistente e duas retiradas',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=headlineRoom([589931,589908])
 await resume(p,s)
 await click(p,'open','myth');await click(p,'myth')
 const dialog=p.locator('#modal')
 await expect(dialog).toContainText('Resolver manchete')
 await click(p,'storyChoice','read')
 await expect(dialog.locator('.newsOutcomes dt')).toHaveText(['0','1–2','3+'])
 await expect(dialog.locator('.newsOutcomes dd')).toHaveText(['Amaldiçoado','$3 + Amaldiçoado','$3'])
 await expect(dialog.locator('img.read')).toBeVisible()
 await shot(p,'manchete-faixas')
 await click(p,'storyChoice','test')
 await click(p,'throw')
 await expect(dialog.locator('#cost')).toBeVisible()
 await p.reload()
 await click(p,'resolve')
 await expect(dialog).toContainText('1 restantes')
 await click(p,'myth');await click(p,'storyChoice','read')
 await expect(dialog).toContainText('Dado avulso')
 const before=await dialog.locator('[data-cmd=storyChoice]').allTextContents()
 expect(before.length).toBeGreaterThan(1)
 await p.reload()
 await expect(dialog).toContainText('Dado avulso')
 await expect(dialog.locator('[data-cmd=storyChoice]')).toHaveText(before)
 await click(p,'storyChoice','1')
 await expect(dialog).toContainText('0 restantes')
 await expect(p.locator('#tray')).toContainText('2/2 fichas')
 expect(log).toEqual([])
})
test('Manchetes · sigilo dos bens, recarga entre descartes e escolha de Pacto',async({browser,baseURL})=>{
 const log=[],contexts=await Promise.all([1280,1080].map(width=>browser.newContext({baseURL,viewport:{width,height:768}})))
 try{
  const sessions=headlineRoom([589909,589902],g=>{
   for(let j=0;j<2;j++)g.table.push({id:'feitico'+j,key:g.piles.feiticos.shift(),zone:'Mão',owner:0,side:'front',damage:0})
  },2)
  const [a,b]=await Promise.all(contexts.map(async(c,i)=>{
   const p=await c.newPage();await errors(p,log);await resume(p,sessions[i]);return p
  }))
  await click(a,'open','myth');await click(a,'myth');await click(a,'storyChoice','read')
  await expect(a.locator('#modal')).toContainText('Manter e sofrer 1 horror')
  await expect(b.locator('.guide')).toContainText('Manchete de Aurora')
  await expect(b.locator('[data-cmd=storyChoice]')).toHaveCount(0)
  const first=await a.locator('.storyReader h3').innerText()
  await expect(b.locator('body')).not.toContainText(first)
  await click(a,'storyChoice','discard')
  await expect(a.locator('.storyReader h3')).not.toHaveText(first)
  const second=await a.locator('.storyReader h3').innerText()
  await a.reload()
  await expect(a.locator('.storyReader h3')).toHaveText(second)
  await click(a,'storyChoice','discard')
  await expect(a.locator('#modal')).toContainText('1 restantes')
  await click(a,'myth');await click(a,'storyChoice','read')
  await expect(a.locator('#modal')).toContainText('Pacto Obscuro')
  await shot(a,'manchete-pacto')
  await click(a,'storyChoice','pact')
  await expect(a.locator('#modal')).toContainText('0 restantes')
  await expect(b.locator('.guide')).not.toContainText('Manchete de Aurora')
  await expect(a.locator('#tray')).toContainText('2/2 fichas')
  await expect(b.locator('.guide')).toContainText('Vez de Aurora')
  await b.keyboard.press('m')
  await expect(b.locator('#modal')).toContainText('0 restantes')
  await expect(b.locator('#modal')).toContainText('0 retiradas neste turno')
  expect(log).toEqual([])
 }finally{for(const c of contexts)await c.close()}
})
test('Jenny · arrastar pelo centro da base entre dois cultistas e o marcador azul',async({page:p})=>{
 await p.setViewportSize({width:1440,height:900})
 const place='Lanchonete da Velma'
 const [owner]=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'jenny-barnes',choice:0})
  g.players[0].spot=place
  g.tokens=[{type:'Azul',spot:place,id:'blue',angle:0}]
  for(const c of g.table.filter(t=>t.zone==='Mapa')){
   c.spot=place;c.engaged=0;c.side='front'
  }
  return g
 })
 await resume(p,owner)
 await click(p,'view','top')
 await p.waitForFunction(()=>window.__arkhamTest.settled())
 const base=await p.evaluate(()=>window.__arkhamTest.piece('p0'))
 await p.mouse.move(base.x,base.y)
 await expect(p.locator('#world .hint')).toHaveText('Jenny Barnes',{timeout:2000})
 await shot(p,'jenny-cultistas')
 await dragPlayer(p,'p0','Gazeta de Arkham',true)
 await expect(p.locator('#side small').first()).toHaveText('Gazeta de Arkham')
})
test('Pacto Obscuro · condição inicial, rerrolagem de Calvin, sigilo e retomada',async({browser,baseURL})=>{
 const log=[],contexts=await Promise.all([1440,1100].map(width=>browser.newContext({baseURL,viewport:{width,height:800}})))
 try{
  const {cards}=JSON.parse(readFileSync('private/game.json'))
  let expected
  const sessions=seededRoom(g=>{
   g=apply(g,0,{a:'hero',hero:'calvin-wright',choice:1})
   g.phase=3;g.bag=[5]
   g.table=g.table.filter(c=>c.zone!=='Mapa')
   const card=g.table.find(c=>cards[c.key].deck==='pactos')
   expected=readFileSync('private/cards/'+cards[card.key].back).toString('base64')
   const j=g.piles.especiais.findIndex(k=>cards[k].name==='Benção Sombria')
   g.table.push({key:g.piles.especiais.splice(j,1)[0],id:'dark',zone:'Mão',owner:0,side:'front'})
   return g
  },2)
  const [a,b]=await Promise.all(contexts.map(async(c,j)=>{
   const p=await c.newPage();await errors(p,log);await resume(p,sessions[j]);return p
  }))
  await click(a,'open','myth');await click(a,'myth')
  const panel=a.locator('#modal')
  await expect(panel).toContainText('rolar 2 dados')
  const condition=panel.locator('img.read')
  await expect(condition).toHaveAttribute('src',/^data:image/)
  expect((await condition.getAttribute('src')).split(',')[1]===expected).toBe(true)
  await click(a,'pick','0')
  await expect(panel.locator('.pactDie')).toHaveCount(2)
  const rolled=await panel.locator('.pactDie').allTextContents()
  await expect(b.locator('.pactDie')).toHaveCount(0)
  await expect(b.locator('.guide')).toContainText('Aurora')
  await a.reload()
  await expect(panel.locator('.pactDie')).toHaveText(rolled)
  await expect(panel).toContainText('rerrolar os dois dados')
  await expect.poll(()=>condition.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true)
  expect((await condition.getAttribute('src')).split(',')[1]===expected).toBe(true)
  await shot(a,'pacto-voz')
  await click(a,'pick','3')
  await expect(panel.locator('.allocation').first()).toBeVisible()
  await click(a,'allocate')
  await expect(panel).not.toContainText('rerrolar os dois dados')
  await expect(panel.locator('.pactDie')).toHaveCount(2)
  await expect(panel.locator('[data-cmd=pick]')).toHaveCount(1)
  expect(log).toEqual([])
 }finally{for(const c of contexts)await c.close()}
})
function debtRoom(tts,setup=()=>{},seats=1){
 const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
 return seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'calvin-wright',choice:1})
  g.phase=3;g.bag=[5];g.table=g.table.filter(c=>c.zone!=='Mapa')
  g.tokens=[]
  for(const p of g.players)p.assets=[]
  const pact=g.table.find(c=>cards[c.key].deck==='pactos')
  const j=g.piles.pactos.findIndex(k=>cards[k].tts===tts)
  if(j>=0)[pact.key,g.piles.pactos[j]]=[g.piles.pactos[j],pact.key]
  g=apply(g,0,{a:'myth'})
  g=apply(g,0,{a:'answer',nonce:g.question.nonce,value:'roll'})
  g.steps[0].dice[0]=1
  g=apply(g,0,{a:'answer',nonce:g.question.nonce,value:'keep'})
  setup(g,decks,cards)
  return g
 },seats)
}
test('Destino Sombrio · seis retiradas extras, manchete intermediária e retorno ao Mito',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=debtRoom(589805,(g,decks,cards)=>{
  g.bag=[6,2,5,6,3,6]
  g.piles.manchetes=[decks.manchetes.find(k=>cards[k].tts===589905)]
 })
 await resume(p,s)
 const panel=p.locator('#modal')
 await expect(panel).toContainText('Dívida revelada')
 await click(p,'pick','0')
 for(let n=1;n<=6;n++){
  await expect(panel).toContainText('ficha '+n+' de 6')
  if(n===3){
   await p.reload()
   await expect(panel).toContainText('ficha 3 de 6')
   await expect(panel.locator('img.read')).toHaveAttribute('src',/^data:image/)
   await shot(p,'pacto-destino')
  }
  await click(p,'pick','0')
  if(n===2){
   await click(p,'storyChoice','read')
   await expect(panel).toContainText('Ficar amaldiçoado')
   await click(p,'storyChoice','right')
  }
 }
 await expect(p.locator('#tray')).toContainText('1/2 fichas')
 await expect(p.locator('#tray')).toContainText('0 no repositório')
 await expect(p.locator('#tray')).not.toContainText('Pactos Obscuros')
 expect(log).toEqual([])
})
test('Conhecimento Proibido · escolha de pistas e devolução do Pacto',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=debtRoom(589806,g=>{
  g.track.Pistas=2;g.players[0].stats.Pistas=2;g.players[1].stats.Pistas=2
 },2)
 await resume(p,s)
 await click(p,'pick','0')
 await expect(p.locator('#modal')).toContainText('Descartar pistas · 0 de 3')
 await click(p,'pick','2')
 await expect(p.locator('#modal')).toContainText('Descartar pistas · 1 de 3')
 await p.reload()
 await expect(p.locator('#modal')).toContainText('Ficha do cenário · 1')
 await click(p,'pick','1')
 await expect(p.locator('#modal')).toContainText('Descartar pistas · 2 de 3')
 await click(p,'pick','0')
 await expect(p.locator('#tray')).toContainText('1/2 fichas')
 await expect(p.locator('#feed')).toContainText('3 pista(s) descartada(s)')
 expect(log).toEqual([])
})
test('Evento 7/24 · Lanchonete cobra $5 depois da pista e mantém a cobrança após recarga',async({page:p})=>{
 const log=[];await errors(p,log)
 await startEvent(p,39715,'Lanchonete da Velma')
 const balance=p.locator('#side .stat').filter({hasText:'Dinheiro'}).locator('b')
 await expect(button(p,'storyChoice','pay')).toHaveText('Gastar $5 para recuperar 3 de vida')
 await expect(balance).toHaveText('9')
 await shot(p,'lanchonete-precos')
 await click(p,'storyChoice','pay')
 await expect(balance).toHaveText('4')
 await p.reload()
 await click(p,'storyChoice','self')
 await expect(p.locator('#feed')).toContainText('pista recebida')
 await expect(balance).toHaveText('4')
 expect(log).toEqual([])
})
test('Padre Mateo · reação com espólio, recarga no teste e limite da rodada',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=seededRoom(g=>{
  g=apply(g,0,{a:'hero',hero:'padre-mateo',choice:0})
  g.phase=3;g.tokens=[];g.bag=[5,5]
  return g
 })
 await resume(p,s)
 await click(p,'open','myth');await click(p,'myth')
 const dialog=p.locator('#modal')
 await expect(dialog).toContainText('Manter a Escuridão Afastada')
 await expect(dialog).toContainText('Azathoth')
 await expect(dialog.locator('img.read')).toBeVisible()
 await dialog.locator('[data-field=loot]').selectOption('1')
 await shot(p,'mateo-acerto')
 await click(p,'holdDarkness','yes')
 await expect(dialog.locator('#cost')).toBeVisible()
 await p.reload()
 await expect(dialog.locator('#cost')).toBeVisible()
 await click(p,'resolve')
 await expect(dialog.locator('#cost')).toHaveCount(0)
 await expect(p.locator('#tray')).toContainText('1/2 fichas')
 await p.keyboard.press('Escape');await p.keyboard.press('m')
 await click(p,'myth')
 await expect(p.locator('#tray')).toContainText('2/2 fichas')
 await expect(dialog).toContainText('0 restantes')
 await expect(dialog.locator('[data-cmd=holdDarkness]')).toHaveCount(0)
 expect(log).toEqual([])
})
test('Ocaso · três perdições no local criam uma anomalia',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=debtRoom(589801)
 await resume(p,s);await click(p,'pick','0')
 await expect(p.locator('#tray')).toContainText('1/2 fichas')
 await expect(p.locator('#tray')).not.toContainText('Pactos Obscuros')
 await p.keyboard.press('Escape');await p.keyboard.press('t')
 const pieces=p.locator('#modal [data-cmd=piece]')
 await expect(pieces.filter({hasText:'Anomalia'})).toHaveCount(1)
 await expect(pieces.filter({hasText:'Perdição'})).toHaveCount(3)
 expect(log).toEqual([])
})
for(const tts of [589802,589803])test((tts===589802?'Sacrifício':'Preço Máximo')+' · investigador devorado',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=debtRoom(tts,undefined,2)
 await resume(p,s);await click(p,'pick','0')
 if(tts===589802){
  await expect(p.locator('#modal')).toContainText('sacrifício')
  await expect(p.locator('#modal [data-cmd=pick]')).toHaveText(['Convidado 1'])
  await click(p,'pick','0')
 }
 await expect(p.locator('#feed')).toContainText('Devorado')
 await expect(p.locator('#side')).toContainText(tts===589802?'Estação':'Derrotado')
 expect(log).toEqual([])
})
test('Aliança · três monstros aparecem em espaços distintos',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=debtRoom(589804,(g,decks,cards)=>{g.piles.monstros=decks.monstros.filter(k=>cards[k].tts===955100)})
 await resume(p,s);await click(p,'pick','0')
 const choices=p.locator('#modal [data-cmd=pick]')
 await expect(choices).toHaveCount(3)
 const chosen=await choices.first().innerText()
 await click(p,'pick','0')
 await expect(choices).toHaveCount(2)
 await expect(choices.filter({hasText:chosen})).toHaveCount(0)
 await click(p,'pick','0')
 await expect(p.locator('#tray')).not.toContainText('Pactos Obscuros')
 await expect(p.locator('#tray')).toContainText('1/2 fichas')
 expect(log).toEqual([])
})
test('Barreira · dois jogadores recuam para espaços distintos sem pagar ou gastar movimento',async({browser,baseURL})=>{
 const sessions=seededRoom(g=>{
  g.track.Pistas=3;g.tokens=[];g.table=g.table.filter(t=>t.zone!=='Mapa')
  g=apply(g,0,{a:'chapter',step:'markers'})
  const gazeta=g.tokens.find(t=>t.spot==='Gazeta de Arkham')
  const red=g.tokens.find(t=>t.secret==='Vermelho')
  ;[red.secret,gazeta.secret]=[gazeta.secret,red.secret]
  for(const p of g.players)p.spot=gazeta.spot
  return g
 },2)
 const contexts=await Promise.all(sessions.map(()=>browser.newContext({baseURL,viewport:{width:1440,height:900}})))
 try{
  const log=[],[a,b]=await Promise.all(contexts.map(c=>c.newPage()))
  for(const [i,p] of [a,b].entries()){
   await errors(p,log);await resume(p,sessions[i])
  }
  await a.keyboard.press('x')
  await expect(a.locator('#retreat')).toHaveCount(0)
  await click(a,'reveal')
  await expect(a.locator('#mapPrompt')).toContainText('Barreira da carta 7')
  await expect(b.locator('#last')).toContainText('Aguardando Aurora')
  await shot(a,'barreira-recuo')
  await dragPlayer(a,'p0','Estação Ferroviária')
  await expect(a.locator('#side small').first()).toHaveText('Estação Ferroviária')
  await expect(a.locator('#last')).toContainText('Aguardando Convidado 1')
  await expect(b.locator('#last')).toContainText('Decisão pendente')
  await b.reload()
  await expect(b.locator('#last')).toContainText('Decisão pendente')
  await dragPlayer(b,'p1','Botica de Curiosidades')
  await expect(b.locator('#side small').first()).toHaveText('Botica de Curiosidades')
  await expect(a.locator('#last')).not.toContainText('Aguardando')
  await expect(a.locator('#turnBox')).toContainText('1 de 2')
  await expect(b.locator('#turnBox')).toContainText('2 de 2')
  await expect(a.locator('#feed')).toContainText('Botica de Curiosidades')
  expect(log).toEqual([])
 }finally{for(const c of contexts)await c.close()}
})

test('Expansões · Bob escolhe uma ação da biblioteca, testa e mantém a sala após recarga',async({page})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await create(page,'bob-jenkins')
 await expect(page.locator('.heroes button')).toHaveCount(36)
 await expect(page.locator('#expanded')).toBeChecked()
 await click(page,'start')
 await page.locator('#tray [data-v="resources"]').click()
 await expect(page.locator('[data-cmd="opportunity"][data-v^="992600:"]')).toHaveCount(1)
 await shot(page,'bob-recursos')
 await click(page,'opportunity')
 await expect(page.locator('#turnBox')).toContainText('1 de 2')
 await page.reload()
 await expect(page.locator('#side')).toContainText('Bob Jenkins')
 await expect(page.locator('dialog[open]')).toContainText('Influência')
 await click(page,'resolve')
 await expect(page.locator('#turnBox')).toContainText('1 de 2')
 expect(errors).toEqual([])
})
test('Expansões · Nathaniel inicia como Campeão com seus bens e textura própria',async({page})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await create(page,'nathaniel-cho')
 await click(page,'choice','1')
 await expect(button(page,'choice','1')).toHaveClass(/active/)
 await click(page,'start')
 await expect(page.locator('#side')).toContainText('Nathaniel Cho')
 await page.locator('#tray [data-v="resources"]').click()
 await expect(page.locator('body')).toContainText('Condição · Motivado')
 await expect(page.locator('body')).toContainText('Luvas de Boxe')
 await expect(page.locator('body')).toContainText('Jab')
 await shot(page,'nathaniel-recursos')
 expect(errors).toEqual([])
})
test('Cérebro · Luz Ofuscante com o Livro reserva uma mão e persiste o custo na recarga',async({page:p})=>{
 const log=[];await errors(p,log)
 const [s]=seededRoom(g=>{
  g.players[0].assets=['Luz Ofuscante']
  g.table.push({id:'book',key:'tts-89500',zone:'Mão',side:'front',owner:0})
  const enemy=g.table.find(c=>c.zone==='Mapa')
  enemy.spot=g.players[0].spot;enemy.engaged=0
  return g
 })
 await resume(p,s)
 await p.locator('#tray [data-v="resources"]').click()
 const spell=p.locator('.resource').filter({hasText:'Luz Ofuscante'}).filter({has:p.locator('[data-field="book"]')}).first()
 await spell.locator('[data-field="book"]').check()
 await spell.locator('[data-field="action"]').selectOption('Evadir')
 await shot(p,'livro-ofuscante')
 await spell.locator('[data-cmd="activate"]').click()
 await expect(p.locator('#modal')).toContainText('1 mão(s) reservada(s)')
 await click(p,'throw')
 await expect(button(p,'resolve')).toBeVisible()
 await p.reload()
 await expect(button(p,'resolve')).toBeVisible()
 await click(p,'resolve')
 await expect(p.locator('#turnBox')).toContainText('1 de 2')
 expect(log).toEqual([])
})

test('Reserva · dois assentos veem apenas o verso preparado antes e depois da reconexão',async({browser,baseURL})=>{
 const sessions=seededRoom(g=>g,2,true)
 const contexts=await Promise.all(sessions.map(()=>browser.newContext({baseURL,viewport:{width:1366,height:800}})))
 try{
  const log=[],[a,b]=await Promise.all(contexts.map(c=>c.newPage()))
  await errors(a,log);await resume(a,sessions[0]);await a.keyboard.press('n')
  await expect(a.locator('.monsterList')).toBeVisible()
  await a.locator('#modal summary').filter({hasText:'Reserva das expansões'}).click()
  await a.selectOption('#reserveName','Morto Assombroso')
  // A entrada de outro jogador atualiza o painel enquanto o anfitrião escolhe.
  await a.locator('#reserveName').focus()
  await errors(b,log);await resume(b,sessions[1]);await b.keyboard.press('n')
  await expect(b.locator('.monsterList')).toBeVisible()
  await expect(b.locator('#reserveName')).toHaveCount(0)
  await expect(a.locator('#reserveName')).toHaveValue('Morto Assombroso')
  await click(a,'reserve')
  await a.locator('.mapLabels').getByRole('button',{name:'Estação Ferroviária',exact:true}).click()
  await expect(a.locator('#mapPrompt')).toHaveCount(0)
  await a.keyboard.press('n')
  const checkBack=async p=>{
   await expect(p.locator('.monsterList')).toContainText('Morto Assombroso')
   await expect(p.locator('.monsterList')).toContainText('atributos ocultos')
   await expect.poll(()=>p.locator('.monsterList img[data-card]').evaluateAll(nodes=>nodes.filter(n=>n.complete&&n.naturalWidth>0).length)).toBe(3)
   await expect(p.locator('.monsterList')).not.toContainText(/Assombro (Lamentador|Berrante|Cacofônico)|undefined|NaN/)
  }
  await checkBack(a);await checkBack(b)
  await b.reload()
  await expect(b.locator('#side')).toBeVisible()
  await b.keyboard.press('n')
  await checkBack(b)
  await shot(b,'reserva-encoberto')
  expect(log).toEqual([])
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})
