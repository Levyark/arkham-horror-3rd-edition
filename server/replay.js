// Ferramenta local de diagnóstico. Nunca anexar o registro à vista pública.
import {canonicalDigest} from './canonical.js'
import {apply,check,CONTRACT_VERSION,CONTENT_VERSION,OFFICIAL_PROFILE} from './engine.js'
import {capture,playback} from './random.js'

const digest=canonicalDigest
export function recordCommand(game,seat,command,opts={}){
 const input=JSON.parse(JSON.stringify(command))
 const before=digest(game)
 const {result,samples}=capture(()=>apply(game,seat,input,opts))
 const trainingExcluded=Boolean(result.trainingExcluded||result.manualExceptions?.length)
 return {game:result,trace:{format:1,before,seat,command:input,samples,after:digest(result),...(trainingExcluded?{trainingExcluded:true}:{})}}
}
export function replayCommand(game,trace,opts={}){
 check(trace?.format===1&&Array.isArray(trace.samples),'Formato de reprodução inválido')
 check(trace.before===digest(game),'Estado inicial diferente do registro')
 const next=playback(trace.samples,()=>apply(game,trace.seat,structuredClone(trace.command),opts))
 check(trace.after===digest(next),'Resultado diferente do registro')
 return next
}
export function exportTrainingSample(game,trace){
 check(game&&trace,'Registro de partida ausente para exportação.')
 check((game.profileId||OFFICIAL_PROFILE)===OFFICIAL_PROFILE,'Somente partidas do perfil oficial entram no treino oficial.','profile_mismatch')
 check(!game.trainingExcluded&&!(game.manualExceptions?.length)&&!trace.trainingExcluded,'Partidas ou comandos com exceção manual são excluídos do treino oficial.','training_excluded')
 return {
  contractVersion:game.contractVersion||CONTRACT_VERSION,
  contentVersion:game.contentVersion||CONTENT_VERSION,
  profileId:OFFICIAL_PROFILE,
  trainingEligible:true,
  trace:JSON.parse(JSON.stringify(trace)),
 }
}
