# ZEPPELIN
## Game design specification & five-mission demo campaign

**Version:** 0.1 — playable demo design  
**Status:** Proposed specification; numerical values are initial tuning targets, not historical specifications.  
**Platform:** Desktop web browser  
**Genre:** Cooperative airship simulation / atmospheric adventure  
**Players:** 1–6, solo or online cooperative PvE  
**Setting:** An alternate-history Northern Italy, circa 1900–1925  
**Scope:** One fixed, non-upgradable Zeppelin; one regional map; five replayable missions.

---

## 1. High concept

Players operate a large rigid airship over a beautiful, stylized Northern Italy during an ambiguous early-industrial conflict. They steer, manage altitude and trim, maintain engines, navigate with imperfect instruments, repair damage, defend the ship and make decisions as a crew.

The player does not directly control an avatar. The airship is operated through a set of **hard-coded, instantly switchable station views**. Every station has its own instruments, controls, external viewpoints and responsibilities. There is no first-person roaming, character movement, ship interior traversal or physical station interaction beyond the station interface.

The world is not a backdrop. Mountains, valleys, clouds, winds, daylight and hostile activity continuously change the decisions the crew must make. A quiet crossing of a lake can become a struggle to maintain altitude, determine position or save a damaged ship.

**Design promise:** Fly a beautiful, vulnerable machine through a living sky, and bring it home through skill, observation and cooperation.

### 1.1 Design pillars

1. **The ship is a shared machine.** Every operator affects the same airship. The best outcomes emerge from coordinated decisions rather than isolated minigames.
2. **Weather is gameplay.** Wind has three dimensions, varies with height and terrain, and can be exploited or feared. Clouds change both visibility and tactical choices.
3. **Navigation is earned.** The chart does not show the true player position by default. The crew must work out where it is.
4. **Beauty creates stakes.** Peaceful low-altitude flight, dramatic clouds, villages and mountain scenery are rewards in their own right. Danger matters because it interrupts something worth enjoying.
5. **Survival over destruction.** Combat is a source of pressure and persistent consequences. Returning with a crippled ship is a legitimate victory.
6. **Realistic relationships, forgiving controls.** Model causality and trade-offs; abstract repetitive procedures and unnecessary calculations.

### 1.2 Non-goals for the demo

- No first-person walking, avatar customization, or physical crew pathfinding.
- No ship upgrades, skill trees, component purchases, crafting, economy or ship selection.
- No competitive PvP, persistent online world, or multiple player-controlled ships in one session.
- No full fluid dynamics, engineering-grade flight model, or historical reconstruction of a particular airship.
- No large-scale bombing campaign or detailed ground-combat simulation.
- No mandatory voice chat, VR, mobile-first interface or downloadable game client.

---

## 2. Player experience and session structure

### 2.1 Core loop

```mermaid
flowchart LR
    A[Mission briefing] --> B[Route and weather planning]
    B --> C[Departure and trim]
    C --> D[Cruise, navigate and observe]
    D --> E[Respond to changing conditions]
    E --> D
    E --> F[Perform mission objective]
    F --> G[Return or divert]
    G --> H[Debrief and next mission]
```

The player receives an objective and imperfect intelligence, selects a route and initial operating settings, flies the mission, responds to emerging conditions and returns to a designated recovery area. Each sortie should contain periods of relatively low workload and short periods of concentrated activity. The game should not manufacture a crisis every few minutes.

### 2.2 Nested gameplay loops

| Timescale | Loop | Example |
|---|---|---|
| Seconds | Observe → operate → observe response | Adjust elevator; watch pitch and vertical speed settle. |
| 1–3 minutes | Diagnose → coordinate → correct | Identify drift, estimate wind, request a new heading. |
| 3–10 minutes | Plan → commit → reassess | Choose whether to cross a cloud layer or follow a valley. |
| Entire sortie | Complete objective → preserve ship → recover | Deliver cargo, protect lift reserves, return safely. |
| Across missions | Learn → apply → combine | Use skills introduced in earlier sorties under harder conditions. |

### 2.3 Pacing

- Target sortie length: 20–40 minutes, excluding briefing and debrief.
- Routine cruising may remain quiet for several minutes at a time.
- No default fast travel or simulation time compression in multiplayer. Initial map distances and mission legs are designed around actual game time.
- Solo play may pause; multiplayer pause requires host action and crew agreement, except for connection recovery or lobby state.
- Briefing and debrief may be skipped on replay. Mission 1 is a playable introduction, not a mandatory lengthy tutorial overlay.

### 2.4 Rewards and replay

The demo rewards mission completion, safe recovery, accurate navigation, good resource management and optional objectives. Scores are descriptive, not a currency. The next mission unlocks after completion or an explicitly accepted partial outcome. The campaign menu permits replay of unlocked missions and an optional practice flight.

The same ship and equipment are available from Mission 1 to Mission 5. Resources and serviceable equipment reset at the beginning of each mission according to that mission's fixed load manifest. There is no permanent loss, upgrade, or mechanical advantage earned by replaying. Ship logs and campaign results may persist locally or in the host's save.

---

## 3. Setting and world

### 3.1 Region

The demo takes place in a recognizable but selectively fictionalized Lake Como region. Real geographical silhouettes inspire the terrain; fictional settlements, airship facilities, forts and contested airspace may be placed to serve mission design. The conflict is deliberately ambiguous, with fictional factions and no requirement to reproduce a particular historical campaign.

**Initial world target:** approximately 60 × 45 km of playable terrain at consistent, near-real-world scale. Exact boundaries depend on terrain generation and performance tests. At 80 km/h in still air, a 20 km leg takes about 15 minutes. Campaign objectives are clustered accordingly; the demo is not a tour of all Northern Italy.

Key environment types: narrow lake arms, steep wooded ridges, open valleys, shoreline towns, railway corridors, industrial works, alpine meadows and mountain passes. Waterways and prominent features must be identifiable from the chart and from the air.

Future regions could include Lake Garda, the Po Valley, the Dolomites and Venice, but none is required for the demo.

### 3.2 Visual direction

Stylized 3D with deliberate cel shading, readable silhouettes, restrained outlines or shadow bands, painterly terrain colors and atmospheric depth. Avoid photorealistic satellite imagery as a final surface treatment and avoid the appearance of a conventional flight simulator.

Prioritize what the world looks like from roughly 30–300 m above local terrain: roof shapes, street patterns, church towers, stone walls, boats, rail lines, smoke and vegetation. Higher-altitude views should simplify gracefully into broad landforms, cloud layers and recognizable landmarks. Do not use a generic elevated landscape composition for all viewpoints; the horizon and apparent motion should respond to the actual ship pose and station camera.

