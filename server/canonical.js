import {createHash} from 'node:crypto'

// Serialização JSON canônica: ordena chaves de objetos recursivamente,
// preserva a ordem exata das listas, listas vazias [], 0, false e null.
export function canonicalJSON(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value)
 if(Array.isArray(value))return '['+value.map(v=>v===undefined?'null':canonicalJSON(v)).join(',')+']'
 const keys=Object.keys(value).sort()
 const parts=[]
 for(const k of keys){
  if(value[k]===undefined)continue
  parts.push(JSON.stringify(k)+':'+canonicalJSON(value[k]))
 }
 return '{'+parts.join(',')+'}'
}

export function canonicalDigest(value){
 return createHash('sha256').update(canonicalJSON(value)).digest('hex')
}
