// Manto Esfarrapado e Discreta impedem o engajamento, e não a ativação. O espreitador preparado resolve o próprio verso.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,catalog,join,lobby,view} from '../server/engine.js'
import {installed} from '../server/library.js'
const skip={skip:!installed}
const {cards}=installed?JSON.parse(readFileSync('private/game.json','utf8')):{cards:{}}
const AQUI='Clube do Tique-Taque',LONGE='Estação Ferroviária',MANTO=565002,SUMO=952900,MASCARADOS=953200
const keyOf=tts=>Object.keys(cards).find(k=>cards[k].tts===tts)||'reserve-'+tts
function fase({heroes=['jenny-barnes','michael-mcglen'],spots=[AQUI,LONGE],manto=[],discreta=[],monstros=[{}],perdicoes=0}={}){
 let g=lobby('MANTO');heroes.forEach((_,i)=>join(g,'J'+i));g.players.forEach((p,i)=>p.hero=null)
 g=apply(g,0,{a:'scenario',scenario:'approach_of_azathoth'})
 for(let i=heroes.length-1;i>=0;i--)g=apply(g,i,{a:'hero',hero:heroes[i],choice:0})
 g=apply(g,0,{a:'start',expanded:true})
 Object.assign(g,{leader:0,turn:0,phase:1,done:[],question:null,steps:[],test:null,story:null})
 g.players.forEach((p,i)=>Object.assign(p,{assets:discreta.includes(i)?['Discreta']:[],gear:{},spot:spots[i]}))
 g.tokens=Array.from({length:perdicoes},(_,j)=>({id:'p'+j,type:'Perdição',spot:AQUI,angle:0}))
 if(perdicoes>=3)g.tokens.push({id:'an',type:'Anomalia',spot:catalog.spots[AQUI][2],angle:0})
 g.table=g.table.filter(c=>!['Mapa','Mão','Vitrine'].includes(c.zone))
 for(const i of manto)g.table.push({id:'manto'+i,key:keyOf(MANTO),zone:'Mão',owner:i,side:'front',spot:null,angle:0})
 monstros.forEach((m,j)=>g.table.push({id:'m'+j,key:keyOf(m.tts||SUMO),zone:'Mapa',owner:null,spot:AQUI,angle:0,damage:0,side:'back',...m.x}))
 g=apply(g,0,{a:'monsters'})
 while(g.question?.type==='pick')g=apply(g,g.question.seat,{a:'answer',nonce:g.question.nonce,value:g.question.options[0][0]})
 return g
}
const perdicao=g=>g.tokens.filter(t=>t.type==='Perdição'&&t.spot===AQUI).length,m=(g,j=0)=>g.table.find(c=>c.id==='m'+j)
test('Com o Manto, o Sumo Sacerdote não engaja, fica no espaço e coloca a perdição',skip,()=>{
 const g=fase({manto:[0]})
 assert.equal(m(g).engaged??null,null);assert.equal(m(g).spot,AQUI);assert.equal(perdicao(g),1)
 assert.ok(view(g,0).table.some(c=>c.id==='m0'&&c.spot===AQUI));assert.match(g.log.map(x=>x.text).join('\n'),/Sumo Sacerdote · perdição em Clube do Tique-Taque/)
})
test('Sem o Manto, ele engaja e não coloca perdição',skip,()=>{const g=fase();assert.equal(perdicao(g),0)})
test('Com dois investigadores no espaço, o monstro engaja quem não tem o Manto',skip,()=>{
 const g=fase({manto:[0],spots:[AQUI,AQUI]});assert.equal(perdicao(g),0)
 assert.ok(g.question?.seat===1||g.players[1].stats.Vida<fase({spots:[LONGE,LONGE]}).players[1].stats.Vida)
})
test('Dois espreitadores ativam; o exausto só se prepara',skip,()=>{
 assert.equal(perdicao(fase({manto:[0],monstros:[{},{tts:MASCARADOS}]})),2)
 const g=fase({manto:[0],monstros:[{x:{exhausted:true,side:'front'}}]});assert.equal(perdicao(g),0);assert.equal(!!m(g).exhausted,false)
})
test('Com Discreta, o espreitador também ativa',skip,()=>{
 for(const tts of [SUMO,MASCARADOS]){const g=fase({heroes:['wendy-adams-re','agnes-baker'],discreta:[0],spots:[AQUI,AQUI],monstros:[{tts}]});assert.equal(m(g).engaged??null,null);assert.equal(perdicao(g),1)}
})
test('Com anomalia, o histórico diz que a perdição foi para a ficha do cenário',skip,()=>{
 const g=fase({manto:[0],perdicoes:3});assert.equal(perdicao(g),3);assert.equal(g.track.Perdição,1)
 assert.match(g.log.map(x=>x.text).join('\n'),/Sumo Sacerdote .* foi para a ficha do cenário, que tem 1/)
})
