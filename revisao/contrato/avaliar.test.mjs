import {test} from 'node:test'
import assert from 'node:assert/strict'
import {assessWeb,assessBrain} from './avaliar.mjs'
import vectors from './vetores.json' with {type:'json'}

const face = id=>vectors.manipulation.find(x=>x.id===id)
const pool = id=>vectors.pool.find(x=>x.id===id)
const roll = {skill:'Determinação',actualSkill:'Determinação',actualAction:'Atacar',
  maximum:2,actualCount:2,capacity:2,hands:2,actualHands:2,selected:['esp'],actualSelection:['esp'],
  draws:2,tapeMatches:true,previewUnchanged:true,threshold:5,drawsAfterRoll:0,reject:null}
const f01 = {...roll,hits:2,score:[2,0],afterHits:3,after:[2,1],effective:[6,5],
  hasFailedDie:true,offered:true,caseUsed:true}
const web = changes=>assessWeb(pool('P15'),face('F01'),{...f01,...changes},'Determinação','Atacar')
const fields = changes=>web(changes).errors.map(e=>e.field)

test('F01 distingue contribuições individuais com total idêntico',()=>{
  assert.equal(web({}).status,'confere')
  assert.deepEqual(fields({score:[1,1],hasFailedDie:false}),['score','hasFailedDie'])
  assert.deepEqual(fields({after:[1,2]}),['after'])
})
test('um novo sorteio ou custo não registrado invalida a alteração',()=>{
  assert.deepEqual(fields({drawsAfterRoll:1,caseUsed:false}),['drawsAfterRoll','caseUsed'])
})
test('mesmo máximo não basta quando a seleção ou execução muda',()=>{
  assert.deepEqual(fields({actualCount:1,actualSelection:[]}),['actualCount','actualSelection'])
  assert.deepEqual(fields({actualHands:3}),['legalHands'])
})
test('a recusa de mãos deve ocorrer na prévia e no comando sem alterar o estado',()=>{
  const f=face('F14')
  const r=assessWeb(pool(f.pool),f,{previewReject:f.reject,reject:null,draws:1,unchanged:false})
  assert.deepEqual(r.errors.map(e=>e.field),['reject','unchanged','draws'])
})
test('planos idênticos podem errar o máximo e não provam uma recusa',()=>{
  const obs={skill:'Força',maximum:12}
  assert.equal(assessBrain(pool('P40'),null,obs,'Força').status,'diverge')
  assert.equal(assessBrain(pool('P40'),face('F14'),obs,'Força').status,'nao_observado')
})
test('oferta de Kate é parcial e o alias posterior é diagnosticado',()=>{
  const h={card:708900,optional:true,effects:[{op:'alterar_dado',amount:1,value:1,replace:true}]}
  const obs={skill:'Observação',maximum:4,plan:{ok:true},before:[h],late:[],rerollOptions:['pista']}
  const run=()=>assessBrain(pool('P43'),face('F07'),obs,'Observação')
  assert.equal(run().status,'parcial')
  obs.late.push(h)
  assert.deepEqual(run().errors.map(e=>e.field),['lateReplacement'])
})
test('validação explícita de seleção em F14 acusa aceitação indevida e aprova recusa de mãos',()=>{
  const f=face('F14')
  const okObs={skill:'Força',maximum:7,selectionValidation:{valida:false,recusa:'hands_exceeded',maos_necessarias:4,maos_max:2}}
  const resOk=assessBrain(pool(f.pool),f,okObs,'Força')
  assert.equal(resOk.status,'parcial')
  assert.deepEqual(resOk.errors,[])
  const badObs={skill:'Força',maximum:7,selectionValidation:{valida:true,maos_necessarias:4,maos_max:2}}
  const resBad=assessBrain(pool(f.pool),f,badObs,'Força')
  assert.equal(resBad.status,'diverge')
  assert.deepEqual(resBad.errors.map(e=>e.field),['selectionValid','selectionReject'])
})
