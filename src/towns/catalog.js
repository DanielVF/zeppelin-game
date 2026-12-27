import {buildSettlements} from '../models.js'
import {planSources} from './plans.js'

export function buildingCatalog(){
  const entries=[]
  buildSettlements(null,(site,plan)=>{
    const file=planSources.get(site.name)
    const counts={}
    return (b,start,type,title,base,custom=false)=>{
      if(title==='Cipressi di Cadenabbia')return // standalone trees
      const number=counts[type]=(counts[type]??0)+1
      const name=title??(type==='Pier'?'Landing pier':'House')+' '+String(number).padStart(3,'0')
      const source=!plan||title==='Receiving pier'?'src/models.js':
        'src/towns/'+file+(custom?'-details':'')+'.js'
      const positions=new Float32Array(b.p.slice(start))
      const colors=new Float32Array(b.c.slice(start))
      const finish=b.finishAttribute?.(start,base).array
      // Hide the buried part of foundations and work in local coordinates.
      for(let i=1;i<positions.length;i+=3)positions[i]=Math.max(0,positions[i]-base)
      const church=type==='Landmark'&&(!custom||/^(Duomo|Church|San |Battistero)/.test(title))
      entries.push({town:site.name,name,type,positions,colors,finish,source,keywords:church?'church':'',
        angle:plan||type==='Pier'?-.62:site.side>0?-2.5:2.5})
    }
  })
  const order=['Landmark','Church','House','Pier']
  const collator=new Intl.Collator('it',{numeric:true})
  return entries.sort((a,b)=>order.indexOf(a.type)-order.indexOf(b.type)||
    collator.compare(a.town,b.town)||collator.compare(a.name,b.name))
}
