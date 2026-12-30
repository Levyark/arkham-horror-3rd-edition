// Cenários deterministas em memória. Preparação adaptada de tests/correcoes-pistas-vizinhanca-armas.test.js.
import {readFileSync} from 'node:fs'
import {apply,join,lobby,view,preview,image} from '../../server/engine.js'
export {view,preview,image}
export const log=console.log, EST='Estação Ferroviária', GAZ='Gazeta de Arkham'
export const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
const mundo=JSON.parse(readFileSync('private/biblioteca/mundo.json','utf8')).monstros
export const keyOf=tts=>Object.keys(cards).find(k=>cards[k].tts===tts)||(mundo[tts]?'reserve-':'tts-')+tts
export const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
export function reset(g) {
  g=structuredClone(g)
  Object.assign(g,{leader:0,turn:0,question:null,steps:[],test:null,story:null,phase:0,done:[]})
  g.players.forEach((p,i)=>{
    Object.assign(p,{assets:[],gear:{},focus:[],condition:null,mood:null,used:[],spot:i?GAZ:EST})
    Object.assign(p.stats,{Pistas:0,Espólios:0,Atraso:0,Dinheiro:3})
  })
  g.tokens=g.tokens.filter(t=>!['Perdição','Pista','Anomalia'].includes(t.type))
  g.table=g.table.filter(c=>!['Mapa','Mão','Vitrine'].includes(c.zone))
  return g
}
export function mesa(hero='jenny-barnes',sc='approach_of_azathoth',clean=true){
  let g=lobby('FAQ')
  join(g,'A');join(g,'B')
  g=play(g,'scenario',{scenario:sc})
  g=play(g,'hero',{hero:hero==='michael-mcglen'?'jenny-barnes':'michael-mcglen',choice:0},1)
  g=play(g,'hero',{hero,choice:0})
  g=play(g,'start',{expanded:true})
  return clean?reset(g):g
}
export function hand(g,tts,owner=0,extra={}){
 const key=keyOf(tts)
 for(const pile of Object.values(g.piles)){const j=pile.indexOf(key);if(j>=0)pile.splice(j,1)}
 g.table=g.table.filter(c=>c.key!==key)
 g.table.push({key,id:'mao-'+tts,owner,zone:'Mão',side:'front',spot:null,angle:0,...extra})
 return g
}
export function monster(g,tts,extra={}){
 let c={key:keyOf(tts),id:'m1',spot:g.players[0].spot,zone:'Mapa',owner:null,engaged:0,exhausted:false,damage:0,angle:0,...extra}
 c.side=c.engaged==null?'back':'front'
 g.table.push(c);return g
}
export function codex(g,n,side='front'){
 const key=Object.keys(cards).find(k=>cards[k].deck==='arquivo'&&cards[k].name===String(n))
 if(!key)throw Error('Códice '+n)
 g.piles.arquivo=g.piles.arquivo.filter(k=>k!==key)
 g.table=g.table.filter(c=>c.key!==key)
 g.table.push({key,id:'cod'+n,zone:'Códice',side,owner:null,spot:null,angle:0});return g
}
export function doom(g,n=1){for(let i=0;i<n;i++)g.tokens.push({id:'p'+i,type:'Perdição',spot:EST,angle:0});return g}
export function myth(g,n){g.phase=3;g.bag=[n];return play(g,'myth')}
export function pick(g,re){let v=g.question.options.find(o=>re.test(o.join(' ')));if(!v)throw Error(JSON.stringify(g.question));return play(g,'answer',{nonce:g.question.nonce,value:v[0]},g.question.seat)}
export function encounter(g,tts,spot){
 g.players[0].spot=spot;g.phase=2;g.done=[]
 hand(g,tts,0,{side:'back',encounter:spot})
 return play(g,'story',{id:'mao-'+tts})
}
export const choose=(g,value)=>play(g,'storyChoice',{value,expected:g.revision})
export const step=g=>view(g,0).story
export function faces(g,...dice){g=structuredClone(g);g.roll.dice=dice;g.roll.hits=dice.filter(n=>n>=g.roll.threshold).length;return g}
