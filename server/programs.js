// Tradução dos passos compilados para a mesma fila transacional das cartas base.
// O desfecho permanece no servidor. Um custo pago é consumido uma única vez.
import {scripts,world} from './library.js'
import {bandFor} from './sections.js'
const repeat=(n,e)=>Array.from({length:n},()=>({...e}))
const op=(name,data={})=>({op:name,...data})
const news=action=>op('news',{action})
const money=n=>op('money',{n})
const loot=op('loot')
const clue=op('clue')
const late=op('late')
const spell=op('deck',{name:'feiticos'})
const item=(trait,extra={})=>op('item',{trait,...extra})
const special=(name,tts)=>op('special',{name,...(tts?{tts}:{})})
const cond=(name,drop=false)=>op('condition',{name,...(drop?{drop:true}:{})})
const harm=(damage,horror=0,extra={})=>op('harm',{damage,horror,...extra})
const heal=(life,mind,extra={})=>op('heal',{life,mind,...extra})
const focus=(extra={})=>op('focus',extra)
const ward=(extra={})=>op('ward',extra)
const cleanse=n=>op('cleanse',{n})
const test=(skill,pass=[],fail=[],mod=0)=>op('test',{skill,mod,pass,fail})
const pay=(cost,then=[],fail=[],extra={})=>op('pay',{cost,then,fail,...extra})
const ride=(range,extra={})=>op('ride',{range,title:'Mover até '+range+' espaço(s)',...extra})
const spellOffer=(count,opts={})=>op('spellOffer',{count,...opts})
const discardTerror=(n=2)=>op('discardTerror',{n,nb:true})

const costKinds={dinheiro:'Dinheiro',espolio:'Espólios',atrasado:'Atraso',descartar_pista:'Pistas',concentrar:'Concentração',dano:'Dano',horror:'Horror'}
const deckNames={aliado:'aliados',feitico:'feiticos','feitiço':'feiticos'}
const FALSE_DROP_CONDITIONS=new Set([61200,94100,98900,100300,101100,968300])
const OVER_LIMIT_RX=/exced[ae]r?\s+(?:o\s+)?(?:seu\s+)?limite\s+de\s+concentra/i

export function matchBandLabel(label,amount){
 if(!Number.isInteger(amount)||amount<0||!label)return false
 const s=String(label).trim()
 if(s.endsWith('+'))return amount>=Number(s.slice(0,-1))
 const [min,max=min]=s.split(/[–-]/).map(Number)
 return Number.isFinite(min)&&amount>=min&&amount<=(Number.isFinite(max)?max:min)
}

function isCostStep(st){
 if(!st)return false
 if(st.tipo==='dinheiro'&&(st.acao==='gastar'||st.acao==='descartar'))return true
 if(st.tipo==='espolio'&&(st.acao==='gastar'||st.acao==='descartar'))return true
 if(st.tipo==='atrasado'||st.tipo==='descartar_pista'||st.tipo==='horror'||st.tipo==='dano')return true
 if(st.tipo==='concentrar'&&st.acao==='gastar')return true
 if(st.tipo==='carta'&&st.acao==='descartar')return true
 if(st.tipo==='condicao'&&st.acao==='receber'&&['Amaldiçoado','Pacto Obscuro','Maculado','Procurado','Fatigado','aleatoria'].includes(st.nome))return true
 return false
}

function stepCostName(st){
 if(st.tipo==='carta'&&st.acao==='descartar')return 'Descartar:'+(st.categoria||'aliado')
 if(st.tipo==='condicao'&&st.acao==='receber')return st.nome==='aleatoria'?'Pacto Obscuro':st.nome
 return costKinds[st.tipo]||'Aceitar'
}

