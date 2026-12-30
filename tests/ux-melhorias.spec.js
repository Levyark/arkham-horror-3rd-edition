import {test,expect} from 'playwright/test'

const click=(p,c,v)=>p.locator(`[data-cmd="${c}"]${v!==undefined?`[data-v="${v}"]`:''}`).first().click()

test('UX Playtest · layout novo, barra suspensa de ações, proficiências, desfazer, buscar carta, passar/pedir vez e multi-investigadores',async({browser,baseURL},testInfo)=>{
 test.setTimeout(90000)
 const ctxA=await browser.newContext({baseURL,viewport:{width:1280,height:800}})
 const ctxB=await browser.newContext({baseURL,viewport:{width:1280,height:800}})
 const a=await ctxA.newPage(),b=await ctxB.newPage()
 const errs=[]
 a.on('pageerror',e=>errs.push(e.message));b.on('pageerror',e=>errs.push(e.message))
 try{
  // 1. Multi-investigadores no lobby: Jogador A cria sala e pega 2 investigadores; Jogador B entra e pega 1 (total 3)
  await a.goto('/?e2e')
  await click(a,'open','create')
  await a.fill('#name','Olivia')
  await a.locator('#connect button').click()
  await expect(a.locator('.lobby')).toBeVisible()
  await click(a,'choose','calvin-wright')
  await click(a,'addSeat')
  await expect(a.locator('.multiSeatBar')).toContainText('2/5')
  await click(a,'choose','agnes-baker')
  const code=new URL(a.url()).hash.slice(1)

  await b.goto('/?e2e')
  await click(b,'open','join')
  await b.fill('#name','Marcos');await b.fill('#code',code)
  await b.locator('#connect button').click()
  await expect(b.locator('.lobby')).toBeVisible()
  await click(b,'choose','patrice-hathaway')

  // Host inicia a partida mesmo vendo seu 2º investigador
  await click(a,'start')
  await expect(a.locator('#side')).toBeVisible()
  await expect(b.locator('#side')).toBeVisible()

  // Alterna para o 1º investigador de Olivia (Calvin, vez atual)
  await a.locator('#top .avatar.owned').first().click()
  await expect(a.locator('#side')).toContainText('Calvin Wright')

  // 2. Verifica posicionamento do layout novo:
  // - na lateral, de cima para baixo: investigador, histórico e turno
  // - as proficiências ficam na lateral, à DIREITA das cartas
  // - #actionBar está acima de #tray
  const boxes=await a.evaluate(()=>({
   journal:document.querySelector('#journal').getBoundingClientRect(),
   side:document.querySelector('#side').getBoundingClientRect(),
   turn:document.querySelector('#turnBox').getBoundingClientRect(),
   strip:document.querySelector('#tray .strip').getBoundingClientRect(),
   skills:document.querySelector('#side .skillPanel').getBoundingClientRect(),
   actions:document.querySelector('#actionBar').getBoundingClientRect(),
   tray:document.querySelector('#tray').getBoundingClientRect(),
  }))
  expect(boxes.side.top).toBeLessThan(boxes.journal.top)
  expect(boxes.journal.bottom).toBeLessThanOrEqual(boxes.turn.top+2)
  expect(boxes.strip.left).toBeLessThan(boxes.skills.left)
  expect(boxes.actions.bottom).toBeLessThanOrEqual(boxes.tray.top+2)

  // Captura tela principal com novo layout
  await a.screenshot({path:testInfo.outputPath('01-layout-novo.png')})

  // 3. Barra suspensa de ações: expandir explicação e clicar simples em Coletar $1
  await a.locator('#actionBar [data-cmd="expandAction"][data-v="Coletar recursos"]').click()
  await expect(a.locator('.actionPopover')).toBeVisible()
  await a.screenshot({path:testInfo.outputPath('02-acao-expandida.png')})
  await a.locator('#actionBar [data-cmd="quickAction"][data-v="Coletar recursos"]').first().click()
  await expect(a.locator('#turnBox')).toContainText('1 de 2')

  // 4. Botão Desfazer visível no topo
  await expect(a.locator('#top .undoTop')).toBeEnabled()

  // 5. Proficiências no novo painel: clicar "+" executa Concentrar por padrão
  await a.locator('.skillPanel [data-cmd="skillFocus"][data-v="Conhecimento|1"]').click()
  await expect(a.locator('#turnBox')).toContainText('0 de 2')
  await expect(a.locator('.skillPanel .skillBox.focused')).toHaveCount(1)

  // 6. Buscar carta: aviso de movimento ilegal e aplicar Abençoado
  await click(a,'open','findCard')
  await expect(a.locator('#modal')).toContainText('Movimento fora das regras')
  await a.fill('#cardQuery','Abençoado')
  await a.screenshot({path:testInfo.outputPath('03-buscar-carta.png')})
  await a.locator('#cardResults [data-cmd="retrieve"]').first().click()
  await expect(a.locator('#side')).toContainText('Abençoado')

  // 7. Pedir a vez (Marcos) e Ceder a vez (Olivia) sem cancelar o turno de Olivia
  await expect(b.locator('#turnBox [data-cmd="requestTurn"]')).toBeVisible()
  await b.locator('#turnBox [data-cmd="requestTurn"]').click()
  await expect(a.locator('#turnBox .turnReqBox')).toContainText('Marcos pediu a vez')
  await a.locator('#turnBox .turnReqBox [data-cmd="answerTurnRequest"][data-v="yes"]').click()
  await expect(b.locator('#turnBox')).toContainText('Vez de Marcos')
  // Marcos passa a vez temporariamente de volta para Olivia
  await b.locator('#turnBox [data-cmd="yieldTurn"]').click()
  if(await b.locator('#modal [data-cmd="yieldTurn"]').count()){
   await b.locator('#modal [data-cmd="yieldTurn"]').first().click()
  }
  await expect(a.locator('#turnBox')).toContainText('Vez de Olivia')
  expect(errs).toEqual([])
 }finally{
  await ctxA.close();await ctxB.close()
 }
})
