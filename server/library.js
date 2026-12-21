import {resourcePath} from './paths.js'
// Projeção em memória. Nunca alteramos o catálogo importado, os arquivos do mod ou
// as pilhas de salas existentes. Só as fichas e os bens iniciais têm uma URL pública.
import {existsSync,readFileSync} from 'node:fs'
const root=resourcePath('private/biblioteca')+'/'
const read=name=>JSON.parse(readFileSync(root+name+'.json','utf8'))
export const installed=['biblioteca','habilidades','encontros','mundo'].every(n=>existsSync(root+n+'.json'))
export const skills=installed?read('habilidades'):{cartas:{},habilidades:{}}
export const world=installed?read('mundo'):{monstros:{},condicoes:{},manchetes:{}}
export const scripts=installed?read('encontros').cartas:{}
export const publicArt=new Map()
const images=new Map()
export const cardFile=file=>images.get(file)||resourcePath('private/cards/'+file)
const printed=Object.values(skills.cartas)
const lookup=(kind,name)=>printed.find(x=>x.tipo_carta===kind&&x.nome===name)?.tts
const heroes=[
 [991100,'silas-marsh-levyark','silas-marsh',3,['Rede de Pesca','Arpão'],['Espírito Aventureiro','Camisa de Flanela']],
 [991300,'peter-chamine-promocional','peter-chamine',1,['Duque'],['Violão do Peter','Sonhos Sombrios']],
 [992600,'bob-jenkins','bob-jenkins',3,['Moedas Amaldiçoadas'],['Suborno','Exposição']],
 [993000,'nathaniel-cho','nathaniel-cho',2,['Campeão','Luvas de Boxe'],['Cruzado','Jab']]
]
function art(t,side,visible=false){
 const path=t.sides[side]?.image
 if(!path)return
 if(!/^[a-z0-9_-]+$/i.test(path))throw Error('Imagem inválida · '+t.tts)
 const name='tts-'+t.tts+'-'+side+'.png'
 const file=root+'faces/'+path+'.png'
 if(visible)publicArt.set('/art/'+name,file)
 else images.set(name,file)
 return name
}
export function integrate(catalog,cards,decks){
 if(!installed)return decks
 const data=read('biblioteca').cards
 const expanded=structuredClone(decks)
 const active=new Set(Object.values(cards).map(c=>c.tts))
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
 for(const h of Object.values(people))h.tts=lookup('investigador',h.name)
 for(const a of Object.values(assets))a.tts=lookup('bem inicial',a.name)
 for(const [tts,id,identity,money,fixed,options] of heroes){
  const t=data[tts],def=skills.cartas[tts],a=def.atributos
  const faces=['Face','Back'].map((side,j)=>({side:j?'back':'front',label:j?'Verso':'Frente',image:art(t,side,true),text:t.sides[side].text,tts}))
  people[id]={id,identity,tts,money,fixed,choices:options.map(n=>[n]),assets:[...fixed,...options],
   variant:id!==identity,name:def.nome,occupation:a.ocupacao,expansion:'Mod',portrait:people[identity]?.portrait||faces[0].image,
   faces,roles:[],health:a.vida,sanity:a.sanidade,skills:a.proficiencias,focusLimit:String(a.limite_concentracao),ability:faces[0].text.split('Limite de Concentração')[0].trim()}
 }
 for(const def of printed.filter(t=>t.tipo_carta==='bem inicial'&&!assets[t.nome])){
  const t=data[def.tts]
  assets[def.nome]={tts:t.tts,name:def.nome,image:art(t,'Face',true),text:t.sides.Face.text,type:def.atributos.tipo_impresso.split(' —')[0],traits:def.atributos.tracos}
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
 catalog.expansions=true
 return expanded
}
export function printedStats(tts){
 const c=skills.cartas[tts],a=c?.atributos
 if(!a)return {}
 const line=a.tipo_impresso||''
 return {tts,type:line.split(' —')[0],hp:a.vida||0,san:a.sanidade||0,hands:a.maos||0,
  ...(a.custo_horror?{cost:a.custo_horror}:{}),
  common:line.includes('Comum'),curiosity:line.includes('Curiosidade'),weapon:line.includes('Arma'),price:a.custo||0,
  hint:c.habilidades.map(id=>skills.habilidades[id].aviso).join(' ')}
}
