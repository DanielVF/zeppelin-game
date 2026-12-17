// Run with node docs/fog_cloulds_wind/sample.mjs. Uses the game's 50 m terrain and solar model.
// Heights in metres above the game's Lake Como datum. All times are Europe/Rome.
import {writeFileSync} from 'node:fs'
import {terrainHeight, tracks} from '../../src/terrain.js'
import {conditions, preset} from '../../src/conditions.js'

const [como, mandello] = tracks
const points = {
  Argegno: como[0], Brienno: como[2], Laglio: como[4], Como: como.at(-1),
  'North of Bellagio': mandello[4], Lierna: mandello[7], Mandello: mandello.at(-1),
  'Upper lake': [9000, 22000]
}
const sections = ['site,east_m,north_m,offset_east_m,terrain_above_lake_m']
const light = ['site,east_m,north_m,date,flat_dawn,first_sun,last_sun,flat_dusk,lit_minutes']
function visible(x, y, {east, south, elevation}) {
  if (elevation < 0) return false
  for (let d = 50; d <= 15000; d += 50) {
    if (terrainHeight(x + east*d, y - south*d) > 2 + elevation*d) return false
  }
  return true
}
const clock = ms => conditions(ms).clock.slice(0,5)
for (const [name, [x,y]] of Object.entries(points)) {
  for (let d = -8000; d <= 8000; d += 50) {
    sections.push([name,x,y,d,terrainHeight(x+d,y).toFixed(1)].join(','))
  }
  for (const month of [0,3,6,9]) {
    const at = Date.UTC(2026, month, 15)
    const dawn = preset(at,'','Dawn'), dusk = preset(at,'','Dusk')
    const lit = []
    for (let t = dawn; t <= dusk; t += 60000) {
      const sun = conditions(t)
      if (visible(x,y,sun)) lit.push(clock(t))
    }
    light.push([name,x,y,conditions(at).date,clock(dawn),lit[0],lit.at(-1),clock(dusk),lit.length].join(','))
  }
}
for (const [file, rows] of [['sections.csv',sections], ['sun.csv',light]]) {
  writeFileSync(new URL(file, import.meta.url), rows.join('\n')+'\n')
}