// Correções declarativas por "tts|rotulo" para manter encontros.json intacto
// (paridade Lua↔JS) enquanto o Arkham Web executa exatamente o texto impresso.
const OVERRIDES={
 // Yuggoth Emergente e demais Anomalias
 '28100|0–1':[pay('Dinheiro',[ward()], [], {n:2})],
 '66700|1–2':[op('horrorForDoom',{max:2})],
 '970900|2':[pay('Dano',[cleanse(2),loot],[],{n:2})],
 '977600|3':[pay('Pacto Obscuro',[cleanse(3),loot])],
 '978800|3':[pay('Pacto Obscuro',[cleanse(3),loot])],
 '991700|0':[pay(['Atraso','Horror'],[ward()])],
 '991800|3':[pay('Fatigado',[cleanse(3),loot])],

 // Segredos da Ordem: A Casa da Bruxa, A Inominável, Os Umbrais e eventos de escolha
 '94100|Analisar a Bagunça':[test('Determinação',[cond('Motivado')],[cond('Amaldiçoado')])],
 '94400|Seguir o Bicho':[spellOffer(3,{mode:'cost',cost:'Pacto Obscuro'})],
 '93400|A Inominável':{init:[focus()]},
 '93400|Analisar o Texto':[pay('Pacto Obscuro',[spell,spell],[harm(0,1)])],
 '93500|Tocar a Tapeçaria':[test('Determinação',[op('moveAny',{cleanseAfter:true})],[cond('Fatigado')])],
 '94000|A Inominável':{init:[item('curiosity')]},
 '94000|Esgueirar-se para Longe':[test('Observação',[item('curiosity')],[op('spawnNonHuman')])],
 '102900|Agarrar o Gato':[pay('Amaldiçoado',[clue,item('curiosity')])],
 '95300|Caminho Oculto':[test('Conhecimento',[ride(1)],[news('disengage')])],
 '95400|Caminho Oculto':[pay('Espólios',[focus({over:true})])],
 '95400|Passagem Selvagem':[op('payOrOtherFatigue',{then:[op('travelMove',{title:'Mover 1 espaço ou para outra passagem selvagem'})]})],

 // Sob Ondas Tenebrosas: Insólita Casa Alta, Recife do Diabo e Terrores
 '976000|Insólita Casa Alta':{init:[focus({over:true}),focus({over:true})]},
 '976200|Espantar o Ser':[test('Determinação',[cond('Abençoado')],[news('disengage')])],
 '976300|Seguir a Luz':[test('Determinação',[cond('Abençoado')],[news('disengage')])],
 '976500|Insistir em Avançar':[test('Força',[cond('Abençoado')],[news('disengage')])],
 '972800|Sinalizar por Ajuda':[pay('Pacto Obscuro',[item('curiosity'),item('curiosity')],[harm(0,1)])],
 '973100|Acelerar até o Porto':[test('Determinação',[heal(0,3)],[harm(1,1)])],
 '969300|4+':[pay('Amaldiçoado',[],[op('extraMyths',{n:1})]),discardTerror(2)],
 '970100|4+':[pay('Descartar:Aliado',[],[harm(2,0,{direct:true})]),discardTerror(2)],
 '970400|5+':[pay('Dano',[],[late],{n:3}),discardTerror(2)],
 '970600|2–4':[pay('Atraso+Maculado',[],[cond('Amaldiçoado')])],
 '970600|5+':[pay('Descartar:Aliado',[],[cond('Maculado')]),discardTerror(2)],
 '970700|4+':[pay('Atraso',[],[op('placeDoom',{spot:'space'})]),discardTerror(2)],

 // Ofertas e compras de feitiços revelados (Biblioteca Orne e A Vedra Botica de Magia)
 '32300|Biblioteca Orne':[test('Conhecimento',[spellOffer('hits',{mode:'free'})],[])],
 '32600|Biblioteca Orne':[spellOffer(2,{mode:'free'}),test('Determinação',[],[harm(0,2)])],
 '35100|A Vedra Botica de Magia':[late,spellOffer(4,{mode:'buy',single:false})],
 '35200|A Vedra Botica de Magia':[focus({only:'Conhecimento',optional:true}),spellOffer(3,{mode:'buy',single:true,half:'floor'})],
 '35300|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:false,keepOneOnTop:true})],
 '35500|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:false,afterPurchase:[cond('Abençoado')]})],
 '35700|A Vedra Botica de Magia':[test('Conhecimento',[spellOffer(2,{mode:'free'})],[])],
 '35800|A Vedra Botica de Magia':[spellOffer(4,{mode:'buy',single:false})],
 '40309|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:false})],
 '40310|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:false}),test('Influência',[clue],[])],
 '40312|A Vedra Botica de Magia':[clue,spellOffer(4,{mode:'buy',single:false})],
 '40315|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:false})],
 '40318|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:false})],
 '50500|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:true,afterPurchase:[clue]})],
 '53600|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:false})],
 '56500|A Vedra Botica de Magia':[clue,spellOffer(2,{mode:'buy',single:true,half:true})],
 '61600|A Vedra Botica de Magia':[spellOffer(1,{mode:'cost',cost:'Maculado',topOrBottomOnSkip:true})],
 '68900|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:true,half:true})],
 '71800|A Vedra Botica de Magia':[clue,spellOffer(4,{mode:'buy',single:false})],
 '74700|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:false})],
 '74800|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:true,half:true,afterPurchase:[clue]})],
 '101100|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:true,altCost:'Fatigado'})],
 '102600|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:false,afterPurchase:[clue]})],
 '102700|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:true,half:true,afterPurchase:[clue]})],
 '104100|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:false,afterPurchase:[clue]})],
 '967700|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:false})],
 '967800|A Vedra Botica de Magia':[spellOffer(4,{mode:'buy',single:false})],
 '967900|A Vedra Botica de Magia':[focus({only:'Conhecimento',over:true}),spellOffer(3,{mode:'buy',single:true})],
 '968000|A Vedra Botica de Magia':[spellOffer(4,{mode:'buy',single:false})],
 '968200|A Vedra Botica de Magia':[spellOffer(3,{mode:'buy',single:true,half:true})],
 '50200|A Vedra Botica de Magia':[clue,spellOffer(3,{mode:'buy',single:true})],
 '53400|A Vedra Botica de Magia':[spellOffer(4,{mode:'buy',single:true,half:true,afterPurchase:[clue]})],
 '56800|A Vedra Botica de Magia':[clue,spellOffer(4,{mode:'buy',single:false})],
 '61700|A Vedra Botica de Magia':[spellOffer(4,{mode:'buy',single:true,half:true}),harm(0,1)],

 // Demais correções de parser auditadas em encontros.json
 '32000|Biblioteca Orne':[test('Conhecimento',[op('analyseOptional'),item('tome')],[])],
 '32500|Biblioteca Orne':[harm(0,2),spell,spell],
 '34300|Igreja Sul':[heal(0,2),pay('Dinheiro',[heal(0,2)],[],{n:1})],
 '34500|Igreja Sul':[heal(0,2),pay('Atraso',[heal(0,2)])],
 '34600|Igreja Sul':[pay('Dinheiro',[focus({over:true}),focus({over:true})],[],{n:1})],
 '34700|Sociedade Histórica':[pay('Pacto Obscuro',[item('curiosity'),item('curiosity')])],
 '34800|Igreja Sul':[pay('Aceitar',[special('Corvo Amigável',44400)])],
 '35700|Hospital de Sta. Maria':[heal(1,0),pay('Dinheiro',[heal(3,0)],[],{n:1})],
 '36300|Ponte':[pay('Pacto Obscuro',[spell,spell])],
 '36600|Arborizada':[pay('Atraso',[op('exhaustAny')])],
 '47900|Caverna Negra':[spell,pay('Pacto Obscuro',[harm(1,0),spell,clue])],
 '52800|Igreja Sul':[pay('Dinheiro',[heal(0,2),clue],[],{n:2})],
 '53000|Pensão da Ma':[pay('Maculado',[clue,heal(2,0)])],
 '54600|Botica de Curiosidades':[pay('Maculado',[item('tome'),clue])],
 '58200|Igreja Sul':[pay('Dinheiro',[heal(0,2),clue],[],{n:1})],
 '58200|Pensão da Ma':[clue,pay('Dinheiro',[heal(3,0)],[],{n:2})],
 '60600|Clube do Tique-Taque':[heal(2,0),pay('Dinheiro',[heal(0,2)],[],{n:1})],
 '60800|Observatório':[test('Conhecimento',[ward({any:true})],[cond('Maculado')])],
 '60900|Prédio de Ciências':[pay('Aceitar',[money(3),cond('Maculado')])],
 '61400|Igreja Sul':[heal(0,2),pay('Dinheiro',[focus({over:true})],[],{n:1})],
 '61700|Hospital de Sta. Maria':[pay('Maculado',[heal(1,0,{self:true}),op('focusAll',{over:true})])],
 '62000|Hospital Congregacional':[heal(2,0),pay('Dinheiro',[heal(2,0)],[],{n:1})],
 '64800|Manicômio de Arkham':[pay('Dinheiro',[focus({over:true,optional:true}),focus({over:true,optional:true})],[],{n:2})],
 '65300|Manicômio de Arkham':[heal(0,2),pay('Dinheiro',[op('healAll',{mind:2})],[],{n:2})],
 '68400|Igreja Sul':[heal(0,2),pay('Atraso',[clue])],
 '73400|Botica de Curiosidades':[cond('Motivado'),test('Observação',[clue],[])],
 '74900|Morro do Carrasco':[item('common'),test('Observação',[clue],[])],
 '96200|Loja do Crepúsculo Prateado':[pay('Pacto Obscuro',[spell,spell])],
 '96800|Vale de Pnath':[pay('Horror',[item('common')],[],{n:2})],
 '96900|Vale de Pnath':[pay('Pacto Obscuro',[item('common',{min:4})])],
 '97900|Cidade dos Gugs':[clue,pay('Dano',[item('curiosity')],[],{n:2})],
 '104000|Igreja Sul':[pay('Dinheiro',[heal(0,2),clue],[],{n:1})],
 '962400|Observatório':[pay('Pacto Obscuro',[op('wardOneSpace',{n:3}),loot])],
 '962500|Biblioteca Orne':[pay('Pacto Obscuro',[spell,spell,spell,loot,loot,item('tome')])],
 '962700|Prédio de Ciências':[money(2),op('focusAll',{over:true})],
 '966900|Igreja Sul':[heal(0,4,{self:true}),late,test('Determinação',[focus()],[])],
 '967600|Igreja Sul':[pay('Pacto Obscuro',[special('Benção Sombria',565616)])],
 '968000|Hospital de Sta. Maria':[heal(2,0),pay(['Pistas','Espólios'],[op('boardClue')])],
 '968300|A Vedra Botica de Magia':[pay('Dinheiro',[cond('Abençoado')],[],{n:3})],
 '972100|Hospital Congregacional':[pay('Atraso',[heal(3,0)])],
 '972200|Colégio Hall':[pay('Atraso',[spell,spell])],
 '972300|Hospital Congregacional':[pay('Pacto Obscuro',[heal(99,99,{self:true})])],
 '974600|Primeira Mercearia Nacional':[pay('Dinheiro',[heal(2,0)],[],{n:2})],
 '974800|Ordem Esotérica de Dagon':[pay('Pacto Obscuro',[spell,spell])],
 '974900|Primeira Mercearia Nacional':[heal(2,0),pay('Dinheiro',[heal(2,0)],[],{n:2})],
 '975200|O Corda e Âncora':[heal(0,2),pay('Dinheiro',[heal(0,2)],[],{n:1})],
 '975600|Lar de São Erasmo':[pay('Pacto Obscuro',[item('common'),item('common')],[cond('Maculado')])],
 '975800|O Corda e Âncora':[pay('Dinheiro',[op('healAll',{mind:1,space:true})],[],{n:1})],
 '990407|Farol da Ponta Norte':[clue,test('Conhecimento',[op('moveAnyPlayer')],[harm(0,1)])],
 '990409|O Corda e Âncora':[clue,pay('Dinheiro',[heal(0,2)],[],{n:1})],
 '990813|O Corda e Âncora':[clue,pay('Dinheiro',[heal(0,2)],[],{n:1})],
 '990607|Ponta do Falcão':[pay('Dano',[clue,money(3)],[],{n:1})],
}

