# Lake Como wind — remaining work

Checkpoint · 18 December 2026

**Start with a human out-and-back flight from Argegno.** The simulation rewards route choice in a controlled test. The open question is whether a player can spot the better route from the gondola, predict when the advantage will reverse, and act in time. Keep section 4 deferred during this first playtest.

## What is already working

The [original review](wind-gameplay.md) records the old measurements and design goals. The live model now includes connected lake branches, moving Tivano and Breva fronts, evening drainage, a Menaggino jet, variable mixing depth, rain outflow, ridge lift, crest acceleration, lee rotors, standing waves and moving gusts. The ship still samples eight hull corners. Existing water, boats and flags use the updated wind field.

At the last checkpoint, 108 automated tests passed, the production build succeeded, and the browser smoke check reported no errors. Four additional clocked deliveries succeeded. These results establish a baseline for the next tuning pass.

| July 15 test | Result | What remains uncertain |
|---|---|---|
| 4 km Argegno reach, 15:00, 200 m, 76 km/h ordered airspeed | West bank saved about 27 seconds southbound. Open water saved about 16 seconds northbound. | The pilot knew the wind and position. Both flights used the same gates. Can a person find the advantage without the survey? |
| Argegno to Como | 663 seconds at 07:00 and 1,100 seconds at 15:00 | Can a player judge the approach and braking point in both winds? |
| Mandello, 15:00 | 1,061 seconds on the low route and 1,157 seconds on the upper route | Different starting heights and preset training currents prevent a fair comparison of climbing costs. |

## Next playtest and tuning pass

### 1. Check route choice and rhythm

- [ ] In free flight, set 15 July 2026, 15:00 Rome time, default weather, 200 m above the lake and 76 km/h. Fly south from Argegno toward Brienno, then reverse. Compare the western shore and open channel. Use the [test course](../checks/wind-passage.mjs) for exact gates and waypoints.
- [ ] Before the return, ask the pilot which line they expect to win and why. Log the first cue they noticed, time available to turn, elapsed time, altitude deviations and unwanted corrections. Try with the assistants on first. Check the survey after the flight.
- [ ] Repeat at 07:00 for the opposite breeze and around 11:00 for a lull. Try another date. Check whether a shorter line becomes attractive in calm air and whether the same bank wins too often.
- [ ] Compare a direct line, a pilot reacting to drift and a pilot anticipating the next boundary. The original design goal was a 10–20% time advantage on the contested leg after detours. The automated regression currently guards a smaller margin of 6% over the faster time. Report both times and the arrival error.
- [ ] Preserve quiet stretches. If players spend the whole flight correcting, inspect the duration and spacing of gusts. If they see a boundary too late to turn, measure turning distance before changing wind strength. Record missing cues for section 4.

### 2. Check terrain, altitude and storms

- [ ] Fly the western ridge near chart north 2,700 m in both directions. Compare windward lift, crest speed, lee sink and recovery at several clearances. Check whether lift helps the ship clear a shoulder or retain speed at equal power. Record pitch, roll, elevator demand and minimum hull clearance.
- [ ] Start two free flights at the same place and height near Bellagio. Change only the inversion and stability. Compare climbing early, staying low and taking a wider route to Mandello. Include climb, descent, fuel and braking. Look for conditions where each tactic earns its cost.
- [ ] Run Passing shower near Argegno and Sunbreak at Bellagio. Follow the rain centre and edge over time. The outflow uses the overall layer footprint, while visible rain also has fine structure. Check for strong impulses well outside visible rain, abrupt changes at layer boundaries and downdrafts from rain ending aloft.
- [ ] Check evening valley mouths and the Menaggio–Varenna crossing on several dates. Add regression cases for local jets, evening drainage and long flights spanning a date boundary. Current synthetic ridge tests cover more extreme flows than a pilot may actually encounter.

### 3. Protect arrivals and performance

- [ ] Try both approach directions at Como and Mandello, then Bellagio diversions and small mail stops. Check go-arounds and low-speed control. The first test pilot stopped short into a headwind. The revised pilot allows for headwind while coasting, and the model reduces wind near low shorelines. Watch for edges that feel abrupt or make every shoreline equally calm.
- [ ] Verify Race the Train and campaign deliveries under the live clock. The four clocked checks cover only Como and Mandello. A successful scripted landing relies on precise position and wind information.
- [ ] Measure frame times and worker tick rate on a cold start, crossing a new ridge, switching weather and joining a long LAN flight. Check for pauses during terrain cache fills and the 200 m water-grid refresh. Compare host and guest flags, boats, water and ship motion after a reload. The browser smoke test did not measure sustained frame rate.

## Deferred scope

**Section 4 — player information and visual cues.** Leave this work for a separate pass. The diagnostic survey is a development tool. The current cockpit still reports wind in metres per second. When resumed, use km/h for wind and drift, distinguish heading from ground track and vertical air from ship climb, show control effort, and add time-stamped wind observations to navigation. Replace sample calendar forecasts with branch and altitude forecasts from the same day model. Check that water, haze, flags, boats, low clouds and rain give useful advance warning without revealing exact future gusts.

**Mission rewards and debriefs** were outside the implementation request. Preset 02 still accepts any heading or altitude order change after a drift fix. A later pass could score improved interception, stable arrivals, time, fuel or cargo comfort. Decide scoring separately from wind tuning.

## Reproduce the checks

Run from the repository root.

| Command | Purpose |
|---|---|
| `npm run dev` | Open `/checks/wind.html` on the printed Vite URL. Change reach, height, time and weather. Click the map to move the vertical section. Arrows point downwind. Values are point samples in km/h. |
| `node checks/wind-audit.mjs` | Compare hull samples along routes, steep terrain and hands-off departures. The parallel-line calculation assumes ideal drift correction. |
| `node --test test/breeze.test.js test/ridge.test.js test/wind-passage.test.js` | Check lake circulation, terrain, weather coupling and the full-physics route reversal. |
| `node checks/wind-deliveries.mjs` | Run four clocked deliveries with the test pilot. This is separate from the default test suite. |
| `npm test` and `npm run build` | Run all unit and integration tests and rebuild the game. |

**Clock matters.** Supply `worldTime` and advance it with the flight when testing live wind. Calls without a clock retain the older practice field. See [the pilot](../checks/pilot.js) for an example. The model uses SI units internally. Multiply wind components by 3.6 for km/h.

## Before distributing

- [ ] Update the [flight handbook](../README.md#terrain-and-weather). Its fixed upper-layer heights and fixed-morning sunlight description are stale for live flights.
- [ ] Decide whether to ship the survey. The current `dist/wind-survey.html` was bundled manually and can disappear on the next build. The source under `checks/` works with Vite. Add a repeatable build step if a standalone copy is wanted.
- [ ] Refresh the intended LAN distribution archives and test a clean extraction. The previous ZIPs predate the wind changes.

## Code map

[Conditions](../src/conditions.js) sets the solar clock and daily envelopes. [Breeze](../src/breeze.js) handles branch flow, vertical mixing, local jets and rain. [Ridge](../src/ridge.js) handles exposure, wakes, waves and gusts. [Wind](../src/wind.js) combines them with shoreline shelter and thermals. [Weather](../src/weather.js) resolves layers. [Simulation](../src/simulation.js) samples the hull and [flight](../src/flight.js) applies the forces.
