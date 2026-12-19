# Flying the wind on Lake Como

For the current implementation and next playtest, see [Remaining wind work](wind-remaining.md). Measurements below predate the wind changes.

**Design review and prototype proposal.** Keep the ship's inertia and the crew assistants. Give the captain a reason to cross the lake, climb, wait or turn early. A good first test is whether a pilot can spot an approaching change from the bridge, predict which course will benefit, then use the same knowledge on the return trip.

## 1. What the game does today

Run `node checks/wind-audit.mjs` from the repository root. All wind and travel speeds below are in km/h. These are simulation measurements, not weather observations.

### The opening flight

At 76 km/h ordered airspeed, the default Argegno departure went **279 m farther south** in 90 seconds with the July morning wind than in still air. In the afternoon it ended **264 m farther north** than in still air. Morning wind also carried the ship 127 m west. The biggest heading error across these two flights was just 0.51°. Peak altitude error was 5.7 m compared with 4.3 m in still air. The ship can look very steady while missing its intended track by a substantial distance.

What could a skilled captain buy by moving across the first 2.37 km of water? These are mean speeds made good along three parallel lines, assuming perfect drift correction at 75.6 km/h airspeed.

| July departure | 300 m west | Chart line | 300 m east |
|---|---:|---:|---:|
| 07:00 | 85.3 | 85.4 | 85.2 |
| 15:00 | 65.7 | 65.6 | 65.1 |

Even starting in the best lane for free saves less than a second over the chart line. A player who spends time getting there has learned to ignore this choice. This finding applies to the opening reach. It warrants a wider survey before drawing conclusions about every shore.

### Where the lively air is

| Survey | Mean horizontal wind | Crosswind P95 | Vertical wind P95 | Peak vertical wind |
|---|---:|---:|---:|---:|
| Como 200 m, 07:00 | 10.0 | 8.0 | 1.22 | 1.67 |
| Como 200 m, 11:00 | 3.3 | 5.9 | 0.86 | 1.22 |
| Como 200 m, 15:00 | 12.0 | 13.2 | 1.35 | 2.12 |
| Como 200 m, 22:00 | 1.0 | 1.6 | 0.54 | 0.70 |
| Steep land 200 m above ground, 15:00 | 9.6 | — | 3.56 | 7.09 |
| Mandello training 180 m, 15:00 | 22.2 | 29.9 | 1.40 | 1.82 |
| Mandello training 600 m, 15:00 | 13.2 | 13.8 | 0.08 | 0.11 |

P95 is the level exceeded by about 5% of samples. Crosswind and vertical wind use absolute values. Vertical wind is air moving past the hull, distinct from the ship's climb rate.

The 90-second departures integrate the actual flight model at 30 Hz with the host's default holds. The table and parallel lines instead probe the eight hull samples at level attitude every 21 m along the chart, with time advancing at nominal cruise. They omit turns, braking, descent and pilot response. The slope comparison is a snapshot of 3,367 steep land points at one heading, including thermals and gusts. It shows where stronger vertical motion occurs without isolating its cause. All July runs use 15 July 2026, Rome time, clear sky. The script also checks a winter departure. These are diagnostic cases, not a playtest.

### How the signal gets to the player

