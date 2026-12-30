import {randomUUID} from './random.js'

// O histórico e a medição de tempo não entram nos próprios instantâneos.
export function snapshot(g){
 const {history,chat,elapsed,commandReceipts,...state}=g
 return state
}
export function record(g,next,m,i,text){
 if(!g.table||['chat','save'].includes(m.a))return
 const code=m.a
 const sensitive=['reserve','story','storyChoice','storyManual','myth','event','shuffle','roll','reroll','guided','draw','recover','fetch','encounter','chapter','activate','strike','monsters','answer','resolve','replace','hero','finish'].includes(code)&&
  !(code==='guided'&&['Mover','Concentrar'].includes(m.name))||
  code==='card'&&!['damage','map'].includes(m.op)||next.roll?.sequence!==g.roll?.sequence||
  JSON.stringify(next.piles)!==JSON.stringify(g.piles)||next.tokens.some(t=>t.secret&&!g.tokens.some(x=>x.id===t.id))
 const step={i,sensitive:!!sensitive,code,label:text||code,revision:next.revision,before:snapshot(g)}
 next.history=[...(g.history||[]).slice(-11),step]
 next.lastAction={code,i,revision:next.revision}
}
export function undo(g,i,m,check,isHost=i===0){
 const step=g.history?.at(-1)
 check(isHost&&step,'Somente o anfitrião pode desfazer.')
 check(m.expected===g.revision&&m.step===step.revision,'O histórico mudou. Confira a última ação.')
 check(!step.sensitive||m.confirm===true,'Confirmar a reversão. Informações reveladas permanecem conhecidas.')
 const restored=structuredClone(step.before)
 restored.history=g.history.slice(0,-1);restored.chat=g.chat;restored.elapsed=g.elapsed||0
 restored.commandReceipts=g.commandReceipts||[]
 if(g.manualExceptions?.length){restored.manualExceptions=g.manualExceptions;restored.trainingExcluded=true}
 restored.revision=g.revision+1
 restored.lastAction={code:'undo',i,revision:restored.revision}
 if(restored.question)restored.question.nonce=randomUUID()
 restored.log=[...restored.log,{i,text:'Desfez · '+step.label+(step.sensitive?' · informação já revelada':'')}].slice(-100)
 return restored
}
export function historyView(g,i,isHost=i===0){
 const step=g.history?.at(-1)
 if(!isHost||!step)return null
 const {label,revision,sensitive}=step
 return {label,revision,sensitive,count:g.history.length}
}
export function elapsed(room,now=Date.now()){
 return (room.game.elapsed||0)+(room.since==null?0:Math.max(0,now-room.since))
}
export function tick(room,game,connected,now=Date.now()){
 game.elapsed=elapsed(room,now)
 room.since=connected&&game.status==='game'?now:null
}
