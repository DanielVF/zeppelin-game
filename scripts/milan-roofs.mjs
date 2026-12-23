// Roof quality of built blocks, measured on the triangles the game draws.
// Reads {"id":[building,...]} on stdin, writes {"id":{area,flat,off}} with shares of plan area.
import {fileURLToPath} from 'node:url'
import {triangulate} from '../src/milan/fabric.js'

// The builder pitches ordinary roofs at SLOPE .42.
export const pitch=Math.atan(.42)*180/Math.PI
export const kindOf=degrees=>degrees<2?'flat':Math.abs(degrees-pitch)>3?'off':'good'

export function roofQuality(buildings){
  const sum={good:0,flat:0,off:0}
  for(const {roof} of buildings)for(const zone of roof){
    const rise=zone.flatMap(r=>r.filter((_,i)=>i%3===2)),{points,faces}=triangulate(zone,3)
    for(let i=0;i<faces.length;i+=3){
      const [a,b,c]=[0,1,2].map(k=>({x:points[faces[i+k]].x,y:points[faces[i+k]].y,h:rise[faces[i+k]]/10}))
      const u=[b.x-a.x,b.y-a.y,b.h-a.h],v=[c.x-a.x,c.y-a.y,c.h-a.h]
      const up=u[0]*v[1]-u[1]*v[0]
      if(Math.abs(up)<1e-6)continue
      const side=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2])
      sum[kindOf(Math.atan2(side,Math.abs(up))*180/Math.PI)]+=Math.abs(up)/2
    }
  }
  const area=sum.good+sum.flat+sum.off
  return {area,flat:sum.flat/area,off:sum.off/area}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  let text=''
  for await(const d of process.stdin)text+=d
  console.log(JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(text)).map(([k,b])=>[k,roofQuality(b)]))))
}