The palette changes with sun angle, weather and season-like atmospheric conditions. The game should support bright morning flight, hazy afternoon light, moonlit landscapes, dense fog and a brilliant sky above cloud. The interface combines brass, enamel, glass, wood, paper and mechanical typography without sacrificing legibility.

### 3.3 Environmental readability

Landmark recognition is a mechanic, not decoration. Give important features distinctive silhouettes and chart symbols. Smoke plumes, flags, rippling water, moving cloud banks and vegetation offer imperfect indications of local airflow. Sound conveys engine load, rain, creaking framework, propeller changes and nearby hazards. Key audio cues have equivalent visual indications.

### 3.4 Airspace and terrain

Terrain collision uses the actual world elevation and airship envelope, not just a point at the center of the ship. Instruments distinguish altitude above mean sea level (MSL) from clearance above local ground (AGL). AGL is not a magically exact instrument in the normal navigation mode; visual lookout and known chart elevations matter. An accessibility/practice option may show estimated clearance.

Airspace hazards and weather patterns are defined per mission. The world boundary is communicated on the chart and through briefing instructions; it is not intended as an invisible surprise wall.

---

## 4. The demo Zeppelin

### 4.1 Fixed ship configuration

A fictional medium rigid airship, provisionally named **Z-01 _Meridian_**, serves as the sole playable ship. The machine is inspired by early rigid airships but its dimensions, capacities and instruments are balanced for playability.

| Characteristic | Starting design target |
|---|---|
| Hull | 150 m long, approximately 17 m maximum diameter |
| Lifting gas | Hydrogen; 12 independently tracked gas cells; nominal maximum gas volume about 22,000 m³ |
| Propulsion | 4 independently controlled piston engines and propellers |
| Cruise airspeed | 70–85 km/h |
| Maximum sustained airspeed | Approximately 100 km/h under favorable low-altitude conditions |
| Normal operating altitude | 300–2,000 m MSL, subject to terrain and weather |
| Upper operating region | Around 3,000–3,500 m MSL under favorable load and temperature; not a hard invisible ceiling |
| Primary controls | Rudder, elevators, engine commands, fore/aft ballast release and gas valves |
| Defensive stations | Two fixed lookout/gun viewpoints, each with limited field of regard |
| Crew | 1–6 human operators; automatic assistants cover unoccupied functions |

### 4.2 Illustrative load manifest

The following numbers establish a coherent starting point for model implementation and tuning. At the reference condition (sea level, 15°C, 20,500 m³ of occupied gas volume), net gas lift is about 23.4 tonnes of equivalent mass. Hydrogen mass is already accounted for in net gas lift and must not also be subtracted as payload weight.

| Item | Mass |
|---|---:|
| Dry ship and installed equipment | 17,000 kg |
| Crew and standard supplies | 600 kg |
| Fuel | 1,800 kg |
| Water ballast (fore and aft) | 2,200 kg |
| Mission cargo | 1,800 kg |
| **Total non-gas mass** | **23,400 kg** |

The example is approximately statically neutral at the reference condition. Actual mass, gas fill, buoyancy and trim are recomputed for the departure site's atmosphere and mission manifest. Missions may load less cargo or fuel, but the ship's structure, engines, control surfaces and capacity never change. These numbers require balancing against the flight model; they are not claims about a real historical Zeppelin.

### 4.3 Shared ship state

All stations read and modify one simulation. Track position, velocity, attitude and angular velocity; true atmospheric conditions; engine health and operating state; gas-cell contents and leaks; fuel, ballast, cargo and consumables; control-surface integrity; electrical and instrument availability; orders, alarms and mission state. The server owns the true state; players receive only the data permitted by their station and assistance settings.

---

## 5. Fixed station architecture

### 5.1 Common interaction model

Every station is a dedicated, predefined screen, not a place the player walks to. A persistent station selector and keyboard shortcuts (1–8) allow instantaneous switching. The exterior camera, instruments and controls change with the station, while the ship simulation continues uninterrupted.

Each station includes a distinct external viewpoint or an instrument/workspace view, station-specific controls, a small common status strip, relevant alarms, and an order/communication panel. A separate accessible help overlay explains instrument meanings. No screen requires manipulation of tiny unlabeled 3D objects.

```text
┌───────────────────────────────────────────────────────────┐
│ Mission | Clock | Critical alarms | Crew | Orders        │
├─────────────────────────────────┬─────────────────────────┤
│                                 │ Station-specific        │
│ Exterior viewport / chart /     │ instruments             │
│ machinery or damage schematic   │ and controls            │
│                                 │                         │
├─────────────────────────────────┴─────────────────────────┤
│ 1 Captain  2 Helm  3 Altitude  4 Engines  5 Navigation    │
│ 6 Damage control  7 Port lookout  8 Starboard lookout    │
└───────────────────────────────────────────────────────────┘
```

A station can be observed by multiple users, but its manual control lease belongs to one operator at a time. Players may request a handover. Unoccupied stations may be controlled by assistants; an occupied station's assistant yields to the player. The captain may issue orders but does not silently override another player's controls. A host-approved emergency override handles abandoned stations.

The common strip communicates urgent conditions and crew presence, not an omniscient inventory of exact values. Detailed diagnosis belongs to the appropriate station. Players may pin a small number of reported measurements or navigation notes.

### 5.2 Station 1 — Captain / mission command

**View:** forward panoramic gondola windows, mission folder, crew/order board and mechanical engine-order telegraph.

**Controls:** issue heading, altitude, speed, hold, repair, lookout and mission-action orders; request reports; accept or cancel objectives; authorize emergency cargo jettison or recovery. Orders can be acknowledged, declined or marked impossible. When an assistant owns a station, it attempts the order within safety limits.

**Gameplay:** reconcile conflicting reports, decide route and risk, manage priorities during emergencies. In smaller crews the captain is a coordination view rather than a required full-time role. Any designated mission leader can authorize objective actions without changing screens unnecessarily.

### 5.3 Station 2 — Helm

**View:** forward/side gondola windows; compass, turn-rate indication and airspeed instrument.

**Controls:** rudder wheel or keyboard axis; optional heading-hold setpoint; requested course display; binocular view where appropriate.

**Gameplay:** anticipate slow turns, manage heading in turbulence, compensate for drift using navigator reports, and maintain clearance. A compass heading is not a ground track. Rudder authority depends on air-relative speed and integrity. Holding a turn too long creates overshoot rather than an instant arcade response.

**Assistant:** follows assigned heading with bounded rudder authority. It does not know the ideal route or correct for unreported drift automatically.

### 5.4 Station 3 — Altitude and attitude

**View:** horizon, barometric altimeter, vertical speed, pitch indicator, trim status, ballast and gas-control panel.

**Controls:** elevator wheel/axis; target pitch or altitude hold; individual fore and aft ballast release; gas-cell vent groups; trim-assist requests.

