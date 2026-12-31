// Descobre, comparando o estado antigo com o novo, que carta acabou de agir e com que resultado.
// Só lê o que o servidor já mandou para esta tela. Nenhuma regra é decidida aqui, e nada aqui desenha.

// Armas que somam dados ao ataque e o jeito de cada uma atirar ou cortar.
export const ARMAS={
 'Thompson .45':'thompson','Datilógrafa de Chicago':'thompson','Espingarda':'espingarda','Becky':'espingarda',
 'Revólver .38':'revolver','Revólver de Trabalho':'revolver','.38 Especial':'revolver',
 'Pistola Automática .45':'automatica','Gêmeas .45 da Jenny':'automatica','Novas .45 de Donohue':'automatica','Derringer .41':'derringer',
 'Faca':'faca','Faca de Chefe de Cozinha':'faca','Faca da Grand-mère':'faca','Faca Enfeitiçada':'encantada','Taco de Beisebol':'taco'
}
// Cartas de bônus que têm cena própria em cada teste, da mais forte para a mais fraca.
const BONUS={Analisar:[['Escritura do Oculto','escritura'],['Lupa','lupa']],Defender:[['Códice de Outro Mundo','codice'],['Página Secreta','pagina']],Evadir:[['Casaco de Couro','casaco']],Feitiço:[['Mágica Verdadeira','verdadeira'],['Tomo Místico','tomo'],['Pergaminho Místico','pergaminho']]}
// A operação é pública no teste, então vale também para os feitiços dos outros jogadores.
const FEITICOS={bind:'Aprisionar',wither:'Secagem',heal:'Palavras de Cura',gold:'Processo Alquímico',assist:'Intervenção',shield:'Proteção de Pele',storm:'Tempestade de Espíritos',boost:'Perda de Vigor',mist:"Névoas de R'lyeh",ruin:'Arruinar',banish:'Banimento',lure:'Atrair Monstro',courage:'Induzir Coragem',beast:'A Fera Interior',scry:'Clarividência',astral:'Projeção Astral',hunt:'Intuição de Caçador'}
const ABSORVE={'Colete à Prova de Balas':'colete','Amuleto do Símbolo Ancestral':'amuleto','Amuleto de Fé':'fe','Analgésicos':'analgesicos','Coragem Líquida':'coragem'}
// Os números que o servidor usa para as cartas de expansão com ação própria.
const CAMERA=45300,OPORTUNIDADE={51500:'enciclopedia',51600:'pimenta',51700:'elixir',88500:'mascara'}
const MAX=12

export function novoEstado(g,m){
 const n={...g,...m.patch};for(const k of m.removed||[])delete n[k];return n
}
// Separa os dados da pessoa dos que a carta somou. O servidor põe os somados no fim da lista.
export function reparte(dados,soma){
 let l=[...dados];const some=Math.max(0,Math.min(l.length-1,soma||0)),base=l.slice(0,l.length-some),mais=l.slice(l.length-some)
 while(base.length+mais.length>MAX)(base.length>1?base:mais).shift()
 return {valores:base,extras:mais}
}

// “Sofra X para fazer Y”: enquanto a escolha de como pagar está aberta, a cena da carta espera.
// `pays`, na pergunta do servidor, diz que carta está sendo paga, por isso vale também depois de recarregar a página.
// Devolve o pedido que as cenas devem ver e, quando o pagamento terminou, a carta que ele liberou.
export function pagamento(antes,m,pedido){
 const n=m.patch||{},acao=n.lastAction?.code,agora='question' in n?n.question:m.reset||m.removed?.includes('question')?null:antes
 const abriu=agora?.pays,pagou=!abriu&&acao!=='undo'&&!m.reset&&antes?.pays||null
 if(abriu)return {pergunta:agora,pedido:acao==='answer'&&pedido?{...pedido,voz:false}:null,pago:null,espera:true}
 return {pergunta:agora,pedido,pago:pagou&&!n.players?.[pagou.i]?.defeated?pagou:null,espera:false}
}

