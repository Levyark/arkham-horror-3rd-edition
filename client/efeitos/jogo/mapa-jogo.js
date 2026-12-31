// Descobre, na mensagem do servidor, o que mudou no mapa e mostra antes de a interface receber o resultado.
// Só compara o estado antigo com o novo. Nenhuma regra é decidida aqui.
import * as T from 'three'
import {speed} from '/presentation.js'
import {Carta} from '../carta.js'
import {criarCalvinDoJogo,DEMOS_DO_CALVIN} from './calvin-jogo.js'
import {criarStellaDoJogo,DEMOS_DA_STELLA} from './stella-jogo.js'
import {criarZoeyDoJogo,DEMOS_DA_ZOEY} from './zoey-jogo.js'
import {criarPeterDoJogo,DEMOS_DO_PETER} from './peter-jogo.js'
import {criarDianaDoJogo,DEMOS_DA_DIANA} from './diana-jogo.js'

const DEMOS=[['solta-Tíndalos Alfa','Tíndalos Alfa · surge, caça e cai'],['defende1','Defender · 1 perdição'],['defende2','Defender · 2 perdições'],['anomalia','Anomalia aparece'],['fecha','Anomalia removida'],
 ['mito0','Espalhe a Perdição'],['mito4','Explosão de Portais'],['mito1','Faça Aparecer um Monstro'],['mito2','Faça Aparecer uma Pista'],['mito3','Leia uma Manchete'],['mito5','Acerto de Contas'],['mito8','Espalhe Terror'],['mito6','Em Branco']]

