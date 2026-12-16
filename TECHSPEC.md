# Zeppelin technical specification

Draft 0.2 · Home LAN demo · Companion to [GAMESPEC.md](GAMESPEC.md) v0.1

**First milestone.** Six computers share one flight on the home LAN. One browser runs the authoritative simulation in a dedicated Web Worker and also displays a playable station. Five guest browsers each connect directly to that host using WebRTC. All six can observe any of the first five stations. Solo uses the same worker with no peers.

The game specification defines the experience and acceptance IDs. This draft replaces the proposed WebSocket gameplay transport in GAMESPEC §11 and brings six-player testing forward to the first build. Timing and performance figures are provisional.

## 1. First playable session

1. Open the game on each computer. One player selects **Host flight** and shares the room link. The other five join with display names. The host admits guests and sees connection and asset readiness individually.
2. Start in a stable cruise over a short lake route. Give each player an independent station selector. An observer can look around, pan a chart and request control without changing anyone else's view or operating the ship.
3. Allow five operators and one observer, or any mix with fewer operators. The sixth player can take over any station by handoff. Hosting grants no automatic captain or station rights. Reject a seventh participant with a clear room-full message.
4. Keep the hosting tab open and visible. Guest departure does not stop the flight. Warn the host before intentionally ending the session.

| Key | Station | First working view and action |
|---|---|---|
| 1 | Captain | Panoramic view, mission goal, clock, crew assignments, alarms and reported readings. Issue a heading or altitude order and see its acknowledgment |
| 2 | Helm | Forward view, compass, airspeed and turn rate. Steer or set heading hold |
| 3 | Altitude and attitude | Horizon, altitude, vertical speed and pitch. Adjust elevator or set altitude hold |
| 4 | Engineering | Four engine gauges, fuel and temperature. Adjust common or individual power |
| 5 | Navigation | Paper chart, known departure fix, clock and sighting window. Plot a bearing, mark a waypoint and share a proposed course without a live position marker |

The captain sees the navigator's shared estimate with its timestamp. Full fixes and drift modelling follow in stage B. Damage control and both lookouts retain keys 6–8 for later stages. Observation is a permission on every view, so it needs no dedicated sixth station.

## 2. Connecting the browsers

Use a star with five peer connections. Each machine draws its own scene from local assets and received state. No video streaming or guest-to-guest links are needed.

```text
Host computer                                   Five guest computers
  Simulation worker  <-->  host tab  <-------->  guest tabs
     30 Hz                 local UI    WebRTC    independent views
                           peer hub    x 5
```

**Recommended home setup.** A small LAN helper serves the built files and forwards WebRTC setup messages over a same-origin WebSocket. Run it on the host computer or an existing home server. Use one configurable HTTP port for the link, for example `http://192.168.1.42:9341/`. The helper pairs each guest with the host using a room code and private host token. It forwards offers, answers and ICE candidates, then leaves gameplay entirely to the browsers. Established peers can keep playing if signaling stops, provided their assets are loaded. New joins and renegotiation require signaling again.

**Browser-only alternative.** With the game already loaded on all machines, collect ICE candidates to completion and exchange one offer and one answer per guest by copy and paste. This removes the live helper at the cost of five manual pairings and repeating setup on reconnect. Keep this as an optional mode. A room code alone cannot carry the connection details.

Bundle all assets locally. Start with no external ICE servers and test with internet disconnected. Direct LAN connections depend on browser and Wi-Fi configuration. Show separate errors for page loading, signaling and peer connection failure. Test actual peer connectivity before building the scenery. If direct links fail on the target network, consider an explicit WebSocket relay through the helper while keeping authority in the worker.

Use the local HTTP setup only on a trusted home LAN. Keep the helper private and restrict origins. For unattended hosting or survival across host-tab closure, the fallback is to move the same simulation package to a standalone Node process.

