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
