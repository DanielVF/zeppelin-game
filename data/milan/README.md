# Milano · historical atlas v1

**1898 working day** · [Pass 3 results and lessons](#pass-3--south-southwest-and-centrale) · [Open offline atlas](../../../milan-library/atlas.html) · [Full overview](overview.png) · [Source register](SOURCES.md) · [Campaign](../../MILAN-BUILDING.md)

For a first inspection, open `../milan-library/atlas.html` from the checkout's parent directory structure. Choose 1895 and 1899 and move the slider over Piazza del Duomo. Switch to circa 1894 and 1904 before following the railways out past the gates. Turn on **Evidence gaps** for disputed sectors. Click repeatedly to inspect overlapping features. Search a place, work area or stable feature ID. No server or internet connection is needed.

![Milan city limit, Spanish circuit and numbered work areas](overview.png)

## Boundary decision

Use **milan-v1** from [extent.json](extent.json). The red line encloses 19.6849 km² in game coordinates, spanning east −4,873.56 to −292.73 and north −55,999.31 to −50,504.09 m. The native survey area is 19.8375 km². The game's fixed longitude scale accounts for the difference. Keep this polygon as a hard clip independent of camera range.

The outline follows the mapped city and its working approaches. Roughly half a radius outside the old line was the starting guide. The resulting area is equivalent to increasing the radius by about 59% on average for equal-area circles. No wall vertex scaling is used.

| Edge | Where to stop and why |
|---|---|
| North | Go around the Monumentale enclosure, follow the rail approaches and retain the Ponte Seveso works. Cut the outward railway and Martesana beyond the industrial approaches. |
| Northeast and east | Keep the Lazzaretto district and the Porta Venezia approach. Turn inward where blocks give way to inconsistent extension grids. End the Monforte and Vittoria approaches before an invented ring of suburbs. |
| Southeast | Carry the Lodi road beyond the gate to the freight belt. Keep the whole goods yard and a small southern works study area. The extra land includes open ground. |
| South and southwest | Let the southern railway and fields set the depth. Cross the Pavese and Grande after the basin, workshops and Porta Genova approaches. Do not run the canal settlements out into the countryside. |
| West | Stay outside the goods sidings and prison approaches. Cut across the Sempione radial beyond the arch and built frontage. The distant parade ground stays outside. |

The second polygon is a historical reference. Gaps in the northwest are joined diagrammatically. The 14 gate and barrier points mark circulation nodes, including the freestanding arch. Apply the [wall segments](bastions.json) with gate openings, removal dates and promenade context. Never extrude the closed polygon into a continuous fortification.

## What the layers mean

The atlas is a city-scale reconstruction aid. The maps generalize alleys, mask courtyards with labels and disagree about development outside the gates. Individual street widths, bridge spans, ownership, tree counts and chimney locations require local evidence before building. An empty area may mean insufficient evidence.

| File | Use |
|---|---|
| [Areas](areas.json) and [coverage](coverage.csv) | 15 work areas partition the entire limit. Their boundaries are nearest-focus work divisions. Counts include features touching multiple areas. |
| [Streets](streets.json) and [frontages](frontages.json) | 99 indicative axes including gate roads, boulevards, local streets, covered passages and possible field roads. 475 candidate guide edge runs with side relative to the direction of the linked axis. A segment follows the ink, so avoid inferring a surveyed kerb or a width from it. |
| [Blocks](blocks.json) | 412 closed B99 guide outlines and 72 later S04 comparison candidates. Use the exterior rings to inspect other visible street edges. |
| [Fabric](fabric.json) and [courts](courts.json) | 426 survey comparison outlines and 900 enclosed-void candidates. These finer outlines overlap the separate guide interpretation. Select one interpretation for each reviewed parcel. A void may be a yard, garden, passage or damaged ink. |
| [Water](water.json) and [crossings](crossings.json) | Navigli, basins, streams and park ponds. 28 crossing locations, including unresolved intersections. Check canal level, direction, bridge or culvert and clearance. The open Cerchia does not form a full wet circle. |
| [Rail](rail.json) | Rail corridors, station and yard envelopes and two tram route indications. Check actual track layouts separately. Centrale here is the nineteenth-century station. |
| [Grounds](grounds.json) and [sites](sites.json) | Public squares, reserves for low planting, parks, private gardens, cemetery, civic and Roman anchors, and seven industrial research envelopes. Keep the public gardens and Villa Reale grounds distinct. No automatic tree or chimney scatter. |
| [Gaps](gaps.json) | Damage, folds, central guide limits and date conflicts. Keep proposed and removed geometry out of the 1898 build. |

**Read the evidence before building.** Each record has a stable ID, geometry, source IDs, target year, source-year span where known, status, confidence and a representative pixel location in the registered maps. Year spans describe evidence dates, not lifetimes. Names include descriptive working labels. The fields `existing` and `under construction` express the atlas interpretation at the target date. `mapped` means a visible map depiction. `unresolved` needs review. `design` and `reference` are editorial layers. The [flight survey](http://localhost:9341/milan.html) displays selected vectors as annotations. The cutoff also reserves the site from procedural forest. No candidate geometry becomes city scenery automatically.

## Registration and tracing

All feature JSON uses the project's east and north metres in GeoJSON-shaped objects with an explicit local coordinate system. Do not import those numbers as longitude and latitude. The [registration file](registration.json) records control points, held-out checks and errors. The common frame is EPSG:3003, Monte Mario / Italy zone 1. Each registered image is 6,000 × 6,500 pixels. A pixel-edge position (u,v) corresponds to (1511500 + u, 5038000 − v) metres. The accompanying world files locate pixel centres. To reproduce the project coordinates, transform that pair to WGS84 longitude and latitude in xy order and use [project](../../src/elevation.js).

C10 supplies the shared frame. The 9 km square parent mosaic starts at (1510000, 5039000) in its upper left. Subtract (1500,1000) from a control's frame position for registered pixels. The two municipal source columns reference their unwarped parent mosaics. For the other sheets, source pixels reference the original JPEG. A thin-plate spline fitted to 13 manually matched sites maps parent pixels divided by 1,000 to source pixels with smoothing 0.06. The library preserves the sampled inverse warp grids at 50 m steps. C10 uses the identity. Resampling at 1 m gives a shared grid, not metre accuracy.

| Comparison with C10 | Held out | RMS distance | Largest disagreement |
|---|---:|---:|---:|
| C84 | 5 | 35.8 m | 74.3 m at Monumentale |
| S94 | 5 | 14.9 m | 22.0 m at Monumentale |
| B95 | 4 | 29.6 m | 40.3 m at Cinque Giornate |
| B99 | 4 | 29.9 m | 44.8 m at Cinque Giornate |
| S04 | 5 | 29.2 m | 50.7 m at Monumentale |

These are relative checks against the reference mosaic. They do not measure absolute geographic accuracy. Treat Babila, the eastern gates, Monumentale and extrapolated corners with particular care. Before subdivision, match surviving corners in the local crop and check a separate point against the frontage width.

Principal axes, water, rail, gardens, walls, gates and sites were interpreted manually on the registered maps. Colour segmentation extracted B99 guide blocks. Later S04 candidates required earlier ink support and were discarded where they intersected B99 outlines. Candidate frontage runs match nearby, roughly parallel guide edges to axes. They need visual review for intervening streets. The C84 and C10 comparison uses local image correlation to accommodate residual offsets. The library preserves 750 local matches in `studies/registration/offsets.csv`. Court candidates require corresponding light space on the earlier map. Crossings begin as line intersections. Confidence is qualitative. The different layers deliberately retain historical disagreements.

## Checks and maintenance

Run `python3 data/milan/validate.py` with Shapely 2 and Pillow. It checks geometry validity, bounds, area seams, links, gate connections, within-layer overlaps for blocks, fabric and courts, registered image dimensions and reported residuals. After editing the JSON or viewer template, run `python3 data/milan/build-viewer.py` to regenerate the standalone library viewer. It uses the Python standard library. Keep source IDs stable and refresh the coverage table, overview and library checksums if affected. See the [campaign](../../MILAN-BUILDING.md) for flight coverage and rendering checks.

## Trial construction data

[trials.json](trials.json) holds the 153 reviewed features for the three trials. [grades.json](grades.json) holds the construction ground levels. Edit the features, then run `python3 scripts/build-milan-trials.py` with Shapely 2.1 or later to regenerate [trial-geometry.json](trial-geometry.json). Do not edit that file. These are separate from the atlas layers and `validate.py` skips them. See the [trial results](../../MILAN-BUILDING.md#trial-results--december-2026).

## District construction data

[districts](districts) holds the reviewed features of each district, the shared limits (`limits.json`), and the trams and bridges that cross them (`shared.json`). `python3 scripts/build-milan-districts.py [name…]` writes the streamed [tiles](tiles). Do not edit those. [ground.json](ground.json) is the street-level grid, written by `scripts/build-milan-ground.py` from the Lombardy DTM 5X5. Adjust single features with `python3 scripts/milan-tweak.py`. See the [pass 1](../../MILAN-BUILDING.md#pass-1-results--december-2026) [pass 2](../../MILAN-BUILDING.md#pass-2-results--december-2026) [pass 3](#pass-3--south-southwest-and-centrale) and [pass 4](#pass-4--monumentale-western-rail-and-lazzaretto) results.

## Pass 4 · Monumentale, western rail and Lazzaretto

Built in December 2026. Every work area now has scenery: districts and trials cover **all 19.7 km²** inside the city limit.

| District | Area | Blocks | Buildings | Stacks (smoking) | What it holds |
|---|---:|---:|---:|---:|---|
| `monumentale` A05 | 1.88 km² | 87 | 2,869 | 4 (3) | Cimitero Monumentale with Famedio, galleries, crematorium and tombs, Porta Volta, Porta Garibaldi, goods yard, Santissima Trinità |
| `pagano` A07 | 0.98 km² | 52 | 647 | 2 (2) | Western goods yard and depot, barracks on Via Mario Pagano, villas on Via Venti Settembre, empty building plots |
| `lazzaretto` A15 | 0.85 km² | 51 | 1,319 | none | Lazzaretto grid, San Carlo, Santa Francesca Romana, Corso Loreto, cemetery of San Gregorio, northern fields |
| `centrale` A06, added strip | 0.07 km² | 2 | 40 | none | A loose piece beside the north trial that belonged to no district |

Views: [monumentale](../../scenery-previews/milan-district-monumentale.jpg) · [pagano](../../scenery-previews/milan-district-pagano.jpg) · [lazzaretto](../../scenery-previews/milan-district-lazzaretto.jpg). All are **detailed**, none is flight checked. Survey presets: the three names, `plan-` plus each name, `famedio` and `porta-garibaldi`.

**Do not trust these yet**

- **Every stack position is assumed**, and all landmark heights are estimates. The Famedio, gates and chapel follow their C10 footprints. Their elevations come from general knowledge, not a dated photograph.
- **Outlines come from S04 (1904)**, checked against S94 where it is legible. 53 of 204 blocks and works are low confidence. Houses of 1898–1904 may be included.
- **Typical, not surveyed:** tombs, wagons, yard tracks, garden planting and lamps.

**Left out on purpose**

| Where | Why |
|---|---|
| Piazza Cenisio and its tram, −3390,−50860 | On S04, not on S94. Drawn as field |
| Gasholder near −540,−52165 | On S04, not on S94 |
| Corpus Domini, −3712,−52255 | Thought to be built about 1899–1901 |
| Trotter, −1090,−51080 | Drawn as open ground. No track or stands |

**New tool.** `.venv/bin/python scripts/milan-colour.py AREA --out FILE --picture FILE` warps S04 onto C10 and sorts its tints into outlines: buildings, yards, fields, streets and water. An area takes 35–90 s and about 390 MB. In these districts the warp held to 0.4–0.7 m RMS at the matched points. About half the points tried were usable, and only 10 of 42 in the small northern strip. Look at the picture before trusting a corner without matches.

**Lessons**

- S94 sits about 30 m off C10 in places here, and B99 40–60 m off in the villa quarter. Shift each sheet locally before asking it for a date.
- Take street centrelines first and cut the tinted blocks with them. Lettering, folds and tram lines on S04 otherwise leave ragged fronts and slivers of yard.
- Extending a limit changes the neighbours' outer edges. `castello`, `brera`, `senato` and `magenta` were rebuilt for this, with no change to their data.

**Checks.** 199 tests, the production build, both simulated routes, the tool tests, the browser check and the atlas validator pass. The city check finds 0 faults, and lint finds none in the three districts or `centrale`. The 29 lint faults in `castello` and `brera` date from pass 1. With the whole city loaded, the software renderer took 25–44 s for the overview frame at 678 draw calls and about 610 MB of heap, on a busy machine. Rendered flight and a real GPU remain untested.

## Pass 3 · south, southwest and Centrale

Built in December 2026 by four agents working at the same time, one per district. This section combines their reports with the coordinator's. Districts and trials then covered 15.9 of 19.7 km². [Pass 4](#pass-4--monumentale-western-rail-and-lazzaretto) built the rest.

### Results

| District | Area | Blocks | Buildings | Stacks (smoking) | Bridges | What it holds |
|---|---:|---:|---:|---:|---:|---|
| `genova` A10 | 2.63 km² | 79 | 1,504 | 7 (5) | 13 | Darsena, Naviglio Grande and Pavese, Conchetta lock, Porta Genova station and yard, long works, fields |
| `ticinese` A11 | 1.41 km² | 66 | 1,475 | 3 (3) | 5 | Sant'Eustorgio, San Celso, the Cagnola arch, gas works on the Vettabbia, southern fields |
| `romana` A12 | 2.20 km² | 110 | 2,191 | 7 (5) | 8 | Porta Romana and Vigentina, Corso Lodi beside the Redefossi, goods yard, Miani Silvestri works |
| `centrale` A06 | 0.89 km² | 55 | 921 | 6 (5) | 6 | Porta Nuova, Martesana, both railways, Volturno workshops, gasholders |

Views: [genova](../../scenery-previews/milan-district-genova.jpg) · [ticinese](../../scenery-previews/milan-district-ticinese.jpg) · [romana](../../scenery-previews/milan-district-romana.jpg) · [centrale](../../scenery-previews/milan-district-centrale.jpg). All four are **detailed**, none is flight checked.

**Water.** The Darsena, Grande, Pavese, Martesana, Olona, Vettabbia and Redefossi were retraced on C10. They had been up to 20 m out, and some lay level with the street. The surface is now 2–4 m below the street between quay walls, and the Darsena, Grande and Pavese share one level where they meet. The Redefossi ends at the belt railway, where C10 shows it covered.

**Smoke.** Long narrow halls carry tall brick stacks with black smoke, at most five smoking per district. `idle` stacks stand cold. Up close each stack smokes by itself. From about 3 km a works shows one combined plume.

### Do not trust these yet

- **Every stack position is assumed.** The maps show the works, not the chimneys. All landmark heights are estimates.
- **Outer houses may be too late.** Beyond the walls, outlines rest mainly on S04 (1904) and C10 (1910), checked against S94 where it is legible. In `centrale`, 21 of 87 blocks and works are low confidence.
- **Typical, not surveyed:** yard tracks, wagons, barges, quay goods, field patterns, garden beds and lamps.
- **Gas works:** S94 shows no gasholders in `ticinese` or `centrale`, S04 does. The number standing in 1898 is a guess.
- **Belt railway:** its western curve north of the Vigevano line may be later than 1898.
- **Bastions** have a parapet but no drop.

### Known faults and gaps

| Where | What is missing |
|---|---|
| Corso di Porta Ticinese, −2876,−54230 | The medieval Porta Ticinese. No district builds it |
| Viale di Porta Nuova, −2118,−51605 | The bridge stands about 20 m northeast of its place on C10, because the limit with `brera` runs between them |
| Northern bastion ditch and the Seveso along Via Ponte Seveso | Open water on S94, drawn as slope and street |
| Vettabbia north of the Viale, second Olona branch west of −4550 | On S94, not in `water.json` |
| North trial | Main line 15–20 m south of C10 at the Martesana, Monza line about 13 m east. Bare paving near −1650,−51150 |
| Corso Lodi at the city limit | The road and tram stop at the red line |
| Tram on Via Vigentina, station ring tram | Left out. The first is on S04 only |

### What made the work faster

**Before splitting the work**

1. **Lay the shared lines over C10 first.** Water and limits were corrected before launch, so no district had to move its houses back from a wrong canal, as in pass 1. The belt railway and ring tram were not checked closely enough: the railway was up to about 30 m out and the tram 10 m, and an agent found both. Straighten each line with `milan-strip.py` and read the offset in metres.
2. **Check that every shared line crosses the whole gap** between neighbours. Two trams stopped 57 m and 99 m short.
3. **Give each district a stub file.** The tests, checker and previews then cover the whole city from the first minute.
4. **Let districts own the bridges and trams inside them.** Only lines that cross a limit belong in `shared.json`. Four agents never needed the same file.
5. **Freeze shared data while agents work.** The coordinator changed the river file mid-run. One bad version raised dozens of false faults, and agents spent time on them. Test a change on a copy, then swap it in.

**Tracing**

1. **Write one generator script per district from the start.** All four did. A change to water or tracks then costs one rerun. Fix the script, not the JSON, while it is in use.
2. **Type coordinates from picture pixels.** Invert `milan_map.pixels` in a few lines and read corners straight off the crop. First traces landed on the streets.
3. **Streets first, blocks second.** Draw rough blocks, then subtract street centrelines with their widths. Fronts come out straight. Measure centrelines from pixels: one read by eye was 14 m out.
4. **Let colour trace the outskirts.** S04 tints buildings, yards, green and streets differently. Sorting its colours gave `romana` nearly all its blocks in a minute. Mask lettering, tram lines and scribbles first, or they become houses.
5. **Warp S04, do not shift it.** Its offset from C10 changes across a district, up to 33 m east and 48 m north. `romana` fitted a smooth warp to 44 measured points, mostly good to 5 m.
6. **Use S94 to ask whether, not where.** `--align` failed on it almost everywhere outside the walls. It still settles which bridges, streets and works existed.
7. **Fill open ground by subtraction:** limit minus streets, rail, water and buildings.

**Building**

- Compute bridge ends from `waterways()` across the full deck width. All 13 in `genova` landed dry the first time.
- Look at the neighbour's blocks along the limit before drawing yours. `ticinese` lost four rebuilds to a row that `ambrogio` already had.
- Halls need a shared wall or a 2.6 m gap. The ridge of a `single` hall follows its `axis`, so set that along the long side.
- After a `TopologyException`, inset the block 0.2 m. Let the generator retry by itself.
- Clip to the city limit with 4 cm to spare. The test is stricter than the builder.

**Checking**

- Order: builder, `milan-lint.py`, `milan-tweak.py check`, preview, browser. The first four take seconds to a minute. A browser view took minutes in the shared queue, so keep it for smoke and the final look.
- **Look at water from 12–15 m up.** Overhead views hide a wrong level, a missing wall or a gap under a bridge.
- Smoke needs a warm-up. Judge it in the third view of a batch, not the first.
- **Finish with one wide browser view per district.** It showed pale slivers across the fields that the preview and every number check had missed. Lawns now have a rim instead of a full pale sheet underneath.
- If a clean district suddenly fails, compare the times of the shared files before changing anything.

### Tools added in this pass

| Need | Command |
|---|---|
| Rebuild the city's canals and streams from `water.json`, offline, in 10 s | `.venv/bin/python scripts/build-milan-water.py --write` |
| Straighten a canal, railway or tram on a map sheet and read its offset | `.venv/bin/python scripts/milan-strip.py s-belt-1a --reach 45` |

- The builder has a `stack` kind for chimneys with smoke, and warns when a ridge runs across its hall.
- `milan-tweak.py check` finds tracks and trams over open water. Mark barges and locks `"afloat": true`.
- `milan-overlay.py --layers shared` works, and basins cut by the picture edge now show.
- `milan-preview.mjs` goes down to 10 m and skips a mistyped view instead of cancelling the batch.
- The first district test lists every feature outside the limit, so one agent's error no longer hides another's.

**Checks.** 199 tests, the production build, both simulated routes, the tool tests, the browser check and the atlas validator pass. The city check finds 0 faults, and lint finds none in these four districts. Rendered flight and a real GPU remain untested.

The generator scripts were temporary and are not in the repository. The files in `districts` are now the source: edit them directly or with `milan-tweak.py`.

**Best next step:** fly the whole city on a real GPU and measure it. No district has been flight checked.
