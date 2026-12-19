// Tradução dos passos compilados para a mesma fila transacional das cartas base.
// O desfecho permanece no servidor. Um custo pago é consumido uma única vez.
import {scripts,world} from './library.js'
const repeat=(n,e)=>Array.from({length:n},()=>({...e}))
const op=(name,data={})=>({op:name,...data})
const news=action=>op('news',{action})
const costKinds={dinheiro:'Dinheiro',espolio:'Espólios',atrasado:'Atraso',descartar_pista:'Pistas'}
const deckNames={aliado:'aliados',feitico:'feiticos','feitiço':'feiticos'}
function convert(x){
 const n=x.quantidade||1
 switch(x.tipo){
 case 'dinheiro':return op(x.acao==='receber'?'money':'lose',{n})
 case 'espolio':return repeat(n,op('loot'))
 case 'condicao':case 'receber_condicao':return op('condition',{name:x.nome||x.condicao,drop:x.acao==='descartar'})
 case 'recuperar':return op('heal',{life:x.vida,mind:x.sanidade,self:x.alvo==='voce'})
 case 'dano':case 'horror':case 'sofrer_horror':return op('harm',{damage:x.tipo==='dano'?n:0,horror:x.tipo==='dano'?0:n})
 case 'atrasado':case 'ficar_atrasado':return op('late')
 case 'perdicao':return repeat(n,op('ward',{any:x.alvo==='qualquer_espaco'}))
 case 'fazer_aparecer_pista':return op(x.ou_analisar?'clueChoice':'spawnClue')
 case 'receber_pista':return op('clue')
 case 'concentrar':return repeat(n,op('focus',{over:!!x.excede_limite,optional:true}))
 case 'monstro':return news('spawn')
 case 'mover':return x.destino==='espaco_instavel'?news('disengage'):op('ride',{range:n,title:'Mover até '+n+' espaço(s)'})
 case 'desengajar_todos':return [] // Incluído no movimento para o espaço instável.
 case 'trocar':return op('remoteTrade')
 case 'carta':case 'receber_carta':{
  const kind=x.categoria||x.tipo_carta
  if(kind==='especial')return op('special',{name:x.nome,tts:x.card_tts})
  if(deckNames[kind])return repeat(n,op('deck',{name:deckNames[kind]}))
  if(x.acao==='substituir_vitrine')return op('refresh',{n})
  const trait=(x.subtipo||x.traco)?.toLowerCase()==='comum'?'common':'curiosity'
  return x.acao==='comprar'?op('shop',{trait,half:x.metade_preco&& (x.arredondamento==='baixo'?'floor':true),single:!x.multiplo}):op('item',{trait})
 }
 case 'se_vizinhanca_pistas':case 'se_sem_perdicao_espaco':case 'se_monstros_vizinhanca':
  return op('if',{when:x.tipo,then:steps(x.entao)})
 case 'comprar_fichas_mito':return op('extraMyths',{n})
 default:throw Error('Passo de encontro sem tradução · '+x.tipo)
 }
}
const steps=xs=>(xs||[]).flatMap(convert)
export function compileSection(tts,s){
 const {abertura:a,desfechos:d}=s,t=a.interacao
 const list=steps(a.passos_iniciais)
 if(t.tipo==='nenhuma')return list
 if(t.tipo==='teste')return [...list,op('test',{skill:t.habilidade,mod:t.modificador,pass:steps(d.sucesso),fail:steps(d.falha)})]
 const [first,...rest]=d.se_pagar
 const fail=steps(d.falha||d.se_recusar)
 if(first.acao==='comprar')return [...list,{...convert(first),afterPurchase:steps(rest)}]
 const cost=costKinds[first.tipo]||(first.tipo==='condicao'?first.nome:first.tipo==='horror'?'Horror':'Aceitar')
 const either=rest[0]?.tipo==='espolio'&&rest[0].acao==='gastar'&&['Pistas','Atraso'].includes(cost)
 const then=steps(cost==='Aceitar'?d.se_pagar:either?rest.slice(1):rest)
 // O plural "dois feitiços" foi omitido no desfecho compilado da Ponte.
 if(tts===36300&&s.rotulo==='Ponte')then.push(...repeat(2,op('deck',{name:'feiticos'})))
 return [...list,op('pay',{cost:either?[cost,'Espólios']:cost,n:first.quantidade||1,then,fail,
  alternative:t.habilidade,mod:t.modificador,pass:t.habilidade?steps(d.sucesso):undefined})]
}
export function expansionSection(tts,spot){
 const c=scripts[tts]
 if(c?.modo!=='espaço')return
 const s=c.secoes.find(z=>z.rotulo===spot)
 if(s)return compileSection(tts,s)
}
export function expansionNews(tts){
 const h=world.manchetes[tts]
 if(!h||h.rumor)return
 if(h.teste){
  const tiers=[0,1,3].map(n=>steps(h.faixas.find(f=>n>=f.minimo&&n<=(f.maximo??Infinity)).passos))
  return [op('test',{skill:h.teste.proficiencia,mod:h.teste.modificador,tiers,pass:[],fail:[]})]
 }
 if(h.escolhas.length)return [op('avoid',{spell:tts===59700})]
 return steps(h.passos)
}