1. [Host clock](../src/host.worker.js) and [conditions](../src/conditions.js). Free flight normally uses the host's current instant in Italian local time. The calendar drives morning Tivano, afternoon Breva, dusk drainage and solar heating. July peak inputs are about 17 and 20 km/h for the two breezes before exposure. They run on common clock curves across the map. A 15-minute sortie often sees only one phase. At night both main inputs can be zero.
2. [Wind field](../src/wind.js). A mostly north–south current gains exposure northward, with a fixed shelter and channel mask around the fork. Between 250 and 1,700 m above the lake it blends into westerlies. Preset 02 supplies an extra low crosswind and blends to a fixed upper current by 580 m. The two route options also start at different heights, so choosing high at departure skips the cost of climbing.
3. Terrain already does real work. The field interpolates an 80 m ground grid, measures slopes across 240 and 900 m, turns flow along contours, adds slope lift or sink, speeds up over convex crests and looks 430 and 950 m upwind for shelter. Most of the short slope signal decays over 180 m of clearance. A flat lake far from shore has little slope signal. The lee term uses the same upwind test for a sheltered patch and its disturbed wake. It cannot track a separated roll of air travelling well beyond a promontory.
4. Roughness has little connection to the scene. Background oscillations, gusts and wake noise each move on fixed map axes even when the wind reverses. The general vertical gust fades between 300 and 650 m above ground, explaining the especially quiet upper passage. Sunlit land does generate drifting, pulsing thermals with surrounding sink. Their core radii are 55–105 m and drift is capped at 255 m. The hull can straddle a core or miss it between the two sampled ends.
5. [Weather](../src/weather.js) and [hull sampling](../src/simulation.js). Cloud shading affects thermal strength and gas heating. The live path uses the moving sun. The fixed morning described in the README is a fallback for calls without a clock. Cloud layers take a steering sample at departure. Rain does not drive an outflow, and stability, lake temperature and inversion do not directly set the breeze profile. A striking shower can leave the same prevailing wind as clear sky.
6. [Flight](../src/flight.js). Eight corners of a 150 × 22 × 22 m box give mean translation and a fitted flow rotation. Hull strips and fins react to that rotation and relative velocity. Inertia smooths brief impulses. Heading and altitude assistants physically move the controls, and speed hold changes thrust. They do not steer a ground track. Increasing small gusts alone risks extra rudder chatter with little useful choice.
7. [Water](../src/world.js), [flags and boats](../src/models.js) already sample the field. Water samples 2 m above the surface on a 200 m grid, updated about every 0.45 seconds. Each horizontal component clips near ±29 km/h in the texture. The general gust is nearly suppressed at that height. The compass gives horizontal wind here and now. The [post calendar](../src/campaign.js) explicitly displays sample forecasts. Players lack a dependable forecast for the next bend or the layer above.
8. [Delivery rules](../src/simulation.js) reward any change of ordered heading or altitude after logging drift in preset 02. An ineffective one-degree change qualifies. [Mail transfers](../src/dispatch.js) already make low ground speed matter. The existing [test pilot](../checks/pilot.js) knows exact position and wind and re-aims every two seconds without the host clock. Its success does not establish that a human can read a gust coming.

## 2. What to build

### Start with a reversible choice

Fly Argegno toward Brienno in an established afternoon Breva. The middle is dark and textured. A smoother strip extends downwind of a point. Hugging that strip cuts the headwind, but it ends abruptly before the next bend. A line of catspaws on the water shows the exposed air beyond it. The captain can turn into the crosswind before leaving shelter, or take a wider, steadier line. Return north and the strong mid-lake current becomes the prize. On a calm day the shortest route wins.

This gives the player a sailing skill, reading pressure and shifts ahead. A powered airship can point into the wind. Its trade is ground progress against distance, exposure and room to turn. At 76 km/h, a 20 km/h direct crosswind needs about 15° of crab. Uncorrected, it moves the ship 167 m sideways in 30 seconds. A sudden 20 km/h headwind close to the pier can also be useful because the pilot can hold position with forward airflow across the fins.

