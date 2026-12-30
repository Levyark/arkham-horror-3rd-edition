import {press} from './menus.js'
import {expect,test} from 'playwright/test'
import {statSync,writeFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {setTimeout as sleep} from 'node:timers/promises'

const enabled=process.env.ARKHAM_FIGURE_BENCH==='1'
const duration=Number(process.env.ARKHAM_FIGURE_BENCH_SECONDS||180)*1000
const measureTimings=process.env.ARKHAM_FIGURE_BENCH_TIMINGS==='1'
const compareSchedulers=process.env.ARKHAM_FIGURE_BENCH_SCHEDULERS==='1'
const measureScheduling=compareSchedulers||process.env.ARKHAM_FIGURE_BENCH_SCHEDULING==='1'
const alternateShadows=measureTimings||measureScheduling
const compareShadows=alternateShadows||process.env.ARKHAM_FIGURE_BENCH_SHADOWS==='1'
const constrained=compareShadows||process.env.ARKHAM_FIGURE_BENCH_CONSTRAINED==='1'
const software=constrained&&process.env.ARKHAM_FIGURE_BENCH_SOFTWARE==='1'
const profile=constrained?{latencyMs:60,downloadMbps:25,uploadMbps:5,cpuSlowdown:software?2:4,
 renderer:software?'SwiftShader':'hardware'}:null
const rollsPerSeat=constrained?1:3
if(software)test.use({launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}})
const heroes=['daniela-reyes','winifred-habbamock','peter-chamine','patrice-hathaway','zoey-samaras','agatha-crane']
const command=(page,cmd,value)=>page.locator('[data-cmd="'+cmd+'"]'+(value?'[data-v="'+value+'"]':'')).first()
const click=(page,cmd,value)=>press(command(page,cmd,value))
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(values.length*p)-1)]

async function startFrameTimings(page){
 await page.evaluate(({gpuTiming,scheduling})=>{
  const gl=document.querySelector('#world canvas').getContext('webgl2')
  const ext=gpuTiming?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null
  if(gpuTiming&&!ext)throw Error('EXT_disjoint_timer_query_webgl2 indisponível')
  const frames=[],cpuMs=[],gpuMs=[],schedulingSamples=[]
  let pending=null,issued=0,discarded=0
  function collect(){
   if(!pending||!gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE))return
   const ns=gl.getQueryParameter(pending,gl.QUERY_RESULT)
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)||!Number.isFinite(ns)||ns<=0)discarded++
   else gpuMs.push(ns/1e6)
   gl.deleteQuery(pending);pending=null
  }
  window.__arkhamTest.setRenderProbe((renderer,scene,camera,timing)=>{
   collect()
   const sample=ext&&!pending&&frames.length%12===0
   if(sample){
    pending=gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT,pending)
    issued++
   }
   const start=performance.now()
   renderer.render(scene,camera)
   const elapsed=performance.now()-start
   if(sample)gl.endQuery(ext.TIME_ELAPSED_EXT)
   frames.push(timing?.frameStartedAt??start);cpuMs.push(elapsed)
   if(timing){
    const {frameStartedAt,requestedAt,animation}=timing
    schedulingSamples.push({
     rafWaitMs:requestedAt===null?null:frameStartedAt-requestedAt,
     animationToFrameMs:animation?frameStartedAt-animation.finishedAt:null,
     animationMs:animation?animation.finishedAt-animation.startedAt:null,
     timerWaitMs:animation?.timerWaitMs??null,updates:animation?.updates??0,
    })
   }
  },scheduling)
  window.figureBench.finish=async()=>{
   window.__arkhamTest.setRenderProbe(null)
   for(let i=0;pending&&i<30;i++){
    collect()
    if(pending)await new Promise(requestAnimationFrame)
   }
   if(pending){gl.deleteQuery(pending);pending=null;discarded++}
   return {frames,timings:{cpuMs,gpuMs,issued,discarded,schedulingSamples}}
  }
 },{gpuTiming:measureTimings,scheduling:measureScheduling})
}