**Gameplay:** balance static lift against aerodynamic lift, anticipate vertical inertia, correct nose-heavy or tail-heavy conditions and conserve finite resources. Ballast release decreases weight; gas venting decreases available lift. Both actions are irreversible in flight, except for mission-defined replenishment at a ground recovery facility. A guarded control prevents accidental large releases.

**Assistant:** attempts altitude or pitch hold with elevators and available speed. It may request ballast or gas intervention, but never spends those resources automatically in normal mode. Optional emergency consent permits a strictly limited release if collision is imminent; the player is notified.

### 5.5 Station 4 — Engineering

**View:** schematic of four engines, mechanical gauges, fuel manifold and limited exterior views from engine gondolas.

**Controls:** individual or ganged throttle/RPM settings, cooling controls, start/stop, fuel isolation, safe engine restart, limited field maintenance.

**Gameplay:** choose economical cruise versus maximum power; handle temperature and wear; compensate for a disabled engine. An engine may be derated, stopped for cooling or isolated if damaged. Avoid busywork such as compulsory repetitive lubrication clicks. A malfunction must have readable symptoms and a meaningful response.

**Assistant:** obeys requested power, balances normal engine settings and can automatically reduce unsafe power or stop an endangered engine. It does not consume spare parts without permission.

### 5.6 Station 5 — Navigation

**View:** interactive paper chart, compass rose, timepiece, ruler/dividers, bearing instrument and celestial observation panel. Selectable fixed external viewing windows allow the navigator to sight landmarks.

**Controls:** pan and zoom chart; place a position fix; plot bearing lines, waypoints and courses; enter speed, heading and estimated wind; advance a dead-reckoning estimate; log observations; take celestial sights; share proposed courses and uncertainty with the captain/helm.

**Gameplay:** identify the world outside, build and correct a working position estimate, anticipate terrain and choose safe routes. Never reveal a GPS-like live player marker in the default mode. The chart may show the player's own last fix, estimated track and growing uncertainty.

**Assistant:** maintains dead reckoning from observed instruments and crew-supplied wind estimates, reminds the player when a fix is overdue, and can propose routes from the estimated position. It does not read the hidden true coordinates or silently obtain perfect fixes. An optional assisted-fix mode reduces the navigation workload.

### 5.7 Station 6 — Damage control

**View:** fixed airship cutaway, gas-cell and system diagrams, status reports and a repair work queue.

**Controls:** inspect suspected damage, assign virtual repair teams, prioritize leaks/fire/engine or instrument work, isolate affected systems, consume repair supplies and monitor progress. Work takes simulated time and has capacity limits; there is no walking or avatar-based repair minigame.

**Gameplay:** decide which failures matter first. Temporary patches can reduce leakage; certain failures can only be stabilized, not fully repaired in flight. Some repairs require shutting down equipment. Fire is dangerous and may require isolating equipment or abandoning the mission.

**Assistant:** reports detected issues and performs assigned tasks. Optional routine automation handles low-priority repairs under a user-defined resource budget. It must not automatically erase an emergency before the player can respond.

### 5.8 Stations 7 and 8 — Port and starboard lookout / gun positions

**View:** fixed exterior observation positions, each with a bounded camera pan and an overlapping but distinct sector of visibility.

**Controls:** binocular zoom, bearing and contact report, target marking, defensive gun traverse/elevation and fire, ammunition management.

**Gameplay:** spot landmarks, aircraft, weather and terrain; communicate contact direction; defend the ship during short encounters. A contact report creates an approximate bearing/sector and timestamp, not a perfect tracking marker. Guns have limited arcs, ammunition and availability. Do not let the gun pass through the ship's own envelope.

**Assistant:** scans and reports obvious threats within its simulated visibility; provides limited defensive engagement in solo play according to player-selected rules of engagement. It is competent but not omniscient.

---

## 6. Simulation design

### 6.1 Coordinates, dynamics and time

Use SI units internally. Display metres, kilometres, km/h and degrees; instruments can use period-inspired styling. World position uses a local east/north/up frame with a geographic mapping for the chart and celestial model. Represent the airship as a rigid body with six degrees of freedom; roll is simulated and visible but not a separate direct flight control. Use a fixed simulation timestep with a stable integrator; render independently.

Core model:

```text
relative_air_velocity = ship_world_velocity - local_wind_velocity
F_total = gravity + buoyancy + aerodynamic_forces + thrust
M_total = aerodynamic_moments + thrust_moments + weight/lift_moments
```

Use air-relative velocity, body orientation, air density and surface deflection to compute drag, aerodynamic lift and moments. Model longitudinal and broadside drag differently. Apply engine thrust at appropriate offsets and evaluate buoyancy/weight distributions for trim. Long hull geometry, damping and control authority should yield a ponderous but controllable response.

A uniform crosswind is not an endless sideways force independent of relative airspeed. It produces drift over the ground; orientation matters through air-relative airflow, differential forces, thrust and maneuvering, especially during gusts and wind shear. A freely drifting ship tends toward the velocity of its surrounding air.

### 6.2 Buoyancy, gas and trim

Track hydrogen mass and effective volume separately for each gas cell. Use an approximate ideal-gas relation, ambient pressure, gas temperature and cell capacity. Compute displaced air mass and gas weight without double counting. Below the full-cell pressure height, gas expands as pressure falls, so static lift need not fall simply in proportion to air density. When a cell reaches capacity, an automatic relief valve or commanded vent can release gas; ascent beyond that point has persistent resource consequences.

```text
V_cell = min(V_cell_max, m_gas * R_H2 * T_gas / P_ambient)
net_static_lift_N = g * (sum(rho_air * V_cell - m_gas) - m_non_gas)
```

The capacity formula is paired with a mass-loss calculation when relief valves vent. Treat the cell as near ambient pressure; detailed overpressure and fabric elasticity are out of scope. Gas temperature responds gradually to ambient temperature and solar heating, with clouds affecting irradiation. Fuel burn, ballast release, cargo changes and gas leaks update mass and balance. Condensation/rain loading is optional and must be bounded rather than an unavoidable death spiral.

Fore/aft ballast and cell lift create pitch moments. Elevators generate dynamic lift and pitch control when airflow is sufficient, but cannot solve a severe static lift deficit at zero airspeed. The player must be able to recover from moderate mistakes without needing a perfect trim calculation.

### 6.3 Engine model

Each engine tracks throttle request, actual power/RPM, temperature, health, fuel flow, cooling state and restart availability. Power depends on ambient density and damage; fuel flow rises with load. Engine wear is slow at normal settings and accelerates under sustained overload or inadequate cooling. Asymmetric thrust affects yaw. No detailed cylinder or combustion model is required.

Use consumable fuel as an actual mass loss. Illustrative mission tuning should leave an economical cruise reserve rather than force every flight to end near empty. The engineering interface shows trends and danger bands; exact coefficients are a balancing task.

