// Leva o efeito próprio de cada carta para a partida: a carta sai da mão, age na mesa e volta.
// Quem decide que carta agiu é gatilhos.js. Aqui só se encena o resultado que o servidor já mandou.
import {aSos} from './a-sos.js'
import * as T from 'three'
import {artURL,settings} from '/platform.js'
import {speed} from '/presentation.js'
import {Carta,DEITADA} from '../carta.js'
import {curva,sorteia} from '../movimento.js'
import {BRILHO} from '../particulas.js'
import {toca} from '../som.js'
import {criarGatilhos,novoEstado} from './gatilhos.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),CHAO=.022
// A marcação do ensaio: onde cada um fica em volta do zero.
const PESSOA=V(-4.2,CHAO,.1),MONSTRO=V(0,CHAO,-1.72),MONTE=V(4.35,.25,.62),DIREITA=V(.7,CHAO,.62),ESQUERDA=V(-.7,CHAO,.62),OUTRO=V(2.5,CHAO,-1.75)
const FOV=36
// Nestas, a ação é em volta da pessoa. A carta fica mais longe dela.
const PERTO=new Set(['analgesicos','coelho','pagina','pergaminho','tomo','escritura','casaco','coragem','fe','lupa','kit','contos','estatua','roupas','chave','cigarreira','manto','colete','alquimia','relogio','codice','pele','astral','portal','vigor','pedra','verdadeira','mapa','camera','enciclopedia','elixir','mascara','disfarce','sorte','pimenta','induzir','fera','clarividencia','enfeitica','encantoDados','obscuro'])
const SEM_CARTA=new Set(['golpe','fere','horror','morre','enlouquece'])

