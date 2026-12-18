// Capítulos confirmados nas cartas do arquivo local; a decisão continua com a mesa.
export function chapter(g,m,{check,shuffle,id,put,take,cards,creatures,adjacent,spend,begin}){
 const find=n=>g.table.find(t=>t.zone==='Códice'&&cards[t.key].name===n)
 const add=n=>find(n)||put(g,take(g,'arquivo',c=>c.name===n),'Códice')
 const back=n=>{const c=find(n);if(c){g.piles.arquivo.push(c.key);g.table.splice(g.table.indexOf(c),1)}}
 const current=()=>g.tokens.filter(t=>t.chapter===4)
 const p=g.players[m.player]
 const spawn=(n,spot)=>{const pile=g.piles.monstros,other=[],arrivals=[];while(pile.length&&arrivals.length<n){const k=pile.pop();if(/cultista/i.test(cards[k].name)){const c=put(g,k,'Mapa',null,spot);if(g.auto)creatures.engage(g,c);arrivals.push(cards[k].name)}else other.push(k)}pile.unshift(...shuffle(other));return arrivals}
 switch(m.step){
 case 'markers':{
  check(find('3')||find('5'),'É preciso ter a carta 3 ou 5.')
  check(!current().length&&!find('6')&&!find('7'),'Marcadores já distribuídos.')
  check(!g.auto||g.track.Pistas>=3,'São necessárias três pistas no cenário.')
  const spots=['Gazeta de Arkham','Caverna Negra','Pra\u00e7a da Independ\u00eancia','Ilha N\u00e3o Visitada','Lanchonete da Velma']
  const colors=shuffle(['Azul','Vermelho','Branco','Branco','Branco'])
  spots.forEach((spot,j)=>g.tokens.push({id:id(),type:'Oculto',secret:colors[j],chapter:4,spot,angle:0}))
  add('4').side='back';return 'Carta 4 · cinco marcadores distribuídos de face para baixo'
 }
 case 'reveal':{
  const t=current().find(t=>t.id===m.id&&t.secret)
  check(t,'Marcador indisponível.')
  if(g.auto){
   check(find('4')&&p.spot===t.spot,'Vá ao local do marcador para revelá-lo.')
   spend(g,m.player,'Carta 4')
  }
  t.type=t.secret;delete t.secret
  let result='Revelou '+t.type+' em '+t.spot
  if(t.type==='Azul'){
   g.ritualSpot=t.spot
   if(g.auto){add('6');result+=' · Carta 6 · '+(spawn(2,t.spot).join(', ')||'nenhum cultista disponível')}
  }
  if(t.type==='Vermelho'){
   g.epicenter=t.spot
   if(g.auto){
    const blocked=find('6')?.side!=='back'
    add('7').side=blocked?'front':'back'
    if(blocked){
     const spaces=adjacent[t.spot]
     const affected=g.players.map((_,j)=>(m.player+j)%g.players.length)
      .filter(i=>g.players[i].spot===t.spot&&!g.players[i].defeated)
     // #7 afasta cada investigador. Uma escolha enviada pelo cliente anterior
     // só vale para o próprio jogador que revelou o marcador.
     for(const i of affected){
      if(i===m.player&&spaces.includes(m.retreat)){
       creatures.relocate(g,i,m.retreat);result+=' · '+g.players[i].name+' recuou para '+m.retreat
      }else creatures.queue(g,{type:'pickMove',i,range:1,spaces,
       title:'Barreira da carta 7 · recue um espaço de '+t.spot})
     }
    }
   }
  }
  if(g.auto&&t.type==='Branco')g.tokens=g.tokens.filter(x=>x!==t)
  if(g.auto&&find('6')&&find('7')){
   g.tokens=g.tokens.filter(x=>x.chapter!==4||!x.secret);back('4')
  }
  return result
 }
 case 'cultists':return 'Cultistas em '+m.spot+' · '+(spawn(m.number===2?2:1,m.spot).join(', ')||'nenhum disponível')
 case 'early':{
  check(find('3')&&g.track.Perdição>=3,'Confira a carta 3 e o limite de três perdições.')
  const choices=creatures.closestStreets(g.players[g.leader].spot)
  check(!g.auto||choices.includes(m.spot),'Escolha uma das ruas mais próximas do líder.')
  const a=spawn(1,m.spot);add('5');back('3')
  return 'Carta 3 · '+(a[0]||'nenhum cultista')+' em '+m.spot+' · carta 5 adicionada ao códice'
 }
 case 'ritual':{
  check(find('6')?.side==='front'&&g.track.Pistas>=5&&p.spot===g.ritualSpot,'Vá ao ritual com cinco pistas no cenário.')
  if(g.auto)spend(g,m.player,'Carta 6')
  g.track.Pistas-=5;find('6').side='back'
  if(find('7'))find('7').side='back'
  g.tokens=g.tokens.filter(t=>!(t.chapter===4&&t.type==='Azul'))
  return 'Carta 6 · barreira destruída'
 }
 case 'protect':{
  check(find('7')?.side==='back'&&g.track.Pistas>=3&&p.spot===g.epicenter,'Vá ao epicentro com a barreira destruída e três pistas no cenário.')
  if(g.auto)spend(g,m.player,'Carta 7')
  g.track.Pistas-=3;add('5').side='back'
  if(g.auto){g.status='Vitória';g.ending='Proteção sobre Arkham · verso da carta 5'}
  return 'Proteção sobre Arkham · leia o verso da carta 5'
 }
 case 'future':{
  check(find('5')?.side==='front'&&g.track.Perdição>=7&&!find('8'),'Confira a carta 5 e o limite de sete perdições.')
  const red=current().find(t=>t.secret==='Vermelho'||t.type==='Vermelho')
  g.tokens=g.tokens.filter(t=>t.chapter!==4)
  g.epicenter=red?.spot||'Estação Ferroviária'
  g.tokens.push({id:red?.id||id(),type:'Vermelho',spot:g.epicenter,angle:0,chapter:4})
  for(const n of ['4','5','6','7'])back(n)
  add('8').side='back';add('9').side='front';g.futureClues=0
  g.bag.push(0,4);shuffle(g.bag)
  return 'Cartas 8 e 9 · epicentro em '+g.epicenter+' · perdição e explosão adicionadas ao Mito'
 }
 case 'enterFuture':{
  check(find('8')?.side==='back'&&find('9')&&p.spot===g.epicenter,'A entrada no Futuro exige a carta 8 e presença no epicentro.')
  if(g.auto)spend(g,m.player,'Carta 8')
  creatures.relocate(g,m.player,'O Futuro');return 'Carta 8 · viajou para O Futuro'
 }
 case 'transfer':{
  check(find('8')&&find('9')&&p.spot==='O Futuro'&&g.track.Pistas>0,'Vá ao Futuro com ao menos uma pista no cenário.')
  if(g.auto)return begin(g,m.player,{...m,name:'Carta 9'})
  g.track.Pistas--;g.futureClues=(g.futureClues||0)+1;return 'Carta 8 · '+g.futureClues+' pista(s)'
 }
 default:check(false)
 }
}

export function ending(g,cards){
 if(!g.auto||g.status!=='game')return
 const has=n=>g.table.find(t=>t.zone==='Códice'&&cards[t.key].name===n)
 const nine=has('9')
 if(!has('8')||!nine)return
 if(g.track.Perdição>=13){g.status='Derrota';g.ending='Caos Cego'}
 else if(g.futureClues>=5){g.status='Vitória';g.ending='Perdido no Tempo'}
 else return
 nine.side='back'
 return g.status+' · '+g.ending+' · leia o verso da carta 9'
}