### 6.4 Three-dimensional weather field

Weather is a server-authoritative function of position, altitude and time. It is deterministic for a given mission seed and elapsed time, with bounded stochastic variation.

| Component | Intended effect |
|---|---|
| Synoptic wind | Prevailing direction and speed; varies by altitude and time. |
| Terrain-induced lift | Rising air on windward slopes; descending air on the lee side. |
| Valley circulation | Local along-valley and upslope/downslope patterns. |
| Wind shear | Changes in airflow across height or distance, producing transient attitude disturbances. |
| Gusts and turbulence | Spatially and temporally correlated deviations; not white-noise impulses. |
| Thermals | Local rising air with compensating subsidence, especially in suitable daylight conditions. |
| Clouds and precipitation | Visibility, lighting and optional bounded effects on temperature/weight. |

For the first implementation, combine a coarse 3D wind grid or analytic field with terrain-derived terms and smooth seeded noise. Sample the airflow at the center, nose, tail and a small number of additional hull points to capture differential moments without computational fluid dynamics. Clamp extreme fields to mission-appropriate values and avoid discontinuities at grid boundaries.

Starting tuning ranges, not meteorological claims: background wind 0–10 m/s, challenging local flow up to 15 m/s, common vertical components around ±0.5–2 m/s, and stronger localized vertical disturbances up to about ±4 m/s. Adjust after playtests against climb authority and encounter durations.

Cloud density and visibility must agree with the rendered world and AI perception. Cloud interiors obscure the ground; above-cloud flight may reduce ground observation but does not guarantee safety from aircraft. A cloud may conceal, disorient or expose the ship depending on the conditions. Forecasts provide regional trends, expected cloud base/top and confidence, not a live wind-vector overlay in normal play.

### 6.5 Navigation simulation

**Visual fixes.** A bearing instrument supplies a noisy direction to a manually sighted feature. The player identifies that feature on the chart and draws a reciprocal bearing from it. Two well-separated, near-simultaneous observations produce a position estimate; a third can check it. If bearings are taken far apart in time, use dead reckoning to transfer them to a common time or take fresh observations. Bad geometry produces a larger uncertainty region rather than a perfect point.

**Dead reckoning.** Integrate observed heading, airspeed, elapsed time and estimated wind from the most recent fix. The system assists with vector arithmetic and draws the estimated track. Error grows when the wind estimate is stale or measurements are poor. A corrected fix updates the estimate without changing the ship's real position.

**Celestial fixes.** Use a simulated date/time, world latitude/longitude, horizon reference and apparent positions of the Sun, Moon and selected stars. A sextant-like interface records angular altitude with bounded observation error. An assisted sight-reduction tool creates a line of position using a supplied almanac and the estimated position; two suitably separated lines, transferred to a common time, or a celestial line plus a compatible independent constraint, yield a fix. A single Sun observation normally produces a line, not a complete position. Daytime Sun sights are useful for constraining drift; the night mission supplies enough visible stars for a full fix. The demo intentionally assists the mathematics rather than requiring a real nautical almanac course.

The local region is small relative to celestial-navigation errors. Tune observation and chart-assistance precision so a competent player can obtain a useful but imperfect fix (initial target: roughly 1–3 km in favorable conditions, worse in poor conditions). Label this as a game abstraction, not a promise of historical instrument accuracy. Use a consistent sky model for celestial rendering and observations; do not invent star positions that disagree with the chart solver.

**Assistance levels.** Standard: no true position marker, guided chart tools. Assisted: suggested landmark identification and more generous fix assistance. Practice: optional true position and airflow debug overlays, explicitly labeled; these do not appear in standard campaign scoring. All levels remain playable solo.

---
## 7. Threats, damage and mission interactions

### 7.1 Hostile activity

The demo uses hostile ground fire and a small number of fictional period-inspired aircraft. They exist to alter route decisions, visibility, workload and survival prospects rather than turn the game into a continuous shooter. Enemy AI has limited perception, weather-dependent visibility, imperfect awareness and a finite engagement duration. Encounters are avoidable where the mission permits; there is no requirement to destroy every contact.

Airship defensive guns use a simple game-level projectile/impact abstraction, with readable feedback, ammunition limits and restricted arcs. No detailed real-world weapon reproduction is required. The ship's size and limited maneuverability make cooperation and escape more important than reflex shooting.

### 7.2 Localized damage model

| System affected | Consequence | Available response |
|---|---|---|
| Gas cell | Lift loss, possible pitch imbalance | Inspect, assign patch team, adjust trim and plan recovery. |
| Engine | Reduced power, higher heat or failure | Derate, stop, isolate or attempt limited maintenance. |
| Rudder/elevator | Reduced response or control authority | Use remaining control authority; alter route; stabilize if possible. |
| Instrument | Lost or unreliable measurement | Compare independent instruments, request inspection or switch navigation method. |
| Electrical/radio | Fewer available functions or delayed communication | Isolate circuit, restore limited service; fall back to internal orders. |
| Fire | Progressive localized damage and possible ship loss | Prioritize containment, shut down affected equipment and consider emergency recovery. |

There is no single visible hull health bar. A simplified structural-integrity state may determine catastrophic failure behind the scenes, with explicit warnings and consistent causes. Damage escalation must be readable and give the crew time to react unless there is a clear collision or other catastrophic event. Limit concurrent cascading faults during the introductory campaign.

Damage information may initially be incomplete: a changing vertical-speed trend, an unusual sound, a reported impact or an engine temperature rise. Inspection clarifies the condition. Crew reports and task progress are shared. Repair work takes time and supplies; not all damage is repairable in flight.

### 7.3 Mission interactions

All objective actions are performed from the relevant fixed interface. No player leaves the airship or operates an avatar.

- **Delivery:** reach a marked recovery/loading area, establish acceptable altitude, speed and drift, then authorize a scripted cargo-transfer interaction. A progress indicator pauses if conditions become unsafe. Cargo mass changes upon transfer.
- **Observation:** identify the intended landmark and hold it within an observation viewport for a short period. A photographic reconnaissance action may be completed through the same interface.
- **Rescue:** visually identify a distress site, report its location, then perform a low-speed recovery interaction at a designated safe site. Ground personnel and transfer hardware are abstracted. Survivors add mass.
- **Arrival and recovery:** enter the designated arrival zone with the required speed, altitude and stability; authorize recovery. A short abstracted ground-crew sequence concludes the mission. A physical mooring simulator is not required.

Action envelopes are adjustable design parameters. A starting low-speed transfer envelope is 15–45 m AGL, ground speed below 8 km/h and absolute vertical speed below 0.5 m/s for several seconds, with mission-specific clearance rules. A transfer zone must be large enough and sheltered enough for the ship's length. Where those conditions cannot be met, the crew must wait, divert or accept a partial result. Do not require the ship to hover motionless against a wind exceeding its available control authority.