// ehRua diz se um espaço do mapa em jogo é uma rua.
export function criarGatilhos(ehRua=()=>false){
 let vigor=null,fera=null,isca=null,medo=null,relogio='',manto='',mapa=''
 // g: antes. n: depois, já completo. m: o último pedido desta tela. eu: o lugar desta tela.
 return function gatilhos(g,n,m,eu){
  const l=[],acao=n.lastAction?.revision===n.revision?n.lastAction?.code:'',t=g.test,r=g.roll,recursos=g.resources||[]
  if(!acao||acao==='undo'||g.status!=='game'||n.seat!==g.seat)return l
  const soma=nome=>recursos.filter(x=>x.name===nome).reduce((s,x)=>Math.max(s,x.value||0),0)
  const recurso=nome=>recursos.find(x=>x.name===nome),id=nome=>recurso(nome)?.id
  const tabela=n.table||[],ainda=c=>tabela.find(x=>x.id===c.id&&x.spot),limite=r?.threshold??5
  const ferida=c=>{const d=ainda(c);return d?(d.damage||0)-(c.damage||0):(c.monster?.hp||1)-(c.damage||0)}
  const p0=g.players[eu],p1=n.players[eu],stat=(p,k)=>p?.stats?.[k]||0
  const poe=(usa,nome,quem,o={})=>l.push({usa,nome,id:quem===eu?id(nome):undefined,quem,limite,...o})
  const bonus=(teste,quem)=>quem===eu&&BONUS[teste]?.find(([nome])=>g.bonuses?.includes(nome))
  const feridos=()=>g.table.filter(c=>c.spot&&c.monster&&!c.monster.concealed&&ferida(c)>0)
  const mudou=c=>ainda(c)&&ainda(c).spot!==c.spot
  const paraFora=()=>g.table.filter(c=>c.spot===g.players[t.i].spot&&c.monster&&!c.exhausted&&ainda(c)?.exhausted)

  // ---------- o fim de um teste ----------
  if(acao==='resolve'&&t&&r){
   const i=t.i,op=t.ability?.op,alvo=g.table.find(c=>c.id===t.id&&c.spot),conhece=r.skill==='Conhecimento'
   if(op==='boost')vigor=r.hits?{i,id:t.id}:null
   else if(op==='beast')fera=r.hits?{i,id:t.id}:null
   else if(t.name==='Atacar'&&!op){
    const dano=alvo?.monster?ferida(alvo):0
    if(dano>0){
     const o={alvo,dano,mata:!ainda(alvo)}
     if(vigor?.i===i&&vigor.id===t.id)poe('vigor',FEITICOS.boost,i,o)
     else if(fera?.i===i&&fera.id===t.id)poe('fera',FEITICOS.beast,i,{...o,valores:reparte(r.dice,0).valores.slice(0,5)})
     else if(conhece&&(i!==eu||recurso(FEITICOS.storm)))poe('tempestade',FEITICOS.storm,i,o)
     else{
      const arma=i===eu&&(g.bonuses||[]).filter(b=>ARMAS[b]).sort((a,b)=>soma(b)-soma(a))[0]
      const gasto=arma&&recurso(arma),resta=gasto&&(n.resources||[]).find(x=>x.id===gasto.id)
      arma?poe('ataca',arma,i,{...o,estilo:ARMAS[arma],...ARMAS[arma]==='taco'&&gasto&&(!resta||(resta.damage||0)>(gasto.damage||0))&&{racha:resta?(resta.damage||0)-(gasto.damage||0):1,gasta:!resta}}):poe('golpe',null,i,o)
     }
    }
    vigor=fera=null
   }else if(t.name==='Evadir'){
    const quem=paraFora()
    if(quem.length){const b=bonus('Evadir',i);if(conhece)poe('nevoas',FEITICOS.mist,i,{alvo:quem[0]});else if(b)poe(b[1],b[0],i,{alvo:quem[0],...reparte(r.dice,soma(b[0]))});else if(i===eu&&r.skill==='Determinação'&&recurso('Máscara Pálida'))poe('disfarce','Máscara Pálida',i,{alvo:quem[0],...reparte(r.dice,0)})}
   }else if(t.library===CAMERA){
    if(i===eu)poe('camera','Câmera',i,{valores:reparte(r.dice,0).valores,achou:Math.max(0,stat(g.players[i],'Pistas')-stat(n.players[i],'Pistas'))})
   }else if(t.name==='Analisar'){
    const b=bonus('Analisar',i);if(b&&r.hits)poe(b[1],b[0],i,reparte(r.dice,soma(b[0])))
   }else if(t.name==='Defender'){
    const b=bonus('Defender',i),some=g.tokens.filter(x=>x.type==='Perdição'&&x.spot===(g.astral?.i===i?g.astral.spot:g.players[i].spot)&&!n.tokens.some(y=>y.id===x.id))
    if(b&&some.length)poe(b[1],b[0],i,{...reparte(r.dice,soma(b[0])),defesa:some.map(x=>x.id)})
   }else if(op==='bind'&&alvo&&!alvo.exhausted&&ainda(alvo)?.exhausted)poe('aprisionar',FEITICOS.bind,i,{alvo})
   else if(op==='wither'&&alvo&&ferida(alvo)>0)poe('secagem',FEITICOS.wither,i,{alvo,dano:ferida(alvo),mata:!ainda(alvo)})
   else if(op==='heal')cura('cura',FEITICOS.heal,i,'Vida')
   else if(op==='gold'&&r.hits)poe('alquimia',FEITICOS.gold,i,{valores:reparte(r.dice,0).valores})
   else if(op==='shield'&&r.hits)poe('pele',FEITICOS.shield,i,{alvo:deQuem(g.players[i]),evita:r.hits})
   else if(op==='ruin'&&alvo&&!ainda(alvo))poe('arruinar',FEITICOS.ruin,i,{alvo})
   else if(op==='banish'&&alvo&&r.hits&&mudou(alvo))poe('banimento',FEITICOS.banish,i,{alvo,destino:ainda(alvo).spot})
   else if(op==='lure'&&alvo&&r.hits)isca={i,id:t.id}
   else if(op==='courage'&&r.hits)poe('induzir',FEITICOS.courage,i,{outro:medo&&medo.j!==i?medo.j:undefined,evita:Math.min(r.hits,medo?.horror||r.hits)})
   else if(op==='hunt'&&alvo&&tabela.some(c=>c.attached===alvo.id&&!g.table.some(x=>x.id===c.id&&x.attached===alvo.id)))poe('cacador',FEITICOS.hunt,i,{alvo})
   else if(op==='astral'&&n.astral&&!g.astral)poe('projecao',FEITICOS.astral,i,{destino:n.astral.spot})
   else if(op==='scry'&&r.hits&&i!==eu)poe('clarividencia',FEITICOS.scry,i)
   else if(op==='assist'&&r.hits&&n.roll)poe('intervencao',FEITICOS.assist,i,{outro:n.roll.i,valores:reparte(n.roll.dice,0).valores.slice(0,6),ajuda:r.dice.slice(0,6)})
  }
  // A isca pega quando o monstro atraído anda, o que pode acontecer no mesmo pedido ou no seguinte.
  if(isca){const c=g.table.find(c=>c.id===isca.id&&c.spot);if(!c||!ainda(c))isca=null;else if(mudou(c)){poe('atrair',FEITICOS.lure,isca.i,{alvo:c,destino:ainda(c).spot});isca=null}}
  // O pedido de Induzir Coragem diz quem ia sofrer e quanto. Só quem conjura o recebe.
  if(n.question?.type==='courage'){const [,nome,horror]=/^(.*) · (\d+) horror$/.exec(n.question.label||'')||[],j=n.players.findIndex(p=>p.name===nome);medo=j<0?null:{j,horror:Number(horror)}}
  // Quem estava ferindo: o monstro engajado, ou qualquer um pronto no mesmo espaço.
  function deQuem(p,titulo){
   const aqui=g.table.filter(c=>c.spot===p.spot&&c.monster),i=g.players.indexOf(p)
   return aqui.find(c=>titulo&&c.name===titulo)||aqui.find(c=>c.engaged===i)||aqui.find(c=>!c.exhausted)||aqui[0]
  }
  function cura(usa,nome,i,campo){
   const j=n.players.findIndex((q,k)=>stat(q,campo)>stat(g.players[k],campo));if(j>=0)poe(usa,nome,i,{outro:j===i?undefined:j,valor:stat(n.players[j],campo)-stat(g.players[j],campo),falta:stat(n.players[j],campo)})
  }

  // ---------- o começo de um feitiço ----------
  if(n.rolling&&n.test?.i===eu&&n.roll?.sequence!==r?.sequence&&(!t||t.name!==n.test.name||t.id!==n.test.id)&&n.roll?.skill==='Conhecimento'){
   const b=BONUS.Feitiço.find(([nome])=>n.bonuses?.includes(nome));if(b){const v=(n.resources||recursos).find(x=>x.name===b[0])?.value||0;poe(b[1],b[0],eu,{...reparte(n.roll.dice,v),limite:n.roll.threshold??5})}
  }

  // ---------- cartas usadas daqui ----------
  const usada=m&&(m.a==='activate'&&m.id||m.a==='reroll'&&m.resource),c=usada&&acao===m.a&&recursos.find(x=>x.id===usada)
  if(c){
   const antes=r?.dice||[],depois=n.roll?.dice||[],iguais=antes.length&&antes.length===depois.length,mudou=depois.findIndex((v,j)=>v!==antes[j]),qual=m.indices?.[0]??m.index??Math.max(0,mudou)
   if(iguais&&antes.length<=MAX){
    if(c.name==='Chave Prateada')poe('chave',c.name,eu,{valores:antes,novos:depois})
    if(c.name==='Cigarreira da Sorte')poe('cigarreira',c.name,eu,{valores:antes,qual})
    if(c.name==='Pé de Coelho')poe('coelho',c.name,eu,{valores:antes,qual,novo:depois[qual]})
   }
   if(c.name==='Dinamite'){const a=feridos();if(a.length)poe('ataca',c.name,eu,{estilo:'dinamite',gasta:true,alvo:a[0],dano:Math.min(5,ferida(a[0])),mata:!ainda(a[0])})}
   if(c.name==='Kit de Primeiros Socorros')cura('kit',c.name,eu,'Vida')
   if(c.name==='Contos de Fadas dos Irmãos Grimm')cura('contos',c.name,eu,'Sanidade')
   if(c.name==='Estátua Grotesca')poe('estatua',c.name,eu)
   for(const q of l)if(q.nome===c.name)q.id=c.id
  }
  // Rerrolagens que tiram dados ou escolhem vários. Os números de m valem para a lista de antes.
  if(c&&acao==='reroll'&&['Pedra de Proteção','Amuleto da Sorte'].includes(c.name)&&r?.dice.length<=MAX){
   const quais=m.indices?.length?m.indices:[m.index??0],tira=m.drops||[],depois=n.roll?.dice||[]
   if(depois.length===r.dice.length-tira.length&&!quais.some(j=>tira.includes(j)))poe(c.name==='Amuleto da Sorte'?'sorte':'pedra',c.name,eu,{id:c.id,valores:r.dice,quais,tira,novos:quais.map(j=>depois[j-tira.filter(k=>k<j).length])})
  }
  // Ações de carta: a chave traz o número da carta e quem a tem.
  if(acao==='opportunity'&&m?.a==='opportunity'){
   const [,tts,dona]=/^(\d+):[^@]*@(.+)$/.exec(m.key||'')||[],usa=OPORTUNIDADE[tts],nome=recursos.find(x=>x.id===dona)?.name,alvo=g.table.find(x=>x.id===m.value)
   const j=Number(m.value),quem=Number.isInteger(j)&&g.players[j]?j:eu,o={id:dona,quem:eu}
   if(nome&&usa==='pimenta'&&alvo)poe(usa,nome,eu,{...o,alvo,gasta:true})
   if(nome&&usa==='mascara'&&alvo)poe(usa,nome,eu,{...o,alvo})
   if(nome&&usa==='enciclopedia')poe(usa,nome,eu,{...o,outro:quem===eu?undefined:quem})
   if(nome&&usa==='elixir')poe(usa,nome,eu,{...o,gasta:true,outro:quem===eu?undefined:quem,vida:stat(n.players[quem],'Vida')-stat(g.players[quem],'Vida'),mente:stat(n.players[quem],'Sanidade')-stat(g.players[quem],'Sanidade')})
  }
  // O Conhecimento Obscuro soma 1 a cada dado escolhido. Os números de m valem para a lista de antes.
  if(c&&acao==='reroll'&&c.name==='Conhecimento Obscuro'&&r?.dice.length<=MAX){
   const novos=n.roll?.dice||[],quais=m.indices?.length?m.indices:m.index!=null?[m.index]:[]
   if(quais.length&&novos.length===r.dice.length&&quais.every(j=>novos[j]>r.dice[j]))poe('obscuro',c.name,eu,{id:c.id,valores:r.dice,quais,novos:quais.map(j=>novos[j]),espaco:g.players[eu].spot})
  }
  // A Arma Enfeitiçada rerrola pela arma: o recurso leva o nome dela no fim.
  if(c&&acao==='reroll'&&c.id.startsWith('enchantment:')&&r?.dice.length<=MAX){
   const novos=n.roll?.dice||[],quais=m.indices?.length?m.indices:m.index!=null?[m.index]:r.dice.map((_,j)=>j)
   if(novos.length===r.dice.length)poe('encantoDados','Arma Enfeitiçada',eu,{id:recurso('Arma Enfeitiçada')?.id,valores:r.dice,quais,novos:quais.map(j=>novos[j])})
  }
  const desconto=m?.discount&&recursos.find(x=>x.id===m.discount)
  if(desconto?.name==='Roupas Chiques'){
   const item=g.table.find(x=>x.id===(m.discountItem||m.id)&&x.zone==='Vitrine'),veio=item&&tabela.find(x=>x.id===item.id&&x.zone==='Mão')
   if(veio)poe('roupas',desconto.name,eu,{item,preco:Math.ceil((item.price||2)/2)})
  }

  // ---------- respostas ----------
  const q=g.question
  if(acao==='answer'&&q){
   // A arma escolhida só aparece no texto da resposta. As outras telas não recebem essa associação.
   if(q.title==='Arma Enfeitiçada'&&m?.a==='answer'&&n.question?.nonce!==q.nonce){
    const texto=(q.options?.find(o=>o[0]===m.value)?.[1]||'').replace('Associar a ',''),de=g.players.findIndex(p=>texto.startsWith(p.name+' · ')),arma=texto.slice(texto.lastIndexOf(' · ')+3)
    const carta=(n.resources||[]).find(x=>x.id==='enchantment:'+q.seat)?.weaponID
    if(texto)poe('enfeitica',q.title,q.seat,{arma,armaCarta:carta?.startsWith('base:')?undefined:carta,naFaca:de===q.seat&&arma==='Faca de Chefe de Cozinha'})
   }
   if(/^(Viagem Astral|Encontrar Portal)/.test(q.title||'')&&g.players[q.seat].spot!==n.players[q.seat].spot)poe(q.title.startsWith('Viagem')?'astral':'portal',q.title.split(' · ')[0],q.seat,{destino:n.players[q.seat].spot})
   // Vários espaços instáveis: quem conjura escolhe um, e o monstro muda de lugar na resposta.
   if(q.title===FEITICOS.banish){const c=g.table.find(c=>c.spot&&c.monster&&mudou(c));if(c)poe('banimento',FEITICOS.banish,q.seat,{alvo:c,destino:ainda(c).spot})}
   // Cada vizinhança escolhida revela mais uma carta, só para quem conjura.
   if(q.seat===eu&&/^Clarividência/.test(q.title||'')){const topo=n.question?.peek?.find(p=>!q.peek?.some(x=>x.id===p.id));if(topo)poe('clarividencia',FEITICOS.scry,eu,{topo,curta:!!q.peek?.length})}
   if(q.type==='harm'&&q.seat===eu){
    const alvo=deQuem(p0,q.title)
    for(const x of recursos){
     const usa=ABSORVE[x.name];if(!usa)continue
     const d=(n.resources||[]).find(y=>y.id===x.id),dano=d?d.damage-x.damage:q.damage,horror=d?d.horror-x.horror:q.horror
     if(usa==='colete'?dano>0:usa==='analgesicos'?dano>0:horror>0)poe(usa,x.name,eu,{id:x.id,alvo,dano:Math.max(1,usa==='colete'||usa==='analgesicos'?dano:horror),evita:Number(!!d?.spent&&!x.spent)})
    }
   }
  }

  // A presa marcada caiu: a Intuição de Caçador vai para a mão de quem a derrotou.
  for(const c of g.table)if(c.attached&&c.name===FEITICOS.hunt&&!ainda({id:c.attached})){
   const alvo=g.table.find(x=>x.id===c.attached&&x.spot),d=tabela.find(x=>x.id===c.id&&x.zone==='Mão'),i=d?.owner??(acao==='resolve'?t?.i:null)??n.turn
   if(alvo&&g.players[i])poe('presa',c.name,i,{id:c.id,alvo,pista:stat(g.players[i],'Pistas')>stat(n.players[i],'Pistas')})
  }

  // ---------- cartas que agem sozinhas ----------
  const rodada=n.round+'|'+eu
  if(recurso('Relógio de Bolso')&&n.phase===0&&g.phase===0&&relogio!==rodada&&p1.used?.length===n.actionLimit-1&&p0.used?.length<p1.used.length&&!n.test&&!n.question){relogio=rodada;poe('relogio','Relógio de Bolso',eu,{alvo:g.table.find(c=>c.spot===p1.spot&&c.monster)})}
  if(recurso('Manto Esfarrapado')&&n.phase===1&&g.phase===0&&manto!==rodada){const c=tabela.find(c=>c.spot===p1.spot&&c.monster&&!c.exhausted&&c.engaged==null&&!c.monster.epic);if(c){manto=rodada;poe('manto','Manto Esfarrapado',eu,{alvo:c,depois:true})}}

  // O mapa age na rua: ao parar ao lado de um monstro, ou quando os monstros se movem. Uma vez por rodada.
  if(recurso('Mapa de Arkham')&&mapa!==rodada&&ehRua(p1.spot)&&!p1.defeated&&(p0.spot!==p1.spot||n.phase===1&&g.phase===0)){const c=tabela.find(c=>c.spot===p1.spot&&c.monster&&!c.exhausted&&c.engaged==null&&!c.monster.concealed);if(c){mapa=rodada;poe('mapa','Mapa de Arkham',eu,{alvo:c,depois:true})}}

  // ---------- o golpe do monstro ----------
  for(const [i,a] of g.players.entries()){
   const d=n.players[i];if(!d||a.defeated)continue
   const vida=stat(a,'Vida')-stat(d,'Vida'),mente=stat(a,'Sanidade')-stat(d,'Sanidade'),caiu=d.defeated
   const monstro=q?.type==='harm'&&q.seat===i&&g.table.find(c=>c.spot===a.spot&&c.monster&&c.name===q.title)||n.phase===1&&g.phase<=1&&g.table.find(c=>c.engaged===i&&c.spot===a.spot)||acao==='resolve'&&t?.i===i&&['Atacar','Evadir'].includes(t.name)&&tabela.find(c=>c.engaged===i&&c.spot===a.spot)
   if(monstro&&(vida>0||mente>0)&&!l.some(x=>ABSORVE[x.nome]))poe(vida>0?'fere':'horror',null,i,{alvo:monstro,dano:vida>0?vida:mente,ambos:vida>0&&mente>0})
   if(caiu)poe(stat(d,'Vida')<=0?'morre':'enlouquece',null,i)
  }
  return l.slice(0,3)
 }
}
