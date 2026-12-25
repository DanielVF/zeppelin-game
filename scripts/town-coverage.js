import {pathToFileURL} from 'node:url'
import lakes from '../src/lakes.js'
import settlements from '../src/settlements.js'
import {planSources,plans,twoObjectTowns} from '../src/towns/plans.js'

// Use the original shoreline so that refining a quay cannot change the scope.
export function shoreDistance(x,y,rings=lakes[4]){
  let distance=Infinity
  for(const ring of rings)for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],dx=ring[i][0]-a,dy=ring[i][1]-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
    distance=Math.min(distance,Math.hypot(x-a-t*dx,y-b-t*dy))
  }
  return distance
}

export const towns=settlements.map(([name,x,y])=>({
  name,distance:shoreDistance(x,y),source:planSources.get(name)
})).filter(t=>t.distance<=10000).sort((a,b)=>a.name.localeCompare(b.name,'it'))

// Use the exact names passed to finish(). The catalogue test reconciles the
// list against rendered landmarks, including bridges and other structures.
export const landmarksByTown={
  Albate:['Sant’Antonino Martire'],
  Barzanò:['Canonica di San Salvatore'],
  Camerlata:['Casa al bivio','Opificio di Camerlata'],
  "Casasco d'Intelvi":['San Maurizio'],
  Dizzasco:['Santi Pietro e Paolo'],
  "Lanzo d'Intelvi":['San Siro'],
  Pigra:['Santa Margherita'],
  'San Fedele Intelvi':['Sant’Antonio Abate'],
  Schignano:['Santa Maria Assunta'],
  Erba:['Porta di Villincino'],
  Giussano:['Villa Sartirana'],
  Grandate:['San Bartolomeo Vecchio'],
  Incino:['Sant’Eufemia di Incino'],
  Inverigo:['La Rotonda'],
  Pusiano:['Palazzo Beauharnais'],
  Seveso:['Stazione di Seveso'],
  Argegno:['Ponte sul Telo'],
  Bellagio:['Hotel Grande Bretagne'],
  Blevio:['Campanile di Blevio'],
  Brienno:['Filanda di Brienno'],
  'Carate Urio':['Ponte di Carate'],
  Cernobbio:['Villa d’Este'],
  Colonno:['San Michele Arcangelo','Campanile antico'],
  Como:['Broletto','Duomo di Como','Hotel Barchetta','Hotel Metropole Suisse','Palace Hotel',
    'Porta Torre','San Fedele','Teatro Sociale','Torre civica','Villa Olmo'],
  Gravedona:['Santa Maria del Tiglio'],
  Griante:['Church of the Ascension'],
  Laglio:['Piramide di Joseph Frank'],
  Lecco:['Basilica di San Nicolò'],
  Lenno:['Battistero di San Giovanni'],
  'Mandello del Lario':['San Lorenzo'],
  Menaggio:['Grand Hotel Menaggio','Santo Stefano'],
  Nesso:['Ponte della Civera','Orrido di Nesso'],
  Ossuccio:['Campanile di Santa Maria Maddalena'],
  'Pognana Lario':['Terrazze della Trinità'],
  Tremezzo:['Grand Hotel Tremezzo'],
  Varenna:['San Giorgio','Riva Grande arcades'],
  'Villa Reale di Monza':['Cappella Reale','Cavallerizza','Scuderie Reali','Teatro di Corte','Serrone'],
  ...Object.fromEntries(twoObjectTowns.map(name=>[name,plans.get(name).objects]))
}
const studies={
  Colonno:'colonno.md',
  Gravedona:'north.md#santa-maria-del-tiglio-gravedona',
  Lecco:'lecco.md#landmark-comparisons',
  'Mandello del Lario':'lecco.md#landmark-comparisons',
  Menaggio:'lario.md#menaggio',
  Varenna:'varenna.md'
}

export function checklist(){
  const lines=['# Lake Como town coverage','',
    'Includes mapped settlement centres within 10 km of any arm of Lake Como. Distances are measured to the nearest shoreline segment in the original map and rounded to metres after filtering.','',
    'Layout complete means the town has its own plan with shared building models. Custom landmarks add individually modelled buildings or structures. Photo studies link to comparisons of historic and modern views for the listed landmarks. Pending towns use the generic village.','',
    'Regenerate with `node scripts/town-coverage.js > data/town-coverage.md`.']
  const stages=['Pending','Layout complete','Custom landmarks','Custom landmarks with photo studies']
  const stage=({name,source})=>!source?0:!landmarksByTown[name]?1:studies[name]?3:2
  for(let i=3;i>=0;i--){
    const group=towns.filter(t=>stage(t)===i)
    lines.push('',`## ${stages[i]} (${group.length})`,'')
    if(!group.length)lines.push('None.')
    for(const {name,distance,source} of group){
      const link=source?`[${name}](../src/towns/${source}.js)`:name
      const models=landmarksByTown[name]
      const details=models?` · [${models.join(', ')}](../src/towns/${source}-details.js)`:''
      const photos=studies[name]?` · [Photo study](${studies[name]})`:''
      lines.push(`- ${link} (${Math.round(distance)} m)${details}${photos}`)
    }
  }
  lines.push('',`## Two object towns (${twoObjectTowns.length})`,'',
    'Towns on the plain around Milan, outside the 10 km limit above. In each, the church and one other building are modelled from photographs. Shared houses are packed around them. The notes give the photographs, dates and guesses.','')
  for(const name of [...twoObjectTowns].sort((a,b)=>a.localeCompare(b,'it'))){
    const source=planSources.get(name)
    lines.push(`- [${name}](../src/towns/${source}.js) · [${plans.get(name).objects.join(', ')}](../src/towns/${source}-details.js) · [Notes](${source}.md)`)
  }
  return lines.join('\n')+'\n'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.stdout.write(checklist())
