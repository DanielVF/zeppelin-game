// Screenshots of the Milan survey from one warm browser.
//
//   node scripts/milan-shots.mjs [options] VIEW...
//   node scripts/milan-shots.mjs --list | --status | --stop
//
// VIEW is a preset name (heart, plan-brera, M01) or name=east,north,height,angle,bearing,
// in metres and whole degrees. Height is above the focus. The name= part is optional.
//   --out DIR      where the JPEGs go (default: scenery-previews/shots, ignored by git)
//   --size WxH     default 960x640
//   --range M|full tiles drawn within this distance of the camera. Default: enough for the subject,
//                  so the far skyline is missing in low views. Use full for those.
//   --overlay      draw the atlas over the scenery
//   --hour H  --wind west|east
//
// The first call starts the service. It has its own Vite server and cache, takes
// one batch at a time from any number of agents, reloads after source edits and
// stops after 30 idle minutes.
import http from 'node:http'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,openSync,readdirSync,readFileSync,statSync,unlinkSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'

const root=fileURLToPath(new URL('..',import.meta.url)),self=fileURLToPath(import.meta.url)
// A Unix socket keeps the service private to this user and this checkout.
const base=join(tmpdir(),`milan-shots-${process.getuid()}-${createHash('sha1').update(root).digest('hex').slice(0,8)}`)
const socket=base+'.sock',log=base+'.log'
const idle=30*60e3,fullRange=14500

function call(path,body){
  return new Promise((done,fail)=>{
    const req=http.request({socketPath:socket,path,method:body?'POST':'GET'},res=>{
      let text=''
      res.setEncoding('utf8').on('data',d=>text+=d).on('end',()=>{
        try{done(JSON.parse(text))}catch{fail(Error('The service stopped while answering. See '+log))}
      }).on('error',fail)
    }).on('error',fail)
    req.end(body&&JSON.stringify(body))
  })
}
const absent=e=>['ENOENT','ECONNREFUSED'].includes(e.code)

// The survey page cannot go below 21 m. The preview can.
export function parseView(text,presets,low=21){
  if(Object.hasOwn(presets,text))return {name:text,view:text}
  const [,name,list]=text.match(/^(?:([\w.-]+)=)?([-\d.,]+)$/)??[]
  const v=list?.split(',').map(Number)
  if(!v||v.length!==5||v.some(n=>!Number.isFinite(n)))throw Error(`${text}: not a preset, nor east,north,height,angle,bearing`)
  const [east,north,height,angle,bearing]=v
  if(height<low||height>10900)throw Error(`${text}: height ${height} m is outside ${low}–10900. Give metres, not the logarithm`)
  if(angle<8||angle>90)throw Error(`${text}: angle ${angle} is outside 8–90`)
  if(east< -40000||east>40000||north< -65100||north>34900)throw Error(`${text}: outside the terrain`)
  return {name:name??v.map(Math.round).join('_'),east,north,height,angle:Math.round(angle),heading:(Math.round(bearing)%360+360)%360}
}
// Reach past the subject by the width of the picture, about 1.1 times its distance.
export function autoRange({height,angle,photo}){
  if(photo)return 2500
  return Math.round(Math.min(fullRange,Math.max(900,height/Math.sin(angle*Math.PI/180)*2.2)))
}

function newest(){
  let last=0,count=0
  const visit=path=>{
    const s=statSync(path,{throwIfNoEntry:false})
    if(!s)return
    if(s.isDirectory())for(const f of readdirSync(path))visit(join(path,f))
    else{count++;last=Math.max(last,s.mtimeMs)}
  }
  for(const p of ['src','data','milan.html','vite.config.js'])visit(join(root,p))
  return last+'/'+count
}

