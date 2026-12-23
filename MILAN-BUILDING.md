# Building Milan, 1890–1900

A pilot arriving from the north should see heavy smoke trailing from the works, follow the rail approaches into the city, pick out the Duomo above a dense roofscape and turn west along the castle axis. On the return leg the canals, gate roads and breaks in the building line should make it possible to navigate by a period map.

Use **1898 on an ordinary working day** as the provisional snapshot. Resolve changes within the decade against that year. Keep a dated exception log for uncertain or transitional sites. Use contemporary names, with modern aliases for searches.

## Use the atlas boundary

Open the [historical atlas](data/milan/README.md), [overview](data/milan/overview.png) or [offline map viewer](../milan-library/atlas.html). The [fixed city limit](data/milan/extent.json) is feature **milan-v1**. Use the polygon directly in east and north metres. Its bounding box is approximately 4.58 km wide by 5.50 km tall. It encloses **19.68 km² in game coordinates**.

The original suggestion of going roughly halfway beyond the Spanish walls guides the overall size. The line follows the shape of the mapped city. It reaches around the Monumentale, northern works, station approaches, Darsena and southern goods yard. It draws closer to the walls along the less certain eastern fringe. Keep those irregular edges. The second polygon reconstructs the historic circuit for comparison. Read the separate bastion segments and gate openings to decide what stands in 1898.

Apply the same polygon to buildings, roads, tracks, water, vegetation and industrial sources. Clip linear and ground features exactly. Resolve straddling buildings manually inside the line so no sliced interiors show. Keep vacant land vacant. Stop city generation at the line, including generic settlement infill. Underlying rural terrain continues. No suburban belt, density fade or invented perimeter road. Test the entire perimeter from both sides.

## First milestone — a map we can trust and fly over

**Historical atlas v1.** Six registered maps, editable features, source notes and [15 work areas](data/milan/coverage.csv) are available. Begin with the 1895 and 1899 plans in the centre and the circa-1894 map beyond the walls. Inspect the 1884, 1904 and 1910 comparisons before accepting a feature. Respect the marked evidence gaps. The maps differ by tens of metres in some districts. Align locally against the same street corners before fitting fronts, courts and trees. The guide colours and machine traces alone cannot establish exact 1898 building footprints.

Use the [source register](data/milan/SOURCES.md) and record decisions by feature ID. Store further maps, photographs and studies in [the reference library](../milan-library/README.md). Feed only reviewed geometries to scenery generation. Render the limit and the historical circuit as overlays during survey work.

**Flight coverage · implemented December 2026.** [Region bounds](src/region.json) are shared by the Python builder, decoder, lake scanlines, flight limits, sandbox, chart, weather and lighting maps. East remains −40,000 to +40,000 m. North runs from −65,100 to +34,900 m, leaving 9,100.69 m beyond the southern tip of Milan. The [builder](scripts/build-elevation.py) uses the same four checksum-pinned Mapzen Skadi HGT files, projection, 50 m spacing and integer rounding. Rebuild with `python3 scripts/build-elevation.py` or supply the directory of compressed source tiles as an argument. The grid is now 1,601 columns by 2,001 rows. The 400 new rows precede the original 2,563,201 samples, all checked byte for byte after decoding. Lake Como remains zero at 198 m ASL. The Nesso inset and all local rail and quay corrections remain in place.