### 7.4 Failures and recovery

A missed objective, diversion, loss of optional cargo, inaccurate navigation report or late arrival can result in partial success. Running out of lift reserve or fuel is not instantly fatal if a safe recovery remains possible. Emergency landing/recovery is abstracted to a suitable terrain zone and stable approach. Severe collision, uncontrollable fire or an unrecoverable descent can end the sortie.

Failure opens a debrief and offers retry from the briefing. The next attempt starts with the same fixed ship. The campaign must not strand a solo player in an unwinnable persistent state.

---

## 8. Solo and multiplayer

### 8.1 Session model

One player hosts a private lobby, selects an unlocked mission, sets the assistance level and invites up to five friends by join code or link. The server creates one authoritative airship simulation. Crew choose preferred initial stations but may switch during flight. There are no mandatory roles or minimum player counts above one.

| Human players | Typical distribution (not enforced) |
|---:|---|
| 1 | Captain/active operator; assistants cover routine flight and other unattended work. |
| 2 | Flight controls and engineering / navigation and mission command. |
| 3 | Helm/altitude, engineering/damage, navigation/captain. |
| 4 | Helm, altitude, engineer/damage, navigator/captain; lookout as needed. |
| 5–6 | More dedicated operators and lookouts; redistribute as the situation changes. |

### 8.2 Assistant principles

Assistants are functional automation attached to stations, not simulated characters walking through the airship. They use the instruments, orders and information available to their station. They can hold an assigned heading or altitude, maintain ordinary engine settings, monitor alarms and execute queued work.

When a player leaves a station, its last valid hold target or safe operating state persists. If leaving while operating a manual control, transition smoothly to a bounded hold rather than freezing a deflected control or producing a sudden input. If an assistant cannot fulfill an order, it reports the reason. No assistant silently consumes ballast, gas or limited repair supplies without the configured consent rules.

Solo play should feel like command with the ability to intervene, not eight simultaneous jobs. A player may act from any station while the others retain their last accepted orders. Mission objectives and encounters have assistance-aware tuning, but the flight physics remain the same across crew sizes.

### 8.3 Communication

Provide shared structured orders, acknowledgment buttons, station request indicators, a timestamped ship log, contact/landmark pings and short preset messages. Text chat is supported; built-in voice chat is optional and not a demo dependency. The game must be playable with voice disabled.

A helm operator can receive a recommended heading without gaining access to the true position. A captain can request a leak report without seeing every gas-cell variable. Important reported data includes a timestamp, confidence or measurement quality where applicable.

### 8.4 Disconnect and reconnect

The server releases the control lease after a short disconnect grace period and activates the appropriate assistant. Rejoining restores the player's crew identity and allows reassignment. The ship should not abruptly change course because a browser tab closed. If all users disconnect, the session pauses for a bounded reconnection window, then expires cleanly. Solo saves beyond mission boundaries are a stretch goal.

---

## 9. Five-mission demo campaign — *The Lake Dispatches*

### 9.1 Campaign premise

A small airship service maintains contact between settlements and isolated stations around the lake while an unnamed conflict disrupts road and rail transport. The crew of the _Meridian_ begins with ordinary dispatch work and gradually takes on more demanding assignments. No faction lore is necessary to understand the objectives.

All missions use the same ship, equipment and regional terrain. New challenges are introduced through weather, time of day, mission load, objectives and initial conditions, not through upgrades. Every campaign sortie is possible with one player and the assistants.

The names below are working titles. Specific facilities and hazard placements are fictional and will be adjusted during map production.

| # | Mission | Primary mechanics | Target duration | Pressure |
|---|---|---|---:|---|
| 1 | Morning Dispatch | Steering, trim, landmarks, arrival | 15–20 min | Low |
| 2 | The Windward Shore | 3D wind, drift, energy, terrain | 20–25 min | Moderate |
| 3 | Above the White Sea | Clouds, dead reckoning, celestial fixes | 25–30 min | Moderate |
| 4 | The Broken Engine | Localized damage, crew workload, rescue | 25–35 min | High |
| 5 | Lights Across the Lake | All systems, threat, night, difficult return | 30–40 min | High |

**Total first-play flight time:** approximately 115–150 minutes, plus briefings and debriefings. Durations are targets, not enforced deadlines. Mission 1 intentionally runs shorter than the general sortie target.

### Mission 1 — Morning Dispatch

**Briefing:** Carry a sealed dispatch and light supplies from the southern airship station to a lakeside receiving facility. The weather is clear and the local airspace is quiet. The captain's instructions are to reach the facility without wasting ballast or fuel.

**Start:** Airborne, stable at roughly 150–250 m above the lake surface, engines at economical cruise, position known on the chart. Light cargo, plentiful fuel and ballast. Morning light, gentle wind, no enemies.

**Required objectives:**

1. Take control of the helm and altitude station, or issue the equivalent assistant orders.
2. Identify at least two charted landmarks and obtain a visual position fix.
3. Navigate along the lake to the receiving zone, approximately 12–16 km from departure.
4. Stabilize the ship and complete the dispatch delivery/recovery.

**Mission beats:** The crew sees a shoreline town, a distinctive church tower and a headland; all are visible and charted. A modest change in heading is needed to follow the lake. Optional prompts demonstrate how to sight a bearing and how elevator changes affect vertical speed. The navigator's final estimate can be compared with the known receiving station on arrival.

**Decisions:** Follow the shoreline for easy identification or take a more direct route over the water. Fly low for scenery or gain some clearance while learning trim. No decision should require ballast release if flight is managed normally.

**Optional objectives:** Obtain a third landmark bearing; deliver without venting gas or releasing ballast; record a scenic observation point.

**Success:** Deliver the dispatch and recover safely. Partial success if the ship reaches the station but the navigation exercise was skipped; the player may still continue. Failure if ship is lost or the mission is abandoned without reaching recovery.

**Design test:** Basic flight should be satisfying without enemies, damage or artificial pressure. A new player should understand where to go, how to steer and how to read vertical speed.

### Mission 2 — The Windward Shore

**Briefing:** Deliver machine parts to a northern lakeside maintenance station. The forecast calls for a steady regional wind with strong localized airflow near the mountain slopes. The direct path is short, but it passes closer to difficult terrain.

**Start:** Stable daytime flight at a southern or mid-lake departure point; heavier cargo than Mission 1. A cross-lake prevailing wind and a clear altitude-dependent change in wind direction or strength. Visibility remains generally good.

**Required objectives:**

1. Select a route using forecast, terrain and known lift margins.
2. Detect drift using repeated visual fixes and adjust the requested heading or altitude.
3. Reach the receiving area, roughly 16–22 km along the chosen route.
4. Complete delivery and recovery with the ship serviceable.

