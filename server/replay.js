// Ferramenta local de diagnóstico. Nunca anexar o registro à vista pública.
import {createHash} from 'node:crypto'
import {apply,check} from './engine.js'
import {capture,playback} from './random.js'

const digest=g=>createHash('sha256').update(JSON.stringify(g)).digest('hex')
export function recordCommand(game,seat,command){
 const input=JSON.parse(JSON.stringify(command))
 const before=digest(game)
 const {result,samples}=capture(()=>apply(game,seat,input))
 return {game:result,trace:{format:1,before,seat,command:input,samples,after:digest(result)}}
}
export function replayCommand(game,trace){
 check(trace?.format===1&&Array.isArray(trace.samples),'Formato de reprodução inválido')
 check(trace.before===digest(game),'Estado inicial diferente do registro')
 const next=playback(trace.samples,()=>apply(game,trace.seat,structuredClone(trace.command)))
 check(trace.after===digest(next),'Resultado diferente do registro')
 return next
}
