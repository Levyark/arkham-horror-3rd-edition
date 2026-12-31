import {skills} from './library.js'
import {funds,pay} from './funds.js'
import {grant,mark,ready,condition,stamp} from './effects.js'
import {surcharge} from './rumors.js'
import {isPublicResource,recordCardUse} from './metrics.js'
import {randomInt} from './random.js'
import {compile} from './brain-web.js'
import {cityOf,districtOf,sameNeighborhood} from './scenario.js'
import {spentTrigger} from './abilities.js'
// As opções contêm referências apenas enquanto são calculadas. Persistem somente
// IDs e números. Cada comando recalcula a oferta usando o assento autenticado.
export function windows({catalog,cards,kit,creatures,powers,spend,check,draw,put,remove,event,doom,shuffle,begin,useCard,extraEncounter}){
 const {spots,people,adjacent,labels}=catalog
 const label=c=>creatures.displayName(c)+' · '+c.spot
 const queued=(g,i,title,result,optional=true,extra={})=>creatures.queue(g,{type:'effects',i,batch:[{title,result,optional,...extra}]})
 function offers(g,i){
  const p=g.players[i],s=p.stats,h=people[p.hero],all=[]
  if(!compile||!g.auto||g.status!=='game'||p.defeated||g.question||g.bonusAction||g.suspended)return all
  const rolling=g.liveRoll&&g.roll.i===i&&g.roll.skill!=='Livre'
  if(!rolling&&(g.test||g.story))return all
  const turn=g.turn===i&&!g.phase&&!rolling
  const inv=kit.list(g,i),monsters=creatures.monsters(g),mctx=creatures.map(g),nb=mctx.spots[p.spot]?.[2]
  const here=monsters.filter(c=>c.spot===p.spot)
  const local=monsters.filter(c=>c.spot===p.spot||sameNeighborhood(p.spot,c.spot,mctx))
  const near=monsters.filter(c=>mctx.adjacent[p.spot]?.includes(c.spot))
  const humans=local.filter(c=>creatures.info(g,c).human&&!creatures.info(g,c).epic)
  const stock=g.table.filter(c=>c.zone==='Vitrine')
  const other=g.players.flatMap((q,j)=>!q.defeated&&p.spot===q.spot?[j]:[])
  const active=key=>{const t=g.triggers?.[i]?.[key];return t?.round===g.round&&t.phase===g.phase?t:null}
  const owned=deck=>g.table.some(c=>c.owner===i&&cards[c.key].deck===deck)
  const ctx={investigador:h.tts,cartas:inv.filter(r=>r.tts).map(r=>({tts:r.tts,dano:r.damage,horror:r.horror,concentracoes_carta:r.tts===712300?p.gear?.[r.name]?.notes?.length:0,lado:r.name==='Derrotado'?'Back':'Face'})),
   recursos:{dinheiro:funds(p),pistas:s.Pistas,espolios:s.Espólios,concentracoes:p.focus,vida:s.Vida,vida_max:h.health,sanidade:s.Sanidade,sanidade_max:h.sanity,
    acoes_restantes:kit.limit(g,i)-p.used.length,acoes_realizadas:p.used.length,maos_usadas:rolling?g.liveRoll.hands:0},
   estado:{engajado:creatures.blocks(g,i),atrasado:!!s.Atraso,condicoes:[p.condition,p.mood,owned('procurados')&&'Procurado',owned('maculados')&&'Maculado'].filter(Boolean),
    vizinhanca:labels[districtOf(p.spot,mctx)],cidade:cityOf(p.spot,mctx),em_rua:nb==='ruas',espaco_perdicao:g.tokens.filter(t=>t.type==='Perdição'&&t.spot===p.spot).length,vizinhanca_pistas:kit.clues(g,i),espaco_monstros:here.length,adjacente_monstros:near.length,
    espaco_monstro_nao_epico:!!here.length,vizinhanca_monstro_nao_epico:!!local.length,vizinhanca_monstro_humano_nao_epico:!!humans.length,
    vitrine_itens:stock.length,vitrine_item_comum:stock.some(c=>kit.definition(c.key).common),nao_possui_pacto:!owned('pactos')}}
  const dice=rolling?g.roll.dice:[]
  if(rolling&&g.test?.name==='Evadir'&&s.Espólios&&!g.liveRoll.used.includes('wolf')&&creatures.engaged(g,i).some(c=>cards[c.key].tts===952600)){
   const options=dice.flatMap((n,j)=>n<6?[[String(j),'Dado '+(j+1)+' · '+n+' → '+(n+1)]]:[])
   if(options.length)all.push({key:'wolf',name:'Servo Lupino',hint:'Gaste 1 espólio para somar 1 a um dado da evasão.',options,run(k){
    check(options.some(([v])=>k===v),'Escolha um dado.')
    powers.spendLoot(g,i,1);g.liveRoll.used.push('wolf');dice[Number(k)]++
    g.roll.changed=[Number(k)];g.roll.sequence=g.revision+1;powers.score(g)
    return 'Servo Lupino · +1 ao dado de evasão'
   }})
  }
  // O dono escolhe o item. A mão inteira nunca é exposta a quem recebe.
  if(!rolling&&inv.some(r=>r.tts===992900&&!r.tradeLocked)){
   const loans=(g.loans||[]).filter(l=>l.round===g.round)
   const items=inv.filter(r=>r.type==='Item'&&r.lender==null&&![992700,993200].includes(r.tts)&&!loans.some(l=>l.from===i&&l.item===r.id))
   for(const [j,q] of g.players.entries()){
    if(i===j||q.defeated||!(p.spot===q.spot||kit.sameDistrict(g,i,j))||loans.some(l=>l.to===j)||!items.length)continue
    all.push({key:'992900:share@'+j,name:'Exposição · '+q.name,hint:'Autorize o uso de um item nesta rodada, mesmo que já tenha usado.',
     options:items.map(r=>[r.id,r.name]),run(value){
      check(items.some(r=>r.id===value),'Escolha um item disponível.')
      g.loans=[...loans,{from:i,to:j,round:g.round,item:value}]
      return 'Exposição · uso autorizado para '+q.name
     }})
   }
  }
  for(const r of [...inv,{tts:h.tts,name:h.name,id:'investigator'}]){
   if(r.tradeLocked)continue
   const def=skills.cartas[r.tts]
   if(!def)continue
   const id=r.tts
   const offer=(options,apply,{index=0,trigger,window,attack=false}={})=>{
    const info=skills.habilidades[def.habilidades[index]]
    if(!info||!options.length)return
    const key=info.id,period={rodada:'round',turno:'turn',fase:'phase'}[info.limite.escopo]
    const t=trigger&&active(trigger)
    if(period&&!ready(g,i,key,period)||trigger&&(!t||spentTrigger(t,key)))return
    const janela=window||info.janelas[0],action=janela==='acao'
    const encounter=janela==='fase_encontros'
    if(encounter&&(g.phase!==2||g.turn!==i||p.encounter||creatures.blocks(g,i)))return
    if(!trigger&&!rolling&&!turn&&!encounter||rolling&&!['apos_rolar_dados','apos_rerrolar_dado'].includes(janela))return
    if(!rolling&&['apos_rolar_dados','apos_rerrolar_dado'].includes(janela))return
    if(janela==='inicio_turno'&&(p.used.length||p.skippedActions)||action&&(p.used.includes(info.nome_habilidade)||s.Atraso))return
    const [plan]=compile(key,{...ctx,evento:{janela,ator:'proprio',dados_rolados:dice.length,dado_menor_que_6:dice.some(x=>x<6),sucessos:g.roll?.hits,monstro_epico:false,tipo_acao:attack?'atacar':undefined}})
    if(!plan?.ok)return
    all.push({key:key+'@'+r.id,name:plan.nome_habilidade||info.nome_habilidade,hint:plan.aviso||info.aviso,options:options.map(([value,text])=>[String(value),text]),run(value,m){
     const chosen=options.find(([v])=>String(v)===value)
     check(chosen,'Alvo indisponível para esta carta.')
     if(action)spend(g,i,info.nome_habilidade,!!info.prerequisitos.permite_engajado)
     if(encounter)p.encounter=true
     if(period)mark(g,i,key,period)
     if(t)(t.used??=[]).push(key)
     if(r.id!=='investigator'&&r.lender==null){const st=kit.state(g,i,r);if(st)st.usedPhase=stamp(g,'phase')}
     apply(chosen[0],m)
     if(r.lender!=null)g.loans.find(l=>l.to===i&&l.round===g.round).used=true
     return info.nome_habilidade+' · efeito resolvido'
    }})
   }
   const one=(text,run,opts)=>offer([['ok',text]],run,opts)
   const targets=(cs,fn,opts)=>offer(cs.map(c=>[c.id,label(c)]),key=>fn(cs.find(c=>c.id===key)),opts)
   const discard=()=>kit.discard(g,i,r)
   const test=(skill,mod=0,target=null)=>{g.test={i,name:r.name,spot:p.spot,library:id,target};powers.roll(g,i,skill,mod,r.name)}
   const patients=other.map(j=>[j,g.players[j].name])
   if(id===992600)one('Testar Influência',()=>test('Influência'),{index:1})
   if(id===706400)one('Substituir encontro · Determinação −1',()=>test('Determinação',-1))
   if(id===62308){
    const routes=[],mctx=creatures.map(g)
    for(const [j,q] of g.players.entries())if(!q.defeated&&!creatures.engaged(g,j).length){
     for(const dest of Object.keys(mctx.adjacent))if(districtOf(q.spot,mctx)!==districtOf(dest,mctx)&&mctx.locs[mctx.spots[dest][2]]&&dest!==creatures.closedSpot(g))routes.push([j+'|'+dest,q.name+' → '+dest])
    }
    offer(routes,k=>{const [j,x]=k.split('|');creatures.relocate(g,Number(j),x)})
   }
   if(id===712600&&g.piles[nb]?.length)offer([...new Set(p.focus)].map(k=>[k,'Descartar '+k]),k=>{
    p.focus.splice(p.focus.indexOf(k),1);extraEncounter(g,i)
   })
   if(id===709800&&g.piles.procurados?.length&&!owned('procurados'))offer(stock.map(c=>[c.id,cards[c.key].name+' · $'+kit.definition(c.key).price]),k=>{
    draw(g,'procurados',i,'Mão');test('Observação',1,k)
   },{trigger:'collect'})
   if(id===711400&&rolling&&g.roll.hits&&p.mood!=='Fatigado')one('Rerrolar todos os dados',()=>{
    g.roll.dice=dice.map(()=>randomInt(1,7));g.liveRoll.one||=g.roll.dice.includes(1)
    g.roll.sequence=g.revision+1;powers.score(g)
    if(p.mood==='Motivado')queued(g,i,r.name,'boxing')
    else condition(p,'Motivado')
   })
   if(id===712300){
    const stored=p.gear?.[r.name]?.notes||[]
    const recipients=other.filter(j=>g.players[j].focus.length<kit.focusLimit(g,j)&&stored.some(k=>!g.players[j].focus.includes(k)))
    offer(recipients.map(j=>[j,g.players[j].name+' · '+stored.join(', ')]),j=>creatures.queue(g,{type:'response',i,id,deliver:j}),{index:1})
   }
   if(id===707700&&!g.astral){
    const paths=creatures.moves(g,i,2).map(x=>[x.spot,'Mover até '+x.spot+' e depois trocar'])
    if(other.length>1&&!p.used.includes('Trocar'))paths.unshift(['before','Trocar aqui e depois mover até 2 espaços'])
    offer(paths,k=>{
     if(k!=='before')creatures.relocate(g,i,k)
     if(!p.used.includes('Trocar'))g.bonusAction={seat:i,name:'Trocar',source:r.name,driveAfter:k==='before'}
    },{index:1})
   }
   if(id===43300&&p.used.at(-1)==='Trocar'){
    const gifts=[]
    for(const j of other.filter(j=>j!==i)){
     const q=g.players[j]
     if(q.focus.length<kit.focusLimit(g,j))for(const k of new Set(p.focus))if(!q.focus.includes(k))gifts.push([j+'|'+k,q.name+' · '+k])
     for(const c of g.table)if(c.owner===i&&kit.definition(c.key)?.type==='Talento')gifts.push([j+'|'+c.id,q.name+' · '+cards[c.key].name])
    }
    offer(gifts,k=>{const [j,key]=k.split('|')
     if(p.focus.includes(key)){p.focus.splice(p.focus.indexOf(key),1);g.players[j].focus.push(key)}
     else useCard(g,i,{id:key,op:'give',player:Number(j)})
    })
   }
   if(id===62310){
    const repairs=[]
    for(const j of other)for(const item of kit.list(g,j,false).filter(x=>x.type==='Item'&&x.damage))
     for(let n=1;n<=Math.min(3,funds(p),item.damage);n++)repairs.push([repairs.length,g.players[j].name+' · '+(i===j?item.name:'item')+' · $'+n,j,item,n])
    offer(repairs,index=>{const [,,j,x,n]=repairs[index];pay(p,n);kit.state(g,j,x).damage=x.damage-n})
   }
   if(id===992800)targets(humans,c=>{pay(p,1);creatures.setState(c);c.bribed=g.round})
   if(id===991200||id===62306){
    if(p.used.length<kit.limit(g,i)&&!p.used.includes('Atacar')&&!s.Atraso&&p.hero!=='nathaniel-cho')
     targets(near,c=>{c.spot=p.spot;begin(g,i,{name:'Atacar',id:c.id,selected:[r.id]})},{index:1})
   }
   if(id===44100)targets(here,c=>{pay(p,1);powers.damageMonster(g,i,c,1)})
   if(id===44400)targets(local.filter(c=>!c.exhausted),c=>{creatures.setState(c,null,true);kit.state(g,i,r).damage=r.damage+1;if(r.damage+1>=r.hp)discard()})
   if(id===51600)targets(here.filter(c=>!c.exhausted),c=>{discard();creatures.setState(c,null,true)})
   if(id===51700)offer(patients,j=>{discard();powers.restore(g,j,'Vida',99);powers.restore(g,j,'Sanidade',99)})
   if(id===51500)offer(patients,j=>{g.players[j].study=(g.players[j].study||0)+2})
   if(id===42800)offer(Array.from({length:s.Espólios},(_,k)=>[k+1,'Vender '+(k+1)+' por $'+(k+1)]),n=>{powers.spendLoot(g,i,n);s.Dinheiro+=n})
   if(id===43700)offer([...new Set(p.used)].map(n=>[n,'Repetir '+n]),n=>{p.used[p.used.indexOf(n)]=r.name;grant(g,i,r.name,'actions',1)})
   if(id===43000||id===44800)one('Testar Conhecimento −1',()=>test('Conhecimento',-1))
   if(id===90600)targets(here.filter(c=>!c.exhausted),c=>test('Determinação',0,c.id))
   if(id===44700)one('Testar Observação',()=>test('Observação'),{trigger:'collect'})
   if(id===45300)one('Testar Observação −1',()=>test('Observação',-1),{trigger:'clue'})
   if(id===51300&&g.tokens.some(t=>t.type==='Perdição'&&t.spot===p.spot))one('Remover perdição',()=>remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===p.spot)),{trigger:'analysisSuccess'})
   if(id===36700)targets(here.filter(c=>active('monsterDamage')?.value===c.id&&!c.exhausted),c=>{
    powers.charge(g,i,r,1,0,{op:'exhaust',id:c.id,code:'opportunity'})
   },{trigger:'monsterDamage'})
   if(id===36900)targets(here,c=>powers.damageMonster(g,i,c,1),{trigger:'attackDamage',attack:true})
   if(id===88500)targets(here.filter(c=>active('evadedIds')?.value.includes(c.id)),c=>{
    g.table.splice(g.table.indexOf(c),1);if(!cards[c.key].reserve)g.piles.monstros.push(c.key)
   },{trigger:'evadedIds',index:1})
   if(id===62312&&g.piles.pactos.length&&!owned('pactos'))one('Receber pacto e limpar o espaço',()=>{
    discard();draw(g,'pactos',i,'Mão')
    for(const c of here)powers.defeatMonster(g,i,c)
    powers.cleanse(g,i,p.spot)
   })
   if(id===90100&&creatures.map(g).locs[nb]&&g.piles[nb]?.length)one('Descartar o topo de '+labels[nb],()=>{
    const k=g.piles[nb].shift()
    if(cards[k].deck==='eventos'){
     g.discards.eventos.push(k)
     const token=g.tokens.find(t=>t.type==='Pista'&&t.spot===nb)
     if(token)remove(g,token)
     for(let j=0;j<2;j++)event(g,'clue')
    }else g.piles[nb].push(k)
   })
   if(id===90200){
    const mctx=creatures.map(g)
    const pairs=[...new Set(p.focus)].flatMap(skill=>Object.keys(mctx.adjacent).filter(x=>mctx.spots[x][2]==='ruas'&&x!==creatures.closedSpot(g)).map(x=>[skill+'|'+x,skill+' → '+x]))
    offer(pairs,k=>{const [skill,x]=k.split('|');p.focus.splice(p.focus.indexOf(skill),1);creatures.relocate(g,i,x)})
   }
   if(id===42900||id===37000){
    const nick=id===37000,price=c=>kit.definition(c.key).price+surcharge(g,i)
    if(nick&&(!g.piles.procurados?.length||owned('procurados')))continue
    const valid=k=>kit.definition(k).curiosity&&kit.definition(k).price<=4
    const items=stock.filter(c=>nick?valid(c.key):kit.definition(c.key).common&&price(c)+1<=funds(p))
    const choices=items.map(c=>[c.id,cards[c.key].name+(nick?'':' · $'+(price(c)+1))])
    if(nick&&g.piles.itens.some(valid))choices.push(['deck','Procurar no baralho'])
    offer(choices,k=>{
     if(nick)draw(g,'procurados',i,'Mão')
     if(k==='deck'){receive(g,i,valid);return}
     const c=items.find(z=>z.id===k)
     if(!nick)pay(p,price(c)+1)
     c.owner=i;c.zone='Mão';powers.received(g,c)
     if(g.piles.itens.length)draw(g,'itens',i,'Vitrine')
    })
   }
   if(id===89000)offer(stock.map(c=>[c.id,'Substituir '+cards[c.key].name]),key=>{
    const c=stock.find(c=>c.id===key)
    g.table.splice(g.table.indexOf(c),1);g.piles.itens.push(c.key)
    if(!receive(g,null,k=>skills.cartas[cards[k].tts]?.atributos.tracos.includes('Tomo')))draw(g,'itens',i,'Vitrine')
   })
   if(id===44200||id===62311){
    const choices=dice.flatMap((n,k)=>(id===44200?[6]:[1,2,3,4,5,6]).filter(v=>n!==v).map(v=>[k+'|'+v,'Dado '+(k+1)+' · '+n+' → '+v]))
    if(!g.liveRoll?.used.includes(r.id))offer(choices,k=>{
     const [j,v]=k.split('|').map(Number)
     g.liveRoll.used.push(r.id)
     if(id===44200){g.liveRoll.curseAfter=true;return powers.charge(g,i,r,0,1,{op:'setDie',die:j,value:v,code:'opportunity'},{direct:true})}
     discard();dice[j]=v;g.roll.changed=[j];g.roll.sequence=g.revision+1;powers.score(g)
    })
   }
  }
  if(turn&&p.mood==='Motivado'&&p.used.length>=kit.limit(g,i))all.push({key:'mood',name:'Motivado',hint:s.Atraso?'Vire para Fatigado, levante o marcador e pule a ação extra (§419.2).':'Vire para Fatigado e realize uma ação extra.',options:[['yes',s.Atraso?'Virar e levantar':'Virar e agir']],run(k){
   check(k==='yes');condition(p,'Fatigado')
   if(s.Atraso){s.Atraso=0;p.wasDelayed=false;return 'Motivado · levantou e pulou a ação extra'}
   grant(g,i,'Motivado','actions',1);return 'Motivado · ação extra'
  }})
  return all
 }
 function receive(g,i,match){
  const pile=g.piles.itens,j=pile.findIndex(match)
  if(j<0)return false
  const skipped=pile.splice(0,j),c=put(g,pile.shift(),i==null?'Vitrine':'Mão',i)
  pile.push(...shuffle(skipped));if(i!=null)powers.received(g,c)
  return true
 }
 function resolve(g,i,m){
  const t=g.test,p=g.players[i],id=t.library,hits=g.roll.hits
  if(!m.manual)powers.finishRoll(g,i)
  g.test=null;g.liveRoll=null
  if(m.manual)return 'Efeito assumido pela mesa'
  if(id===992600&&hits)queued(g,i,'Empreendedor','buyItem')
  if(id===62301&&hits&&g.piles.feiticos.length)draw(g,'feiticos',i,'Mão')
  if(id===706400&&hits)creatures.queue(g,{type:'response',i,id,left:hits})
  if(id===709800){
   const c=g.table.find(c=>c.zone==='Vitrine'&&c.id===t.target)
   if(c&&hits>=kit.definition(c.key).price+surcharge(g,i)){
    useCard(g,i,{id:c.id,op:'hand'})
    const wanted=g.table.find(c=>c.owner===i&&cards[c.key].deck==='procurados')
    if(wanted)useCard(g,i,{id:wanted.id,op:'discard'})
   }
  }
  if(id===708200&&hits){
   const c=creatures.monsters(g).find(x=>x.id===t.target)
   if(c)powers.damageMonster(g,i,c,hits)
  }
  if(id===45300&&hits&&p.stats.Pistas)powers.analyse(g,i)
  if(id===43000&&hits){
   for(let n=0;n<2;n++)receive(g,i,k=>kit.definition(k).curiosity)
   kit.discard(g,i,kit.list(g,i).find(r=>r.tts===id))
  }
  if(id===44700){
   if(hits)p.stats.Dinheiro+=3
   else kit.discard(g,i,kit.list(g,i).find(r=>r.tts===id))
  }
  if(id===44800){
   if(hits){if(g.piles.feiticos.length)draw(g,'feiticos',i,'Mão')}
   else queued(g,i,t.name,'grim',false)
  }
  if(id===90600&&hits){
   const c=creatures.monsters(g).find(c=>c.id===t.target)
   if(c){creatures.setState(c,null,true);queued(g,i,t.name,'push',true,{id:c.id})}
  }
  return t.name+' · '+hits+' sucesso(s)'
 }
 return {view:(g,i)=>offers(g,i).map(({run,...data})=>data),resolve,activate(g,i,m){
  const selected=offers(g,i).find(o=>o.key===m.key)
  check(selected&&m.expected===g.revision,'A oportunidade expirou. Confira o turno e o alvo.')
  const resObj=kit.list(g,i,false).find(r=>r.name===selected.name)
  const out=selected.run(m.value,m)
  recordCardUse(g,i,selected.name,resObj?.type||(selected.key==='mood'?'Condição':'Habilidade'),{pub:isPublicResource(g,i,resObj),ability:!resObj&&selected.key!=='mood'})
  return out
 }}
}
