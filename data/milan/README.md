# Milano · historical atlas v1

**1898 working day** · [Open offline atlas](../../../milan-library/atlas.html) · [Full overview](overview.png) · [Source register](SOURCES.md) · [Campaign](../../MILAN-BUILDING.md)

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

[districts](districts) holds the reviewed features of each district, the shared limits (`limits.json`), and the trams and bridges that cross them (`shared.json`). `python3 scripts/build-milan-districts.py [name…]` writes the streamed [tiles](tiles). Do not edit those. [ground.json](ground.json) is the street-level grid, written by `scripts/build-milan-ground.py` from the Lombardy DTM 5X5. Adjust single features with `python3 scripts/milan-tweak.py`. See the [pass 1](../../MILAN-BUILDING.md#pass-1-results--december-2026) and [pass 2 results](../../MILAN-BUILDING.md#pass-2-results--december-2026).