Implementation references include [MDN on WebRTC signaling](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity), [MDN on Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) and [Chrome's page lifecycle guide](https://developer.chrome.com/docs/web-platform/page-lifecycle-api).

## 3. Software boundaries

Use an npm workspace, strict TypeScript and a supported Node.js LTS release. Pin the runtime and lock dependencies at implementation time. Use Vite to build static assets, Node HTTP plus `ws` for the LAN helper, Three.js with WebGL2 for scenery, HTML/CSS for station panels and SVG for the chart and instruments. Use Vitest for simulation and protocol tests and Playwright for browser flows.

| Proposed path | Responsibility |
|---|---|
| `packages/sim` | Fixed-step ship, weather, damage, sensors, assistants, navigation and mission rules. No browser, socket, filesystem or wall-clock dependencies |
| `packages/contracts` | Versioned message and content schemas, unit conventions, public instrument readings and station view types |
| `apps/client/host.worker.ts` | Lobby, permissions, authoritative clock, command validation, simulation, snapshot construction and campaign saves |
| `apps/client` | Peer connections, worker bridge, input, interpolation, station selector, scene, chart, orders, sound and accessibility |
| `apps/lan` | Static files and room signaling only |
| `content` | Ship, calibration, region, landmark catalogue, weather, manifests and five mission definitions |
| `tools` | Offline map build, mission checks, scenario runner and replay diagnostics |

The host tab owns the peer connections. Bind each incoming message to its connection identity and forward it to the worker via `postMessage`. The host player's commands take the same validation path locally. Route each filtered worker response to its intended recipient. Keep rendering and asset decoding off the simulation thread. Measure main-thread stalls because they can delay forwarding even when physics stays smooth.

Proposed developer commands are `npm ci`, `npm run build`, `npm test` and `npm start` for the LAN helper. Only the machine running the helper needs Node.

## 4. Simulation contract

**Clock.** Advance at 30 Hz with a monotonic accumulator and fixed 1/30 s steps. Publish every third tick. Limit catch-up to five steps per event-loop turn. On laptop sleep or a long stall over one second, pause, clear accumulated time and require host resume. Use simulation ticks for physics, repairs and objectives. Keep connection timeouts on monotonic real time even during pause. Mission lighting may advance on its own authored curve.

**Coordinates.** Use double-precision east, north, up metres relative to the region origin with elevation referenced to MSL. Use seconds, kilograms, radians and m/s internally. Heading is clockwise from north. Convert to Three.js coordinates as (east, up, −north) relative to a nearby render origin. Test cardinal headings, chart projections and altitude against shared fixtures.

**Step order.** For tick N, consume queued commands in worker receipt order, resolve leases and orders, then run assistant decisions from the previous instrument readings. Sample weather, advance systems and integrate motion. Resolve ground contact, faults, repairs and objective transitions. Commit mass changes once, refresh sensors and produce events and any due snapshots. A transfer completed this tick affects flight forces on the next tick.

- Integrate linear and angular velocities using semi-implicit Euler and normalize the attitude quaternion each step. Compute forces from air-relative velocity. Sample nose, tail and centre for differential airflow. Apply thrust at four engine offsets and model pitch from distributed lift and weight.
- Track 12 cell gas masses, temperatures and capacity-limited volumes using §6.2 of the game spec. Use gross displacement for buoyancy and include gas once in total gravitational and inertial mass. Track each ballast tank, fuel and cargo separately. Recalculate trim at departure for the actual atmosphere and manifest.
- Model engine response lag, cooling, temperature, fuel flow, health and asymmetric power. Faults affect individual systems. Timed inspection and repair jobs compete for teams and supplies. A patch reduces future leakage and leaves lost gas depleted.
- Sweep a chain of hull cross-sections along the 150 m envelope against terrain and water between poses. Include low gondola points. Test ridge contact at the bow while the centre remains clear. Separate collision clearance from the instrument estimate.
- Use seeded smooth noise, altitude layers and terrain terms for wind. Use independent random streams for weather, observations and encounters so an extra sight cannot change a storm. Record seed, content version and accepted tick-stamped inputs for same-build test reproduction.

## 5. Network and crew rules

Session phases run from lobby through briefing, flight and debrief, with a resumable pause during flight. The host manages the session. The mission leader authorizes objective actions. Neither role grants another operator's controls.

Start with JSON and two RTCDataChannels per guest. Use reliable ordered delivery for joins, leases, orders, chat, discrete actions and resynchronization. Use unordered delivery with zero retransmissions for continuous axes and snapshots. Discard old sequences and ticks within each view generation. Include the view generation in reliable station changes and snapshots so delayed packets cannot overwrite a new panel. Check `bufferedAmount` before queuing frequent updates. Reject mismatched protocol or content versions before joining. Send a complete permitted view on join, station change and reconnect. Start with full filtered snapshots at 10 Hz. Measure bytes and queue depth before adding compression or deltas.

| Message family | Required behaviour |
|---|---|
| Join / resume | Exchange version, name and code or private resume token. Return crew ID, session ID, roster, role and phase |
| Observe / claim / handover | Distinguish viewing from operating. Return owner and lease generation for each station |
| Continuous input | Carry station, generation, sequence and normalized axes. Send changes and refresh held inputs at 20 Hz. Apply latest valid value per axis per tick |
| Discrete action | Carry unique action ID, sortie ID and typed parameters. Acknowledge with applied tick or rejection reason. Cache results per crew member for the sortie so retries cannot spend resources twice |
| Snapshot | Include tick, last processed input sequence, render pose, shared status, permitted instruments, chart work, orders and objective state |
| Crew event | Sequence orders, replies, contact reports, alarms, preset messages and text chat. Include timestamp and quality where relevant. Restore recent log on resume |

For example, the helm sends a request such as

```json
{"type":"axis","station":2,"generation":7,"seq":104,"rudder":0.25}
```

The worker uses the identity bound by the host bridge. Validate phase, ownership, generation, sequence, finite value, range and applicable system limits. Reject stale input after a handover. Keep only the newest unsent snapshot when a client falls behind. Preserve action results and crew events. Interpolate poses about 100 ms behind the host simulation. Animate local wheels immediately and reconcile instruments from snapshots.

### Handoff and loss of connection

- One manual lease per station and at most one per player initially. Switching the view is immediate. A successful switch of control atomically releases the old lease and claims the new one. A failed claim leaves the old lease visibly active until explicitly released. Allow observation, requests, owner approval and logged host intervention for abandoned stations.
- On release, blend toward the last accepted hold or capture current heading, altitude or power when no target exists. Limit control rates. Assistants report impossible orders and require explicit consent for scarce resources.
- After 300 ms without renewed manual axis input, ease toward safe hold even if the connection still appears live. Preserve persistent setpoints. Detect dead connections with heartbeats. Reserve a disconnected operator's lease for 5 seconds, then release it to the assistant. Invalidate old connection input on resume and send fresh state. After expiry the player must reclaim control.
- If all five guests leave, the host can continue solo. If the host operator steps away while leaving the session open and no one remains active, pause for up to 120 seconds before expiring the empty session.
- A worker separates simulation from drawing but cannot guarantee continuous background execution. On host page hide, request a recovery pause, clear transient controls and notify peers. On return, verify heartbeats, send a fresh snapshot and require host resume. A frozen page may miss the notification. Guests freeze their displays and disable inputs after two seconds without a host heartbeat. Send heartbeats even while paused.
- Closing, reloading or losing the host tab ends the live simulation. Give guests a reconnect window of 120 seconds for temporary network loss, then return to lobby. Never elect a replacement host in the first build. Completed campaign results persist.

- Solo can pause directly. In co-op the host proposes pause and all connected players agree. Freeze mission time during pause, clear transient inputs and require fresh controls on resume.

## 6. World, navigation and presentation

Build the height field, tiled meshes, shoreline, chart and landmark IDs from one region definition. Begin with a fictional lake bend, town, church tower and headland. Expand toward 60 × 45 km after profiling. Record source, attribution and redistribution terms for each imported dataset. Terrain and art still need production.

Load the chart, coarse region and nearby detail first. Stream ahead, instance trees and buildings, and retain coarse tiles until replacements arrive. Keep one scene and switch fixed cameras. Use cel shading, atmospheric depth and scalable cloud detail. Share cloud density parameters and time with worker visibility queries. Compare ground visibility from below, within and above clouds on both quality settings.

**Navigation boundary.** Only the scene adapter receives render pose. The chart and navigator assistant take the known starting fix, measured heading, airspeed, time, estimated wind and player observations. Enforce this with separate input types and tests. A cooperative browser can inspect render data, so this protects gameplay during ordinary use.

Plot reciprocal bearings from manually identified landmarks. Advance dead reckoning with observed air velocity plus estimated wind. Grow uncertainty with elapsed time and poor intersection angles. Share time-stamped fixes and undoable annotations. Use one celestial model for sky rendering and sight reduction. One sight yields a line. Combine independent constraints at a common time and test the 1–3 km favorable fix target. Restrict true-position overlays to unscored practice and report actual errors at debrief.

Provide keys 1–8, keyboard alternatives to dragging, scalable labels, numeric gauges, reduced shake, per-channel volume and visible equivalents for audio alarms. Test at 1280 × 720 and 1920 × 1080. Keep common status concise. Send detailed readings through station panels and deliberate crew reports.

## 7. Mission data and saves

Extend the JSON example in GAMESPEC §11.4 with versioned objective IDs, prerequisites, action envelopes, trigger conditions, outcome rules and allowed seeds. Validate references, units, bounds and reachable objective dependencies at build time. Run scripted routes and human playtests for seed viability.

| Mission | Distinct implementation test |
|---|---|
| Morning Dispatch | Two-landmark fix, 12–16 km route, delivery and recovery. Skipping navigation gives partial credit |
| The Windward Shore | Compare sheltered and exposed routes under layered wind. Verify a viable diversion |
| Above the White Sea | Verify available celestial sights, cloud crossing and a clear descent corridor for every seed |
| The Broken Engine | Trigger the authored engine fault independently of optional encounters. Check rescue mass and reduced-power return |
| Lights Across the Lake | Track delivery, acknowledgment, changed trim and primary or alternate return under night conditions |

For transfers, check zone, clearance, authorization and stability every tick. Start with 15–45 m AGL, ground speed below 2.22 m/s and vertical speed magnitude below 0.5 m/s. Pause progress outside the envelope and display the failed condition. Commit each objective and payload change once. Test whether a crew can actually slow down and stay inside the zone in local wind.

Save unlocks, accepted partial outcomes, results, seeds and content versions in one versioned IndexedDB transaction in the host browser. Use a consistent host URL and browser profile across sessions. Provide JSON export and validated import for moving progress between origins or computers. Surface save failures and allow retry. Reset the ship from its manifest on every attempt. Store display and audio preferences per browser. Defer mid-flight saves.

## 8. Delivery and verification

**First connection test, before flight controls.** Start the host worker with a scripted turn and a visible tick counter. Connect five other physical computers on the intended LAN. Let all six observe the same station, then select different views. Check matching state at the same tick, independent cameras, denied observer inputs, a guest reconnect and a rejected seventh join. Simulated clients can supplement this test. Require the six-machine run to pass before accepting stage A.

| Stage | Playable exit test | Acceptance coverage |
|---|---|---|
| A · Six-computer sandbox | Fly solo and with five operators plus an observer. Share a course, issue and acknowledge an order, turn, climb and change power. Hand helm to the observer, disconnect a guest and test host visibility pause and resume | FL-01, FL-04–08, UI-01, early MP-01–02 |
| B · Weather and chart | Detect crosswind drift with two landmarks, correct it and repeat with obscured ground | FL-02–03, NAV-01–02 |
| C · LAN delivery | Complete Morning Dispatch solo and with a crew using orders and chat. Race claims, reconnect, retry a transfer and verify exactly one delivery | MP-01–02, OBJ-01 |
| D · Survival and sky | Fly through a fault with assistants, repair a leak, take sights and test limited fictional encounters | SP-01, DMG-01, NAV-03–04 |
| E · Campaign | Complete all missions solo and co-op, check replay, alternate seeds, accessibility and performance | CAM-01–03, PERF-01 |

**First engineering checkpoint.** Run a ten-minute still-air scenario headlessly and inspect heading, altitude, fuel and mass trends. Replay the same inputs with one and six participants. Compare authoritative states at equal ticks. Then have the crew fly without a script and explain why the ship turned or climbed. Use their answers to tune the instruments and handling.

**Load test.** Run a 40-minute cloudy flight with six computers including the playing host. Record hardware, browser, resolution, frame times, tick duration, scheduling lag, memory, traffic and input acknowledgment latency. Aim for 30 Hz simulation with no accumulating backlog, 95th-percentile tick work below 16 ms, LAN acknowledgment under 100 ms at the 95th percentile, and 30 fps on the slowest intended desktop with 60 fps on capable hardware. Repeat during terrain streaming and a Wi-Fi reconnect.

**Decisions to revisit after the sandbox.** Confirm the helper or manual pairing workflow, baseline the slowest household GPU, choose geographic assets, and use measured handling and visibility to set mission tolerances. The first test needs no finished map, external services or final artwork.
