import {buildingCatalog} from './catalog.js'

const entries=buildingCatalog()
postMessage(entries,entries.flatMap(e=>[e.positions.buffer,e.colors.buffer,e.finish?.buffer].filter(Boolean)))
self.close()
