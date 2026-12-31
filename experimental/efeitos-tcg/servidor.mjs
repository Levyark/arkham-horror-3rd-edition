// Servidor da cena de teste. Só atende este computador e só entrega os arquivos listados aqui.
import {createServer} from 'node:http'
import {existsSync,readFileSync,readFile,readdirSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const aqui=fileURLToPath(new URL('./',import.meta.url)),raiz=process.env.ARKHAM_RAIZ||resolve(aqui,'../..')
// Os efeitos moram no jogo, em client/efeitos. A cena usa os mesmos arquivos, para não haver duas versões.
const casa=resolve(raiz,'client/efeitos'),acha=n=>existsSync(resolve(casa,n))?resolve(casa,n):resolve(aqui,n)
const nomes={
 itens:['Amuleto de Fé','Analgésicos','Pé de Coelho','Página Secreta','Pergaminho Místico','Tomo Místico','Escritura do Oculto','Casaco de Couro','Coragem Líquida','Lupa','Kit de Primeiros Socorros','Contos de Fadas dos Irmãos Grimm','Estátua Grotesca','Roupas Chiques','Pistola Automática .45','Derringer .41','Chave Prateada','Cigarreira da Sorte','Manto Esfarrapado','Colete à Prova de Balas','Thompson .45','Espingarda','Revólver .38','Dinamite','Amuleto do Símbolo Ancestral','Códice de Outro Mundo','Faca','Relógio de Bolso'],
 feiticos:['Processo Alquímico','Intervenção','Secagem','Aprisionar','Palavras de Cura','Perda de Vigor',"Névoas de R'lyeh",'Viagem Astral','Proteção de Pele','Encontrar Portal'],
 monstros:['Byakhee Ágil - Byakhee','Serviçal do Abismo - Noctétrico','Tíndalos Alfa - Cão de Tíndalos']
}
const arquivos=new Map([['/','index.html']].map(([k,v])=>[k,resolve(aqui,v)]))
for(const n of ['cena.js','efeitos.js','cartas-especiais.js','cartas-lote2.js','objetos.js','cartas-lote3.js','objetos3.js','cartas-lote4.js','cartas-lote5.js','cartas-lote6.js','objetos8.js','cartas-lote7.js','objetos9.js','mascara.bin','objetos5.js','objetos6.js','mao.bin','mapa.js','calvin.js','zoey.js','peter.js','objetos11.js','diana.js','objetos12.js','stella.js','objetos7.js','objetos10.js','objetos4.js','estatua.bin','magia.js','solidos.js','tempestade.js','espiritos.js','espirito.bin','palco3d.js','investigador3d.js','carta.js','ambiente.js','particulas.js','movimento.js','glsl.js','pos.js','som.js','monstro3d.js','estilo.css'])arquivos.set('/'+n,acha(n))
for(const n of readdirSync(acha('sons')))if(/^[a-z0-9-]+\.ogg$/.test(n))arquivos.set('/sons/'+n,resolve(acha('sons'),n))
for(const n of ['agnes-baker.webp','calvin-wright.webp','zoey-samaras.webp','stella-clark.webp','peter-chamine.webp','diana-stanley.webp','cultistas.webp','bem-conhecimento-obscuro.webp','bem-caminhao-de-entrega.webp','bem-faca-chuva-ou-faca-sol.webp','Influência.webp','Determinação.webp','bem-faca-de-chefe-de-cozinha.webp','bem-crucifixo-da-zoey.webp','bem-arma-enfeiticada.webp','bem-punhal-espiritual.webp','bem-ate-o-fim-dos-tempos.webp','errata-700800-286f09a623.webp','roland-banks.webp','bem-tempestade-de-espiritos.webp','Vida.webp','Sanidade.webp','Pista.webp','Perdição.webp','Anomalia.webp','Terror.webp',...[0,1,2,3,4,5,6,8].map(i=>`mito-${i}.webp`)])arquivos.set('/art/'+n,resolve(raiz,'private/art',n))
// Modelos dos monstros. São opcionais: sem eles, a carta aparece sozinha.
for(const n of ['byakhee.glb','byakhee-eco.glb'])arquivos.set('/monstros/'+n,resolve(raiz,'private/art/monstros',n))
for(const n of ['agnes.glb','agnes-eco.glb','calvin.glb','calvin-eco.glb','zoey.glb','zoey-eco.glb','stella.glb','stella-eco.glb','peter.glb','peter-eco.glb','diana.glb','diana-eco.glb','caminhao.glb','caminhao-eco.glb','brumas.glb'])arquivos.set('/investigadores/'+n,resolve(raiz,'private/art/investigadores',n))
let baralho
try{
 const cartas=Object.values(JSON.parse(readFileSync(resolve(raiz,'private/game.json'),'utf8')).cards)
 baralho=Object.fromEntries(Object.entries(nomes).map(([monte,lista])=>[monte,lista.map(nome=>{
  const c=cartas.find(c=>c.deck===monte&&c.name===nome)
  if(!c)throw Error('Carta não encontrada · '+nome)
  for(const f of [c.front,c.back])arquivos.set('/cartas/'+f,resolve(raiz,'private/cards',f))
  return {nome:nome.split(' - ')[0],frente:'/cartas/'+c.front,verso:'/cartas/'+c.back}
 })]))
 // A Tempestade de Espíritos é carta própria da Agnes e não está nos baralhos comuns.
 baralho.feiticos.push({nome:'Tempestade de Espíritos',frente:'/art/bem-tempestade-de-espiritos.webp',verso:baralho.feiticos[0].verso})
 // Os bens iniciais do Calvin, da Zoey e da Stella também ficam fora dos baralhos.
 baralho.proprias=[['Punhal Espiritual','bem-punhal-espiritual'],['Até o Fim dos Tempos','bem-ate-o-fim-dos-tempos'],['A Voz do Mensageiro','errata-700800-286f09a623'],['Faca de Chefe de Cozinha','bem-faca-de-chefe-de-cozinha'],['Crucifixo da Zoey','bem-crucifixo-da-zoey'],['Arma Enfeitiçada','bem-arma-enfeiticada'],['Conhecimento Obscuro','bem-conhecimento-obscuro'],['Caminhão de Entrega','bem-caminhao-de-entrega'],['Faça Chuva ou Faça Sol','bem-faca-chuva-ou-faca-sol']].map(([nome,arte])=>({nome,frente:`/art/${arte}.webp`,verso:baralho.itens[0].verso}))
 // Os itens e feitiços de expansão usam a arte da biblioteca. Sem ela, só eles ficam de fora.
 const FEITICOS=new Set([45400,88800,45500,45600,88700,37100,60000,60100])
 const estudo=resolve(raiz,'private/biblioteca')
 if(existsSync(resolve(estudo,'biblioteca.json'))){
  const livro=JSON.parse(readFileSync(resolve(estudo,'biblioteca.json'),'utf8')).cards
  for(const tts of [45000,45100,45200,45300,51400,51500,51600,51700,88500,88600,88400,45400,88800,45500,45600,88700,37100,60000,60100]){
   const c=livro[tts],arte=c?.sides?.Face?.image,f=arte&&/^[a-z0-9_-]+$/i.test(arte)&&resolve(estudo,'faces',arte+'.png')
   if(!f||!existsSync(f))continue
   const monte=baralho[FEITICOS.has(tts)?'feiticos':'itens'];arquivos.set(`/cartas/item-${tts}.png`,f);monte.push({nome:c.name,frente:`/cartas/item-${tts}.png`,verso:monte[0].verso})
  }
 }
}catch(e){console.error('Não foi possível ler as cartas em private/.\n'+e.message);process.exit(1)}
const three=resolve(raiz,'node_modules/three')
const tipos={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.glb':'model/gltf-binary'}
const porta=Number(process.env.PORT||4190)
createServer((req,res)=>{
 let nome;try{nome=decodeURIComponent(req.url.split('?')[0])}catch{return res.writeHead(400).end()}
 if(nome==='/cartas.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'}).end(JSON.stringify(baralho))
 let arquivo=arquivos.get(nome)
 if(!arquivo&&nome.startsWith('/three/')){
  const p=resolve(three,nome.slice(7))
  if(p.startsWith(three+sep)&&extname(p)==='.js')arquivo=p
 }
 if(!arquivo)return res.writeHead(404).end()
 readFile(arquivo,(erro,dados)=>{
  if(erro)return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':tipos[extname(arquivo)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(dados)
 })
}).on('error',e=>{console.error(e.code==='EADDRINUSE'?`A porta ${porta} já está em uso. A cena pode já estar aberta em http://127.0.0.1:${porta}`:e.message);process.exit(1)})
 .listen(porta,'127.0.0.1',()=>console.log(`Cena de efeitos · http://127.0.0.1:${porta}`))