There is a local basis for this geography. [Unione Sportiva Derviese](https://www.usderviese.it/usd/webcam.htm) describes morning Tivano building toward Lecco, a lull, a visible northward haze front with the Breva, weaker but fairly regular flow between Argegno and Brienno, and patchy evening montivi. It reports strong Breva days around 37 km/h. [Waterwind's local sailing guide](https://www.waterwind.it/new/it/windsurf/articoli/218-lago-di-como-che-vento-fara.html) describes gusty flow descending from the western mountains under particular upper winds. Use those as distinct kinds of day. Surface reports do not establish wind speeds at flight altitude. All tuning ranges below are game design proposals.

### Model the lake in connected layers

**Day and branch.** Store a reproducible day with prevailing wind aloft, pressure trend, cloud shading, lake temperature and previous hours of land heating. Use a smoothed land–water temperature contrast with thermal lag to drive the breeze. Let overcast interrupt it. Trace centre lines for Como, Lecco and the upper lake, with signed distance along each, cross-lake position, width and nearby valley mouths precomputed on a grid. Drive flow along each tangent using end-to-end pressure differences and channel resistance. Balance mass flux at Bellagio, allowing vertical exchange, then blend vectors smoothly at the fork. A front travels up each branch with its own arrival time and depth. Preserve actual local time. Offer sandbox starts just before a change and a reproducible fair-weather opening exercise.

**Terrain.** Precompute directional horizon, crest distance, relief and gaps at several scales out to roughly 4 km. Interpolate adjacent wind sectors. Use the wind component perpendicular to a ridge and atmospheric stability to decide how much goes over versus around. A useful control is the ratio of cross-ridge speed to buoyancy frequency times effective ridge height in stable air. Low ratios favour blocked flow and gap jets. Handle neutral and convective air separately. Steer around headlands and accelerate along exposed shoulders. Keep friction tied to ground clearance and the inversion tied to absolute height.

**Lift, lee and recovery.** Build a broad lift band upstream of the crest, carry momentum over the top, then put descending air downwind. In strong cross-ridge flow let a separated shear layer extend over a quieter pocket, with intermittent rotating eddies along its boundary and a recovery zone farther out. Place the wake in crest-relative coordinates. Scale length by relief, stability and speed. Use a streamfunction in vertical sections for linked horizontal reversal, lift and sink. Fade at the sides, test for ground penetration and excessive divergence, and keep narrow points distinct from long ridges. Along-ridge wind should largely switch this mechanic off. In stable, strong flow, add damped standing waves farther downwind only after the first wake plays well.

**Rhythm.** Limit simultaneous events. Keep broad stretches smooth. On an active day, aim for a consequential decision every 1–3 minutes. A band 400–1,200 m wide takes roughly 19–57 seconds to cross at cruise. Add smaller 150–400 m eddies inside its margins for bow-first shear and tail response. Move gusts with the local mean, grow them in shear and decay them in shelter. Anchor terrain features while the air inside them moves. Seed the field by day, place and time so waiting, replay and multiplayer agree. Retain thermals, clustering releases along heated faces. Tie rain downdrafts and spreading outflow to the visible moving curtain on convective days. Avoid feeding the storm's own outflow back into its steering wind.

**Altitude.** Make the breeze depth follow mixing and inversion. A shallow cool layer can give a strong low ride and a smooth contrary current higher up. A deep mixed day can carry rough air through 600 m. Give the high route a real climb and descent from a common departure. Test whether riding windward lift lets the ship clear a shoulder earlier or retain speed at fixed power. If it does neither, inspect elevator effort, drag and energy balance before introducing any lift bonus.

**Implementation cost.** Cache terrain and broad horizontal winds on tiles at a handful of heights, refine wake boundaries locally, and interpolate between deterministic time slices. Keep expensive vertical and hull calculations out of the 4,096 water samples. Expand the water texture range before adding stronger winds. First keep the eight hull probes. Compare against additional centre and quarter-length samples on recorded crossings before changing force integration. Budget against the existing 30 Hz worker and measure browser frame time. Save seed and phase in checkpoints and keep a common evaluator for physics, instruments, water and forecast generation.

### Let the crew get ahead of the ship

- **Before departure**, replace sample calendar weather with a forecast from the same day model. Show likely wind source and speed range by branch, timing of the change and a rough upper-air report. Leave individual eddies uncertain.
- **From the bridge**, show the advancing rough-water boundary, haze line, streamer direction and low scud. At cruise, a cue 600–1,200 m away gives roughly 28–57 seconds to act. Let engine note, rigging and actual heel communicate loading. Keep the horizon usable.
- **At navigation**, put recent measured drift vectors with time and height on the chart. Show heading and track separately after a fix, with ground progress toward the next waypoint. Use wind *from* on the compass and arrows pointing *toward* on the chart, with explicit legends. Give altitude crew a short vertical-air trend alongside actual climb. Distinguish a surface cue from conditions aloft.
- **At the controls**, retain the assistants. Show sustained rudder and elevator demand and remaining authority. A good captain can order a crab angle or climb early. Slowing reduces distance travelled during a decision but costs steering authority. Avoid arbitrary control failures.
- **On arrival**, reward measured results. Compare cross-track error before and after a correction on a straight leg, credit an already good intercept, and score a stable first approach. For glass negatives, measure sustained acceleration at the gondola. For urgent proofs, record time. Show where time was gained or lost and replay the track against the observed wind. Keep ordinary delivery possible after a go-around.

### Prototype and acceptance tests

1. **Argegno–Brienno out and back.** Build one headland, one readable wind shadow and the exposed channel first. Target an 8–15 km/h difference in useful wind over 2–4 km on active days. At 76 km/h airspeed, a 3 km passage into 20 km/h of wind takes 193 seconds. A sheltered 3.2 km passage into 8 km/h takes 169 seconds. The same return favours open water by about 25 seconds. Verify with actual turn and acceleration costs. Reverse wind and confirm the preferred line switches. Keep a calm control day.
2. **Bellagio–Mandello.** Run the same departure twice, changing inversion depth and upper wind. Offer three viable tactics, climbing early, going wide or following a shoulder and escaping before the lee. Require at least two to win under different conditions. Test a forecast shower with visible outflow separately. Check both approach directions for achievable mooring and a clear escape.
3. **Instrument and playtest.** Log along-track speed, drift, altitude, actuator demand, gondola acceleration, fuel, minimum clearance and arrival attempts. Compare a direct pilot, a pilot reacting to current wind and one anticipating visible boundaries under identical seeds. Aim for a 10–20% advantage on the contested leg after detours. Ask new players to predict which line will pay before the return flight and explain what they saw. If they cannot, improve the cues first. If they can but always choose the same line, change the wind geometry or costs. If they can and the controls cannot execute it, widen the band or increase warning distance.
