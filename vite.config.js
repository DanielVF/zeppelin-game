import {gzipSync} from 'node:zlib'
import {defineConfig} from 'vite'

export default defineConfig(({mode})=>mode==='pages' ? {
  base:'./',
  build:{outDir:'pages'},
  plugins:[{
    name:'disable-jekyll',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'.nojekyll',source:''})
    }
  }]
} : {
  plugins:[{
    name:'precompress-lan-assets',
    apply:'build',
    enforce:'post',
    generateBundle(_,bundle){
      for(const file of Object.values(bundle)){
        if(!/\.(js|css)$/.test(file.fileName))continue
        const source=gzipSync(file.type==='chunk'?file.code:file.source)
        this.emitFile({type:'asset',fileName:file.fileName+'.gz',source})
      }
    }
  }],
  build:{rollupOptions:{input:{index:'index.html',forest:'forest.html',towns:'towns.html',buildings:'buildings.html'}}}
})