function convert(x,secText='',tts=0){
 const n=x.quantidade||1
 switch(x.tipo){
 case 'dinheiro':return x.acao==='receber'?money(x.por_sucesso?'hits':n):op('lose',{n})
 case 'espolio':return x.acao==='gastar'||x.acao==='descartar'?repeat(n,op('spendLoot')):repeat(n,loot)
 case 'condicao':case 'receber_condicao':{
  const rawName=x.nome||x.condicao
  const name=rawName==='aleatoria'?'Pacto Obscuro':rawName
  const drop=x.acao==='descartar'&&!FALSE_DROP_CONDITIONS.has(Number(tts))
  return cond(name,drop)
 }
 case 'recuperar':return heal(x.vida,x.sanidade,{self:x.alvo==='voce'||x.alvo==='proprio'})
 case 'dano':case 'horror':case 'sofrer_horror':return harm(x.tipo==='dano'?n:0,x.tipo==='dano'?0:n,{direct:!!x.direto})
 case 'atrasado':case 'ficar_atrasado':return late
 case 'terror':return op('discardTerror',{n,nb:x.alvo!=='qualquer'})
 case 'perdicao':{
  if(x.acao==='colocar')return repeat(n,op('placeDoom',{spot:x.alvo==='qualquer_espaco'?null:'space'}))
  if(x.acao==='espalhar')return repeat(n,op('spreadDoom'))
  if(x.acao==='mover'&&x.destino==='ficha_cenario')return repeat(n,op('shiftDoom'))
  if(x.igual_ao_custo)return op('horrorForDoom',{max:2})
  if(x.alvo==='dois_espacos')return op('wardDistinct',{n:2})
  if(x.alvo==='espaco')return cleanse(n)
  return repeat(n,ward({any:x.alvo==='qualquer_espaco'}))
 }
 case 'fazer_aparecer_pista':return op(x.ou_analisar?'clueChoice':'spawnClue')
 case 'receber_pista':return x.origem==='analisar'?op('analyseOptional'):clue
 case 'concentrar':{
  if(x.acao==='gastar')return repeat(n,op('drop'))
  const over=!!(x.excede_limite||OVER_LIMIT_RX.test(secText))
  const entry=focus({over,optional:!!x.opcional,...(x.habilidade?{only:x.habilidade}:{})})
  return n>1?repeat(n,entry):entry
 }
 case 'monstro':return (x.filtro||x.subtipo)==='nao_humano'?repeat(n,op('spawnNonHuman')):news('spawn')
 case 'mover':
  if(x.destino==='espaco_instavel')return news('disengage')
  if(x.destino==='espaco_ou_mesmo_tipo'||x.destino==='espaco_ou_rota')return op('travelMove',{title:'Mover 1 espaço ou para outra rota do mesmo tipo'})
  return ride(n)
 case 'desengajar_todos':return [] // Incluído no movimento para o espaço instável.
 case 'trocar':return op('remoteTrade')
 case 'apostar':return op('gamble')
 case 'aposentar':return op('retire')
 case 'carta':case 'receber_carta':{
  const kind=x.categoria||x.tipo_carta
  if(x.acao==='descartar')return repeat(n,op('discardAsset',{category:kind}))
  if(kind==='especial')return special(x.nome,x.card_tts)
  if((kind==='feitico'||kind==='feitiço')&&x.acao==='comprar')return spellOffer(x.quantidade||3,{mode:'buy',single:!x.multiplo,half:x.metade_preco&&(x.arredondamento==='baixo'?'floor':true)})
  if(deckNames[kind])return repeat(n,op('deck',{name:deckNames[kind]}))
  if(x.acao==='substituir_vitrine')return op('refresh',{n})
  if(['revelar_topo','receber_uma_revelada','restante_fundo','adquirir_revelada'].includes(x.acao)){
   if(x.acao==='revelar_topo')return spellOffer(x.por_sucesso?'hits':n,{mode:'free'})
   return []
  }
  const sub=(x.subtipo||x.traco||'').toLowerCase()
  const trait=sub==='tomo'?'tome':sub==='comum'?'common':'curiosity'
  const extra={...(x.custo_min||x.min?{min:x.custo_min||x.min}:{}),...(x.custo_max||x.max?{max:x.custo_max||x.max}:{})}
  return x.acao==='comprar'?op('shop',{trait,half:x.metade_preco&&(x.arredondamento==='baixo'?'floor':true),single:!x.multiplo}):item(trait,extra)
 }
 case 'se_vizinhanca_pistas':case 'se_sem_perdicao_espaco':case 'se_monstros_vizinhanca':
  return op('if',{when:x.tipo,then:steps(x.entao,secText,tts)})
 case 'comprar_fichas_mito':return op('extraMyths',{n})
 case 'descartar_pista':return repeat(n,op('loseClue'))
 default:throw Error('Passo de encontro sem tradução · '+x.tipo)
 }
}