**Mission beats:** Initially mild drift becomes apparent when the next visual fix differs from dead reckoning. A windward slope provides an opportunity for rising air; descending air and turbulence are possible beyond nearby ridges. The lower lake route remains feasible but longer. At the destination, local wind complicates the delivery approach.

**Decisions:** Use a sheltered route, climb to a more favorable wind layer, or take a shorter route where terrain clearance and vertical airflow require closer supervision. Spend power to maintain schedule or accept a slower passage. Decide whether a small ballast release is worth preserving clearance margin.

**Optional objectives:** Log a useful wind estimate; arrive with at least the mission's recommended ballast reserve; avoid excessive engine temperature. No specific route is mandated for success.

**Success:** Deliver cargo and recover. Partial success for a safe diversion with cargo intact. Failure for ship loss or an unrecoverable emergency.

**Design test:** Wind should be observable, spatially coherent and consequential. Different route choices should have genuine advantages. A skilled crew must be able to cross without relying on an arbitrary scripted forced descent.

### Mission 3 — Above the White Sea

**Briefing:** Transfer confidential mail to a receiving station beyond a broad low cloud bank. A late-afternoon departure is followed by dusk. The meteorological report predicts clear sky above the clouds, but ground visibility is expected to disappear during the middle of the crossing.

**Start:** Known position, moderate altitude and load, late afternoon light. Cloud tops initially forecast at approximately 1,200–1,600 m MSL with a navigable layer above them and adequate lift margin. A favorable weather window is designed into the mission; the sky model reaches nautical-quality star visibility during the later segment. The exact lighting clock is mission-authored to fit the duration, not a universal accelerated world clock.

**Required objectives:**

1. Obtain an initial visual fix before entering or climbing above the cloud bank.
2. Maintain a dead-reckoned position estimate for the obscured segment.
3. Obtain at least one celestial line of position; combine two suitable sights or an independent constraint into an improved position estimate if conditions allow.
4. Approach a charted clear-water descent corridor, reacquire a visual landmark, and reach the receiving facility approximately 22–28 km from the start.

**Mission beats:** Familiar terrain vanishes beneath the ship. A change in wind makes the previous dead-reckoning estimate increasingly inaccurate. The Sun supplies an initial directional constraint; stars become available later if the crew remains above the layer. The final descent corridor is chosen to avoid demanding blind flight through mountainous terrain. The crew discovers the error in its estimated track when visual contact returns.

**Decisions:** Climb early with a good fix or remain beneath the clouds along a longer known route until a suitable gap; conserve gas by avoiding unnecessary ascent; take extra sights or accept a larger uncertainty. The primary objective does not force a dangerously timed descent. A clearly briefed alternate receiving site is available if the weather window closes.

**Optional objectives:** Obtain a celestial fix within 3 km of the true position in favorable conditions; retain the recommended gas and ballast reserve; record the difference between dead reckoning and the final visual fix. Actual position error is shown at debrief, not as a live cheat marker.

**Success:** Deliver mail and recover after obtaining the required navigation observations. Partial success for safe delivery via an alternate route or diversion, or for delivery with incomplete celestial training. Failure for ship loss or abandonment without recovery.

**Design test:** Loss of visibility should make navigation engaging rather than arbitrary. A Sun sight alone must not reveal an exact position, and the chart estimate should remain meaningful after visual contact is lost. No mission seed should require a celestial fix from unavailable objects.

### Mission 4 — The Broken Engine

**Briefing:** A small aircraft has made an emergency landing near an isolated meadow. Locate the crew and deliver relief supplies, then evacuate survivors from a nearby prepared recovery site. Enemy aircraft have been reported intermittently, but the area is not continuously hostile.

**Start:** Mid-morning, moderate clouds and a light rescue manifest. One engine has a documented minor reliability concern, despite being initially serviceable. The crew has a rough distress location and a limited search area, not an exact objective marker.

**Required objectives:**

1. Search the assigned valley or shoreline using lookout views and chart-based navigation.
2. Identify the distress site and report its position.
3. Respond to an engine malfunction and, if present, damage elsewhere on the ship.
4. Reach the prepared recovery site, perform the rescue transfer and recover at the nearest friendly station, or divert if necessary.

**Mission beats:** The lookout identifies a distinctive signal associated with the distress site. During the search leg, the warned-about engine develops a readable temperature or mechanical problem. If the crew has operated it conservatively, it may be stabilized early; otherwise it requires shutdown and field maintenance. A short, seed-dependent hostile encounter may introduce additional damage, but the mission's engine problem occurs regardless. The transfer adds survivor mass, and the return leg may be flown with reduced thrust.

**Decisions:** Continue at reduced speed, allocate repair capacity to the engine or a more urgent leak, or recover the survivors only after stabilizing the ship. Choose a safe return route for available lift and power. The rescue site lies on the friendly side of the most demanding terrain; the mission never requires a blind ridge crossing with a crippled ship.

**Optional objectives:** Recover all survivors; restore the affected engine if possible; limit damage escalation and conserve repair supplies. No requirement to engage or destroy hostile contacts.

**Success:** Locate the distress site, evacuate survivors and recover safely. Partial success for an accurate distress report plus safe recovery without evacuation, or rescue followed by an alternate landing. Failure for ship loss or no useful rescue outcome.

**Design test:** A damaged ship should behave differently, not merely display a warning icon. Engineering and damage control must create useful, distinct decisions. The solo assistant system must keep the ship manageable during repairs.

### Mission 5 — Lights Across the Lake

**Briefing:** The communications network has failed. Carry an essential dispatch and medical supplies across the lake to a cut-off station, obtain a coded return acknowledgment, and bring it back to friendly territory. The weather is unstable, ground observation is possible in exposed areas and hostile aircraft have been sighted. Night will be an advantage in some places and a liability in others.

**Start:** Dusk, known position, full serviceable ship, a moderately heavy but balanced payload. Layered wind and cloud, some moonlight or usable stars, adequate supplies. All equipment is identical to Mission 1.

**Required objectives:**

1. Review the weather and select outbound and recovery routes before departure.
2. Reach the destination using a combination of visual fixes, dead reckoning and celestial observations as conditions warrant.
3. Deliver the cargo, receive the acknowledgment and update ship weight/trim.
4. Return to a friendly recovery station, preferably the departure station, with the acknowledgment intact.

**Mission beats:** Outbound conditions create a real choice between low-level navigation and flight above intermittent cloud. Hostile activity is present in limited areas but not guaranteed to detect the ship. The destination requires a controlled approach despite local wind. On the return leg, cooling, changed wind and possible accumulated damage alter the optimal route. A friendly alternate station offers a shorter recovery if the primary return becomes unsafe. The total planned flight distance is approximately 28–40 km, depending on route.

