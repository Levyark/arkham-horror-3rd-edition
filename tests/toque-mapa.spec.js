import {test,expect} from 'playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {apply,view} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
function seed(prepare=g=>g){
 const db=store(database)
 try{
  const entry=db.enter({a:'create',scenario:'approach_of_azathoth',name:'Aurora'}),room=entry.room
  db.enter({a:'join',code:room.game.code,name:'Breno'})
  room.game.players[0].hero='agnes-baker';room.game.players[1].hero='daniela-reyes'
  const g=apply(room.game,0,{a:'start',expanded:true})
  g.table.forEach(c=>{if(c.zone==='Mapa'){c.engaged=null;c.exhausted=true}})
  db.save(room,prepare(g)??g)
  return {code:room.game.code,token:entry.token,seat:0,name:'Aurora'}
 }finally{db.close()}
}
function saved(entry){
 const db=new DatabaseSync(database,{readOnly:true})
 try{return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(entry.code).data).game}finally{db.close()}
}
for(const [width,height] of [[360,780],[412,915]])test.describe('Toque no mapa · '+width+'x'+height,()=>{
 test.use({viewport:{width,height},isMobile:true,hasTouch:true})
 let entry,touch,place,spots
 test.beforeEach(async({page:p})=>{
  entry=seed()
  await p.addInitScript(entry=>{
   localStorage.player=entry.name;localStorage.rooms=JSON.stringify({[entry.code]:entry})
   localStorage.motion='off';localStorage.figures='off';localStorage.quality='low'
  },entry)
  await p.goto('/?e2e#'+entry.code);await expect(p.locator('#world canvas')).toBeVisible()
  await p.locator('[data-cmd=locate]').tap()
  const cdp=await p.context().newCDPSession(p)
  touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x:Math.round(x),y:Math.round(y),id}))})
  place=name=>p.evaluate(n=>n==='p0'?window.__arkhamTest.piece(n):window.__arkhamTest.project(n),name)
  spots=async()=>{
   const a=await place('Estação Ferroviária'),b=await place('Botica de Curiosidades')
   return {gap:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)}
  }
 })
 // Dois dedos em torno do meio, com raio e ângulo interpolados.
 async function two(from,to,steps=10){
  const at=t=>{
   const mix=k=>from[k]+(to[k]-from[k])*t,x=mix('x'),y=mix('y'),r=mix('r'),a=mix('a')
   return [[x-r*Math.cos(a),y-r*Math.sin(a)],[x+r*Math.cos(a),y+r*Math.sin(a)]]
  }
  await touch('touchStart',at(0));for(let i=1;i<=steps;i++)await touch('touchMove',at(i/steps));await touch('touchEnd',[])
 }
 const middle=async p=>{const b=await p.locator('#world').boundingBox();return {x:b.x+b.width/2,y:b.y+b.height*.55}}
 const untouched=async p=>{
  const g=saved(entry)
  expect(g.players[0].spot).toBe(g0.players[0].spot);expect(g.players[0].used).toEqual(g0.players[0].used);expect(g.tokens).toEqual(g0.tokens)
  await expect(p.locator('#modal')).not.toBeVisible()
 }
 let g0
 test.beforeEach(()=>{g0=saved(entry)})

 test('um dedo desloca e a mesa acompanha o dedo, mesmo começando na peça e parado antes',async({page:p})=>{
  for(const wait of [0,700]){
   const a=await place('p0')
   await touch('touchStart',[[a.x,a.y]]);if(wait)await p.waitForTimeout(wait)
   for(let i=1;i<=10;i++)await touch('touchMove',[[a.x+6*i,a.y+4*i]])
   await touch('touchEnd',[])
   const b=await place('p0')
   if(!wait){expect(Math.abs(b.x-a.x-60)).toBeLessThan(20);expect(Math.abs(b.y-a.y-40)).toBeLessThan(20)}
   await untouched(p)
  }
 })
 test('pinça amplia e reduz sem girar, dentro dos limites',async({page:p})=>{
  const m=await middle(p),s0=await spots()
  await two({...m,r:30,a:0},{...m,r:75,a:.05});const near=await spots()
  expect(near.gap).toBeGreaterThan(s0.gap*1.5);expect(Math.abs(near.angle-s0.angle)).toBeLessThan(.08)
  for(let i=0;i<7;i++)await two({...m,r:120,a:0},{...m,r:20,a:0},5)
  const far=await spots();expect(far.gap).toBeGreaterThan(5);expect(far.gap).toBeLessThan(near.gap)
  await untouched(p)
 })
 test('torcer dois dedos gira o mapa no mesmo sentido',async({page:p})=>{
  const m=await middle(p),s0=await spots()
  await two({...m,r:60,a:0},{...m,r:60,a:1},14)
  const d=(await spots()).angle-s0.angle,turn=Math.atan2(Math.sin(d),Math.cos(d))
  expect(turn).toBeGreaterThan(.4);expect(turn).toBeLessThan(1.4)
  await untouched(p)
 })
 test('dois dedos para cima inclinam até o limite e não viram a mesa',async({page:p})=>{
  const m=await middle(p),depth=async()=>{const a=await place('Praça da Independência'),b=await place('Armazém');return Math.abs(a.y-b.y)}
  const d0=await depth()
  for(let i=0;i<4;i++)await two({...m,y:m.y+60,r:40,a:0},{...m,y:m.y-60,r:40,a:0})
  const low=await depth();expect(low).toBeLessThan(d0*.95);expect(low).toBeGreaterThan(2)
  for(let i=0;i<6;i++)await two({...m,y:m.y-60,r:40,a:0},{...m,y:m.y+60,r:40,a:0})
  expect(await depth()).toBeGreaterThan(low)
  await untouched(p)
 })
 test('soltar um dedo da pinça não seleciona nem dá salto',async({page:p})=>{
  const m=await middle(p)
  await touch('touchStart',[[m.x-40,m.y],[m.x+40,m.y]])
  for(let i=1;i<=5;i++)await touch('touchMove',[[m.x-40-4*i,m.y],[m.x+40+4*i,m.y]])
  const before=await place('p0')
  await touch('touchEnd',[[m.x-60,m.y]]);await touch('touchMove',[[m.x-59,m.y]]);await touch('touchEnd',[])
  const after=await place('p0');expect(Math.hypot(after.x-before.x,after.y-before.y)).toBeLessThan(12)
  await untouched(p)
 })
 test('toque curto com tremor seleciona; a página não rola nem amplia',async({page:p})=>{
  const a=await place('p0'),page=()=>p.evaluate(()=>[scrollX,scrollY,visualViewport.scale]),p0=await page()
  await touch('touchStart',[[a.x,a.y]]);await touch('touchMove',[[a.x+5,a.y-5]]);await touch('touchEnd',[])
  await expect(p.locator('#modal')).toBeVisible();expect(await page()).toEqual(p0)
  await p.locator('#modal [data-cmd=close]').first().tap()
  const m=await middle(p);await two({...m,r:30,a:0},{...m,r:80,a:0});expect(await page()).toEqual(p0)
 })
 test('segurar a miniatura acende os destinos e o toque no destino move',async({page:p})=>{
  const a=await place('p0')
  await touch('touchStart',[[a.x,a.y]]);await p.waitForTimeout(650);await touch('touchEnd',[])
  await expect.poll(()=>p.locator('#world canvas').first().getAttribute('data-destinations').then(Number)).toBeGreaterThan(0)
  await untouched(p)
  const box=await p.locator('#world').boundingBox(),name=g0.players[0].spot
  const goal=await p.evaluate(({name,box,moves})=>{
   const t=window.__arkhamTest,here=t.project(name)
   for(const s of moves){const q=t.project(s);if(q.x>box.x+20&&q.x<box.x+box.width-20&&q.y>box.y+130&&q.y<box.y+box.height-20&&document.elementFromPoint(q.x,q.y)?.matches('canvas')&&Math.hypot(q.x-here.x,q.y-here.y)>60)return {s,...q}}
  },{name,box,moves:view(g0,0).moves.map(m=>m.spot)})
  expect(goal).toBeTruthy()
  await touch('touchStart',[[goal.x,goal.y]]);await touch('touchEnd',[])
  await expect.poll(()=>saved(entry).players[0].spot).toBe(goal.s)
 })
 test('arrastar sobre o aviso do mapa desloca e não abre nada; tocar no painel não passa ao tabuleiro',async({page:p})=>{
  const box=await p.locator('#unstable').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,a=await place('p0')
  await touch('touchStart',[[x,y]]);for(let i=1;i<=8;i++)await touch('touchMove',[[x+8*i,y+4*i]]);await touch('touchEnd',[])
  await p.waitForTimeout(150);expect((await place('p0')).x).toBeGreaterThan(a.x+30);await untouched(p)
  await p.waitForTimeout(400);await p.locator('#unstable button').tap();await expect(p.locator('#modal')).toContainText('Espaço instável')
 })
 test('Meu local traz o investigador ao centro e os botões têm 44 px',async({page:p})=>{
  const m=await middle(p)
  await touch('touchStart',[[m.x,m.y]]);for(let i=1;i<=8;i++)await touch('touchMove',[[m.x+15*i,m.y+10*i]]);await touch('touchEnd',[])
  const button=p.locator('[data-cmd=locate]');expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44)
  await button.tap();const b=await p.locator('#world').boundingBox()
  await expect.poll(async()=>{const a=await place('p0');return Math.hypot(a.x-b.x-b.width/2,a.y-b.y-b.height/2)}).toBeLessThan(40)
 })
})
