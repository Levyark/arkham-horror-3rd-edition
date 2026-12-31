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

const costKinds={dinheiro:'Dinheiro',espolio:'Espólios',atrasado:'Atraso',descartar_pista:'Pistas',concentrar:'Concentração',dano:'Dano',horror:'Horror'}
const deckNames={aliado:'aliados',feitico:'feiticos','feitiço':'feiticos'}
const OVER_LIMIT_RX=/exced[ae]r?\s+(?:o\s+)?(?:seu\s+)?limite\s+de\s+concentra/i
const SPELL_META_ACTIONS=new Set(['comprar','adquirir_revelada','restante_fundo','restante_uma_topo','receber_uma_revelada','topo_ou_fundo'])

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
 if(st.tipo==='carta'&&st.acao==='descartar'){
  const cat=st.categoria||'aliado'
  return 'Descartar:'+cat.charAt(0).toUpperCase()+cat.slice(1)
 }
 if(st.tipo==='condicao'&&st.acao==='receber')return st.nome==='aleatoria'?'Pacto Obscuro':st.nome
 return costKinds[st.tipo]||'Aceitar'
}

function harmExtra(x){
 const extra={direct:!!x.direto}
 if(x.alocar_aliado)extra.mustAlly=true
 if(x.alvo==='aliado')extra.allyOnly='own'
 if(x.alvo==='aliado_espaco')extra.allyOnly='space'
 return extra
}