export function criarCartasDoJogo({C,M,mov,pessoas,monstros,vista,zero,poeZero,doLugar,assenta,acomoda,gira,naTela,daInterface,carregaCarta,medida,rota,ondeFichas,peca,estado,eu,ocupa,semPaineis,ausentes}){
 const gatilhos=criarGatilhos(n=>/^(ruas|rotas_viagem)$/.test(M.spots[n]?.[2]||'')),vezes=new Map(),cartas={ritmo:1}
 const luta=q=>q.luta?1.12:.42
 const imagem=d=>{
  // Uma carta de baralho pede a imagem ao servidor. As da ficha têm arquivo próprio.
  const c=d.id&&estado().table.find(c=>c.id===d.id);if(c)return Promise.resolve(carregaCarta(c))
  return Promise.resolve(C.assets[d.nome]?artURL(C.assets[d.nome].image):d.url||'')
 }
 async function nova(url,o={}){
  const {cena,comum,textura,cartas}=peca(),t=await textura(url),c=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],foil:.5,...o});cartas.add(c);return c
 }
 const guarda=c=>{if(!c)return;peca().cartas.delete(c);c.descarta()}
 const surge=(c,ms=320)=>{c.u.uDissolve.value=1;return mov.anima(ms,k=>c.u.uDissolve.value=1-k)},some=(c,ms=260)=>{const a=c.u.uDissolve.value;return mov.anima(ms,k=>c.u.uDissolve.value=Math.max(a,k))}

 // O verso do baralho de vizinhança não chega a esta tela. Este é um desenho próprio, com o nome do lugar.
 const versos=new Map()
 function versoDe(nome){
  if(versos.has(nome))return versos.get(nome)
  const w=512,h=716,c=Object.assign(document.createElement('canvas'),{width:w,height:h}),x=c.getContext('2d'),f=x.createRadialGradient(w/2,h*.44,30,w/2,h/2,h*.62);f.addColorStop(0,'#2b5a55');f.addColorStop(1,'#0a1a1c');x.fillStyle=f;x.fillRect(0,0,w,h)
  x.strokeStyle='#c9a661';for(const [m,l] of [[22,7],[36,2]]){x.lineWidth=l;x.strokeRect(m,m,w-2*m,h-2*m)}
  x.save();x.translate(w/2,h*.44);for(let i=0;i<24;i++){x.rotate(Math.PI/12);x.lineWidth=i%2?2:5;x.beginPath();x.moveTo(0,118);x.lineTo(0,i%2?138:158);x.stroke()}
  x.lineWidth=5;x.beginPath();x.arc(0,0,108,0,7);x.stroke();x.lineWidth=7;x.beginPath();x.moveTo(-84,0);x.quadraticCurveTo(0,-84,84,0);x.quadraticCurveTo(0,84,-84,0);x.stroke();x.beginPath();x.arc(0,0,27,0,7);x.stroke();x.fillStyle='#c9a661';x.beginPath();x.arc(0,0,12,0,7);x.fill();x.restore()
  x.textAlign='center';let t=44;do x.font=`700 ${t--}px "IM Fell English SC",Georgia,serif`;while(x.measureText(nome).width>w-110);x.fillText(nome,w/2,h*.83)
  const r=new T.CanvasTexture(c);r.colorSpace=T.SRGBColorSpace;r.anisotropy=8;versos.set(nome,r);return r
 }

 // ---------- câmera ----------
 // A vista do ensaio, medida para caber na tela de quem joga.
 function daMesa(){
  const t=Math.tan(FOV*Math.PI/360),a=medida.w/medida.h,d=Math.max(6.5/(2*t),10.9/(2*t*a))
  vista.alvo.set(-.6,0,.12);vista.pos.copy(V(0,.86,.51).normalize().multiplyScalar(d)).add(vista.alvo);vista.fov=FOV
 }
 // Uma vista que mostra dois lugares do mapa ao mesmo tempo.
 function dosDois(a,b){
  const t=Math.tan(FOV*Math.PI/360),asp=medida.w/medida.h,d=Math.max(9,(Math.abs(a.x-b.x)+5)/(2*t*asp),(Math.abs(a.z-b.z)+5)/(2*t)*.95)
  vista.alvo.copy(a).lerp(b,.5).setY(.4);vista.pos.copy(V(0,.82,.57).normalize().multiplyScalar(d)).add(vista.alvo);vista.fov=FOV
 }
 // O espírito fica no mesmo canto do espaço que a pessoa ocuparia.
 const lugarDaAlma=n=>doLugar(n).add([...monstros.values()].some(m=>m.lugar===n&&!m.chegando)?V(-1.02,0,.3):V()).setY(CHAO)
 // Quem chega a um espaço com investigadores para ao lado deles.
 const vaga=(n,fora)=>doLugar(n).add([...pessoas.values()].some(o=>o!==fora&&o.lugar===n&&o.corpo?.vivo)?V(1.75,0,-.45):V()).setY(CHAO)
 const olha=(v,ms)=>{const a=vista.k;if(peca().fx.calmo){vista.k=v;return Promise.resolve()}return mov.anima(ms,k=>vista.k=a+(v-a)*k,curva.entraSai)}

 // ---------- quem participa ----------
 const vivo=i=>{const q=pessoas.get(i);return q?.corpo?.vivo?q:null}
 async function retrato(i,p){
  const g=estado(),c=await nova(artURL(C.people[g.players[i].hero].portrait),{largura:1.75,altura:1.75,moldura:1,foil:.25})
  c.poe({pos:p,quat:DEITADA,giro:0});c.casa=p.clone();return c
 }
 const corpoDe=c=>{const m=monstros.get(c?.id);return m?.corpo?.vivo&&!m.chegando?m:null}
 async function cartaDoMonstro(c,p){
  const url=await carregaCarta(c).catch(()=>'');if(!url)return null
  const m=await nova(url,{arte:[0,.44,1,.845],foil:.35,dados:{nome:c.name}});m.poe({pos:p,quat:DEITADA,giro:0});m.casa=p.clone();return m
 }

 // ---------- a cena ----------
 async function encena(d){
  const {fx,obj,part}=peca(),g=estado(),i=d.outro!=null&&['cura','kit','contos','elixir'].includes(d.usa)?d.outro:d.quem,emprestadas=[],viagem=['astral','portal','projecao'].includes(d.usa),anda=d.usa==='astral'||d.usa==='portal'
  // Estes alcançam o mapa inteiro: um monstro distante fica onde está, e a vista abrange os dois.
  const alcanca=['banimento','atrair','cacador'].includes(d.usa)
  for(let n=0;n<40&&pessoas.get(i)?.andando;n++)await mov.espera(100)
  if(d.usa==='tempestade'&&vivo(i)?.corpo.dados.especial)return especial(d,vivo(i))
  const q=vivo(i),p=g.players[i],alma=!!q&&g.astral?.i===i&&d.usa!=='projecao',local=alma?p.spot:q?.lugar??p.spot
  // Quem está projetado age pelo espírito, no espaço distante. O corpo empresta a pose e fica fora de vista.
  const outros=alma?doLugar(q.lugar):null,volta3=alma&&fx.espectro.empresta()
  if(alma)assenta(q,doLugar(local))
  const aqui=(q?q.pos.clone():doLugar(p.spot)).setY(0),movidos=[]
  fx.sucesso=d.limite??5
  poeZero(aqui.add(zero).sub(PESSOA).setY(0))
  ocupa({pessoa:q?.quem,foco:PESSOA.clone().lerp(MONSTRO,.4)})
  let vitima=q?.carta,carta=null,monstro=null;const juntos=aSos(mov,pessoas,local,q)
  try{
   if(!q){ausentes().add('p'+i);vitima=await retrato(i,PESSOA);emprestadas.push(vitima);surge(vitima)}
   const corpo=q?.corpo||null
   if(q){gira(q,corpo.dados.vira,350);if(d.usa==='roupas'||d.usa==='alquimia'||d.usa==='intervencao'||d.usa==='astral'||d.usa==='projecao')obj.duplo(corpo)}
   // O monstro da vez vai para a marca dele. Os outros abrem espaço.
   const fila=[...monstros.values()].filter(m=>m.corpo?.vivo&&!m.chegando&&m.lugar===local).sort((a,b)=>(b.quem===d.alvo?.id)-(a.quem===d.alvo?.id))
   if(!viagem)fila.forEach((m,n)=>{const a=m.pos.clone(),b=MONSTRO.clone().setY(0).add(V(n*1.7,0,-n*.9));movidos.push(m);mov.anima(420,k=>{assenta(m,a.clone().lerp(b,k));m.carta.casa=b.clone()},curva.suave)})
   const distante=alcanca&&d.alvo&&d.alvo.spot!==local,marca=distante?doLugar(d.alvo.spot).setY(CHAO):MONSTRO
   if(d.alvo&&d.usa!=='presa'){
    const m=corpoDe(d.alvo)
    if(m)monstro=m.carta
    else{monstro=await cartaDoMonstro(d.alvo,marca);if(monstro){emprestadas.push(monstro);ausentes().add(d.alvo.id);surge(monstro)}}
   }
   const longe=viagem&&doLugar(d.destino).setY(CHAO)
   if(viagem)dosDois(PESSOA,longe);else if(distante)dosDois(PESSOA,marca);else daMesa()
   const chega=olha(1,760)
   // A carta deixa a mão, sobe e pousa na mesa.
   if(!SEM_CARTA.has(d.usa)||d.usa==='golpe'){
    const url=d.usa==='golpe'?artURL(C.people[p.hero].portrait):await imagem(d).catch(()=>'')
    if(url)carta=await nova(url,{dados:{nome:d.nome}});if(carta)emprestadas.push(carta)
   }
   // A carta da presa não sai da mão. Ela estava presa ao monstro.
   if(carta&&d.usa==='presa'){carta.u.uDissolve.value=1;carta.casa=DIREITA.clone()}
   else if(carta)await sai(carta,d,viagem?PESSOA.clone().add(V(1.9,0,1.1)):PERTO.has(d.usa)?DIREITA:ESQUERDA)
   await chega
   if(carta||SEM_CARTA.has(d.usa))await faz(d,{carta,monstro,vitima,corpo,q,longe,emprestadas,movidos,local})
   if(carta)await volta(carta,d,part)
  }finally{
   if(anda&&q){q.lugar=d.destino;assenta(q,q.carta.pos.clone().setY(0));q.carta.quat.copy(DEITADA);q.carta.escala=1}
   // O monstro que mudou de espaço já está de pé no lugar novo.
   const m=['banimento','atrair'].includes(d.usa)&&corpoDe(d.alvo)
   if(m){const antes=m.lugar;m.lugar=d.destino;assenta(m,m.carta.pos.clone().setY(0));if(!movidos.includes(m))movidos.push(m);for(const o of [...pessoas.values(),...monstros.values()])if(o!==m&&o!==q&&o.corpo?.vivo&&!o.andando&&!movidos.includes(o)&&(o.lugar===antes||o.lugar===m.lugar))movidos.push(o)}
   juntos();const vem=movidos.filter(m=>m.corpo.vivo),sair=emprestadas.map(c=>some(c));if(q?.corpo.vivo)gira(q,luta(q),380)
   // Com o corpo de volta ao zero do tabuleiro, cada um retoma o próprio posto.
   await Promise.all([olha(0,620),...sair,...vem.map(m=>acomoda(m,460)),q?.corpo.vivo&&!alma?acomoda(q,anda?460:300):0])
   if(alma){volta3();assenta(q,outros);acomoda(q)}
   for(const c of emprestadas)guarda(c)
   poeZero(V());ocupa(false);fx.sucesso=5
  }
 }
 async function sai(carta,d,lugar){
  carta.semSombra=true;carta.poe({...d.usa==='golpe'?{pos:lugar.clone().add(V(0,1,.3)),quat:DEITADA,escala:.6}:daInterface(carta,d.de),giro:0});carta.casa=lugar.clone()
  const u=carta.uAura;u.uCorAura.value.setRGB(1,.66,.24);carta.auraAlvo=.9;if(!d.de)surge(carta,260)
  toca('pega')
  await carta.vai(mov,{pos:lugar.clone().add(V(0,1.35,.5)),quat:DEITADA.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.65,0,0))),escala:1.06},480,curva.entraSai,{arco:.3,dobra:.2})
  await carta.vai(mov,{pos:lugar,quat:DEITADA,escala:1},190,curva.entra)
  carta.semSombra=false;toca('pousa',{x:lugar.x});mov.sacode(.16);carta.auraAlvo=0
 }
 async function volta(carta,d,part){
  if(carta.u.uDissolve.value>=1)return
  if(d.gasta){await mov.anima(420,k=>carta.u.uDissolve.value=k);return}
  if(d.usa==='golpe')return some(carta,240)
  const cam=peca().camera,fim=V(0,-1.9,-5.2).applyQuaternion(cam.quaternion).add(cam.position);carta.semSombra=true;toca('desliza',{x:0,v:.7})
  part.emite(10,()=>({p:carta.pos.clone().add(V(sorteia(.5),.1,sorteia(.7))),v:V(0,sorteia(.3,1),0),vida:sorteia(.4,.8),tam:sorteia(.012,.03),cor:[1.5,1,.4],tipo:BRILHO}))
  await carta.vai(mov,{pos:fim,quat:cam.quaternion.clone(),escala:.7},340,curva.entra,{arco:.2})
 }

 async function faz(d,{carta,monstro,vitima,corpo,q,longe,emprestadas,movidos,local}){
  const {fx,cena,comum}=peca(),hp=d.alvo?.monster?.hp||1,golpe={dano:d.dano,mata:d.mata,desgaste:Math.min(1,((d.alvo?.damage||0)+(d.dano||0))/hp)*.95},conta={valores:d.valores,extras:d.extras}
  const precisa=['arruinar','banimento','atrair','cacador','fera','ataca','golpe','vigor','tempestade','secagem','aprisionar','nevoas','casaco','colete','amuleto','fe','analgesicos','coragem','pele','manto','fere','horror','mapa','pimenta','mascara','disfarce']
  if(precisa.includes(d.usa)&&!monstro){
   // Sem um monstro à vista, quem ataca é uma sombra sem rosto.
   if(['arruinar','banimento','atrair','cacador','fera','ataca','golpe','vigor','tempestade','secagem','aprisionar','nevoas','manto','mapa','pimenta','mascara','disfarce'].includes(d.usa))return
   monstro=new Carta(cena,comum,{frente:null,verso:null});monstro.visivel(false);monstro.poe({pos:MONSTRO,quat:DEITADA});monstro.casa=MONSTRO.clone();peca().cartas.add(monstro);emprestadas.push(monstro)
  }
  switch(d.usa){
   case 'golpe':case 'ataca':
    corpo?.reage('gesto')
    await fx.atacar(carta,monstro,{estilo:d.estilo||'investida',gasta:d.gasta,racha:d.racha,...golpe});if(d.mata)await fx.derrotar(monstro)
    return
   case 'tempestade':corpo?.reage('conjura');return fx.tempestade(carta,monstro,golpe)
   case 'secagem':corpo?.reage('conjura');return fx.secagem(carta,monstro,golpe)
   case 'vigor':return fx.vigor(carta,monstro,vitima,corpo,golpe)
   case 'aprisionar':corpo?.reage('conjura');return fx.aprisionar(carta,monstro)
   case 'nevoas':corpo?.reage('conjura');return fx.nevoas(carta,monstro,vitima)
   case 'cura':corpo?.reage('conjura');return fx.cura(carta,vitima,{valor:d.valor,aoCurar:()=>corpo?.reage('alivio')})
   case 'kit':case 'contos':return fx[d.usa](carta,vitima,corpo,{cura:d.valor})
   case 'amuleto':return fx.amuleto(carta,monstro,vitima,{valor:d.dano+d.evita,evita:d.evita})
   case 'colete':return fx.colete(carta,monstro,vitima,corpo,{dano:d.dano+d.evita,evita:d.evita||1})
   case 'fe':case 'coragem':return fx[d.usa](carta,monstro,vitima,corpo)
   case 'analgesicos':return fx.analgesicos(carta,monstro,vitima,corpo,{dano:d.dano})
   case 'pele':return fx.pele(carta,monstro,vitima,corpo,{evita:d.evita})
   case 'manto':return fx.manto(carta,monstro,vitima,corpo)
   case 'casaco':return fx.casaco(carta,monstro,vitima,corpo,conta)
   case 'relogio':return fx.relogio(carta,vitima,corpo,{monstro})
   case 'codice':case 'pagina':return fx[d.usa](carta,vitima,corpo,{...conta,fichas:ondeFichas(d.defesa)})
   case 'pergaminho':case 'tomo':case 'escritura':case 'lupa':return fx[d.usa](carta,vitima,corpo,conta)
   case 'chave':return fx.chave(carta,{valores:d.valores,novos:d.novos})
   case 'cigarreira':return fx.cigarreira(carta,{valores:d.valores,qual:d.qual})
   case 'coelho':return fx.coelho(carta,{valores:d.valores,qual:d.qual,novo:d.novo})
   case 'alquimia':return fx.alquimia(carta,vitima,corpo,{valores:d.valores})
   case 'pedra':case 'sorte':return fx[d.usa](carta,{valores:d.valores,quais:d.quais,tira:d.tira,novos:d.novos})
   case 'verdadeira':return fx.verdadeira(carta,vitima,corpo,conta)
   case 'mapa':return fx.mapaArkham(carta,monstro,vitima,corpo)
   case 'camera':return fx.camera(carta,vitima,corpo,{valores:d.valores,achou:d.achou})
   case 'pimenta':return fx.pimenta(carta,monstro,vitima,corpo)
   case 'elixir':return fx.elixir(carta,vitima,corpo,{vida:d.vida,mente:d.mente})
   case 'mascara':return fx.mascara(carta,monstro,vitima,corpo)
   case 'disfarce':return fx.disfarce(carta,monstro,vitima,corpo,conta)
   case 'enciclopedia':{let o=null;if(d.outro!=null){o=await retrato(d.outro,OUTRO);emprestadas.push(o);await surge(o)}return fx.enciclopedia(carta,vitima,corpo,o)}
   case 'arruinar':return fx.arruinar(carta,monstro,vitima,corpo)
   case 'banimento':return fx.banimento(carta,monstro,vitima,corpo,{destino:vaga(d.destino)})
   case 'atrair':{
    const l=rota(d.alvo.spot,d.destino).map(n=>doLugar(n).setY(CHAO));if(!l.length)return
    // Se ele para no espaço de quem conjura, fica ao lado, e não em cima.
    l[l.length-1]=d.destino===local?PESSOA.clone().add(V(2.15,0,-.55)):vaga(d.destino);return fx.atrair(carta,monstro,vitima,corpo,{rota:l})
   }
   case 'induzir':{
    let o=null,co=null
    if(d.outro!=null){
     const a=vivo(d.outro)
     if(a&&a.lugar===local&&!a.andando){const de=a.pos.clone(),ate=OUTRO.clone().setY(0);movidos.push(a);await mov.anima(420,k=>assenta(a,de.clone().lerp(ate,k)),curva.suave);o=a.carta;co=a.corpo}
     else{o=await retrato(d.outro,OUTRO);emprestadas.push(o);await surge(o)}
    }
    return fx.induzir(carta,vitima,corpo,o,co,{evita:d.evita})
   }
   case 'fera':return fx.fera(carta,monstro,vitima,corpo,{valores:d.valores,...golpe})
   case 'clarividencia':{
    let o=null;const url=d.topo&&await carregaCarta(d.topo).catch(()=>'')
    if(url){o=await nova(url,{verso:versoDe(d.topo.name)});o.visivel(false);emprestadas.push(o)}
    return fx.clarividencia(carta,vitima,corpo,o,{curta:d.curta})
   }
   case 'projecao':{
    const onde=()=>lugarDaAlma(d.destino);await fx.projecao(carta,q?.quem??'p'+d.quem,vitima,corpo,{destino:onde(),onde})
    if(!corpo)fx.espectro.apaga();return
   }
   case 'enfeitica':{
    if(!fx.armaEnfeitica)return
    // As peças de papelão do mesmo espaço saem da frente.
    for(const c of estado().table)if(c.spot&&c.spot===local&&!corpoDe(c))ausentes().add(c.id)
    // Na faca da Zoey o encanto aparece na mão dela. Nas outras armas, na carta da arma.
    if(d.naFaca&&corpo?.tem('enfeitica'))return fx.armaEnfeitica(carta,vitima,corpo)
    const url=await imagem({id:d.armaCarta,nome:d.arma}).catch(()=>'');let a=null
    if(url){a=await nova(url);a.poe({pos:V(-1.35,CHAO,.05),quat:DEITADA,giro:0});a.casa=a.pos.clone();emprestadas.push(a);await surge(a)}
    return fx.armaEnfeitica(carta,vitima,corpo,{arma:a,outra:true})
   }
   case 'encantoDados':return fx.encantoDados?.(carta,{valores:d.valores,quais:d.quais,novos:d.novos,corpo})
   // As perdições do espaço dela emprestam os símbolos.
   case 'obscuro':return fx.conhecimentoObscuro?.(carta,vitima,corpo?.tem('obscuro')?corpo:null,{valores:d.valores,quais:d.quais,novos:d.novos,fontes:d.espaco?ondeFichas(estado().tokens.filter(t=>t.type==='Perdição'&&t.spot===d.espaco).map(t=>t.id)):[]})
   case 'cacador':return fx.cacador(carta,monstro,vitima,corpo)
   case 'presa':return fx.presa(carta,d.alvo.spot===local?MONSTRO.clone():doLugar(d.alvo.spot).setY(CHAO),vitima,corpo,{pista:d.pista})
   case 'estatua':return fx.estatua(carta,vitima,corpo)
   case 'intervencao':{const o=await retrato(d.outro,OUTRO);emprestadas.push(o);await surge(o);return fx.intervencao(carta,vitima,corpo,o,{valores:d.valores,ajuda:d.ajuda,lugar:V(2.5,0,-.52)})}
   case 'roupas':{const url=await carregaCarta(d.item);if(!url)return;const o=await nova(url);o.visivel(false);emprestadas.push(o);return fx.roupas(carta,vitima,corpo,o,{preco:d.item.price||d.preco*2,monte:MONTE})}
   case 'astral':{const l=rota(estado().players[d.quem].spot,d.destino).map(n=>doLugar(n).setY(CHAO));return fx.astral(carta,vitima,corpo,{rota:l.slice(-6)})}
   case 'portal':return fx.portal(carta,vitima,corpo,{destino:longe})
   case 'fere':await fx.fere(monstro,vitima,corpo,{dano:d.dano});if(d.ambos){corpo?.reage('horror');await mov.espera(500)}return
   case 'horror':return fx.horror(monstro,vitima,{valor:d.dano,aoPerder:()=>corpo?.reage('horror')})
   case 'morre':return fx.morre(vitima,corpo)
   case 'enlouquece':if(!corpo)return fx.morre(vitima,null);await fx.enlouquece(vitima,corpo);return corpo.desfaz(mov,900)
  }
 }

 // Agnes tem a própria Tempestade, em tela cheia.
 async function especial(d,q){
  const {fx}=peca(),pes=q.pos.clone(),m=corpoDe(d.alvo),hp=d.alvo.monster?.hp||1;let ela=m?.carta,emprestada=null
  if(!ela){ela=emprestada=await cartaDoMonstro(d.alvo,pes.clone().add(V(1.95,.03,-.5)));if(!ela)return;ausentes().add(d.alvo.id);surge(ela)}
  ocupa({pessoa:q.quem,foco:pes.clone().add(ela.pos).multiplyScalar(.5)})
  const url=await imagem(d).catch(()=>'');if(!url){guarda(emprestada);return}
  const carta=await nova(url,{dados:{nome:d.nome}})
  try{
   carta.semSombra=true;carta.poe({...daInterface(carta,d.de),giro:0})
   const lugar=pes.clone().add(V(-.85,.03,.75))
   toca('pega');carta.auraAlvo=.8;carta.uAura.uCorAura.value.setRGB(.2,1,.62)
   await carta.vai(mov,{pos:lugar.clone().add(V(-.1,1.5,.5)),quat:DEITADA.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.7,0,0))),escala:.8},620,curva.entraSai,{arco:.25,dobra:.2})
   await carta.vai(mov,{pos:lugar,quat:DEITADA,escala:.72},240,curva.entra)
   carta.semSombra=false;toca('pousa',{x:lugar.x})
   await fx.tempestadeEspecial(carta,ela,q.corpo,q.carta,{dano:d.dano,mata:d.mata,desgaste:Math.min(1,((d.alvo.damage||0)+d.dano)/hp)*.95,forca:.92,fecha:.4,
    // Na volta ao tabuleiro ela está um passo atrás, fora da coluna.
    aoCortar(){assenta(q,pes.clone().add(V(-.55,0,.35)))}})
   if(q.corpo.vivo)acomoda(q,700)
   carta.auraAlvo=0;await carta.vai(mov,{pos:carta.pos.clone().add(V(0,1.2,.3)),escala:.5},380,curva.entra);await some(carta,200)
  }finally{fx.esconde(false);guarda(carta);if(emprestada){await some(emprestada,160);guarda(emprestada)}ocupa(false)}
 }

 // Da segunda vez em diante a mesma carta é mais breve, para a partida não perder o ritmo.
 const roda=d=>async()=>{
  const nome=d.nome||d.usa,n=vezes.get(nome)||0,comum=SEM_CARTA.has(d.usa);vezes.set(nome,n+1)
  cartas.ritmo=settings.cardFx==='fast'?2.1:comum?1.45:n?1.75:1.25;mov.velocidade=Math.max(mov.velocidade>speed()*3.9?mov.velocidade:0,speed()*cartas.ritmo)
  try{await encena(d)}finally{cartas.ritmo=1}
 }
 // As cenas desta mensagem, cada uma com o que a chamou.
 function passos(g,m,pedido){
  const l=gatilhos(g,novoEstado(g,m),pedido?.m,eu())
  if(settings.cardFx==='off'||!peca()?.completa)return []
  return l.map(d=>({...d,de:d.id&&naTela(d.id.replace(/^base:/,''))})).map(d=>({...d,faz:roda(d)}))
 }
 const demo=(d)=>roda({...d,de:null})()
 return Object.assign(cartas,{passos,demo,lugarDaAlma})
}