async function serve(){
  let server,browser,page,loaded,errors=[],queue=Promise.resolve(),waiting=0,timer,presets
  const start=Date.now()
  const quit=async()=>{
    listener.close()
    await browser?.close().catch(()=>{})
    await server?.close().catch(()=>{})
    process.exit()
  }
  const rest=()=>{clearTimeout(timer);timer=setTimeout(()=>waiting||quit(),idle)}
  async function open(size){
    if(!server){
      const {createServer}=await import('vite')
      // No watcher: a file saved during a batch must not reload the page under it.
      server=await createServer({root,cacheDir:join(root,'node_modules/.vite-shots'),logLevel:'warn',
        server:{host:'127.0.0.1',port:5230,hmr:false,watch:null}})
      await server.listen()
    }
    if(!browser?.isConnected()){
      const {chromium}=await import('playwright')
      // Unpacked system libraries, for machines where they cannot be installed.
      const libs=[process.env.LD_LIBRARY_PATH,join(homedir(),'.cache/zeppelins/chromium-libs')].filter(Boolean).join(':')
      browser=await chromium.launch({args:['--enable-unsafe-swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs}})
      page=undefined
    }
    const stamp=newest()
    if(page&&!page.isClosed()&&loaded===stamp&&!errors.length){
      await resize(size)
      return
    }
    await page?.close().catch(()=>{})
    errors=[]
    loaded=undefined
    server.moduleGraph.invalidateAll()
    // The opening frame only loads modules and terrain, so keep it tiny.
    page=await browser.newPage({viewport:{width:160,height:120}})
    page.setDefaultTimeout(180000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    // Aim at the city from far off so the first frame loads no tiles.
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/milan.html?view=overview&off=scenery,overlay,controls`)
    await page.addStyleTag({content:'aside,#info{display:none!important}'})
    await settled(-1)
    presets=await page.evaluate(()=>survey.presets())
    await resize(size)
    loaded=stamp
  }
  // Wait for the frame that a new size sets off, so it cannot fall into the first capture.
  async function resize(size){
    const now=page.viewportSize()
    if(now.width===size.width&&now.height===size.height)return
    const frame=await page.evaluate(()=>+document.querySelector('canvas').dataset.frame)
    await page.setViewportSize(size)
    await settled(frame)
  }
  // Fail on the first page error, which otherwise looks like a timeout.
  async function settled(frame){
    const end=Date.now()+180000
    for(;;){
      if(errors.length)throw Error('Page failed: '+errors.join('\n'))
      const {scenery,frame:f}=await page.evaluate(()=>({...document.querySelector('canvas').dataset}))
      if(scenery==='ready'&&+f>frame)return
      if(Date.now()>end)throw Error('No finished frame after 3 minutes')
      await new Promise(r=>setTimeout(r,60))
    }
  }
  async function batch({views,out,size,range,off,hour,wind}){
    const began=Date.now(),shots=[]
    await open(size)
    const cameras=views.map(v=>parseView(v,presets)),stamp=loaded
    const names=cameras.map(c=>c.name)
    if(new Set(names).size!==names.length)throw Error('Two views share a name')
    mkdirSync(out,{recursive:true})
    const opened=Date.now()-began
    for(const c of cameras){
      const t=Date.now(),full={...presets[c.view],...c}
      const reach=range==='full'?fullRange:range??autoRange(full)
      // In one step, so that no frame of the previous camera or size can pass for this one.
      const frame=await page.evaluate(v=>{
        survey.show(v)
        return +document.querySelector('canvas').dataset.frame
      },{...c,range:reach,off,hour,wind})
      await settled(frame)
      const drawn=Date.now()-t
      const file=join(out,c.name+'.jpg')
      await page.screenshot({path:file,quality:90,type:'jpeg'})
      if(errors.length)throw Error('Page failed: '+errors.join('\n'))
      const p=await page.evaluate(()=>JSON.parse(document.querySelector('canvas').dataset.profile))
      shots.push({name:c.name,file,drawSeconds:drawn/1e3,frameMs:p.ms,frames:await page.evaluate(()=>+document.querySelector('canvas').dataset.frame)-frame,seconds:(Date.now()-t)/1e3,range:reach,tiles:p.tiles.tiles,calls:p.calls,triangles:p.triangles})
    }
    return {shots,openSeconds:opened/1e3,stale:newest()!==stamp}
  }
  const listener=http.createServer(async(req,res)=>{
    const send=v=>res.end(JSON.stringify(v))
    if(req.url==='/status')return send({pid:process.pid,minutes:Math.round((Date.now()-start)/6e4),waiting,loaded:!!loaded})
    if(req.url==='/stop'){send({stopped:true});return quit()}
    let text=''
    for await(const d of req)text+=d
    const asked=Date.now()
    waiting++
    const job=queue.then(async()=>{
      const queued=(Date.now()-asked)/1e3
      try{
        if(req.url==='/list'){
          await open({width:960,height:640})
          return {presets}
        }
        return {queued,...await batch(JSON.parse(text))}
      }catch(e){
        const missing=e.message.match(/loading shared libraries: (\S+):/)?.[1]
        return {error:missing?`Chromium needs ${missing}. Run npx playwright install-deps chromium, or unpack the libraries into ~/.cache/zeppelins/chromium-libs`:e.message}
      }finally{waiting--;rest()}
    })
    queue=job
    send(await job)
  })
  listener.on('error',async e=>{
    if(e.code!=='EADDRINUSE')throw e
    // Another service is up, or one died and left its socket.
    try{await call('/status');process.exit()}catch(e){if(!absent(e))throw e}
    unlinkSync(socket)
    listener.listen(socket)
  })
  listener.listen(socket)
  process.on('SIGTERM',quit).on('SIGINT',quit)
  rest()
}

async function ask(path,body){
  try{return await call(path,body)}catch(e){if(!absent(e))throw e}
  const file=openSync(log,'w')
  spawn(process.execPath,[self,'serve'],{cwd:root,detached:true,stdio:['ignore',file,file]}).unref()
  for(let i=0;i<100;i++){
    await new Promise(r=>setTimeout(r,100))
    try{return await call(path,body)}catch(e){if(!absent(e))throw e}
  }
  throw Error('The service did not start:\n'+readFileSync(log,'utf8'))
}

async function main(){
  const {values:o,positionals:views}=parseArgs({allowPositionals:true,options:{out:{type:'string'},size:{type:'string',default:'960x640'},
    range:{type:'string'},overlay:{type:'boolean'},hour:{type:'string'},wind:{type:'string'},
    list:{type:'boolean'},status:{type:'boolean'},stop:{type:'boolean'},help:{type:'boolean'}},
    // A view may begin with a minus sign.
    args:process.argv.slice(2).map(a=>/^-\d/.test(a)?'='+a:a)})
  if(o.status||o.stop){
    console.log(await call(o.stop?'/stop':'/status').catch(e=>{if(absent(e))return 'Not running';throw e}))
    return
  }
  if(o.list){
    const r=await ask('/list')
    if(r.error)throw Error(r.error)
    for(const [k,p] of Object.entries(r.presets))console.log(k.padEnd(24),p.name)
    return
  }
  if(o.help||!views.length)return console.log(readFileSync(self,'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm,''))
  const size=o.size.match(/^(\d+)x(\d+)$/)?.slice(1).map(Number)
  if(!size)throw Error('--size takes WxH')
  const range=o.range===undefined||o.range==='full'?o.range:Number(o.range)
  if(typeof range==='number'&&!(range>0&&range<=fullRange))throw Error(`--range takes 1–${fullRange} m or full`)
  if(o.hour!==undefined&&!(+o.hour>=0&&+o.hour<24))throw Error('--hour takes 0–23')
  if(o.wind&&!['west','east'].includes(o.wind))throw Error('--wind takes west or east')
  const r=await ask('/shots',{views:views.map(v=>v.replace(/^=/,'')),out:resolve(o.out??join(root,'scenery-previews/shots')),size:{width:size[0],height:size[1]},
    range,hour:o.hour,wind:o.wind,off:o.overlay?['controls']:['overlay','controls']})
  if(r.error)throw Error(r.error)
  for(const s of r.shots)console.log(`${s.file}  ${s.seconds.toFixed(1)} s (${s.frames} frames, last ${(s.frameMs/1e3).toFixed(1)} s, ${s.drawSeconds.toFixed(1)} s before saving) · ${s.tiles} tiles within ${s.range} m · ${s.calls} calls · ${(s.triangles/1e6).toFixed(2)} M triangles`)
  console.log(`Waited ${r.queued.toFixed(1)} s in the queue, ${r.openSeconds.toFixed(1)} s to open or reload.`)
  if(r.stale)console.log('! Source files changed during this batch. Some views may be out of date.')
}

if(process.argv[1]===self){
  if(process.argv[2]==='serve')await serve()
  else await main().catch(e=>{console.error(e.message);process.exit(1)})
}