const steps=(xs,secText='',tts=0)=>(xs||[]).flatMap(x=>convert(x,secText,tts))

function dedupeSempreDepois(arr){
 const out=[]
 let sawTerrorDiscard=false
 for(const x of arr||[]){
  if(x.tipo==='terror'&&x.acao==='descartar'){
   if(sawTerrorDiscard)continue
   sawTerrorDiscard=true
  }
  out.push(x)
 }
 return out
}

export function compileSection(tts,s,allSections=[]){
 const ov=OVERRIDES[Number(tts)+'|'+s.rotulo]
 if(Array.isArray(ov))return structuredClone(ov)
 const {abertura:a,desfechos:d={}}=s,t=a.interacao
 const secText=s.texto_integral||''
 const list=ov?.init?structuredClone(ov.init):steps(a.passos_iniciais,secText,tts)
 const after=steps(dedupeSempreDepois(d.sempre_depois),secText,tts)
 if(t.tipo==='nenhuma'){
  const body=d.imediato?.length?d.imediato:a.passos_iniciais
  return ov?.init?[...list,...after]:[...steps(body,secText,tts),...after]
 }
 if(t.tipo==='escolha_opcoes'){
  const routes=(t.opcoes||[]).map(o=>{
   const target=allSections.find(z=>z.indice===o.indice||z.rotulo===o.rotulo)
   return ['opt'+o.indice,o.rotulo,target?compileSection(tts,target,allSections):[]]
  })
  return [...list,{op:'newsPick',title:'Escolha uma opção',routes},...after]
 }
 if(t.tipo==='escolha_interna'){
  const routes=(t.opcoes||[]).map(o=>{
   const desc=d.opcoes?.[o.id]
   if(!desc)return ['opt'+o.id,o.rotulo,[]]
   if(desc.teste){
    return ['opt'+o.id,o.rotulo,[test(desc.teste.habilidade,steps(desc.sucesso,secText,tts),steps(desc.falha,secText,tts),desc.teste.modificador||0)]]
   }
   return ['opt'+o.id,o.rotulo,steps(desc.passos,secText,tts)]
  })
  return [...list,{op:'newsPick',title:'Escolha uma opção',routes},...after]
 }
 if(t.tipo==='teste'){
  return [...list,test(t.habilidade,
   [...steps(d.sucesso,secText,tts),...after],
   [...steps(d.falha,secText,tts),...after],
   t.modificador||0)]
 }
 const payItems=d.se_pagar||[]
 const [first,...rest]=payItems
 const fail=[...steps(d.falha||d.se_recusar,secText,tts),...after]
 if(first?.acao==='comprar'){
  const conv=convert(first,secText,tts)
  const itemStep=Array.isArray(conv)?conv[0]:conv
  return [...list,{...itemStep,afterPurchase:steps(rest,secText,tts)},...after]
 }
 if(!first)return [...list,...fail]
 const cost=stepCostName(first)
 const hasOrPrompt=/\bou\b/i.test(t.prompt||'')
 const isOrPair=rest.length>0&&isCostStep(first)&&isCostStep(rest[0])&&(
  (rest[0].tipo==='espolio'&&rest[0].acao==='gastar'&&['Pistas','Atraso'].includes(cost))||
  (hasOrPrompt&&cost!==stepCostName(rest[0]))
 )
 const altCost=isOrPair?stepCostName(rest[0]):null
 const then=[...steps(cost==='Aceitar'?payItems:isOrPair?rest.slice(1):rest,secText,tts),...after]
 // O plural "dois feitiços" foi omitido no desfecho compilado da Ponte.
 if(tts===36300&&s.rotulo==='Ponte')then.push(...repeat(2,spell))
 const alt=t.tipo==='alternativa_teste_ou_custo'?t.habilidade:(t.habilidade||null)
 const altMod=t.modificador||0
 return [...list,pay(isOrPair?[cost,altCost]:cost,then,fail,{
  n:first.quantidade||1,
  alternative:alt,
  mod:altMod,
  pass:alt?[...steps(d.sucesso,secText,tts),...after]:undefined
 })]
}

