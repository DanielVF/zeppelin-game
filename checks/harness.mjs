import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import {createServer} from 'vite'

export async function withVite(fn,{args=['--enable-unsafe-swiftshader'],pageOptions,logErrors=false}={}){
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
  await server.listen()
  let browser
  try{
    browser=await chromium.launch({args})
    const page=await browser.newPage(pageOptions)
    const errors=[]
    page.on('pageerror',e=>{if(logErrors)console.error(e.message);errors.push(e.message)})
    page.on('console',m=>{if(m.type()==='error'){if(logErrors)console.error(m.text());errors.push(m.text())}})
    return await fn({page,browser,server,url:server.resolvedUrls.local[0],errors})
  }finally{
    await browser?.close()
    await server.close()
  }
}

export async function withApp(fn,{python=true,args=['--disable-gpu','--disable-dev-shm-usage'],stdio}={}){
  const usePython=python&&Boolean(process.env.PYTHON)
  const server=spawn(usePython?process.env.PYTHON:process.execPath,[usePython?'server.py':'server.mjs'],{
    env:{...process.env,PORT:'0'},...(stdio?{stdio}:{})
  })
  let browser
  try{
    const url=await new Promise(resolve=>server.stdout.on('data',line=>{
      const match=/http:\/\/localhost:\d+/.exec(line)
      if(match)resolve(match[0])
    }))
    browser=await chromium.launch({executablePath:process.env.CHROMIUM,args})
    return await fn({browser,url,server})
  }finally{
    await browser?.close()
    server.kill()
  }
}
