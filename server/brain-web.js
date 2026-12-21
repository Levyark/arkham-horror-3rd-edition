import {resourcePath} from './paths.js'
// O cérebro planeja. A transação Web aplica o plano uma única vez no estado da sala.
import {existsSync} from 'node:fs'
import {installed,world,skills} from './library.js'
const present=name=>existsSync(new URL('./'+name+'.js',import.meta.url))
const current=installed&&existsSync(resourcePath('private/biblioteca/orquestrador.json'))&&existsSync(resourcePath('private/biblioteca/codice.json'))&&
 ['orchestrator','abilities_engine','world_engine','encounters_engine','codex'].every(present)
const api=current?await import('./orchestrator.js'):null
export const brain=api?.resumoCoberturaTotal?.().versao>=11?api:null
const legacy=installed&&!brain&&present('abilities_engine')?await import('./abilities_engine.js'):null
export const compile=brain?.compilarHabilidade||legacy?.ativarHabilidade
export function coverage(){
 if(!brain)return null
 const r=brain.resumoCoberturaTotal()
 for(const key of ['monstros','manchetes','condicoes'])r[key]=Object.keys(world[key]).length
 return r
}
export function dispatch(i,player,hero,inventory,event,estado={}){
 if(!brain)return null
 const s=player.stats
 const inv={id:String(i),investigador:hero.tts,cartas:inventory.map(r=>({tts:r.tts,dano:r.damage,horror:r.horror,lado:r.name==='Derrotado'?'Back':'Face'})),
  recursos:{dinheiro:s.Dinheiro,pistas:s.Pistas,espolios:s.Espólios,vida:s.Vida,sanidade:s.Sanidade,vida_max:hero.health,sanidade_max:hero.sanity,concentracoes:player.focus},estado}
 const [res,err]=brain.despacharEvento({investigadores:[inv]},event)
 if(err)throw Error(err)
 return res.habilidades_disponiveis
}
export function monsterOps(tts,kind,damage){
 if(!brain||!world.monstros[tts])return null
 const [res,err]=brain.resolverEventoMonstro(tts,kind,{dano:damage})
 if(err)throw Error(err)
 return res.operacoes_canonicas
}
export function oncePerRound(id){
 return skills.cartas[id]?.habilidades.some(k=>skills.habilidades[k].limite.escopo==='rodada')
}
