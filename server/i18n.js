// Projeção bilíngue puramente de apresentação (M03 e M08).
// Nunca altera identificadores estáveis, comandos nem transições mecânicas.
import {existsSync,readFileSync} from 'node:fs'
import {resourcePath} from './paths.js'

export const SUPPORTED_LANGS=['pt-BR','en']

const DEFAULT_TERMS={
 'action.move':{'pt-BR':'Mover',en:'Move'},
 'action.focus':{'pt-BR':'Concentrar',en:'Focus'},
 'action.ward':{'pt-BR':'Defender',en:'Ward'},
 'action.research':{'pt-BR':'Analisar',en:'Research'},
 'action.gather':{'pt-BR':'Coletar recursos',en:'Gather Resources'},
 'action.trade':{'pt-BR':'Trocar',en:'Trade'},
 'action.attack':{'pt-BR':'Atacar',en:'Attack'},
 'action.evade':{'pt-BR':'Evadir',en:'Evade'},
 'action.component':{'pt-BR':'Ação de componente',en:'Component Action'},
 'skill.lore':{'pt-BR':'Conhecimento',en:'Lore'},
 'skill.influence':{'pt-BR':'Influência',en:'Influence'},
 'skill.observation':{'pt-BR':'Observação',en:'Observation'},
 'skill.strength':{'pt-BR':'Força',en:'Strength'},
 'skill.will':{'pt-BR':'Determinação',en:'Will'},
 'phase.action':{'pt-BR':'Fase de Ação',en:'Action Phase'},
 'phase.monster':{'pt-BR':'Fase dos Monstros',en:'Monster Phase'},
 'phase.encounter':{'pt-BR':'Fase de Encontros',en:'Encounter Phase'},
 'phase.mythos':{'pt-BR':'Fase dos Mitos',en:'Mythos Phase'},
 'token.clue':{'pt-BR':'Pista',en:'Clue'},
 'token.doom':{'pt-BR':'Perdição',en:'Doom'},
 'token.remnant':{'pt-BR':'Espólio',en:'Remnant'},
 'token.focus':{'pt-BR':'Concentração',en:'Focus'},
 'token.damage':{'pt-BR':'Dano',en:'Damage'},
 'token.horror':{'pt-BR':'Horror',en:'Horror'},
 'token.money':{'pt-BR':'Dinheiro',en:'Money'},
 'type.asset':{'pt-BR':'Recurso',en:'Asset'},
 'type.ally':{'pt-BR':'Aliado',en:'Ally'},
 'type.item':{'pt-BR':'Item',en:'Item'},
 'type.spell':{'pt-BR':'Feitiço',en:'Spell'},
 'type.talent':{'pt-BR':'Talento',en:'Talent'},
 'type.condition':{'pt-BR':'Condição',en:'Condition'},
 'type.starting':{'pt-BR':'Bem inicial',en:'Starting Card'},
 'type.investigator':{'pt-BR':'Investigador',en:'Investigator'},
 'type.monster':{'pt-BR':'Monstro',en:'Monster'},
 'type.event':{'pt-BR':'Evento',en:'Event'},
 'type.encounter':{'pt-BR':'Encontro',en:'Encounter'},
 'type.headline':{'pt-BR':'Manchete',en:'Headline'},
 'type.archive':{'pt-BR':'Arquivo',en:'Archive'},
 'type.scenario':{'pt-BR':'Cenário',en:'Scenario'},
 'type.codex':{'pt-BR':'Códice',en:'Codex'},
 'keyword.watcher':{'pt-BR':'Observador',en:'Watcher'},
 'keyword.elusive':{'pt-BR':'Elusivo',en:'Elusive'},
 'keyword.massive':{'pt-BR':'Enorme',en:'Massive'},
 'state.engaged':{'pt-BR':'Engajado',en:'Engaged'},
 'state.exhausted':{'pt-BR':'Exausto',en:'Exhausted'},
 'state.ready':{'pt-BR':'Preparado',en:'Ready'},
 'state.delayed':{'pt-BR':'Atrasado',en:'Delayed'},
 'effect.modify_die':{'pt-BR':'Modificar o resultado de um dado',en:'Modify a die result'},
 'effect.add_dice':{'pt-BR':'Rolar dados extras',en:'Roll extra dice'},
 'effect.reroll':{'pt-BR':'Rerrolar',en:'Reroll'},
 'effect.spawn_clue':{'pt-BR':'Fazer aparecer uma pista',en:'Spawn a clue'},
 'effect.gain_clue':{'pt-BR':'Receber uma pista',en:'Gain a clue'},
 'effect.engage':{'pt-BR':'Engajar',en:'Engage'},
 'effect.disengage':{'pt-BR':'Desengajar',en:'Disengage'},
 'effect.move':{'pt-BR':'Mover',en:'Move'},
 'effect.suffer':{'pt-BR':'Sofrer',en:'Suffer'},
 'effect.assign':{'pt-BR':'Alocar',en:'Assign'},
 'effect.recover':{'pt-BR':'Recuperar',en:'Recover'},
}