export function criarMapaDoJogo({cartas,C,M,E,noPiso,doLugar,mov,pessoas,monstros,semPaineis,raiz,carregaCarta,gira,desfila,assenta,rota,lugarDe,recebe,peca,estado:atual,eu,ocupa,encerra}){
 const ausentes=new Set(),chegadas=new Map(),CHAO=.03
 const calvin=criarCalvinDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes}),stella=criarStellaDoJogo({C,M,mov,pessoas,peca,eu,ocupa,gira,doLugar,rota,lugarDe,assenta,recebe})
 let calaAnel=0,tocando=false
 const zoey=criarZoeyDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes,cartas,atual,tocando:()=>tocando}),peter=criarPeterDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes,atual,doLugar})
 const area=l=>M.spots[l]?.[2]||l
 const folha=()=>noPiso(-18.45,1.7)
 const diana=criarDianaDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes,cartas,atual,doLugar,folha})

 // O tabuleiro reparte as peças de um espaço em roda. A conta é a mesma dele, para a ficha pousar onde a peça vai ficar.
 function lugares({tokens,table,players,astral}){
  const roda=new Map(),fica=new Map(),poe=(id,l)=>{if(!M.spots[l])return;if(!roda.has(l))roda.set(l,[]);roda.get(l).push(id)}
  players.forEach((p,i)=>{if(!p.defeated)poe('p'+i,astral?.i===i?astral.origin:p.spot)});for(const c of table)if(c.spot)poe(c.id,c.spot);for(const t of tokens)poe(t.id,t.spot)
  const herois=l=>roda.get(l).filter(id=>/^p\d+$/.test(id)).length
  for(const [l,ids] of roda)ids.forEach((id,j)=>{const [x,z]=M.spots[l],n=ids.length,a=j*Math.PI*2/n,r=n<2?0:herois(l)>=4?Math.min(2.45,.66+n*.24):Math.min(1.95,.56+n*.16);fica.set(id,noPiso(x+r*Math.cos(a),z+r*Math.sin(a)).setY(CHAO))})
  return fica
 }

 // ---------- o que mudou ----------
 function prepara(m,pedido,pago=null){
  if(m.patch?.lastAction?.code==='undo')return null
  const g=atual(),n=m.patch;if(!g||tocando||!n||g.status!=='game'||n.status&&n.status!=='game')return null
  const acao=n.lastAction?.code;if(acao==='undo')return null
  const antes=g.tokens,depois=n.tokens||antes,novo={tokens:depois,table:n.table||g.table,players:n.players||g.players,astral:'astral' in n?n.astral:g.astral}
  const eram=new Set(antes.map(t=>t.id)),ficam=new Set(depois.map(t=>t.id)),veio=depois.filter(t=>!eram.has(t.id)),foi=antes.filter(t=>!ficam.has(t.id))
  if(veio.length>9||foi.length>9)return null
  const de=(l,tipo)=>l.filter(t=>t.type===tipo),mito=acao==='myth'?n.lastMyth??g.lastMyth:null
  // A carta que acabou de ser paga age depois da cena do pagamento, como se tivesse sido usada agora.
  const usa=pago&&{m:{a:pago.code,id:pago.id,resource:pago.id}},nPago=pago&&{...n,lastAction:{...n.lastAction,code:pago.code}}
  if(pago?.name==='A Voz do Mensageiro')pedido={...pedido,voz:true}
  const meus=[...calvin.passos(g,n,pedido),...stella.passos(g,n,pedido),...zoey.passos(g,n),...peter.passos(g,n,pedido),...diana.passos(g,n,pedido)],delas=cartas.passos(g,m,pedido).filter(d=>!meus.length||!['ataca','golpe'].includes(d.usa)),pagas=pago?[...diana.passos(g,nPago,usa),...cartas.passos(g,{...m,patch:nPago},usa).filter(d=>d.nome===pago.name).map(d=>d.faz)]:[],limpas=new Set(delas.flatMap(d=>d.defesa||[]))
  const some=de(foi,'Perdição').filter(t=>!limpas.has(t.id)),fecha=de(foi,'Anomalia'),abre=de(veio,'Anomalia'),perd=de(veio,'Perdição'),pista=de(veio,'Pista'),terror=de(veio,'Terror')
  // Um monstro pode chegar pela ficha do mito, por uma escolha da mesa ou por outro efeito.
  const chega=novo.table.filter(c=>c.spot&&c.deck==='monstros'&&M.spots[c.spot]&&!g.table.some(x=>x.id===c.id&&x.spot))
  if(mito==null&&!chega.length&&!some.length&&!fecha.length&&!abre.length&&!perd.length&&!pista.length&&!terror.length&&!meus.length&&!delas.length&&!pagas.length)return null
  const a=lugares(g),d=lugares(novo),em=t=>(d.get(t.id)||doLugar(t.spot)).clone(),texto=String(n.mythDetail??''),mostradas=new Set(meus.flatMap(f=>f.fichas||[])),passos=[...meus.map(f=>f.fichas?()=>f(f.fichas.map(id=>em(depois.find(t=>t.id===id)))):f),...delas.filter(d=>!d.depois).map(d=>d.faz),...pagas.map(f=>f.fichas?()=>f([]):f)],tarde=delas.filter(d=>d.depois).map(d=>d.faz)
  // Perdições que não puderam pousar porque a vizinhança já tem anomalia.
  const estouro=n.burst&&n.burst.revision!==g.burst?.revision?n.burst.nb:null,citados=estouro?[...M.locs[estouro]||[]]:mito===0?texto.replace(/^Perdição em /,'').split(' · ')[0].split(', ').filter(s=>M.spots[s]):[]
  for(const t of perd){const i=citados.indexOf(t.spot);if(i>=0)citados.splice(i,1)}
  const desvio=Math.max(0,(n.track?.Perdição??g.track.Perdição)-g.track.Perdição),desviadas=citados.slice(0,desvio).map(doLugar)

  // As que a cena de uma carta já mostra não caem outra vez.
  for(let i=perd.length;i--;)if(mostradas.has(perd[i].id))perd.splice(i,1)
  for(const id of limpas)ausentes.add(id)
  const porLugar=Map.groupBy(some,t=>t.spot)
  for(const [spot,l] of porLugar){
   const autor=[n.turn??g.turn,g.turn,eu()].map(i=>g.players[i]).findIndex(p=>p&&p.spot===spot),i=autor<0?-1:[n.turn??g.turn,g.turn,eu()][autor]
   passos.push(()=>defende(spot,l.map(t=>a.get(t.id)||doLugar(spot)),pessoas.get(i),l.length>1&&/Defender/.test(g.test?.name||'')))
   for(const t of l)ausentes.add(t.id)
  }
  for(const t of fecha)passos.push(()=>{ausentes.add(t.id);peca().mapa.abertas(rasgos(g).filter(x=>x.id!==t.id));return peca().mapa.anomaliaSome(a.get(t.id)||doLugar(t.spot))})
  const mapa=peca().mapa
  if(mito!=null){
   // A ficha que a cena do mito mostra sai da fila já aqui. Se saísse só na hora da cena, ela apareceria outra vez no fim.
   const i=mapa.mito[mito]?mito:6,alvos=perd.splice(0).map(em),dela=i===2?pista.shift():i===8?terror.shift():null,alvo=dela?em(dela):null
   if(i===1){const c=chega.shift();passos.push(()=>monstro(c))}
   else passos.push(()=>mapa.mito[i]({alvos,desviadas,folha:folha(),centro:i===4?estouro&&doLugar(estouro):meio(),alvo,titulo:n.story?.headline||texto.split(' · ')[1],marcas:marcas(g),raio:meioRaio()}))
  }else if(estouro){const alvos=perd.splice(0).map(em);passos.push(()=>mapa.mito[4]({centro:doLugar(estouro),alvos,desviadas,folha:folha(),semFicha:true}))}
  for(const c of chega.slice(0,3))passos.push(()=>monstro(c,true))
  if(perd.length)passos.push(()=>mapa.perdicoes(perd.map(em)))
  for(const t of pista)passos.push(()=>mapa.pistaNasce(em(t)))
  for(const t of terror)passos.push(()=>mapa.pousa('Terror',em(t),{tam:.46,cor:[2,.75,.16]}))
  for(const t of abre)passos.push(()=>mapa.anomaliaNasce(em(t)))
  return async solta=>{
   const mostra=()=>{for(const t of veio)chegadas.set(t.id,mov.tempo+1);calaAnel=mov.tempo+2.2;solta()}
   if(passos.length)await encena(passos,mostra);else mostra()
   if(tarde.length){await parados();await encena(tarde)}
  }
 }
 // Espera quem está andando no mapa chegar ao lugar.
 async function parados(){const ate=mov.tempo+12;await mov.espera(320);while(mov.tempo<ate&&[...pessoas.values(),...monstros.values()].some(q=>q.andando))await mov.espera(120)}
 const centros=()=>Object.keys(M.locs).filter(n=>M.spots[n]).map(doLugar)
 const meio=()=>{const l=centros(),b=new T.Box3().setFromPoints(l);return b.getCenter(new T.Vector3())}
 const meioRaio=()=>{const c=meio();return Math.max(...centros().map(p=>p.distanceTo(c)))+2.4}
 const marcas=g=>{const l=lugares(g);return [...g.tokens.filter(t=>t.type!=='Pista').map(t=>l.get(t.id)),...g.table.filter(c=>c.spot&&c.deck==='monstros').map(c=>l.get(c.id))].filter(Boolean)}
 const rasgos=g=>{const l=lugares(g);return g.tokens.filter(t=>t.type==='Anomalia'&&l.has(t.id)).map(t=>({id:t.id,p:l.get(t.id)}))}

 // ---------- encenação ----------
 const apressa=()=>{if(tocando)mov.velocidade=Math.max(mov.velocidade,speed()*4)}
 async function encena(passos,solta){
  const {mapa}=peca();tocando=true;addEventListener('pointerdown',apressa,true)
  try{
   document.body.classList.add('cenaMapa');const entra=semPaineis(true)
   for(const [i,p] of passos.entries()){mapa.emenda=i<passos.length-1;await p();mov.velocidade=speed()}
   await entra;const volta=semPaineis(false);solta?.();requestAnimationFrame(()=>mapa.recolhe());await volta
  }finally{removeEventListener('pointerdown',apressa,true);document.body.classList.remove('cenaMapa');tocando=false;ausentes.clear();mapa.recolhe();mov.velocidade=speed();ocupa(false);encerra()}
 }
 async function defende(spot,fichas,q,espolio){
  const corpo=q?.corpo?.vivo?q.corpo:null,p=corpo?q.pos.clone():doLugar(spot);ocupa({foco:p})
  if(calvin.comPunhal(atual(),q))return calvin.defende(q,p,fichas.map(f=>f.clone()),espolio)
  if(stella.ehDela(q))return stella.defende(q,p,fichas.map(f=>f.clone()),espolio)
  if(zoey.ehDela(q))return zoey.defende(q,p,fichas.map(f=>f.clone()),espolio)
  if(peter.ehDele(q))return peter.defende(q,p,fichas.map(f=>f.clone()),espolio)
  if(diana.ehDela(q))return diana.defende(q,p,fichas.map(f=>f.clone()),espolio)
  if(corpo)gira(q,.2,500)
  await peca().mapa.defende({p,corpo,fichas:fichas.map(f=>f.clone()),espolio});ocupa(false)
  if(corpo)gira(q,q.luta?1.12:.42,500)
 }
 async function monstro(c,semFicha=false){
  const {mapa,cena,comum,textura,cartas}=peca(),p=c&&doLugar(c.spot);let carta=null
  if(c&&!peca().corpos.existe(c.name.split(' - ')[0])){
   const quem='imagem' in c?c.imagem:c,url=quem&&await carregaCarta(quem).catch(()=>''),t=url&&await textura(url).catch(()=>null)
   if(t){carta=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],dados:{nome:c.name}});carta.visivel(false);cartas.add(carta)}
  }
  try{await mapa.mito[1]({alvo:p,carta,semFicha})}finally{if(carta){cartas.delete(carta);carta.descarta()}}
 }

 // ---------- o tabuleiro original ----------
 // Enquanto o efeito mostra a peça, a do tabuleiro espera. As que já pousaram não caem outra vez.
 // O tabuleiro não torna a mostrar o que esta cena escondeu. Quem esconde devolve.
 const escondidas=new Set()
 function arruma(mesa){
  const t=mov.tempo
  for(const o of mesa.children){
   if(!o.isGroup)continue
   if(t<calaAnel&&Math.abs(o.position.y-.5)<.001&&o.children[0]?.geometry?.type==='RingGeometry')o.visible=false
   for(const f of o.children){const id=f.userData.key;if(!id)continue
    if(ausentes.has(id)){if(f.visible){f.visible=false;escondidas.add(f)}}
    else if(escondidas.delete(f))f.visible=true
    if(chegadas.has(id)){if(t>chegadas.get(id))chegadas.delete(id);else{f.position.y=.21;f.rotation.y=(f.userData.angle||0)*Math.PI/180}}
   }
  }
 }
 function estado(g){if(g.status==='game'&&peca())peca().mapa.abertas(rasgos(g));if(painel){painel.hidden=g.status!=='game';const dele=calvin.ehEle(g,eu())?DEMOS_DO_CALVIN:stella.ehEle(g,eu())?DEMOS_DA_STELLA:zoey.ehEle(g,eu())?DEMOS_DA_ZOEY:peter.ehEle(g,eu())?DEMOS_DO_PETER:diana.ehEle(g,eu())?DEMOS_DA_DIANA:[];if(dele.length!==comEle.length||dele[0]!==comEle[0]){comEle=dele;botoes()}}}

 // ---------- painel de demonstração ----------
 // Mostra cada efeito no lugar do investigador, sem mexer na partida.
 async function demo(nome){
  if(tocando||!peca())return
  if(nome.startsWith('solta-')){await desfila(nome.slice(6));return}
  const g=atual(),{mapa}=peca(),spot=g.players[eu()].spot,nb=M.locs[area(spot)]?area(spot):Object.keys(M.locs)[0],aqui=doLugar(spot),centro=doLugar(nb).setY(CHAO),q=pessoas.get(eu()),i=+nome.match(/\d/)?.[0]
  const junto=(...l)=>l.map(([x,z])=>(q?.pos||aqui).clone().add(new T.Vector3(x,0,z)).setY(CHAO)),espacos=(M.locs[nb]||[]).map(l=>doLugar(l).add(new T.Vector3(.75,0,.55)).setY(CHAO))
  if(nome.startsWith('calvin-')){await encena([async()=>{await calvin.demo(nome.slice(7),g);await mov.espera(350)}]);return}
  if(nome.startsWith('zoey-')){await encena([async()=>{await zoey.demo(nome.slice(5),g);await mov.espera(350)}]);return}
  if(nome.startsWith('peter-')){await encena([async()=>{await peter.demo(nome.slice(6),g);await mov.espera(350)}]);return}
  if(nome.startsWith('diana-')){await encena([async()=>{await diana.demo(nome.slice(6),g);await mov.espera(350)}]);return}
  if(nome.startsWith('stella-')){await encena([async()=>{await stella.demo(nome.slice(7),g);await mov.espera(350)}]);return}
  const faz={defende:()=>defende(spot,i>1?junto([1.2,.75],[1.75,-.25]):junto([1.3,.55]),q,i>1),anomalia:()=>mapa.anomaliaNasce(centro),fecha:()=>mapa.anomaliaSome(centro)}[nome.replace(/\d/,'')]
  const fichas=[()=>mapa.mito[0]({alvos:[espacos[0]]}),()=>{const c=g.table.find(c=>c.spot&&c.deck==='monstros');return monstro({name:'',spot:M.locs[nb].find(l=>l!==spot),imagem:c})},()=>mapa.mito[2]({alvo:centro}),()=>mapa.mito[3]({titulo:'Portas estranhas se abrem em Arkham'}),()=>mapa.mito[4]({centro,alvos:espacos}),()=>mapa.mito[5]({centro:meio(),marcas:marcas(g),raio:meioRaio()}),()=>mapa.mito[6](),null,()=>mapa.mito[8]({alvo:centro})]
  await encena([async()=>{await (faz||fichas[i])();await mov.espera(350)}])
 }
 let painel=null,comEle=[]
 // Os botões de cada investigador só aparecem para quem está com ele.
 const botoes=()=>painel.lastElementChild.innerHTML=[...comEle,...DEMOS].map(([k,t])=>`<button type="button" data-efeito="${k}">${t}</button>`).join('')
 function montaPainel(){
  painel=document.createElement('details');painel.id='efeitosDoMapa';painel.innerHTML=`<summary>Efeitos do mapa</summary><div></div>`;botoes()
  painel.addEventListener('click',e=>{const b=e.target.closest('[data-efeito]');if(b){painel.open=false;demo(b.dataset.efeito).catch(e=>console.error('Efeito interrompido',e))}})
  document.body.append(painel)
 }
 // O painel é ferramenta de ensaio. Na partida comum ele não aparece.
 if(new URLSearchParams(location.search).has('teste'))montaPainel()
 const onde=ids=>{const l=lugares(atual());return ids.map(id=>l.get(id)).filter(Boolean).map(p=>p.clone())},refaz=()=>{const g=atual();if(g?.status==='game')peca().mapa.abertas(rasgos(g))}
 return {prepara,arruma,passo(){zoey.passo();peter.passo(()=>tocando)},ensaia:l=>encena(l.map(d=>()=>cartas.demo(d))),estado,demo,onde,refaz,ausentes,ver:atual,get tocando(){return tocando},fim(){painel?.remove();painel=null}}
}