**Decisions:** Whether to favor visibility or concealment; how much altitude, power and time to spend on a route change; whether to stop and stabilize damage or continue; whether a full return is still worth the risk. Cargo unloading changes trim and may make the ship more buoyant, so the outbound flight settings cannot simply be reused.

**Optional objectives:** Return to the primary station; avoid detection; retain recommended fuel and ballast reserves; obtain a useful independent navigation fix; preserve all serviceable systems. The best outcome can be achieved without firing a shot if the crew avoids contact.

**Success:** Deliver supplies, obtain the acknowledgment and recover at a friendly station. Full completion requires the intended return station; safe alternate recovery is a successful diversion with a reduced mission rating. Partial success for meaningful delivery without the acknowledgment or safe return after an aborted delivery. Failure for ship loss or no useful objective outcome.

**Design test:** The finale should generate a different story across repeated attempts. It must combine mechanics learned earlier without requiring a new control scheme or new ship capability. A skilled crew should be able to prevent some crises rather than being forced through a fixed disaster sequence.

### 9.2 Campaign teaching matrix

| Mechanic | M1 | M2 | M3 | M4 | M5 |
|---|---|---|---|---|---|
| Helm and altitude hold | Introduce | Practice | Apply | Apply damaged | Combine |
| Visual fixes | Introduce | Practice | Reacquire | Search | Combine |
| Dead reckoning | Optional | Introduce | Required | Apply | Combine |
| 3D wind and terrain | Gentle | Introduce | Apply | Apply | Combine |
| Buoyancy and ballast | Observe | Practice | Gas/altitude trade-off | Damage and payload | Combine |
| Celestial navigation | — | — | Introduce | Optional | Apply |
| Engineering | Cruise | Power choice | High-altitude effects | Main challenge | Combine |
| Damage control | — | — | — | Introduce | Apply |
| Lookout and gun stations | Optional lookout | Lookout | Optional lookout | Search / possible combat | Apply |
| Mission transfers | Dispatch | Delivery | Delivery | Rescue | Delivery + return |

### 9.3 Mission scripting requirements

Each mission is a declarative configuration, not a separate flight model. It supplies initial state, objectives, briefing, terrain zones, weather seed/profile, time and lighting progression, cargo manifest, available navigation references, threat parameters, event conditions and recovery rules. Events should respond to observable state or broad time windows, rather than force an exact player route. Mission 4's known engine fault is the deliberate exception used to teach repairs.

A mission may use a fixed seed on first play for teaching reliability and offer alternate validated seeds on replay. Every allowed seed must preserve at least one achievable route and recovery outcome with reasonable crew decisions. Do not make victory depend on random availability of an essential landmark, safe weather window or star sight.

---

## 10. Interface, accessibility and audio

- Desktop target: 1280 × 720 minimum, optimized around 1920 × 1080. Scalable instruments and collapsible side panels accommodate smaller windows.
- Keyboard and mouse support every critical operation. No mandatory precise drag gesture; provide equivalent buttons or numerical input for chart and instrument operations.
- Analog gauges should have legible numeric readouts or tooltips. The aesthetic must not obscure units, warning states or control direction.
- Color is never the sole distinction between healthy, warning and critical conditions. Use icons, labels and accessible contrast.
- Provide reduced camera shake, adjustable text size, independently adjustable sound channels and a non-audio equivalent for critical cues.
- A brief station-specific help panel explains how to operate the station and what the instruments mean. Show prompts only when needed, with dismiss and replay options.
- The chart supports zoom, keyboard pan, undoable plotting, time-stamped fixes and deletion of incorrect observations.
- Music is sparse. Let the changing hum of engines, wind, rain and mechanical structure carry long periods of flight. Preserve quiet moments.

---

## 11. Technical architecture for a browser game

### 11.1 Proposed stack (not a binding technology decision)

- Client: TypeScript, WebGL2-capable 3D renderer, HTML/CSS station interface, Canvas or SVG for charts and instruments. WebGPU is optional, not a requirement for the demo.
- Server: authoritative real-time simulation, private rooms, WebSocket transport, mission orchestration and deterministic weather fields. Server implementation language is open.
- Content: declarative mission files, map/landmark data, weather profile definitions, reusable station configurations, ship definition and instrument calibration data.
- Storage: local or account-linked campaign progress and preferences, session log/debrief, versioned mission seeds. No account system required for initial private-lobby prototype.

### 11.2 Networking and simulation budgets

Start with a 20–30 Hz fixed server simulation step and approximately 10–15 Hz snapshots for relevant state; tune based on stability and network tests. Clients render at their own frame rate and interpolate received state. If flight controls are sensitive to latency, use bounded local prediction for visual feedback while keeping the authoritative outcome on the server. Reliable ordered commands handle station claims, discrete actions and mission updates; frequent continuous controls can be coalesced to avoid stale command queues.

Validate every command against station ownership, control range, available resource and mission state. The client cannot authoritatively alter position, ammunition, gas or mission completion. For normal navigation, do not expose true-position data to chart widgets; the renderer necessarily receives enough transform information to draw the world, so browser clients cannot be treated as cheat-proof. This is a cooperative demo, not a competitive anti-cheat design.

The same simulation core should run for solo and multiplayer. A local solo server/runtime is optional; avoid building a second incompatible physics model. A solo session can initially use the hosted server.

### 11.3 Rendering and world data

Use tiled terrain meshes and distance-based level of detail. The close-range visual quality of the lake, settlements and forests matters more than very long draw distances. Build clouds and atmospheric effects with scalable quality levels; visibility queries must agree sufficiently with their rendered presentation. Use simplified distant building silhouettes and instanced vegetation. Load map and nearby tiles first, then stream additional tiles ahead of the flight path.

Terrain and chart derive from a consistent elevation/geographic dataset, augmented by authored landmark positions. Use licensed or appropriately open geographic assets and track their attribution; source selection and licensing review are separate production tasks. No terrain assets are included in this specification.

Performance goal: smooth 30 fps minimum on a representative modest desktop and 60 fps on a capable desktop at default quality, subject to profiling and defining a concrete test machine. Avoid making cloud rendering a requirement for expensive hardware. Provide low-quality clouds with consistent gameplay occlusion.

### 11.4 Example mission data shape

Illustrative JSON; the final schema should be versioned and validated. Coordinates reference authored region anchors rather than invented geographic coordinates.

```json
{
  "id": "m02_windward_shore",
  "schemaVersion": 1,
  "shipId": "z01_meridian",
  "startAnchor": "mid_lake_departure",
  "knownStartFix": true,
  "weatherProfile": "cross_lake_layered_wind",
  "seed": 2042,
  "manifest": "heavy_machine_parts",
  "lightingProfile": "day_clear",
  "objectives": [
    {"type": "navigation_observation", "method": "visual_fix"},
    {"type": "transfer", "zone": "north_receiving_site"},
    {"type": "recover", "zone": "north_receiving_site"}
  ],
  "alternateRecoveryZones": ["sheltered_lake_station"],
  "threatProfile": "none",
  "targetDurationMinutes": 25
}
```

