// Instala somente pares novos do acervo local. Nunca substitui arte existente.
import {copyFileSync,constants,existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {catalog} from '../server/engine.js'

const identities=new Set(Object.values(catalog.people).map(h=>h.identity))
if(process.argv.includes('--revisao-2')){
 const manifest=JSON.parse(readFileSync('private/visual-lab/revisao-2/manifest.json','utf8'))
 const plan=[]
 const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex').toUpperCase()
 for(const id of identities){
  if(id==='agnes-baker'||manifest.excluded_by_author_decision.includes(id))continue
  if(!/^[a-z0-9-]+$/.test(id))throw Error('Identidade inválida')
  const outputs=manifest.models[id].active_outputs
  for(const [kind,suffix] of Object.entries({static:'',animated:'-anim',opt_static:'-eco',opt_animated:'-eco-anim'})){
   const entry=outputs[kind]
   if(!entry&&kind.startsWith('opt_'))continue
   const folder=kind.startsWith('opt_')?'candidates-opt':'candidates'
   const tail=kind.endsWith('animated')?'-anim':''
   const allowed=['','revisao-2/'].map(prefix=>'private/visual-lab/'+prefix+folder+'/'+id+tail+'.glb')
   if(!entry||!allowed.includes(entry.path)||hash(entry.path)!==entry.sha256)throw Error('Fonte inválida · '+id+' '+kind)
   const dest='private/art/'+id+'-r2'+suffix+'.glb'
   if(existsSync(dest)){
    if(hash(dest)!==entry.sha256)throw Error('Conflito · '+dest)
   }else plan.push([entry.path,dest])
  }
 }
 for(const [src,dest] of plan)copyFileSync(src,dest,constants.COPYFILE_EXCL)
 console.log(plan.length+' GLBs da revisão 2 instalados')
 process.exit(0)
}
for(const id of identities){
 if(id==='agnes-baker'||!/^[a-z0-9-]+$/.test(id))continue
 const names=[id+'.glb',id+'-anim.glb']
 const src=['candidates-opt','candidates'].map(d=>'private/visual-lab/'+d+'/')
  .find(dir=>names.every(n=>existsSync(dir+n)))
 if(!src)throw Error('Par ausente para '+id)
 for(const name of names){
  const dest='private/art/'+name
  if(!existsSync(dest))copyFileSync(src+name,dest,constants.COPYFILE_EXCL)
 }
}
