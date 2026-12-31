import {resourcePath} from './paths.js'
// Projeção em memória. Nunca alteramos o catálogo importado, os arquivos do mod ou
// as pilhas de salas existentes. Só as fichas (investigadores e cenários) e os bens iniciais têm URL pública.
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {SCENARIO_SPECS,ADORADOR_TTS,LODGE_TTS,SPIRIT_TTS,OBANNION_TTS,SHELDON_TTS,DEEP_ONE_TTS,MOON_BEAST_TTS,THRALL_TTS,EPIC_SET,BASE_DISTRICT_LABELS,loadScenarioCatalog} from './scenarios-data.js'
const artRoot=process.env.AH_ART_ROOT?resolve(process.env.AH_ART_ROOT,'biblioteca')+'/':resourcePath('private/biblioteca')+'/'
const root=(process.env.AH_BASE_DIR?resolve(process.env.AH_BASE_DIR):resourcePath('private/biblioteca'))+'/'
const read=name=>JSON.parse(readFileSync(root+name+'.json','utf8'))
export const installed=['biblioteca','habilidades','encontros','mundo'].every(n=>existsSync(root+n+'.json'))
export const skills=installed?read('habilidades'):{cartas:{},habilidades:{}}
export const world=installed?read('mundo'):{monstros:{},condicoes:{},manchetes:{}}
export const scenarioPools={}
export const scripts=installed?read('encontros').cartas:{}
export const publicArt=new Map()
export const cardArtStems=new Map()
export let bibCards={}
const images=new Map()
let externalCardResolver=null
export const setCardResolver=fn=>{externalCardResolver=typeof fn==='function'?fn:null}
const defaultCardRoot=()=>process.env.AH_ART_ROOT?resolve(process.env.AH_ART_ROOT,'cards')+'/':resourcePath('private/cards')+'/'
export const cardFile=file=>{
 if(externalCardResolver){
  const hit=externalCardResolver(file)
  if(hit?.path)return hit.path
 }
 return images.get(file)||defaultCardRoot()+file
}
const printed=Object.values(skills.cartas)
const lookup=(kind,name)=>printed.find(x=>x.tipo_carta===kind&&x.nome===name)?.tts
const heroes=[
 [991100,'silas-marsh-levyark','silas-marsh',3,['Rede de Pesca','Arpão'],['Espírito Aventureiro','Camisa de Flanela']],
 [991300,'peter-chamine-promocional','peter-chamine',1,['Duque'],['Violão do Peter','Sonhos Sombrios']],
 [992600,'bob-jenkins','bob-jenkins',3,['Moedas Amaldiçoadas'],['Suborno','Exposição'],['Guardião','Rebelde']],
 [993000,'nathaniel-cho','nathaniel-cho',2,['Campeão','Luvas de Boxe'],['Cruzado','Jab'],['Guardião','Rebelde']]
]
function art(t,side,visible=false){
 const path=t.sides[side]?.image
 if(!path)return
 if(!/^[a-z0-9_-]+$/i.test(path))throw Error('Imagem inválida · '+t.tts)
 const name='tts-'+t.tts+'-'+side+'.png'
 const file=artRoot+'faces/'+path+'.png'
 cardArtStems.set('tts-'+t.tts+'-'+side,path)
 if(visible)publicArt.set('/art/'+name,file)
 else images.set(name,file)
 return name
}
export function integrate(catalog,cards,decks){
 if(!installed)return decks
 const data=read('biblioteca').cards
 bibCards=data
 const expanded=structuredClone(decks)
 const active=new Set(Object.values(cards).map(c=>c.tts))
 // Marcar cartas de monstros épicos do arquivo (#19, #28, #39, #40)
 for(const c of Object.values(cards)){
  if(c.deck==='arquivo'&&EPIC_SET.has(c.tts))c.epic=true
 }
 // Baralho separado. O anfitrião pode testar um exemplar sem vazar a face encoberta.
 const reserve=new Map()
 for(const m of Object.values(world.monstros)){
  if(active.has(m.tts))continue
  const t=data[m.tts],key='reserve-'+m.tts,hidden=m.palavras_chave.includes('encoberto')
  const name=hidden?t.sides.Back.text.split('\n')[0].trim():m.nome
  cards[key]={tts:m.tts,deck:'monstros',name:m.nome,backName:name,reserve:true,hidden,
   front:art(t,'Face'),back:art(t,'Back')}
  if(!reserve.has(name))reserve.set(name,[])
  reserve.get(name).push(key)
 }
 catalog.reserve=[...reserve.keys()].sort((a,b)=>a.localeCompare(b,'pt-BR'))
 const {people,assets,locs,labels}=catalog
 Object.assign(labels,BASE_DISTRICT_LABELS)
 for(const h of Object.values(people))h.tts=lookup('investigador',h.name)
 for(const a of Object.values(assets))a.tts=lookup('bem inicial',a.name)
 for(const [tts,id,identity,money,fixed,options,roles=[]] of heroes){
  const t=data[tts],def=skills.cartas[tts],a=def.atributos
  const faces=['Face','Back'].map((side,j)=>({side:j?'back':'front',label:j?'Verso':'Frente',image:art(t,side,true),text:t.sides[side].text,tts}))
  people[id]={id,identity,tts,money,fixed,choices:options.map(n=>[n]),assets:[...fixed,...options],
   variant:id!==identity,name:def.nome,occupation:a.ocupacao,expansion:'Mod',portrait:people[identity]?.portrait||faces[0].image,
   faces,roles,health:a.vida,sanity:a.sanidade,skills:a.proficiencias,focusLimit:String(a.limite_concentracao),ability:faces[0].text.split('Limite de Concentração')[0].trim()}
 }
 for(const def of printed.filter(t=>t.tipo_carta==='bem inicial'&&!assets[t.nome])){
  const t=data[def.tts]
  assets[def.nome]={tts:t.tts,name:def.nome,image:art(t,'Face',true),text:t.sides.Face.text,type:printedType(def.atributos.tipo_impresso),traits:def.atributos.tracos}
  if(t.tts===993100)assets[def.nome].reverse={name:'Derrotado',type:'Talento',image:art(t,'Back',true),text:t.sides.Back.text}
 }
 assets.Derrotado={...assets['Campeão'].reverse,tts:993100}
 const types={item:'itens',aliado:'aliados','feitiço':'feiticos',especial:'especiais',manchete:'manchetes'}
 Object.assign(labels,{procurados:'Procurados',maculados:'Maculados',motivacao:'Motivado / Fatigado'})
 for(const t of Object.values(data)){
  if(active.has(t.tts))continue
  let deck=types[t.kind]
  if(t.kind==='encontro')deck=Object.hasOwn(locs,t.area)?t.area:t.deck.includes('As Ruas')?'ruas':null
  if(t.kind==='condição')deck=({Procurados:'procurados',Maculados:'maculados','Motivado / Fatigado':'motivacao','Pactos Obscuros (SOT)':'pactos'})[t.deck]
  if(!deck)continue
  const key='tts-'+t.tts
  const hidden={procurados:'Procurado',maculados:'Maculado',pactos:'Pacto Obscuro'}
  cards[key]={tts:t.tts,deck,name:hidden[deck]||t.name,front:art(t,'Face'),back:art(t,'Back'),extra:true}
  ;(expanded[deck]??=[]).push(key)
 }
 // Registrar baralhos dos 3 bairros adicionais do jogo base + 5 baralhos de Segredos da Ordem + 7 baralhos de Sob Ondas Tenebrosas (inclui Rotas de Viagem).
 const extraDistricts=['cidade_alta','zona_sul','universidade_do_miskatonic','french_hill','underworld','witch_house','unnamable','umbrais','village','shore','harbor','central','high_house','devil_reef','rotas_viagem']
 const extraDistrictBase={},extraDistrictExpanded={}
 for(const area of extraDistricts){
  extraDistrictBase[area]=[]
  extraDistrictExpanded[area]=[]
  for(const t of Object.values(data)){
   const isMatch=area==='umbrais'
    ?(t.kind==='encontro'&&t.deck==='Vizinhança - Os Umbrais')
    :area==='rotas_viagem'
    ?(t.kind==='encontro'&&t.deck==='Vizinhança - Rotas de Viagem')
    :(t.kind==='encontro'&&t.area===area)
   if(!isMatch)continue
   const key='tts-'+t.tts
   cards[key]??={tts:t.tts,deck:area,name:t.name,front:art(t,'Face'),back:art(t,'Back'),extra:true}
   const isExp=/\((CdN|SOT|SdO)\)/.test(t.deck||'')
   if(!isExp)extraDistrictBase[area].push(key)
   extraDistrictExpanded[area].push(key)
  }
 }
 // Registrar cenários (fichas, eventos, anomalias, terrores, monstros e reservados).
 const {scenarios,allSpots}=loadScenarioCatalog(catalog)
 catalog.scenarios=scenarios
 catalog.allSpots=allSpots
 catalog.extraMyth={8:{name:'Espalhar Terror',text:'Espalhe terror na vizinhança do espaço instável colocando uma ficha de terror e anexando a carta de cima do baralho de terrores à vizinhança.',count:0,image:'mito-8.webp'}}
 const isExpansionMonster=()=>false
 const exposeSheet=(key,tts,sheet)=>{
  const c=cards[key]
  return [['Face','front','Frente'],['Back','back','Verso']].map(([side,keySide,label])=>{
   const existing=c?.[keySide]
   const libStem=sheet?.sides?.[side]?.image
   if(existing){
    const name=existing.endsWith('.webp')?`tts-${tts}-${side}.webp`:existing
    const stem=existing.replace(/\.[^.]+$/,'')
    cardArtStems.set(`tts-${tts}-${side}`,stem)
    if(existsSync(cardFile(existing))){
     publicArt.set('/art/'+name,cardFile(existing))
     return {side:keySide,label,image:name,tts}
    }
    publicArt.set('/art/'+name,defaultCardRoot()+existing)
    return {side:keySide,label,image:name,tts}
   }
   if(libStem)cardArtStems.set(`tts-${tts}-${side}`,libStem)
   const name=art(sheet,side,false)
   if(!name)return null
   publicArt.set('/art/'+name,cardFile(name))
   return {side:keySide,label,image:name,tts}
  }).filter(Boolean)
 }
 for(const [id,spec] of Object.entries(SCENARIO_SPECS)){
  const sheet=data[spec.sheetTts]
  if(spec.useBaseGameDecks){
   if(catalog.scenarios[id]&&sheet)catalog.scenarios[id].faces=exposeSheet(spec.sheetKey,spec.sheetTts,sheet)
   continue
  }
  cards[spec.sheetKey]={tts:spec.sheetTts,deck:'cenario',name:spec.name,front:art(sheet,'Face'),back:art(sheet,'Back')}
  if(catalog.scenarios[id]&&sheet)catalog.scenarios[id].faces=exposeSheet(spec.sheetKey,spec.sheetTts,sheet)
  const eventos=[],setAsideEvents=[],innsmouthEvents=[],kingsportEvents=[]
  const asideEvSet=new Set(spec.setAsideEvents||[])
  const innSet=new Set(spec.innsmouthEvents||[])
  const kingSet=new Set(spec.kingsportEvents||[])
  for(const t of Object.values(data)){
   if(t.scenario!==spec.bookId||!t.event)continue
   const key='scen-'+id+'-ev-'+t.tts
   const doomSpaces=t.event.doom.flatMap(([sp,cnt])=>Array(Number(cnt)).fill(sp))
   cards[key]={tts:t.tts,deck:'eventos',name:t.name,nb:t.event.area,doom:doomSpaces,front:art(t,'Face'),back:art(t,'Back'),scenario:id}
   if(innSet.has(t.tts))innsmouthEvents.push(key)
   if(kingSet.has(t.tts))kingsportEvents.push(key)
   if(asideEvSet.has(t.tts))setAsideEvents.push(key)
   else eventos.push(key)
  }
  const anomalias=[]
  if(spec.anomalyDeck){
   const deckName='Anomalias - '+spec.anomalyDeck
   for(const t of Object.values(data)){
    if(t.kind!=='anomalia'||t.deck!==deckName)continue
    const key='scen-'+id+'-anom-'+t.tts
    cards[key]={tts:t.tts,deck:'anomalias',name:t.name,front:art(t,'Face'),back:art(t,'Back'),scenario:id}
    anomalias.push(key)
   }
  }
  const terrores=[]
  if(spec.terrorDeck){
   const deckName='Terror - '+spec.terrorDeck
   for(const t of Object.values(data)){
    if(t.kind!=='terror'||t.deck!==deckName)continue
    const key='scen-'+id+'-ter-'+t.tts
    cards[key]={tts:t.tts,deck:'terrores',name:t.name,front:art(t,'Face'),back:art(t,'Back'),scenario:id}
    terrores.push(key)
   }
  }
  const monsters=[]
  spec.monsterDeck.forEach((tts,idx)=>{
   const t=data[tts],m=world.monstros[tts],hidden=!!m?.palavras_chave?.includes('encoberto')
   const backName=hidden?(t.sides?.Back?.text||'').split('\n')[0].trim():(m?.nome||t.name)
   const key='scen-'+id+'-mon-'+idx+'-'+tts
   cards[key]={tts,deck:'monstros',name:m?.nome||t.name,backName,hidden,front:art(t,'Face'),back:art(t,'Back'),scenarioMonster:true,lodge:LODGE_TTS.has(tts),spirit:SPIRIT_TTS.has(tts),obannion:OBANNION_TTS.has(tts),sheldon:SHELDON_TTS.has(tts),deepOne:DEEP_ONE_TTS.has(tts),moonBeast:MOON_BEAST_TTS.has(tts),thrall:THRALL_TTS.has(tts),scenario:id}
   monsters.push(key)
  })
  const setAside={}
  for(const [group,list] of Object.entries(spec.setAsideMonsters||{})){
   setAside[group]=list.map((tts,idx)=>{
    const t=data[tts],m=world.monstros[tts],hidden=!!m?.palavras_chave?.includes('encoberto')
    const backName=hidden?(t.sides?.Back?.text||'').split('\n')[0].trim():(m?.nome||t.name)
    const key='scen-'+id+'-'+group+'-'+idx+'-'+tts
    cards[key]={tts,deck:'monstros',name:m?.nome||t.name,backName,hidden,front:art(t,'Face'),back:art(t,'Back'),scenarioMonster:true,adorador:ADORADOR_TTS.has(tts),lodge:LODGE_TTS.has(tts),spirit:SPIRIT_TTS.has(tts),obannion:OBANNION_TTS.has(tts),sheldon:SHELDON_TTS.has(tts),deepOne:DEEP_ONE_TTS.has(tts),moonBeast:MOON_BEAST_TTS.has(tts),thrall:THRALL_TTS.has(tts),scenario:id}
    return key
   })
  }
  const extraSpecials=(spec.extraSpecials||[]).map(tts=>'tts-'+tts).filter(key=>cards[key])
  scenarioPools[id]={
   sheetKey:spec.sheetKey,
   eventos,
   setAsideEvents,
   ...(innsmouthEvents.length||kingsportEvents.length?{setAsideEventGroups:{innsmouth:innsmouthEvents,kingsport:kingsportEvents}}:{}),
   anomalias,
   terrores,
   monsters,
   setAside,
   extraSpecials,
   districts:extraDistrictBase,
   districtsExpanded:extraDistrictExpanded,
  }
  void isExpansionMonster
 }
 catalog.expansions=true
 return expanded
}
// A carta impressa pode flexionar o tipo ("Aliada - Assassina do Sindicato", 36900).
function printedType(line){
 const type=line.split(' —')[0]
 return /^Aliad[oa]\b/.test(type)?'Aliado':type
}
export function printedStats(tts){
 const c=skills.cartas[tts],a=c?.atributos
 if(!a)return {}
 const line=a.tipo_impresso||''
 return {tts,type:printedType(line),hp:a.vida||0,san:a.sanidade||0,hands:a.maos||0,
  ...(a.custo_horror?{cost:a.custo_horror}:{}),
  common:line.includes('Comum'),curiosity:line.includes('Curiosidade'),tome:line.includes('Tomo')||(a.tracos||[]).includes('Tomo'),weapon:line.includes('Arma'),price:a.custo||0,
  hint:c.habilidades.map(id=>skills.habilidades[id].aviso).join(' ')}
}