function loadTerms(){
 const map={...DEFAULT_TERMS}
 const file=resourcePath('revisao/faq/termos.tsv')
 if(existsSync(file)){
  const lines=readFileSync(file,'utf8').split(/\r?\n/).filter(Boolean)
  for(const line of lines.slice(1)){
   const [id,en,pt]=line.split('\t')
   if(id&&en&&pt)map[id]={'pt-BR':pt,en}
  }
 }
 return map
}

export const TERMS=Object.freeze(loadTerms())

const ACTION_KEYS={
 'Mover':'action.move',
 'Concentrar':'action.focus',
 'Defender':'action.ward',
 'Analisar':'action.research',
 'Coletar recursos':'action.gather',
 'Trocar':'action.trade',
 'Atacar':'action.attack',
 'Evadir':'action.evade',
 'Componente':'action.component',
}
const SKILL_KEYS={
 'Conhecimento':'skill.lore',
 'Influência':'skill.influence',
 'Observação':'skill.observation',
 'Força':'skill.strength',
 'Determinação':'skill.will',
}
const PHASE_KEYS=['phase.action','phase.monster','phase.encounter','phase.mythos']
const STAT_LABELS={
 'Vida':{'pt-BR':'Vida',en:'Health'},
 'Sanidade':{'pt-BR':'Sanidade',en:'Sanity'},
 'Dinheiro':{'pt-BR':'Dinheiro',en:'Money'},
 'Espólios':{'pt-BR':'Espólios',en:'Remnants'},
 'Pistas':{'pt-BR':'Pistas',en:'Clues'},
 'Atraso':{'pt-BR':'Atraso',en:'Delayed'},
}
const TYPE_KEYS={
 'Item':'type.item',
 'Feitiço':'type.spell',
 'Aliado':'type.ally',
 'Talento':'type.talent',
 'Condição':'type.condition',
}
const REASON_CODES={
 stale_revision:{'pt-BR':'A mesa mudou. Confira a prévia novamente.',en:'The table state has changed. Refresh and try again.'},
 not_decider:{'pt-BR':'Apenas o jogador responsável pode responder a esta decisão.',en:'Only the owning player may answer this decision.'},
 not_authorized:{'pt-BR':'Este ator não tem permissão para executar esta operação.',en:'This actor is not authorized to perform this operation.'},
 invalid_target:{'pt-BR':'Alvo ou seleção incompatível.',en:'Incompatible target or selection.'},
 hands_exceeded:{'pt-BR':'Limite de mãos excedido.',en:'Hand limit exceeded.'},
 cost_unavailable:{'pt-BR':'Custo indisponível.',en:'Cost unavailable.'},
 already_used:{'pt-BR':'Efeito já utilizado neste limite.',en:'Effect already used within this limit.'},
 invalid_window:{'pt-BR':'Efeito indisponível nesta janela.',en:'Effect unavailable in this window.'},
 mandatory_pending:{'pt-BR':'Resolva as obrigações pendentes antes de concluir.',en:'Resolve mandatory effects before confirming.'},
 unsupported_rule:{'pt-BR':'Regra ou operação não suportada.',en:'Unsupported rule or operation.'},
 unsupported_component:{'pt-BR':'Componente desconhecido ou não suportado.',en:'Unknown or unsupported component.'},
 profile_mismatch:{'pt-BR':'Perfil de regras divergente.',en:'Rules profile mismatch.'},
 version_mismatch:{'pt-BR':'Versão do contrato incompatível.',en:'Incompatible contract version.'},
 content_version_mismatch:{'pt-BR':'Versão de conteúdo incompatível.',en:'Incompatible content version.'},
 incompatible_save:{'pt-BR':'Versão de partida incompatível. O arquivo foi preservado.',en:'Incompatible save version. The file was preserved.'},
 command_conflict:{'pt-BR':'Chave de comando reutilizada com conteúdo diferente.',en:'Command key reused with different payload.'},
 invalid_command_id:{'pt-BR':'Identificador de comando inválido.',en:'Invalid command identifier.'},
 invalid_reason:{'pt-BR':'Motivo inválido para exceção manual.',en:'Invalid reason for manual exception.'},
 missing_reason:{'pt-BR':'Informe o motivo para registrar a exceção manual.',en:'A reason is required to record a manual exception.'},
 hidden_information:{'pt-BR':'Operação depende de informação oculta inacessível.',en:'Operation depends on inaccessible hidden information.'},
 missing_hypothesis:{'pt-BR':'Falta declarar uma amostra hipotética para esta simulação.',en:'Missing declared hypothetical sample for this simulation.'},
 training_excluded:{'pt-BR':'Partidas ou eventos com exceção manual são excluídos do treino oficial.',en:'Games or events with manual exceptions are excluded from official training.'},
}

