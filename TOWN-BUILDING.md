# Building a Lake Como town

Start with the approach from the lake. A pilot should recognize the silhouette, find the waterfront and pick out the receiving pier before individual windows come into focus. Compress inland distances where needed to preserve those views.

## Find an existing building

Open the [Building index](http://localhost:9341/buildings.html) or choose **Buildings** in the town survey. Search by name, town or file, or filter by town and type. For example, search for `hotel` or `como-details.js`. Copy the URL to reopen a filtered page.

Select a thumbnail to see the source path and approximate width, height and depth above the foundation in metres. Rotate the model and use **Save PNG** to export that view with a transparent background. **View town** opens the settlement in the town survey.

The index runs the flight scenery builders with the same seeds and renders thumbnails as they come into view. A house number identifies its position in that town’s generation order and can change when a plan changes. Call `finish(name, …)` once per landmark in the landmarks callback to keep its wings together.

## Inspect a town

With the Python server running, open [Town survey](http://localhost:9341/towns.html?town=Como&view=water). The survey uses the flight renderer and leaves your flight alone. Pick a settlement and camera, choose a season and time of day, adjust zoom and press **H** to hide or restore the controls. The Night train camera keeps its night lighting when the season changes. Copy the resulting URL to repeat a composition. The gondola preset shows a typical raised approach. The aerial preset looks down across the town. A water preset appears when the automatic search finds water 550 m from the settlement or the plan supplies a camera.

For live editing in the source checkout, run `npm ci` once and `npm run dev`, then open `/towns.html` at the address Vite prints. Python serves the last production build from `dist`. Run `npm run build` and refresh to see edits there.

## Study the waterfront

1. Compare a recent lake-level photograph with an early 1900s postcard or photograph from a similar bearing. Use the recent view for terrain, proportions and surviving facades. Check the older view for quays, rooflines, boats, vegetation and the buildings present in the game's 1900–1925 setting.
2. Record the sources and deliberate changes in [data/README.md](data/README.md). Keep photographs out of the game assets unless their use is licensed.
3. Sketch the silhouette from left to right. Mark the landing, open squares, distinctive towers, roof heights, garden gaps and where buildings climb the slope. Reserve the gaps before adding blocks.
4. Keep each town distinct. Choose the few landmarks that matter from the air and the water. Como's ten models are specific to Como.

## Start a plan

The source checkout includes a [starter](src/towns/starter.js) fitted to the west shore near Argegno. It is deliberately unregistered. [Como's plan](src/towns/como.js) and [landmarks](src/towns/como-details.js) show a complete implementation.

1. Copy `src/towns/starter.js` to a new file in that directory. Use the exact settlement name from `src/settlements.js`. Pick an origin near the landing and a fixed integer seed. To see the existing site coordinates, run the command below from the project root.
2. In `src/towns/plans.js`, import the file and add its plans to `groups` under the file name without the extension. For example, import a single plan from `example.js` as `example` and add `example:[example]` to the object. This replaces the generic village for that settlement. Leave the shared plan files free of Three.js and browser imports because the flight worker reads them too.
3. Start with the waterfront and one block. Check the survey after each row. Add individual houses and the church where their profile helps navigation. For a special landmark, follow the custom geometry section below.

```sh
node --input-type=module -e "import {landmarks} from './src/terrain.js'; console.table(landmarks.map(({name,east,north})=>({name,east,north})))"
```

## Coordinates and terrain

The plan origin uses map metres east and north. Within the plan, **x runs along the quay, z increases inland and y is height above Lake Como**. At angle zero, positive x points east and positive z points south. Set `angle` in radians. The table gives the direction from the buildings toward open water.

| Water lies | Plan angle |
| --- | --- |
| North | `0` |
| East | `-Math.PI/2` |
| South | `Math.PI` |
| West | `Math.PI/2` |

Use `worldPoint(plan,x,z)` and `localPoint(plan,east,north)` from `plans.js` to convert coordinates. The preview's footer gives the camera position. Each `views` entry is an array of seven numbers, `[eyeX,eyeZ,eyeY,targetX,targetZ,targetY,zoom]`. Override `water`, `gondola` or `aerial`, or add another named view. Start around 6–10 m above the water for the primary view.

| Plan field | How to use it |
| --- | --- |
| `footprint` | Rectangles `[left,right,front,back]` suppress wild trees and shade streets. Include outlying villas. Use `streetHeight` to keep high slopes green. |
| `quays` | Each has `left,right,front,back,height`. Use adjacent spans for a stepped shore. Optional `opening:[centreX,halfWidth]` leaves a gap in the tree line. |
| `waterFront` | Seaward limit of the shoreline adjustment. Set it below the smallest quay front. The strip between this value and each front becomes water. From front to back, the terrain is dry at quay height. |
| `steps`, `piers` | Use `[x,front,width,height]` for landing steps and `[x,front]` for a covered ferry pier extending about 58 m into the lake. |
| `sailboats`, `steamers` | Use `[left,z,count,spacing]` for a row of moored boats and `[x,z]` for a 60 m steamer parallel to the quay. |
| `blocks` | Each row is `[left,right,front,back,minimumBase]`. The last value is optional. Allow at least 10 × 38 m and leave gaps between plots. A 70 × 65 m block gives room for a courtyard. |
| `style` | Supply arrays of plaster and roof colors in `plaster` and `tiles`. Set `floors:[min,max]`, `lotWidth` in metres and `sideDensity` from 0 to 1. |
| `houses` | Use `x,z,width,depth`. Optional fields include `base,levels,color,tile,ornate` and `balconies:[1,2]` for the first two upper floors. |
| `churches` | Give each a `name,x,z`. Adjust `width,length,height,tower,spire,cupola,angle,color,tile`. Tower height and cupola radius can each be zero. The tower sits on the positive x side before rotation. |
| `grade` | Level an inland site where the survey is lumpy. Each pad has a `box` of `[left,right,front,back]`, `heights` for its front and back edges, and a `blend` in metres back to the survey. Extend it at least 70 m past the buildings, because terrain vertices are 50 m apart. See the [Villa Reale](src/towns/estates-monza.js). |
| `trees` | Plant individual trees with `[x,z,crownRadius]`. Place them on dry ground clear of roofs and approach markers. |

Quays change the water mask and flight terrain. Keep them close to the original shore and confined to Lake Como at the game's zero elevation. Check nearby routes and piers after any adjustment. The town generator samples building sites at intervals up to 12 m and rejects submerged samples. Divide steep plots into terraces. Inspect the edges visually because the rendered ground uses a coarser 50 m grid.

## Custom geometry

Create a separate rendering module such as `src/towns/example-details.js`. Import its default export in `src/models.js` and add it to the `details` object under the exact town name. The optional callbacks run in order as `front`, `streets` and `landmarks`. Each receives the tools in [build.js](src/towns/build.js).

```js
export default {
  landmarks({slab,arch,hip,finish,ground,stone}){
    const x=40,z=75
    slab(stone,0,-5,0,12,32,12)
    arch(0,18,-6.1,5,7)
    hip(0,27,0,12,12,6)
    finish('Clock tower',x,ground(x,z),z)
  }
}
```

Build one landmark around local zero and call `finish(name,x,y,z,angle)` to place it and start a fresh mesh. Use `slab` for a box measured from its base and `b.box` for one measured from its center. Use the supplied `random` and `pick` functions for repeatable variation. Custom geometry needs manual checks for dry foundations, overlaps and clearance.

**Surface detail.** Village houses share a [small generated texture](src/towns/surfaces.js) for plaster, tiles, stone, shutters and doors. The `hip` helper applies roof tiles automatically. For a custom pitch, save `const start=b.p.length` before building the slopes and call `b.roof(start)` immediately afterwards. Mark a single shuttered window with `b.opening(start)` after drawing its rectangular panel. Use `b.railing(start)` on a separate panel for each span of wrought iron. The building index reads the same surface coordinates as the flight renderer. For cut stone on the sides of a foundation, use `slab(stone,0,-5,0,12,5,12,true)`. For plaster, use `b.wall(color,x,centerY,z,width,height,depth,entranceY)`. Set `entranceY` to the local street height so the weathering starts at the foot of the wall. Check the result in the town survey with the **Crowd** and **Gondola** cameras.

**Lighting.** The survey, flight and building index share the [material shader](src/towns/material.js). Its surface coordinates control relief and roughness as well as colour. The index uses studio lighting. In flight and in the survey, glass reflects an approximation of the sky and distant landscape. Pass the negative of the room value returned by `b.opening(start)` as the fourth light coordinate to synchronise a window with its distant glow. Skip the light when the room value is zero.

**Shadows.** Everything built here casts and receives sun shadows without extra work. [townShadows.js](src/townShadows.js) splits towns into sections of up to 400 m and keeps one depth map from the sun for each nearby section. Maps are drawn again as the sun moves, not as the camera does, so town geometry must stay still. The [skylight pass](src/towns/skylight.js) also uses these buildings to shade enclosed streets and courtyards out to 650 m. Attach decoration to the wall behind it with a gap of about 0.1 m, as `arch` does, to avoid stray shadow lines.

## Add residents

Use [Nesso](src/towns/east.js) as the first example. In the [town survey](http://localhost:9341/towns.html?town=Nesso&view=crowd) choose **Watch arrival**. The survey treats the camera position as a hovering airship. Change views during the visit to move it, or choose **Reset visit** to restore the initial population.

The [population registry](src/towns/population.js) assigns residents to every settlement. The [western](src/towns/crowds-west.js), [northern](src/towns/crowds-north.js) and [inland](src/towns/crowds-inland.js) layouts use local street and doorway coordinates. Generic villages use their [church piazza](src/towns/piazza.js). Standalone estates have no town population.

For a custom layout, add a `crowd` object to a town plan. Set `outside` for the ordinary daytime population, `total` for the full crowd and `radius` in metres to enclose every walk from the plan origin. The shared [simulation](src/towns/crowd.js) and [renderer](src/towns/people.js) discover the plan automatically. Each entry in `paths` describes a separate walk in local coordinates.

- Give the walk a `start` and `end` parameter in metres, and a `point(s,lane)` function returning `{x,y,z}` at pavement height. Lane 0 follows the front of the crowd and lane 1 runs behind it. Leave clearance at both edges for arms and parapets.
- List entrances as `doors` pairs of `[s,doorZ]`. The last stretch runs along increasing local z with the doorway behind every lane. Specify a third value for a raised threshold to use lane 1 and interpolate the approach elevation, or supply a route-specific `approach(s,z)` for a sloping ramp. Match door centres to the facade geometry.
- List clear stretches as `gathering` pairs of `[from,to]` within the walk. People can cross connecting sections such as a bridge without stopping there to watch. Leave space for small groups with varying gaps between them.
- Inspect the route at water level for gaps under feet and from above for clipped corners. Exercise the flight from both directions and check that groups move as the ship passes. Run `node --test test/crowd.test.js test/population.test.js` for behaviour and map coverage.

For walkers who stay inland during a visit, add optional `streets` to the crowd plan. Each [street](src/towns/street.js) takes a walker count and a line of local `[x,z,height]` points. These walkers are additional to the waterfront population. The town builder paves these streets automatically. Use `hillsideStreet` for a line of local `[x,z]` points that follows terrain. Zero walkers reserves the surface for a gathering route or an entrance ramp. Check terrain clearance, house foundations and tree spacing along both edges. See the [Nesso Streets view](http://localhost:9341/towns.html?town=Nesso&view=streets) and choose **Watch arrival** to see walkers pause briefly and resume their errands.

## Build a two object town

For a quick town, model only the church and one other building and let `src/towns/compact.js` pack shared houses around them. See [the plain](data/plain.md#two-object-towns) for the steps. `scripts/town-render.mjs` draws any town to a PNG without a browser.

## Record progress

The [town checklist](data/town-coverage.md) records a registered plan as **Layout complete**. Add individually modelled structures to `landmarksByTown` in `scripts/town-coverage.js` using their exact `finish` names. Link a study in `studies` when the historical and modern views have been inspected and the design decisions recorded. Run `node scripts/town-coverage.js > data/town-coverage.md` and `npm test`.

## Acceptance checks

- **Water first.** Compare the reference and the survey at the same bearing. Look for a recognizable skyline, readable reflections, open landing steps, continuous quay walls and boats floating clear of land.
- **Gondola.** Confirm the mission ring, flags and approach remain unobstructed. Check the view from both ends of the bay.
- **Aerial.** Look for trees through roofs, exposed foundation gaps, repeated rows, blocked squares, overlapping landmarks and abrupt street edges. Check the village next door.
- **Release.** Run `npm test` and `npm run build`. Verify the flight and survey in the Python server. If distributing the LAN zip, replace its entire `dist/` with the new build so the game and survey share the same assets.
