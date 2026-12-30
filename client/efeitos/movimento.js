// Relógio dos efeitos. Tudo anima pelo mesmo tempo, então velocidade, pausa de impacto e testes
// quadro a quadro valem para cartas, partículas e lente de uma vez.
export const curva={
 linear:t=>t,
 entra:t=>t*t*t,
 sai:t=>1-(1-t)**3,
 sai5:t=>1-(1-t)**5,
 suave:t=>t*t*(3-2*t),
 entraSai:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,
 passa:t=>1+2.2*(t-1)**3+1.2*(t-1)**2,
 pulso:t=>Math.sin(Math.PI*t)
}
export const mistura=(a,b,t)=>a+(b-a)*t
export const limita=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const sorteia=(a=1,b)=>b===undefined?(Math.random()*2-1)*a:a+Math.random()*(b-a)

export function criarMovimento(){
 const tarefas=new Set()
 const mov={
  tempo:0,velocidade:1,freio:0,tremor:0,semTremor:false,
  // fn recebe o progresso já com a curva e, em segundo lugar, o progresso linear.
  anima(ms,fn,ease=curva.linear){
   return new Promise(fim=>tarefas.add({t:0,d:Math.max(.001,ms/1000),fn,ease,fim}))
  },
  espera:ms=>mov.anima(ms,()=>{}),
  // Pausa curta no instante do impacto, o que dá peso ao golpe.
  congela(ms){if(!mov.semTremor)mov.freio=Math.max(mov.freio,ms/1000)},
  get parado(){return !tarefas.size&&!mov.tremor},
  sacode(forca){if(!mov.semTremor)mov.tremor=Math.min(1,mov.tremor+forca)},
  passo(real){
   let dt=real*mov.velocidade
   if(mov.freio>0){mov.freio-=real;dt*=.05}
   mov.tempo+=dt
   mov.tremor=Math.max(0,mov.tremor-dt*1.7)
   for(const x of [...tarefas]){
    x.t+=dt
    const k=Math.min(1,x.t/x.d)
    x.fn(x.ease(k),k)
    if(k===1){tarefas.delete(x);x.fim()}
   }
   return dt
  }
 }
 return mov
}
