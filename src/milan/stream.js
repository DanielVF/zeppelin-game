// Which tiles exist around the viewer. Pure bookkeeping: fetch returns a
// promise of tile data. build returns {group,near,stats,dispose}, or an
// iterator that yields between short steps and finally returns it.
export const cellSize=500
// Files are named district_i_j.json. Several districts can share a cell.
export const tileIndex=urls=>Object.entries(urls).map(([path,url])=>{
  const [,key,i,j]=path.match(/([^/]*_(-?\d+)_(-?\d+))\.json$/)
  return {key,at:[+i,+j],url}
})
export const loadRange=14500,dropRange=16500

export function tileDistance([i,j],size,x,n){
  const dx=Math.max(i*size-x,0,x-(i+1)*size),dn=Math.max(j*size-n,0,n-(j+1)*size)
  return Math.hypot(dx,dn)
}

export function createStream({tiles,size=cellSize,fetch,build,ready=()=>{},changed=()=>{},parallel=()=>6,range=()=>loadRange}){
  const slots=tiles.map(t=>({...t,state:'idle',distance:Infinity}))
  let loading=0
  function drop(slot){
    slot.tile?.dispose()
    slot.tile=slot.data=slot.job=undefined
    slot.state='idle'
  }
  function request(slot){
    loading++
    slot.state='loading'
    fetch(slot).then(data=>{
      loading--
      // The viewer may have left while the file was on its way.
      if(slot.unwanted)slot.state='idle'
      else{
        slot.data=data
        slot.state='loaded'
      }
      changed()
    }).catch(error=>{
      loading--
      slot.state='failed'
      slot.retry=(slot.retry??0)+1
      console.error(`Milan tile ${slot.key} failed`,error)
      changed()
    })
  }
  return {
    slots,
    get loading(){return loading},
    // Tiles in range that are not standing yet. Failed files are not waited for.
    get pending(){return slots.filter(s=>s.distance<range()&&(s.state==='idle'||['loading','loaded','building'].includes(s.state))).length},
    get waiting(){return slots.filter(s=>s.state==='loaded'||s.state==='building').length},
    // At most limit tiles finish in one update, and work stops after budget ms.
    update(x,n,limit=1,budget=Infinity){
      const begin=performance.now()
      for(const slot of slots){
        slot.distance=tileDistance(slot.at,size,x,n)
        slot.unwanted=slot.distance>range()+dropRange-loadRange
        if(slot.unwanted&&['built','loaded','building'].includes(slot.state))drop(slot)
        // Leaving and returning gives a failed file a few more chances.
        if(slot.unwanted&&slot.state==='failed'&&slot.retry<4)slot.state='idle'
      }
      const near=slots.filter(s=>s.distance<range()).sort((a,b)=>a.distance-b.distance)
      for(const slot of near){
        if(loading>=parallel())break
        if(slot.state==='idle')request(slot)
      }
      // Finish a started tile before opening a nearer one.
      const queue=near.filter(s=>s.state==='building').concat(near.filter(s=>s.state==='loaded'))
      for(const slot of queue){
        if(limit<=0)break
        if(slot.state==='loaded'){
          slot.job=build(slot.at,slot.data)
          slot.data=undefined
          slot.state='building'
        }
        let step={done:true,value:slot.job}
        if(typeof slot.job.next==='function')do{
          if(performance.now()-begin>budget)return
          step=slot.job.next()
        }while(!step.done)
        limit--
        slot.job=undefined
        slot.tile=step.value
        slot.state='built'
        ready(slot)
      }
    },
    clear(){slots.forEach(drop)}
  }
}