---

## 12. Production sequence and acceptance criteria

Build in vertical slices, using the same ship definition throughout. Do not build all five missions or a complete visual world before establishing that the airship is enjoyable to fly.

| Stage | Deliverable | Exit criterion |
|---|---|---|
| A — Flight sandbox | Basic airship, lake terrain, helm, altitude and engine views | Stable cruise, turn, climb, descent and trim are understandable and enjoyable. |
| B — Weather and navigation | 3D wind, landmark chart, bearings, dead reckoning, clouds | Players can detect and correct drift using real observations; terrain/wind routes differ meaningfully. |
| C — Cooperative slice | Authoritative rooms, station leases, assistants, orders, reconnect | One and several players can fly the same delivery without station contention or hidden control resets. |
| D — Survival and celestial slice | Gas-cell damage, engine faults, repair queue, sky observations, transfer zones, defensive encounters | Failures are readable and recoverable; celestial sights constrain position; damage has physical consequences. |
| E — Demo campaign | Five missions, briefing/debrief, replay, accessibility and polish | All five sorties are playable in solo and multiplayer on representative browser hardware. |

### 12.1 Core acceptance tests

| ID | Test | Expected result |
|---|---|---|
| FL-01 | Fly straight in still air with symmetrical thrust and neutral controls | Stable flight without spurious sustained yaw or climb. |
| FL-02 | Compare air-relative and ground-relative motion in steady crosswind | Ground track drifts; no permanent fictitious crosswind force after relative airflow settles. |
| FL-03 | Enter a modeled vertical wind region | Vertical motion changes; the altitude operator can respond using available control authority. |
| FL-04 | Release fore ballast | Mass falls and fore/aft balance changes in the physically appropriate direction. |
| FL-05 | Vent hydrogen or induce a gas-cell leak | Net static lift declines consistently; vented gas does not spontaneously return. |
| FL-06 | Burn fuel or unload payload | Non-gas mass declines and trim updates; no duplicate mass subtraction. |
| FL-07 | Ascend below and through full-cell pressure height | Gas expands before capacity; relief venting reduces gas mass when capacity is reached. |
| FL-08 | Stop an off-center engine | Available thrust decreases and asymmetric yaw is observable. |
| NAV-01 | Plot simultaneous bearings to two well-separated known landmarks | Chart lines intersect near the true position, within the configured error. |
| NAV-02 | Navigate using stale wind in an obscured segment | Dead-reckoning uncertainty/error grows; a valid new fix corrects the estimate, not the ship. |
| NAV-03 | Take one celestial observation | One position line appears, not an unjustified exact location. |
| NAV-04 | Use two valid, sufficiently separated celestial sights | A useful estimated fix and uncertainty appear, consistent with the rendered sky. |
| UI-01 | Switch stations while cruising | View changes instantly without avatar movement or flight discontinuity. |
| MP-01 | Two players attempt to control the same station | Exactly one control lease is active; the other may observe or request handover. |
| MP-02 | Disconnect an active operator | Assistant takes over after the grace period without abrupt unsafe control changes. |
| SP-01 | Run the damage station alone during a fault | Assistants maintain routine helm, altitude and engine orders within physical limits. |
| DMG-01 | Damage one gas cell and assign a repair | Lift and trim respond to the leak; repair reduces the leak rather than restoring lost gas. |
| OBJ-01 | Attempt a transfer outside its allowed operating envelope | Action is blocked or pauses with a clear reason. |
| CAM-01 | Complete and replay each of five missions | Same fixed ship and installed equipment; mission-defined consumables reset. |
| CAM-02 | Play all missions with one player and with a representative co-op crew | Required objectives remain possible; assistant and communication flows remain usable. |
| CAM-03 | Use alternate validated weather seeds and recovery routes | At least one viable completion or recovery path remains; no required observation is impossible. |
| PERF-01 | Run a representative cloudy, populated flight with several clients | Server maintains stable simulation and clients meet the defined minimum performance target. |

### 12.2 Playtest questions

- Is ten minutes of mostly peaceful flight enjoyable?
- Do players understand why the ship is drifting, climbing or descending?
- Does the crew discuss decisions rather than merely divide independent chores?
- Does a navigator have something satisfying to do without becoming an obligatory specialist?
- Does a solo player have time to notice a problem, switch stations and solve it?
- Do players remember particular places or weather encounters after landing?
- Does damage create memorable recoveries without producing opaque, unfair losses?
- Do repeated runs of the same mission produce different decisions without invalidating the briefing?

---

## 13. Open design decisions and assumptions

The following are proposed defaults, not constraints supplied by the creator. They should be revisited after the first flight sandbox:

| Decision | Current assumption |
|---|---|
| Multiplayer size | 1–6, cooperative PvE, private host-led sessions. |
| World size | Lake Como-centered region, near-consistent scale, roughly 60 × 45 km. |
| View architecture | Eight fixed stations, including separate port/starboard lookouts. No roaming. |
| Ship configuration | One fictional 150 m hydrogen airship with 12 cells and four engines; fixed for the demo. |
| Campaign continuity | Mission-by-mission reset of consumables and damage, persistent results only. |
| Navigation complexity | Actual visual geometry and simplified celestial sight reduction, with selectable assistance. |
| Simulation fidelity | Physically motivated relationships, not a validated engineering simulator. |
| Mission endpoints | Abstracted low-speed transfers and recovery rather than detailed ground handling. |
| Combat balance | Occasional survival pressure, avoidable encounters, no required kills. |
| Lighting | Mission-authored time-of-day progression where necessary for teaching. |
| Art production | Stylized 3D, consistent terrain/chart geometry, no photorealistic flight-simulator look. |
| Browser implementation | Desktop-first, proposed WebGL2/TypeScript client and authoritative server; stack uncommitted. |

**Primary unresolved technical risks:** convincing airship handling, weather field readability, station workload balance for solo play, practical celestial fix accuracy within a small map, cloud rendering performance, and stable multi-user control handoffs. The proposed values and mission geography have not been implemented, historically validated, or playtested. Terrain data and artwork are not supplied. Initial tuning should be driven by measured flight behavior and player comprehension rather than fidelity claims.

## 14. Definition of demo success

A crew can board the same Zeppelin, depart over a beautiful Italian lake, find its way with instruments and observations, use wind and altitude intelligently, complete a meaningful mission and bring the ship home. It can do so alone or with friends. The experience remains enjoyable without progression systems, explorable interiors or a constant stream of combat.

If the crew finishes the fifth mission and wants to take the _Meridian_ out again simply to see what the sky is doing, the demo has succeeded.