export function expansionSection(tts,spot,amount){
 const c=scripts[tts]
 if(!c)return
 if(c.modo==='espaço'){
  const s=c.secoes.find(z=>z.rotulo===spot)
  if(s)return compileSection(tts,s,c.secoes)
 }else if(c.modo==='escolha'){
  const s=c.secoes[0]
  if(s&&(!spot||s.rotulo===spot))return compileSection(tts,s,c.secoes)
 }else if(c.modo==='perdição no espaço'){
  const label=bandFor(tts,amount)
  const s=(label&&c.secoes.find(z=>z.rotulo===label))||c.secoes.find(z=>matchBandLabel(z.rotulo,amount))
  if(s)return compileSection(tts,s,c.secoes)
 }else if(c.modo==='terror na vizinhança'){
  const s=c.secoes.find(z=>matchBandLabel(z.rotulo,amount))
  if(s)return compileSection(tts,s,c.secoes)
 }
}

export function expansionNews(tts){
 const h=world.manchetes[tts]
 if(!h||h.rumor)return
 if(h.teste){
  const tiers=[0,1,3].map(n=>steps(h.faixas.find(f=>n>=f.minimo&&n<=(f.maximo??Infinity)).passos))
  return [op('test',{skill:h.teste.proficiencia,mod:h.teste.modificador,tiers,pass:[],fail:[]})]
 }
 if(h.escolhas.length)return [op('avoid',{spell:tts===59700})]
 return steps(h.passos)
}
