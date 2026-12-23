import {readdirSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {defineConfig} from 'vite'

export default defineConfig(({mode})=>mode==='pages' ? {
  base:'./',
  build:{outDir:'docs',emptyOutDir:false,rollupOptions:{input:{index:'index.html',milan:'milan.html'}}},
  plugins:[{
    name:'github-pages',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'.nojekyll',source:''})
    },
    writeBundle({dir},bundle){
      // Only assets/ belongs to Vite. Preserve the research files alongside the site.
      for(const file of readdirSync(join(dir,'assets'),{withFileTypes:true})){
        if(file.isFile() && !bundle['assets/'+file.name])unlinkSync(join(dir,'assets',file.name))
      }
    }
  }]
} : {
  plugins:[{
    name:'precompress-lan-assets',
    apply:'build',
    enforce:'post',
    // Compress only after Vite replaces dynamic import preload markers.
    generateBundle:{
      order:'post',
      handler(_,bundle){
        for(const file of Object.values(bundle)){
          if(!/\.(js|css)$/.test(file.fileName))continue
          const source=gzipSync(file.type==='chunk'?file.code:file.source)
          this.emitFile({type:'asset',fileName:file.fileName+'.gz',source})
        }
      }
    }
  }],
  build:{rollupOptions:{input:{index:'index.html',milan:'milan.html',forest:'forest.html',towns:'towns.html',buildings:'buildings.html'}}}
})