export function normalizeLang(lang){
 if(lang==null||lang===''||lang==='pt'||lang==='pt-BR'||lang==='pt_BR')return 'pt-BR'
 if(lang==='en'||lang==='en-US'||lang==='en_US'||lang==='en-GB')return 'en'
 const e=new Error('Idioma não suportado: '+lang)
 e.reasonCode='unsupported_rule'
 throw e
}

export function termLabel(termId,lang='pt-BR'){
 const code=normalizeLang(lang)
 return TERMS[termId]?.[code]??termId
}

export function actionLabel(name,lang='pt-BR'){
 const code=normalizeLang(lang)
 const key=ACTION_KEYS[name]
 return key?TERMS[key]?.[code]??name:name
}

export function skillLabel(name,lang='pt-BR'){
 const code=normalizeLang(lang)
 const key=SKILL_KEYS[name]
 return key?TERMS[key]?.[code]??name:name
}

export function reasonMessage(reasonCode,lang='pt-BR'){
 const code=normalizeLang(lang)
 return REASON_CODES[reasonCode]?.[code]??reasonCode
}

export function localizeView(visible,lang='pt-BR'){
 const code=normalizeLang(lang)
 const terms=Object.fromEntries(Object.entries(TERMS).map(([k,v])=>[k,v[code]]))
 const actions=Object.fromEntries(Object.entries(ACTION_KEYS).map(([k,tid])=>[k,terms[tid]||k]))
 const skills=Object.fromEntries(Object.entries(SKILL_KEYS).map(([k,tid])=>[k,terms[tid]||k]))
 const stats=Object.fromEntries(Object.entries(STAT_LABELS).map(([k,v])=>[k,v[code]]))
 const types=Object.fromEntries(Object.entries(TYPE_KEYS).map(([k,tid])=>[k,terms[tid]||k]))
 const reasonCodes=Object.fromEntries(Object.entries(REASON_CODES).map(([k,v])=>[k,v[code]]))
 const phaseKey=PHASE_KEYS[visible.phase]||'phase.action'
 const resources=visible.resources?.map(r=>r.labels?.[code]?{...r,displayName:r.labels[code]}:{...r,displayName:r.name})
 return {
  ...visible,
  ...(resources?{resources}:{}),
  locale:{
   lang:code,
   phaseId:phaseKey,
   phaseLabel:terms[phaseKey]||phaseKey,
   actions,
   skills,
   stats,
   types,
   terms,
   reasonCodes,
  },
 }
}
