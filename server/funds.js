// O dinheiro na carta expira antes das moedas pessoais. Nunca entra numa troca.
export const favors='Cobrando Favores'
export const credit=p=>p.assets?.includes(favors)?p.counters?.[favors]||0:0
export const funds=p=>p.stats.Dinheiro+credit(p)
export function pay(p,n){
 if(!Number.isInteger(n)||n<0||n>funds(p))throw Error('Dinheiro insuficiente.')
 const card=Math.min(n,credit(p))
 if(card)p.counters[favors]-=card
 p.stats.Dinheiro-=n-card
}
