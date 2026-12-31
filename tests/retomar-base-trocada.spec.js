// O navegador guarda a versão da base ao entrar. Depois de uma troca de base aceita, ele ainda precisa voltar à mesa.
import {test,expect} from 'playwright/test'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
for(const versao of ['ahb3-lib-d6ab747624fc','ahb3-lib-000000000000'])test('Sessão guardada com a base '+versao+' volta à partida',async({page:p})=>{
 const db=store(database);let e
 try{const a=db.enter({a:'create',name:'Aurora'}),g=apply(apply(a.room.game,0,{a:'hero',hero:'agnes-baker',choice:0}),0,{a:'start'});db.save(a.room,g);e={code:g.code,token:a.token,seat:0,name:'Aurora',contractVersion:'0.1.0',contentVersion:versao}}finally{db.close()}
 await p.addInitScript(e=>{localStorage.player=e.name;if(!localStorage.rooms)localStorage.rooms=JSON.stringify({[e.code]:e})},e)
 await p.goto('/?e2e#'+e.code)
 await expect(p.locator('#world canvas')).toBeVisible()
 await p.reload();await expect(p.locator('#world canvas')).toBeVisible()
})
