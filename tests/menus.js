// Ferramentas e Vista ficam em gavetas fechadas, e os botões − e + só aparecem com "Ajustar números".
// Deixa o alvo à mão, do jeito que a pessoa faria, antes do clique do teste.
export async function reveal(target){
 await target.waitFor({state:'attached'})
 const page=target.page(),where=()=>target.evaluate(el=>el.closest('.drawer[hidden]')?.id.replace('menu-','')||(el.dataset.cmd==='stat'&&!document.querySelector('.game.adjusting')?'stat':''))
 const toggle=id=>page.locator('[data-cmd="menu"][data-v="'+id+'"]').click()
 const id=await where()
 if(id==='stat'){await toggle('tools');await page.locator('#menu-tools [data-cmd="adjust"]').click()}
 else if(id)await toggle(id)
 return target
}
export const press=async target=>(await reveal(target)).click()

// A janela do encontro já abre com as escolhas. Só o efeito direto tem o botão que começa.
export async function begin(page){
 const modal=page.locator('#modal')
 await modal.locator('.encounterActions button,[data-cmd=story]').first().waitFor()
 const start=modal.locator('[data-cmd=story]')
 if(await start.count())await start.first().click()
}
// O fim do encontro mostra o que mudou e espera um toque.
export async function finish(page){
 const modal=page.locator('#modal')
 await modal.locator('.encounterChanges,.encounterWindow>p').first().waitFor()
 await modal.locator('.encounterActions [data-cmd=close]').click()
}