const schedulerPhases=[
 {shadows:true,scheduler:'timer'},{shadows:false,scheduler:'timer'},
 {shadows:true,scheduler:'raf30'},{shadows:false,scheduler:'raf30'},
]
const cases=compareSchedulers?
 [{mode:'on',shadows:true,phases:schedulerPhases,label:'temporizador depois RAF30'},
  {mode:'on',shadows:false,phases:[...schedulerPhases].reverse(),label:'RAF30 depois temporizador'}]:
 alternateShadows?
 [{mode:'on',shadows:true,phases:[true,false],label:'ligadas depois desligadas'},
  {mode:'on',shadows:false,phases:[false,true],label:'desligadas depois ligadas'}]:
 compareShadows?
 [{mode:'on',shadows:true,label:'sombras ligadas'},{mode:'on',shadows:false,label:'sombras desligadas'}]:
 [{mode:'on',label:'on'},{mode:'eco',label:'eco'}]
for(const {mode,shadows,label,phases=[shadows]} of cases)test('Desempenho das seis miniaturas · '+label,async({browser,baseURL},info)=>{
 test.skip(!enabled,'Benchmark sob demanda')
 test.setTimeout(duration+(constrained?420000:150000))
 const contexts=[],pages=[],errors=[]
 const files=heroes.map(id=>id+'-r2'+(mode==='eco'?'-eco':'')+'-anim.glb')
 const assetBytes=files.reduce((bytes,name)=>bytes+statSync('private/art/'+name).size,0)
 try{
  for(let i=0;i<heroes.length;i++){
   const context=await browser.newContext({baseURL,viewport:{width:1180,height:760},reducedMotion:'no-preference'})
   contexts.push(context)
   await context.addInitScript(mode=>{
    localStorage.figures=mode
    localStorage.quality='high'
    localStorage.motion='on'
    const frames=[]
    let last
    const original=WebGL2RenderingContext.prototype.clear
    WebGL2RenderingContext.prototype.clear=function(mask){
     if(window.figureBench.active&&this.canvas.parentElement?.id==='world'){
      const frame=document.timeline.currentTime
      if(frame!==last){last=frame;frames.push(performance.now())}
     }
     return original.call(this,mask)
    }
    window.figureBench={frames,active:false}
   },mode)
   const page=await context.newPage()
   if(profile){
    const cdp=await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    await cdp.send('Network.emulateNetworkConditionsByRule',{matchedNetworkConditions:[{
     urlPattern:'',latency:profile.latencyMs,downloadThroughput:profile.downloadMbps*125000,
     uploadThroughput:profile.uploadMbps*125000,
    }]})
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpuSlowdown})
   }
   page.on('pageerror',err=>errors.push(err.message))
   page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
   pages.push(page)
  }
  let code
  for(const [i,page] of pages.entries()){
   const shadowQuery=shadows===undefined?'':shadows?'&shadows=on':'&shadows=off'
   await page.goto('/?e2e'+shadowQuery)
   await click(page,'open',i?'join':'create')
   await page.fill('#name','Banco '+(i+1))
   if(i)await page.fill('#code',code)
   await page.locator('#connect button').click()
   await expect(page.locator('.lobby')).toBeVisible()
   if(!i)code=new URL(page.url()).hash.slice(1)
   await click(page,'choose',heroes[i])
   await expect(command(page,'choose',heroes[i])).toHaveClass(/active/)
  }
  const started=performance.now()
  await click(pages[0],'start')
  const load=await Promise.all(pages.map(async(page,i)=>{
   await page.waitForFunction(ids=>ids.every((id,j)=>window.__arkhamTest?.figure('p'+j)?.hero===id),heroes,{timeout:120000})
   const readyMs=performance.now()-started
   await expect(page.locator('#top .avatar .live')).toHaveCount(6,{timeout:profile?45000:14000})
   const requests=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.glb')).map(e=>({
    name:new URL(e.name).pathname.split('/').at(-1),bytes:e.transferSize,durationMs:e.duration,
   })))
   expect(requests.map(x=>x.name).sort()).toEqual([...files].sort())
   return {seat:i+1,readyMs,requests}
  }))
  if(profile)console.log(label+' · seis mesas carregadas em '+(Math.max(...load.map(x=>x.readyMs))/1000).toFixed(1)+' s')
  await Promise.all(pages.map(page=>click(page,'inspect')))
  const renderer=await pages[0].evaluate(()=>{
   const gl=document.querySelector('#world canvas').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  })
  if(software)expect(renderer).toContain('SwiftShader')
  else if(profile)expect(renderer).not.toContain('SwiftShader')
  const phaseMs=duration/phases.length
  for(const [phase,condition] of phases.entries()){
   const {shadows,scheduler}=typeof condition==='object'?condition:{shadows:condition,scheduler:'timer'}
   if(alternateShadows){
    await Promise.all(pages.map(page=>page.evaluate(({shadows,scheduler})=>{
     window.__arkhamTest.setShadows(shadows)
     window.__arkhamTest.setAnimationScheduler(scheduler)
    },{shadows,scheduler})))
    await sleep(5000)
   }
   const renderConfig=await Promise.all(pages.map(page=>page.evaluate(()=>window.__arkhamTest.renderStats())))
   if(shadows!==undefined)for(const config of renderConfig){
    expect(config).toMatchObject({shadows,pixelRatio:1,scheduler})
   }
   if(alternateShadows)await Promise.all(pages.map(startFrameTimings))
   else await Promise.all(pages.map(page=>page.evaluate(()=>{window.figureBench.active=true})))
   const sustained=performance.now(),cycles=[]
   for(let i=0;i<6;i++){
    const begin=performance.now()
    const page=pages[i]
    for(let j=0;j<rollsPerSeat;j++){
     await click(page,'open','dice')
     await page.selectOption('#skill','Livre')
     await page.fill('#mod','5')
     await click(page,'roll')
     await expect(command(page,'endRoll')).toBeVisible()
     await click(page,'endRoll')
     await expect(command(page,'endRoll')).toBeHidden()
     await click(page,'close')
     await sleep(Math.max(0,sustained+phaseMs*(i*rollsPerSeat+j+1)/(6*rollsPerSeat)-performance.now()))
    }
    cycles.push(performance.now()-begin)
   }
   const graphics=await Promise.all(pages.map(async(page,i)=>{
    await expect(page.locator('#top .avatar .live')).toHaveCount(6,{timeout:profile?45000:14000})
    const {frames,timings,renderStats}=await page.evaluate(async()=>{
     window.figureBench.active=false
     const measurement=window.figureBench.finish?await window.figureBench.finish():{frames:window.figureBench.frames}
     delete window.figureBench.finish
     return {...measurement,renderStats:window.__arkhamTest.renderStats()}
    })
    const intervals=frames.slice(1).map((stamp,j)=>stamp-frames[j])
    expect(intervals.length).toBeGreaterThan(60)
    if(measureTimings)expect(timings.gpuMs.length).toBeGreaterThan(10)
    if(measureScheduling){
     const samples=timings.schedulingSamples
     expect(samples.filter(x=>x.animationToFrameMs!==null).length).toBeGreaterThan(samples.length*.8)
     const timerSamples=samples.filter(x=>x.timerWaitMs!==null).length
     if(scheduler==='timer')expect(timerSamples).toBeGreaterThan(60)
     else expect(timerSamples).toBe(0)
     expect(samples.every(x=>x.animationToFrameMs===null||x.animationToFrameMs>=0)).toBe(true)
    }
    return {seat:i+1,frames:frames.length,spanMs:frames.at(-1)-frames[0],medianMs:percentile(intervals,.5),
     p95Ms:percentile(intervals,.95),over50:intervals.filter(ms=>ms>50).length,intervals,renderStats,timings}
   }))
   const report={mode,shadows,scheduler,phase:phase+1,sequence:label,profile,heroIds:heroes,assetBytes,viewport:'1180×760',renderer,renderConfig,sustainedMs:performance.now()-sustained,
    load,graphics,cycles,payloadRolls:heroes.length*rollsPerSeat,pageErrors:errors}
   writeFileSync(info.outputPath(alternateShadows?'fase-'+(phase+1)+'.json':'medicoes.json'),JSON.stringify(report,null,2))
   if(alternateShadows)console.log(label+' · fase '+(phase+1)+' concluída em '+(report.sustainedMs/1000).toFixed(1)+' s')
   expect(errors).toEqual([])
  }
 }finally{await Promise.all(contexts.map(context=>context.close()))}
})