function convert(x,secText='',tts=0){
 const n=x.quantidade||1
 switch(x.tipo){
 case 'custo_opcional':{
  const first=x.custos?.[0]
  const hasRealCost=isCostStep(first)
  const cost=hasRealCost?stepCostName(first):'Aceitar'
  const then=steps(x.passos,secText,tts)
  const payN=hasRealCost?(first.quantidade||1):1
  return pay(cost,then,[],payN>1?{n:payN}:{})
 }
 case 'dinheiro':return x.acao==='receber'?money(x.por_sucesso?'hits':n):op('lose',{n})
 case 'espolio':return x.acao==='gastar'||x.acao==='descartar'?repeat(n,op('spendLoot')):repeat(n,loot)
 case 'condicao':case 'receber_condicao':{
  const rawName=x.nome||x.condicao
  const name=rawName==='aleatoria'?'Pacto Obscuro':rawName
  return cond(name,x.acao==='descartar')
 }
 case 'recuperar':{
  if(x.alvo==='espaco'||x.alvo==='voce_e_aliados'){
   return op('healAll',{
    ...(x.vida?{life:x.vida}:{}),
    ...(x.sanidade?{mind:x.sanidade}:{}),
    ...(x.alvo==='espaco'?{space:true}:{})
   })
  }
  const flags={}
  if(x.alvo==='voce'||x.alvo==='proprio')flags.self=true
  if(x.opcional)flags.optional=true
  return heal(x.vida,x.sanidade,flags)
 }
 case 'dano':case 'horror':case 'sofrer_horror':return harm(x.tipo==='dano'?n:0,x.tipo==='dano'?0:n,harmExtra(x))
 case 'atrasado':case 'ficar_atrasado':return late
 case 'terror':return op('discardTerror',{n,nb:x.alvo!=='qualquer'})
 case 'perdicao':{
  if(x.acao==='colocar')return repeat(n,op('placeDoom',{spot:x.alvo==='qualquer_espaco'?null:'space'}))
  if(x.acao==='espalhar')return repeat(n,op('spreadDoom'))
  if(x.acao==='mover'&&x.destino==='ficha_cenario')return repeat(n,op('shiftDoom'))
  if(x.igual_ao_custo)return op('horrorForDoom',{max:2})
  if(x.alvo==='dois_espacos')return op('wardDistinct',{n:2})
  if(x.alvo==='um_espaco')return op('wardOneSpace',{n})
  if(x.alvo==='espaco')return cleanse(n)
  return repeat(n,ward(x.alvo==='qualquer_espaco'?{any:true}:{}))
 }
 case 'fazer_aparecer_pista':return op(x.ou_analisar?'clueChoice':'spawnClue')
 case 'receber_pista':
  if(x.destino==='ficha_cenario')return op('boardClue')
  return x.origem==='analisar'?op('analyseOptional'):clue
 case 'concentrar':{
  if(x.acao==='gastar')return repeat(n,op('drop'))
  const over=!!(x.acima_limite||x.excede_limite||OVER_LIMIT_RX.test(secText))
  if(x.todas)return op('focusAll',{over})
  const entry=focus({...(x.habilidade?{only:x.habilidade}:{}),...(over?{over:true}:{}),...(x.opcional?{optional:true}:{})})
  return n>1?repeat(n,entry):entry
 }
 case 'monstro':
  if(x.acao==='exaurir')return op('exhaustAny')
  if(x.exausto&&x.espaco==='atual')return op('exhaustedSpawn')
  if((x.filtro||x.subtipo)==='nao_humano')return repeat(n,op('spawnNonHuman',x.espaco==='atual'?{here:true}:{}))
  return repeat(n,op('news',{action:'spawn',place:x.espaco==='atual'?'here':'printed'}))
 case 'mover':
  if(x.destino==='espaco_instavel')return news('disengage')
  if(x.destino==='qualquer_espaco')return op('moveAny')
  if(x.alvo==='qualquer_investigador')return op('moveAnyPlayer')
  if(x.alvo==='outro_investigador')return op('moveAnyPlayer',{other:true})
  if(x.destino==='espaco_ou_mesmo_tipo'||x.destino==='espaco_ou_rota')return op('travelMove',{title:'Mover 1 espaço ou para outra rota do mesmo tipo'})
  return ride(n,{...(x.desengajar?{disengage:true}:{}),...(x.ignorar_monstros?{ignoreMonsters:true}:{})})
 case 'desengajar_todos':return [] // Incluído no movimento para o espaço instável.
 case 'trocar':return op('remoteTrade')
 case 'apostar':return op('gamble',{
  ...(x.modo?{mode:x.modo}:{}),
  ...(x.dados?{dice:x.dados}:{}),
  ...(x.custo?{cost:x.custo}:{}),
  ...(x.ganho_par?{pair:x.ganho_par}:{}),
  ...(x.ganho_trinca?{triple:x.ganho_trinca}:{}),
  ...(x.ganho_por_impar?{perOdd:x.ganho_por_impar}:{}),
 })
 case 'aposentar':return op('retire')
 case 'carta':case 'receber_carta':{
  const kind=x.categoria||x.tipo_carta
  if(x.acao==='descartar')return repeat(n,op('discardAsset',{category:kind}))
  if(kind==='especial')return special(x.nome,x.card_tts)
  if(x.acao==='substituir_vitrine')return op('refresh',{n})
  if(['revelar_topo','receber_uma_revelada','restante_fundo','restante_uma_topo','topo_ou_fundo','adquirir_revelada'].includes(x.acao)){
   if(x.acao==='revelar_topo')return spellOffer(x.por_sucesso?'hits':n,{mode:'free'})
   return []
  }
  if((kind==='feitico'||kind==='feitiço')&&x.acao==='comprar')return spellOffer(x.quantidade||3,{mode:'buy',single:!x.multiplo,half:x.metade_preco&&(x.arredondamento==='baixo'?'floor':true)})
  if(deckNames[kind])return repeat(n,op('deck',{name:deckNames[kind]}))
  const sub=(x.subtipo||x.traco||'').toLowerCase()
  const trait=sub==='tomo'?'tome':sub==='comum'?'common':'curiosity'
  const extra={...(x.custo_min||x.min?{min:x.custo_min||x.min}:{}),...(x.custo_max||x.max?{max:x.custo_max||x.max}:{})}
  return x.acao==='comprar'?op('shop',{trait,half:x.metade_preco&&(x.arredondamento==='baixo'?'floor':true),single:!x.multiplo}):repeat(n,item(trait,extra))
 }
 case 'se_vizinhanca_pistas':case 'se_sem_perdicao_espaco':case 'se_monstros_vizinhanca':
  return op('if',{when:x.tipo,then:steps(x.entao,secText,tts)})
 case 'comprar_fichas_mito':return op('extraMyths',{n})
 case 'descartar_pista':return repeat(n,op('loseClue'))
 default:throw Error('Passo de encontro sem tradução · '+x.tipo)
 }
}

