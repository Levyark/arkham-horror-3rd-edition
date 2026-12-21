import {AsyncLocalStorage} from 'node:async_hooks'
import * as crypto from 'node:crypto'

// Somente a simulação local fornece um contexto. Sessões normais usam o SO.
const context=new AsyncLocalStorage()
function sample(kind,generate){
 const run=context.getStore()
 if(!run)return generate()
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
