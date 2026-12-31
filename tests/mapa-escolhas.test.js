import test from 'node:test'
import assert from 'node:assert/strict'
import {spatialOptions} from '../client/map-choice.js'

const map={spots:{Armazém:[0,1],Cemitério:[3,4]}}
test('destinos compostos mantêm o investigador ou o custo e as alternativas da mesma posição',()=>{
 const options=[['0|Armazém','Ana'],['1|Armazém','Bia'],['Força|Cemitério','Gastar Força'],['skip','Passar']]
 const {groups,other}=spatialOptions(options,map)
 assert.deepEqual(groups.get('Armazém'),options.slice(0,2))
 assert.deepEqual(groups.get('Cemitério'),[options[2]])
 assert.deepEqual(other,[options[3]])
})
test('fichas coincidentes preservam os identificadores e só chaves espaciais abrem o mapa',()=>{
 const choices=[['tok:a','Remover'],['b','Descartar'],['Armazém','Mover']]
 const tokens=[{id:'a',spot:'Armazém'},{id:'b',spot:'Armazém'}]
 assert.deepEqual(spatialOptions(choices,map,tokens).groups.get('Armazém'),choices)
 assert.equal(spatialOptions([['doom','Armazém'],['card','Cemitério'],['skip','Passar']],map),null)
})