function steps(xs,secText='',tts=0){
 const out=[]
 const arr=xs||[]
 for(let idx=0;idx<arr.length;idx++){
  const x=arr[idx],next=arr[idx+1]
  // Oferta de feitiços revelados seguida imediatamente de compra inline (ex.: 40310 p3).
  if(x.tipo==='carta'&&x.acao==='revelar_topo'&&(x.categoria==='feitico'||x.categoria==='feitiço')&&
   next?.tipo==='carta'&&next.acao==='comprar'&&(next.categoria==='feitico'||next.categoria==='feitiço')){
   const count=x.por_sucesso?'hits':(x.quantidade||1)
   const half=next.metade_preco?(next.arredondamento==='baixo'?'floor':true):undefined
   out.push(spellOffer(count,{mode:'buy',single:!next.multiplo,...(half?{half}:{})}))
   idx++
   continue
  }
  // Mover para qualquer espaço e remover 1 perdição dele (ex.: 93500 p2).
  if(x.tipo==='mover'&&x.destino==='qualquer_espaco'&&
   next?.tipo==='perdicao'&&next.acao==='remover'&&next.alvo==='espaco'&&(next.quantidade||1)===1){
   out.push(op('moveAny',{cleanseAfter:true}))
   idx++
   continue
  }
  // Dano + horror simultâneos na mesma cláusula (ex.: 973100 p2, 970300 p1, 48000 p1).
  if((x.tipo==='dano'&&(next?.tipo==='horror'||next?.tipo==='sofrer_horror')||
   (x.tipo==='horror'||x.tipo==='sofrer_horror')&&next?.tipo==='dano')&&
   !!x.direto===!!next.direto&&!!x.alocar_aliado===!!next.alocar_aliado&&x.alvo===next.alvo){
   const d=x.tipo==='dano'?(x.quantidade||1):(next.quantidade||1)
   const h=x.tipo==='dano'?(next.quantidade||1):(x.quantidade||1)
   const extra={}
   if(x.direto)extra.direct=true
   if(x.alocar_aliado)extra.mustAlly=true
   if(x.alvo==='aliado')extra.allyOnly='own'
   if(x.alvo==='aliado_espaco')extra.allyOnly='space'
   out.push(harm(d,h,extra))
   idx++
   continue
  }
  const conv=convert(x,secText,tts)
  if(Array.isArray(conv))out.push(...conv)
  else out.push(conv)
 }
 return out
}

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
 const {abertura:a,desfechos:d={}}=s,t=a.interacao
 const secText=s.texto_integral||''
 const list=steps(a.passos_iniciais,secText,tts)
 const after=steps(dedupeSempreDepois(d.sempre_depois),secText,tts)
 if(t.tipo==='nenhuma'){
  const body=d.imediato?.length?d.imediato:a.passos_iniciais
  return [...steps(body,secText,tts),...after]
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
  const trial=test(t.habilidade,
   steps(d.sucesso,secText,tts),
   steps(d.falha,secText,tts),
   t.modificador||0)
  if(t.requer_movimento&&list.length&&list.at(-1).op==='travelMove'){
   const mv=list.pop()
   return [...list,{...mv,onMove:[trial]},...after]
  }
  return [...list,trial,...after]
 }
 const payItems=d.se_pagar||[]
 const [first,...rest]=payItems
 const fail=steps(d.falha||d.se_recusar,secText,tts)

 // Oferta de feitiços revelados na abertura + decisão de compra ou custo especial (ex.: Vedra Botica, 94400, 61600).
 const revInit=a.passos_iniciais?.at(-1)
 if(revInit?.tipo==='carta'&&revInit.acao==='revelar_topo'&&(revInit.categoria==='feitico'||revInit.categoria==='feitiço')){
  const initBefore=steps(a.passos_iniciais.slice(0,-1),secText,tts)
  const count=revInit.por_sucesso?'hits':(revInit.quantidade||1)
  const buyStep=payItems.find(x=>x.tipo==='carta'&&['comprar','adquirir_revelada'].includes(x.acao))
  const keepOneOnTop=payItems.some(x=>x.tipo==='carta'&&x.acao==='restante_uma_topo')
  const topOrBottomOnSkip=(d.se_recusar||[]).some(x=>x.tipo==='carta'&&x.acao==='topo_ou_fundo')
  if(buyStep){
   const half=buyStep.metade_preco?(buyStep.arredondamento==='baixo'?'floor':true):undefined
   const single=buyStep.acao==='adquirir_revelada'?!!buyStep.so_um:!buyStep.multiplo
   const altCostStep=(t.custos||[]).find(x=>x!==buyStep&&x.tipo!=='dinheiro'&&isCostStep(x)&&!(x.tipo==='carta'&&['comprar','adquirir_revelada'].includes(x.acao)))
   const altCost=altCostStep?stepCostName(altCostStep):undefined
   const afterPurchaseRaw=payItems.filter(x=>!(x.tipo==='carta'&&SPELL_META_ACTIONS.has(x.acao))&&!(altCostStep&&x.tipo===altCostStep.tipo&&x.nome===altCostStep.nome))
   const afterPurchase=steps(afterPurchaseRaw,secText,tts)
   return [...initBefore,spellOffer(count,{
    mode:'buy',single,
    ...(half?{half}:{}),
    ...(keepOneOnTop?{keepOneOnTop:true}:{}),
    ...(altCost?{altCost}:{}),
    ...(afterPurchase.length?{afterPurchase}:{})
   }),...after]
  }
  if(payItems.some(x=>x.tipo==='carta'&&x.acao==='receber_uma_revelada')){
   const cost=isCostStep(first)?stepCostName(first):'Aceitar'
   return [...initBefore,spellOffer(count,{
    mode:'cost',cost,
    ...(topOrBottomOnSkip?{topOrBottomOnSkip:true}:{})
   }),...after]
  }
 }

 // Horror variável para remover igual número de perdições (ex.: 66700 p2).
 if(payItems.some(x=>x.tipo==='perdicao'&&x.igual_ao_custo)){
  return [...list,op('horrorForDoom',{max:first?.quantidade||2}),...after]
 }
 // Gastar 1 espólio ou escolher outro investigador para ficar Fatigado (ex.: 95400 p3).
 if(first?.tipo==='espolio'&&first.acao==='gastar'&&rest[0]?.tipo==='condicao'&&rest[0].nome==='Fatigado'&&rest[0].alvo==='outro_investigador'){
  return [...list,op('payOrOtherFatigue',{then:steps(rest.slice(1),secText,tts)}),...after]
 }
 // Custo composto obrigatório "a menos que" (ex.: 970600 p2: atrasado + Maculado).
 if(t.modo_custo==='a_menos_que'&&first?.tipo==='atrasado'&&rest[0]?.tipo==='condicao'&&rest[0].nome==='Maculado'){
  return [...list,pay('Atraso+Maculado',steps(rest.slice(1),secText,tts),fail),...after]
 }

 if(first?.acao==='comprar'){
  const conv=convert(first,secText,tts)
  const itemStep=Array.isArray(conv)?conv[0]:conv
  // “Se não comprar nada…” vale quando a compra termina sem nenhum item.
  return [...list,{...itemStep,afterPurchase:steps(rest,secText,tts),...(fail.length?{noPurchase:fail}:{})},...after]
 }
 if(!first)return [...list,...fail,...after]
 const hasRealCost=isCostStep(first)
 const cost=hasRealCost?stepCostName(first):'Aceitar'
 const hasOrPrompt=/\bou\b/i.test(t.prompt||'')
 const isOrPair=hasRealCost&&rest.length>0&&isCostStep(rest[0])&&(
  (rest[0].tipo==='espolio'&&rest[0].acao==='gastar'&&['Pistas','Atraso'].includes(cost))||
  (hasOrPrompt&&cost!==stepCostName(rest[0]))
 )
 const altCost=isOrPair?stepCostName(rest[0]):null
 const then=steps(cost==='Aceitar'?payItems:isOrPair?rest.slice(1):rest,secText,tts)
 const alt=t.tipo==='alternativa_teste_ou_custo'?t.habilidade:(t.habilidade||null)
 const altMod=t.modificador||0
 const payN=hasRealCost?(first.quantidade||1):1
 return [...list,pay(isOrPair?[cost,altCost]:cost,then,fail,{
  ...(payN>1?{n:payN}:{}),
  ...(t.recusa?{refuse:t.recusa}:{}),
  ...(alt?{alternative:alt,mod:altMod,pass:steps(d.sucesso,secText,tts)}:{})
 }),...after]
}

function findSection(c,tts,spot,amount){
 if(c.modo==='espaço')return c.secoes.find(z=>z.rotulo===spot)
 if(c.modo==='escolha'){
  const s=c.secoes[0]
  return s&&(!spot||s.rotulo===spot)?s:undefined
 }
 if(c.modo==='perdição no espaço'){
  const label=bandFor(tts,amount)
  return (label&&c.secoes.find(z=>z.rotulo===label))||c.secoes.find(z=>matchBandLabel(z.rotulo,amount))
 }
 if(c.modo==='terror na vizinhança')return c.secoes.find(z=>matchBandLabel(z.rotulo,amount))
}
export function expansionSection(tts,spot,amount){
 const c=scripts[tts],s=c&&findSection(c,tts,spot,amount)
 if(s)return compileSection(tts,s,c.secoes)
}
// Texto impresso do trecho que vale agora. `index` lê a opção escolhida em cartas de escolha.
export function sectionText(tts,spot,amount,index){
 const c=scripts[tts],s=c&&(index?c.secoes.find(z=>z.indice===index):findSection(c,tts,spot,amount))
 return s?{title:s.rotulo,text:s.texto_integral}:undefined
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
