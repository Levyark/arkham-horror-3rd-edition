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
test('manipulação stateless em F01, F09 e F12 acusa divergências reais e preserva escopo parcial',()=>{
  const h565={card:565013,optional:true,effects:[{op:'alterar_dado',amount:1,value:1,replace:false}]}
  const hShot={card:565000,optional:false,effects:[{op:'registrar_efeito_passivo',type:'seis_vale_dois_sucessos'}]}
  const f1=face('F01')
  const baseF1={skill:'Determinação',maximum:2,hasFailedDie:true,plan:{ok:true},roll:[h565,hShot],post:[h565,hShot],
    manipulation:{ok:true,reject:null,unchanged:false,score:[2,0],effective:[6,5],after:[2,1],cluesSpent:0,drawsAfterRoll:0}}
  assert.equal(assessBrain(pool(f1.pool),f1,baseF1,'Determinação').status,'parcial')
  assert.deepEqual(assessBrain(pool(f1.pool),f1,baseF1,'Determinação').errors,[])
  const badF1={...baseF1,manipulation:{...baseF1.manipulation,after:[1,2],drawsAfterRoll:1}}
  assert.deepEqual(assessBrain(pool(f1.pool),f1,badF1,'Determinação').errors.map(e=>e.field),['manipAfter','manipDrawsAfterRoll'])

  const h7085={card:708500,optional:true,effects:[{op:'alterar_dado',amount:'igual_perdicao_espaco',value:1,replace:false}]}
  const f12=face('F12')
  const okF12={skill:'Conhecimento',maximum:4,plan:{ok:true},roll:[h7085],post:[h7085],
    manipulation:{ok:false,reject:'invalid_target',unchanged:true,drawsAfterRoll:0}}
  assert.equal(assessBrain(pool(f12.pool),f12,okF12,'Conhecimento').status,'parcial')
  assert.deepEqual(assessBrain(pool(f12.pool),f12,okF12,'Conhecimento').errors,[])
  const badF12={...okF12,manipulation:{ok:true,reject:null,unchanged:false,drawsAfterRoll:0}}
  assert.deepEqual(assessBrain(pool(f12.pool),f12,badF12,'Conhecimento').errors.map(e=>e.field),['manipOk','manipReject','manipUnchanged'])

  const h7040={card:704000,optional:false,effects:[{op:'alterar_dado',amount:'todos',value:1,replace:false}]}
  const f9=face('F09')
  const okF9={skill:'Observação',maximum:3,plan:{ok:true},early:[],roll:[h7040],post:[h7040],
    manipulation:{ok:true,reject:null,unchanged:false,effective:[6,5,4],after:[1,0,0],drawsAfterRoll:0,
      prematureConfirmReject:'mandatory_pending',confirmedPassed:true,confirmedFailureTriggers:[]}}
  assert.equal(assessBrain(pool(f9.pool),f9,okF9,'Observação').status,'parcial')
  assert.deepEqual(assessBrain(pool(f9.pool),f9,okF9,'Observação').errors,[])
  const badF9={...okF9,manipulation:{...okF9.manipulation,prematureConfirmReject:null,confirmedFailureTriggers:[703700]}}
  assert.deepEqual(assessBrain(pool(f9.pool),f9,badF9,'Observação').errors.map(e=>e.field),['prematureConfirmReject','confirmedFailureReaction703700'])
})
