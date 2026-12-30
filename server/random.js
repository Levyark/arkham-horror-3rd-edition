import {AsyncLocalStorage} from 'node:async_hooks'
import * as crypto from 'node:crypto'

// Somente a simulação local fornece um contexto. Sessões normais usam o SO.
const context=new AsyncLocalStorage()
function sample(kind,generate){
 const run=context.getStore()
 if(!run)return generate()
 if(run.hypothetical){
  if(kind==='nonce'){run.used.nonces++;return 'sim-nonce-'+run.used.nonces}
  if(kind==='piece'){run.used.pieces++;return 'sim-piece-'+run.used.pieces}
  if(kind==='int/1/7'&&run.diceIndex<run.dice.length){
   const value=run.dice[run.diceIndex++]
   run.used.dice.push(value)
   return value
  }
  if(run.sampleIndex<run.samples.length){
   const entry=run.samples[run.sampleIndex++]
   if(entry?.kind!==kind){
    const e=new Error('Amostra hipotética incompatível · '+kind)
    e.reasonCode='missing_hypothesis'
    throw e
   }
   run.used.samples.push(entry)
   return entry.value
  }
  const e=new Error('A simulação requer hipótese declarada para '+kind)
  e.reasonCode='missing_hypothesis'
  throw e
 }
 if(run.playback){
  const entry=run.samples[run.index++]
  if(entry?.kind!==kind)throw Error('Sequência aleatória incompatível · '+kind)
  return entry.value
 }
 const value=generate()
 run.samples.push({kind,value})
 return value
}
export function randomInt(min,max){
 if(max===undefined){max=min;min=0}
 const n=sample('int/'+min+'/'+max,()=>crypto.randomInt(min,max))
 if(!Number.isSafeInteger(n)||n<min||n>=max)throw Error('Sorteio fora do intervalo')
 return n
}
export const randomUUID=()=>sample('nonce',()=>crypto.randomUUID())
export const pieceID=()=>sample('piece',()=>crypto.randomBytes(10).toString('hex'))

export function capture(run){
 const samples=[]
 const result=context.run({samples},run)
 return {samples,result}
}
export function playback(samples,run){
 const tape={samples,index:0,playback:true}
 const result=context.run(tape,run)
 if(tape.index!==samples.length)throw Error('Sorteios não consumidos')
 return result
}
export function withHypotheses(hypotheses,run){
 const dice=Array.isArray(hypotheses?.dice)?hypotheses.dice.slice():[]
 for(const d of dice){
  if(!Number.isInteger(d)||d<1||d>6){
   const e=new Error('Dado hipotético inválido: '+d)
   e.reasonCode='invalid_target'
   throw e
  }
 }
 const samples=Array.isArray(hypotheses?.samples)?hypotheses.samples.map(s=>({...s})):[]
 const store={hypothetical:true,dice,diceIndex:0,samples,sampleIndex:0,used:{dice:[],samples:[],nonces:0,pieces:0}}
 const result=context.run(store,run)
 return {result,used:store.used}
}
