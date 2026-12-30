// Na raiz do projeto: node revisao/contrato/verificar.mjs
import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {measureWeb} from './web.mjs'
import {measureBrain,brainMeta} from './cerebros.mjs'
import {assessWeb,assessBrain} from './avaliar.mjs'

const raw = readFileSync('revisao/contrato/vetores.json','utf8')
const {contractVersion,profileId,referenceNamespace,pool,manipulation} = JSON.parse(raw)
assert.deepEqual([contractVersion,profileId,referenceNamespace],['0.1.0','official','ahb3.pt11'])
const terms = new Map(readFileSync('revisao/faq/termos.tsv','utf8').trim().split(/\r?\n/).map(line=>{
  const [key,,pt] = line.split('\t')
  return [key,pt]
}))
for (const [list,prefix,size] of [[pool,'P',46],[manipulation,'F',15]]) {
  assert.deepEqual(list.map(x=>x.id).sort(),Array.from({length:size},(_,i)=>prefix+String(i+1).padStart(2,'0')))
}
const cases = [...pool.map(p=>({p})),...manipulation.map(f=>({p:pool.find(p=>p.id===f.pool),f}))]
const inputs = cases.map(({p,f})=>{
  assert.ok(p && Number.isInteger(p.maximum) && p.maximum>0)
  assert.ok(terms.has('skill.'+p.skill) && terms.has('action.'+p.action))
  if (f && !f.select) {
    assert.ok(f.rolled.every(v=>Number.isInteger(v) && v>=1 && v<=6))
    if (!f.reject) {
      assert.equal(f.after.length,f.rolled.length)
      assert.equal(f.effective.length,f.rolled.length)
    }
    for (const die of f.dieIds ?? []) assert.ok(/^d[1-9]\d*$/.test(die) && Number(die.slice(1))<=f.rolled.length)
  }
  // Os adaptadores não recebem os resultados esperados ou o relatório do piloto.
  const {actor,target,owned} = p
  const {id,rolled,select,activate,automatic,dieIds,replaceWith,rerollSource,additional,doom} = f ?? {}
  return {id:id ?? p.id,actor,target,owned:owned.concat(additional ?? []),
    action:terms.get('action.'+p.action),doom:doom ?? Number(p.action==='ward')*(actor===708400?2:1),
    rolled,select,activate,automatic,dieIds,replaceWith,rerollSource}
})
const controls = inputs.filter(p=>['F04','F05','F06'].includes(p.id))
  .map(p=>({...p,id:p.id+'six',rolled:[6]}))
const all = [...inputs,...controls]
const customBase = process.env.AH_BASE_DIR || null
const meta = {js: brainMeta('js'), lua: brainMeta('lua')}
assert.equal(meta.js.origem, meta.lua.origem, 'Origem divergente entre JS e Lua')
assert.equal(meta.js.projecao_acervo_versao, meta.lua.projecao_acervo_versao, 'Versão de projeção divergente entre JS e Lua')
assert.equal(meta.js.projecao_manipulacao_versao, meta.lua.projecao_manipulacao_versao, 'Versão de manipulação divergente entre JS e Lua')
if (customBase) {
  console.log('Base isolada verificada:', customBase, 'origem=' + meta.js.origem.slice(0, 12), 'projecao_acervo_versao=' + meta.js.projecao_acervo_versao, 'projecao_manipulacao_versao=' + meta.js.projecao_manipulacao_versao)
}
const adapters = ['web','js','lua']
const observations = {
  web:Object.fromEntries(all.map(p=>[p.id,measureWeb(p)])),
  js:measureBrain(all,'js'),
  lua:measureBrain(all,'lua')
}
const rows = cases.map(({p,f},i)=>{
  const input = inputs[i]
  const {id} = input
  const row = {id,input,reference:f ?? p}
  for (const name of adapters) {
    const o = observations[name][id]
    assert.ok(o,id+' '+name)
    const control = observations[name][id+'six']
    if (control) o.six = control
    const assess = name==='web'?assessWeb:assessBrain
    row[name] = assess(p,f,o,terms.get('skill.'+p.skill),input.action)
  }
  row.parity = equal(row.js.observed,row.lua.observed)
  return row
})
const summary = {}
for (const name of adapters) {
  for (const prefix of ['P','F']) {
    const group = rows.filter(r=>r.id.startsWith(prefix))
    const count = {confere:0,diverge:0,parcial:0,nao_observado:0}
    for (const r of group) count[r[name].status]++
    summary[name+' '+prefix]=count
  }
}
const parity = rows.filter(r=>r.parity).length
const report = {contractVersion,profileId,referenceNamespace,
  baseDir: customBase || 'private/biblioteca',
  originSHA256: meta.js.origem,
  projectionVersion: meta.js.projecao_acervo_versao,
  manipulationVersion: meta.js.projecao_manipulacao_versao,
  vectorsSHA256:createHash('sha256').update(raw).digest('hex'),summary,parity,rows}
const labels = ['caso','ambiente','resultado','campo','esperado','observado']
const lines = [labels.join('\t')]
for (const row of rows) for (const name of adapters) {
  const {status,errors} = row[name]
  for (const e of errors.length?errors:[null]) {
    lines.push([row.id,name,status,e?.field,JSON.stringify(e?.expected),JSON.stringify(e?.actual)].join('\t'))
  }
}
mkdirSync('artifacts',{recursive:true})
const suffix = customBase ? '-candidata' : ''
writeFileSync(`artifacts/contrato-testes${suffix}.json`,JSON.stringify(report,null,2)+'\n')
writeFileSync(`artifacts/contrato-testes${suffix}.tsv`,lines.join('\n')+'\n')
console.table(summary)
console.log('Paridade JS/Lua nos campos observados: '+parity+'/'+rows.length)
for (const name of adapters) {
  console.log(name,rows.filter(r=>r[name].errors.length).map(r=>r.id).join(' '))
}
if (parity!==rows.length || rows.some(r=>adapters.some(k=>r[k].errors.length))) process.exitCode=1
else if (rows.some(r=>adapters.some(k=>r[k].status!=='confere'))) process.exitCode=2