**Survey workflow.** Open the [overhead survey](http://localhost:9341/milan.html?view=overview), [Duomo oblique](http://localhost:9341/milan.html?view=duomo), [north railway](http://localhost:9341/milan.html?view=north), [Darsena](http://localhost:9341/milan.html?view=canal), [southern yard](http://localhost:9341/milan.html?view=south), [former edge](http://localhost:9341/milan.html?view=seam) or [lake comparison](http://localhost:9341/milan.html?view=lake). Each district has a camera, for example [A04](http://localhost:9341/milan.html?view=A04). Drag to move the focus, scroll to change height above the focus, and set the bearing and downward angle. The panel reports focus coordinates and both height datums. Bookmark the updated URL for a repeatable camera and layer selection. Press **H** to hide the panel and **M** for bare terrain. Turn off control labels to see district IDs without label collisions.

Choose a departure and **Begin flight** for a clear midday sandbox flight with the atlas. The three starts are also in **Sandbox → Jump to**, where cab altitude, heading, speed, date and weather can be edited. Press **M** in free flight to toggle the atlas locally. The navigation chart marks the cutoff and centres on southern departures. Milan has no sightable landmark yet. The flight clock uses a modern lighting preset. The atlas represents the 1898 working snapshot.

**Implementation boundary.** [Survey rendering](src/milanSurvey.js) calls the same `createWorld` as flight. The [atlas](src/milanAtlas.js) paints the reviewed reference layers to one reusable 2 m per pixel canvas. The terrain shader looks it up by east and north, including in oblique views. Stroke widths are for legibility. The red line is the exact cutoff centreline and the amber circuit includes schematic missing links. Colours, rail envelopes, tram indications and the 99 axes remain survey annotations. No scanned images, buildings, canal surfaces, streets, rails or residents have been added to the world. Research layers load on demand in flight and stay outside the simulation and checkpoints. The [polygon test](src/milan.js) excludes procedural forest cover samples and tree roots at both detail levels. Existing farms, settlements and lake masks retain their original geographic coverage. The surrounding woodland is procedural. Rural land use and watercourses in the new strip still need separate survey work.

**Accuracy.** All 18 C10 controls were independently converted from the parent frame through EPSG:3003 to WGS84 and the game projection. Maximum difference from the stored coordinates was 0.007 m after rounding. This checks coordinate conversion only. The Duomo control at E −2,053.59, N −53,446.02 samples 136.8 m ASL (−61.2 m lake). The source is a modern regional DEM that can retain roof and infrastructure effects. Verify local ground grades, canal levels and thresholds against better evidence before placing foundations. The simulation samples bilinearly between nodes while the rendered surface uses triangles. The atlas follows those triangles directly. Keep surveyed heights, raw samples and later construction corrections distinct.

**Regression checks.** Run `npm test`, `npm run build`, `node checks/milan-route.mjs` and, with the built game served, `URL=http://localhost:9341/ node checks/milan.mjs`. Set `CAPTURES` to a directory to retain survey, flight and chart JPEGs. The route steers at 30 Hz across the old edge, over the centre, south of the city and around it in both directions. It also repeats Argegno to Como. Tests cover both sides of all 65 polygon edges, originals and seam samples, negative dry heights, waypoints, starts, weather and checkpoints. The atlas validator checks all 2,550 records and the district partition.

### Foundation baseline · December 2026

[Saved overhead](scenery-previews/milan-overview.jpg) · [Saved low oblique](scenery-previews/milan-duomo.jpg) · [Sandbox flight](scenery-previews/milan-flight.jpg)

The production build ran in Chromium with SwiftShader on the development VM. These single warm frames include synchronous pixel readback at 848 × 720 within a 1,100 × 720 window. Heap is the browser's used JS heap, which varies with garbage collection. Geometry and texture counts are Three.js resources. No GPU byte total is inferred. Repeat on the target GPU before setting a construction budget. The software renderer took seconds per frame.

| Camera | Overlay | Frame ms | Calls | Geometries | Textures | Heap MB |
|---|---|---:|---:|---:|---:|---:|
| Overhead | Hidden | 2,570 | 76 | 75 | 67 | 306 |
| Overhead | Visible | 3,917 | 76 | 75 | 67 | 307 |
| Duomo oblique | Hidden | 4,696 | 153 | 172 | 95 | 291 |
| Duomo oblique | Visible | 4,708 | 153 | 172 | 95 | 284 |

Toggling visibility in the survey keeps the same texture resident and adds no draw calls. The separate atlas module is about 12 kB compressed. The extra DEM rows cost 1,280,800 decoded bytes per grid. Updating the grid does not expand the 13.5 km terrain streaming radius. The LAN build compresses assets after Vite resolves dynamic imports.

The 113,032-tick Milan run took 3,768 simulated seconds with 402 m minimum centre clearance and 2.70 ms p95 physics step time. The 27,402-tick lake run took 913 simulated seconds with 292 m minimum centre clearance and 2.17 ms p95. These timings cover simulation steps under concurrent test load. A separate comparison against the pre-extension checkout found zero changes to terrain height or water level at every original grid node. All 166 automated tests passed. No work area had advanced to massing at that point.

## Prove three small areas before scaling up

| Trial | Build | Pass when |
| --- | --- | --- |
| Piazza del Duomo to Via Mercanti | Cathedral mass and spires, Galleria entrance and glazed roof, Palazzo Reale edge, monument, beds, tram space and one irregular block | The views match library M01–M03 in perspective. The square stays open and the transition into the narrower street reads clearly. |
| Porta Venezia | A gate crossing, boulevard, Giardini Pubblici and a section of Villa Reale grounds | An overhead comparison distinguishes public paths, enclosed garden, mature canopy, lawns and unplanted pavement. |
| North rail approach | Locate the old Centrale and [Pirelli's Via Ponte Seveso works](https://www.fondazionepirelli.org/it/iniziative/in-principio-era-il-velocipede/). Check the cutoff and verify stack positions before building the in-bounds section. | Works, railway and housing read separately. Black plumes remain visible from the approach and respond to a wind reversal. |

Build each trial through near and distant detail. Measure all three visible together before estimating the remaining work from traced block counts, bespoke landmarks and unresolved sources.

### Trial results · December 2026

All three areas are built in [the city renderer](src/milan/city.js) from [153 reviewed features](data/milan/trials.json), and are at the **detailed** stage. None is flight checked. The scenery loads on approach, within 20 km of the city bounds, and never on a lake flight. Use the **Trial**, **M01–M03** and **North approach** presets in the [survey](http://localhost:9341/milan.html), with **Trial scenery** to hide it and a uniform test wind for smoke.

| Trial | Result against the pass condition | Saved views |
|---|---|---|
| Duomo to Mercanti | **M01** solves to 10.3 px RMS on a 960 px image, from a first-floor window of the west block. **M02** matches the street line within 8 px, with cornice and tower residuals of 1–2 m. **M03** is a weak match: 17 px RMS on a 600 px image, camera poorly constrained, used only for portal order and ground scale. The square is open and the narrowing into Via Mercanti is clear. | [M01](scenery-previews/milan-trial-duomo.jpg) · [M02](scenery-previews/milan-trial-mercanti.jpg) |
| Porta Venezia | Public paths, the walled Villa garden, canopy, lawns and bare pavement are distinct in the overhead with the atlas over it. | [Overlay](scenery-previews/milan-trial-venezia.jpg) |
| North approach | Works, railway and housing read separately. Four stacks are placed from two independent views that agree within about 3 m. Plumes reverse with the wind at 1 km. The combined distant plume is clear from about 3.4 km. Its look through the handover in motion is left for later tuning. | [Trial](scenery-previews/milan-trial-north.jpg) · [Westerly](scenery-previews/milan-trial-wind-west.jpg) · [Easterly](scenery-previews/milan-trial-wind-east.jpg) |

| Area | Owner | Sources | Stage | Unresolved | Next action |
|---|---|---|---|---|---|
| `duomo` | Unassigned | M01–M03, C10, Q90 | Detailed | Two beds mirrored. Giureconsulti tower sits about 12 m apart in M02 and Q90 | Fly it on the target GPU |
| `venezia` | Unassigned | C10, S94, B99, Q90 | Detailed | Museum extent, gate railings, pond and moat levels | Find a dated museum plan |
| `north` | Unassigned | P88–P00, S94, S04, Q90 | Detailed | Pirelli north extension and two stacks, railway and canal levels, shed rise | Date the extension |

**Exceptions, logged 23 December 2026**

- The three atlas beds in Piazza del Duomo are replaced by four quadrant beds, as M01 shows. M01 must date from June 1896 or later, because the monument is in place.
- The museum has only its Corso half in 1898. C10 shows the finished quadrangle.
- `works-002` is labelled Stabil. Elvetica on S94 and S04. No stack evidence was found, so it has no smoke.
- The 1900 Pirelli view shows two more stacks. Their positions cannot be recovered, so they are omitted.
- C10 disagrees with S94 and S04 by up to about 15 m. The trials use the C10 frame throughout.
- The raw DEM includes roofs near the Duomo. [Construction grades](data/milan/grades.json) fit planes to modern street levels (0.26 m RMS at the Duomo, 0.55 m for the other two) and blend back to the raw terrain. The DEM itself is unchanged.

**All three visible together.** Preset **All three trials**, 848 × 720 canvas, SwiftShader on the development VM, warm frames. The first two rows used the development server, the third the same with the atlas drawn. Repeat on the target GPU before setting a budget.

| Scenery | Overlay | Frame ms | Calls | Triangles | Geometries | Textures | Heap MB |
|---|---|---:|---:|---:|---:|---:|---:|
| Hidden | Hidden | 2,135–2,698 | 84 | 403,968 | 83 | 59 | 367 |
| Visible | Hidden | 3,883–4,342 | 120 | 638,583 | 119 | 59 | 320 |
| Visible | Visible | 3,455–3,456 | 120 | 638,583 | 119 | 59 | 370 |

The heap figures move with garbage collection, so they do not show the cost of the scenery. The trials hold 14.5 MB of vertex and instance data for 672 building lots and 1,728 trees. The lazy module is 215 kB compressed.

**Remaining work.** The trial extents cover 1.00 of 19.68 km².

| Item | Total | In the trials | Left |
|---|---:|---:|---:|
| Candidate blocks (412 guide, 72 later) | 484 | 23 | 461 |
| Finer fabric outlines, overlapping the blocks | 426 | 30 | 396 |
| Atlas landmarks with a bespoke model | 28 | 3 | 25 |
| Works needing stack evidence | 7 | 2 | 5 |
| Unresolved crossings | 19 | up to 2 | at least 17 |
| Evidence gaps | 12 | 0 | 12 |

- Four of the 25 landmarks (Palazzo Reale, Ragione, Villa Reale and the museum) already stand as ordinary masses.
- At the trials' rate of 22 lots per fabric outline or 29 per block, the rest of the city needs **roughly 9,000–13,000 more lots** and 190–290 MB of vertex data. The trials are denser and more monumental than the fringe, so this is likely high.
- That is too much to keep resident. **Stream tiles and pack the vertex attributes before starting pass 1.**
- The 23 candidate blocks became 41 reviewed ones. Expect to redraw most outlines rather than extrude the atlas.
- Evidence is the tighter limit. The five remaining works have no confirmed stacks, and canal and railway levels are unresolved everywhere.

**Checks.** 170 tests passed, along with the production build, both simulated routes including Argegno to Como, the browser check and the atlas validator. `node checks/milan-trials.mjs` captures and measures the presets; choose them with `VIEWS`. Continuous rendered flight through tile boundaries has not been done.

## Lessons from the trials

### Work in this order

1. **Set the ground first.** Read street levels from Q90 and add a pad to [grades.json](data/milan/grades.json) before placing anything. The raw DEM was up to 16 m too high beside the Duomo because it includes roofs. Extend the full-strength pad at least 75 m past the buildings, since terrain nodes are 50 m apart.
2. **Trace on C10, then date with the other sheets.** C10 has the best geometry but shows later work. Check every block against S94, B99 and S04 before accepting it for 1898.
3. **Solve the photograph cameras before adding detail.** The M01 solve exposed a façade gable about 6 m too high, outer doors too far apart and a monument railing nearly twice its real size. All three had looked plausible from above.
4. **Render early.** Plan view shows missing or hidden surfaces. An oblique shows massing and colour. The matched view shows proportion. Look at all three before refining any one.
5. **Record exceptions as you find them**, in the feature's `note`, `status` and `confidence`. Reconstructing the reasons later is slow.

### Matching a photograph

- Use at least ten points, spread in depth and height. **Include points on the ground near the camera.** The first M01 solve used only the statue's top, fitted well and was still wrong about the foreground.
- Treat a solved camera as a claim to check. It must stand somewhere a photographer could: M01 first landed inside a wall, and M03 first landed 114 m back among the arcades.
- When one point has a large residual, suspect its assumed height before the camera. A wrong guess on the Mercanti tower distorted the whole M02 solve.
- Period photographs often use a shifted lens. Solve the shift separately and keep the camera level.
- Once solved, project outlines from the photograph onto the ground. This gave better garden beds than any map.
- For engraved views, compare two against a known plan. A plane homography worked for the Pirelli stacks where a full camera solve gave the wrong scale. If two views cannot place an object, leave it out.
- M03 shows too little fixed structure for a reliable solve. Prefer photographs with a skyline, a street line and visible ground.

### Building the scenery

- Edit [trials.json](data/milan/trials.json) and rerun the builder, which takes about 8 seconds. Never edit the generated geometry.
- Keep windows, shutters and shopfronts in the [façade shader](src/milan/material.js). They cost no geometry and fade cleanly with distance.
- Ground layers are stacked by a fixed order in [city.js](src/milan/city.js). A new surface kind must be added there. A wrong order hid every lawn and flower bed under paving.
- Reuse the [landmark kit](src/milan/landmarks.js) for spires, windows, domes and vaults. Author each model around its own origin and place it once.
- Keep lamps and trams out of the matched sightlines.
- Choose muted roof and paving colours. The first terracotta looked far too red across a whole district.
- Judge smoke by optical thickness, not puff opacity. The first distant plume had believable opacity but about a seventh of a near stack's thickness, so it vanished at 3 km.
- The regional wind over Milan is light and never reverses. Use the survey's test winds to check smoke.

### Checking quickly

- **Test in Node before opening a browser.** Heights, plume density and handover can be checked in seconds. A software-rendered page takes 20–30 seconds to load.
- While iterating, serve with `npx vite --port 5199` and run two or three views at a time: `URL=http://localhost:5199/ VIEWS=M01,M02 CAPTURES=/some/dir node checks/milan-trials.mjs`. Run one browser at a time.
- Run the test files in two parallel halves on a two-core machine. This took about 35 seconds.
- Stop on the first page error. Shader failures otherwise look like a timeout. The haze code already declares `winter`, `daylight` and `twilight`, so do not declare them again.
- If Chromium cannot find `libatk`, its system libraries are missing. Install them with `npx playwright install-deps chromium`, or put an unpacked copy on `LD_LIBRARY_PATH`.
- `validate.py` reads every feature collection in `data/milan`. Put construction data elsewhere or exclude it by name.

### Before pass 1

- **Stream tiles and pack vertex attributes.** Every trial currently stays loaded once Milan is reached, which will not scale to the whole city.
- **Move matched views into data.** The M01–M03 cameras are typed into `src/milanSurvey.js`, and the solver is an archived script in the library. One reusable tool that reads points and writes a preset would save the most time per landmark.
- **Move site details into data.** Lamps, trams and other fittings are hard-coded in `city.js`.
- **Resolve railway and canal levels first in any area that has them.** They fix bridges, banks and nearby streets.
- **Collect dated views before tracing.** Missing evidence, not modelling, left the open questions in these trials.
- **Measure on a real GPU and fly across tile edges.** Neither has been done.

## Make the street plan drive construction

- **Streets.** Store connected centrelines with left and right edges, junction shape, surface, footways, tracks and planting as separate attributes. Measure widths from the best sheet and verify against photographs. Preserve crooked alleys, ordinary shop streets, broad divided or undivided boulevards and unpaved roads. Dirt is a surface and can occur on more than one class. Retain dead ends, covered passages, gate constrictions and changes of width. Keep tram rails continuous through junctions.
- **Water.** Follow the open stretches of the Cerchia dei Navigli, locks, Darsena, Naviglio Grande and Pavese. Record covered reaches individually. Set local water levels, banks, towpaths and bridge clearances before laying adjacent streets. Keep canals independent of the lake-level quay system.
- **Blocks.** Reserve public space, gardens, courts, rail and industry first. Fit perimeter buildings to the remaining irregular parcels. Vary eaves, depth, plaster, shutters and roof breaks by surveyed frontage. Leave access through gateways. Use seeded infill only for undocumented detail. Keep each shared street edge identical across work areas.
- **Green space.** Suppress procedural forest throughout the mask. Draw palace grounds, walled gardens, orchards, avenues, lawns, flower beds, water and paths separately. Map individual specimen trees and gaps in rows. Sample canopy only inside documented groves, with period crown sizes. Mark confirmed bare areas and unknowns separately. Leave unknowns unplanted pending review. Check both leaf cover and negative space. M01 shows how small beds can coexist with a largely open square.
- **Industry.** Inventory named works by operating dates, footprint, fuel, rail or canal access and chimney evidence. Investigate the northern works, western rail yards and southern canal frontage separately. Distinguish freight sheds and warehouses from combustion sites. Give major works long production halls, boiler houses, service courts and tall masonry stacks where supported. Anchor dense, near-black billows at active stack mouths. Let them rise, merge downwind and thin to dirty grey. Stagger output so individual works remain legible. Keep domestic smoke subordinate.
- **Distance.** [Smoke](src/smoke.js) already has an industrial style, a 2,350 m range and a 28-source cap. Test priority for large works and a cheaper distant plume per complex with a smooth handover. Check calm air, crosswind, camera turns and competition with trains. Avoid a citywide haze that hides the skyline.

## Complete the city in passes

First block out every major landmark, square and protected sightline at city scale. Then complete contiguous areas in this order, using the trials as anchors. Each pass includes ordinary fabric through to the cutoff wherever it meets the edge.

| Pass | Places and historical checks |
| --- | --- |
| 1. Civic heart | Complete Duomo, Piazza Mercanti, Galleria Vittorio Emanuele II, Piazza della Scala, theatre and Brera. Check the arcade openings and roof silhouette from above. |
| 2. Castle and west | Trace the changing approach to Castello Sforzesco. Match the restoration stage using the [castle history](https://www.comune.milano.it/en/web/castello-sforzesco/il-castello/la-storia-del-castello/il-castello-nel-novecento). Omit the later rebuilt Filarete tower. Continue through Parco Sempione, Arena Civica, Arco della Pace and the Napoleonic axis. Include Santa Maria delle Grazie and the western rail approaches. |
| 3. North and east | Join Brera, Porta Garibaldi, Porta Nuova, the period station and works, Porta Venezia, gardens and eastern gate roads. Verify development lot by lot beyond the bastions. |
| 4. South and southwest | Connect Porta Romana, Ospedale Maggiore, Sant'Ambrogio, San Lorenzo and its Roman columns, Porta Ticinese, Darsena and canal yards. Model Roman remains visible at the time. Exclude later excavations. |
| 5. Closure | Sweep the inner canal circuit and every wedge between radial roads. Reconcile seams, missing courts, surviving ramparts and fields. Account for every polygon inside the limit, including deliberate open ground. |

## Production and sign-off

Retain the useful parts of [town building](TOWN-BUILDING.md). Reuse the [building index](http://localhost:9341/buildings.html), deterministic seeds, named landmark meshes and repeatable survey cameras. Keep worker-readable data free of Three.js. Use local x east and z south at angle zero. Place each bespoke model with one named `finish` call where using [town tools](src/towns/build.js). Keep the mapped distances at full scale.

Partition rendering into independently culled tiles. Assign each building one owner and stable seed. Batch ordinary roofs and walls by material, retain landmark silhouettes at distance and load façade detail nearby. Test tile boundaries during continuous flight. Add Milan camera presets to the survey as part of the first trial.

For each area keep one checklist row with owner, source IDs, unresolved decisions, map overlay, saved camera links, performance measurements and next action. Advance through **traced → massed → detailed → flight checked**. Registration alone earns no completion credit.

- Compare a transparent overhead overlay and at least one matched historical view. Check street connectivity, crossings, roof collisions, foundations, canopy and stack locations.
- Fly the north approach, castle axis, canal circuit and perimeter in both directions. Check distant smoke, landmark recognition, tile transitions and the hard edge. Compare frame times and memory with the baseline on the same route.
- Run `npm test` and `npm run build` for implementation releases. Check flight and survey against the production build and repeat a Lake Como route for regressions.
- Close the campaign only when every area passes, every exception is recorded and the reference index resolves. Keep research photographs outside the shipped build.
