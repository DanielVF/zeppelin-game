# ZEPPELIN
## Game design specification

**Version:** 0.1 — playable demo design  
**Status:** Proposed specification; numerical values are initial tuning targets, not historical specifications.  
**Platform:** Desktop web browser  
**Genre:** Cooperative airship simulation / atmospheric adventure  
**Players:** 1–6, solo or online cooperative PvE  
**Setting:** An alternate-history Northern Italy, circa 1900–1925  
**Scope:** One fixed, non-upgradable Zeppelin; one regional map; Sandbox now and a separate Campaign mode planned for later.

---

## 1. High concept

Players operate a large rigid airship over a beautiful, stylized Northern Italy during an ambiguous early-industrial conflict. They steer, manage altitude and trim, maintain engines, navigate with imperfect instruments, repair damage, defend the ship and make decisions as a crew.

While operating the airship in flight, the ship is controlled through a set of **hard-coded, instantly switchable station views** rather than physical interior traversal or avatar-based station interaction. On the ground, however, the player can **walk around in first-person** to explore towns, talk to locals, and step into building "drawing rooms" for key NPC conversations; a passenger compartment view on the Zeppelin is also planned for in-flight NPC interactions.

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

- No avatar customization, physical crew pathfinding, or first-person ship-interior traversal for flight controls.
- No ship upgrades, skill trees, component purchases, crafting, economy or ship selection.
- No competitive PvP, persistent online world, or multiple player-controlled ships in one session.
- No full fluid dynamics, engineering-grade flight model, or historical reconstruction of a particular airship.
- No large-scale bombing campaign or detailed ground-combat simulation.
- No mandatory voice chat, VR, mobile-first interface or downloadable game client.

---

## 2. Player experience and session structure

### 2.1 Modes

A new session opens in Sandbox free flight. Fly immediately or choose a starting position, conditions and flight settings. Explore, take bearings, practice orders and jump to a new location whenever the crew is ready. Built-in presets offer optional objective flights.

Campaign is a separate future mode. References to campaign mechanics elsewhere in this document are design ideas for later work.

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
- The solo pilot or host can pause the flight or start a fresh flight at another location.

### 2.4 Replay

All Sandbox presets are available immediately. Replaying a preset resets the ship and its consumables. Sandbox has no unlocks or campaign progress.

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

The palette changes with sun angle, weather and season-like atmospheric conditions. The game should support bright morning flight, hazy afternoon light, moonlit landscapes, dense fog and a brilliant sky above cloud. The control car follows the *Bodensee* and *Nordstern* of 1919–21: riveted aluminium lattice girders, a doped cotton skin and dark enamel dials. The middle of its front window stands forward, and the panes on either side slant back to the corners. The outside repeats its posts, panes and cloth panels, with opaque glass for now. The cloth of the walls and roof is doped to match the hull, and the frame, door and bottom are bare aluminium like the motor cars. Brass is kept for the compass, speaking tube and camera, and wood for whatever the hands hold. Everything in the cabin can be clicked and does something; leave out anything that can't. The compass lies flat in gimbals, as on German airship compasses of 1914–18, and a barograph and a thermograph hang on springs in the front corners. At night each instrument has a small, warm, shaded lamp and the dome lamps stay off. No source found so far shows red light aboard. The envelope overhead can be seen from the windows and shades the cabin. The interface adds paper and mechanical typography without sacrificing legibility.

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

In-flight objective actions are performed from the relevant fixed ship interface, while shore-side narrative and mission interactions happen via first-person walking on the ground (including entering building drawing rooms) and in the Zeppelin's passenger compartment.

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

One player hosts a private lobby, selects a flight, sets the assistance level and invites up to five friends by join code or link. The server creates one authoritative airship simulation. Crew choose preferred initial stations but may switch during flight. There are no mandatory roles or minimum player counts above one.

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

## 9. Sandbox

The solo pilot or LAN host can jump to a town or enter map coordinates, set altitude above lake level, heading and speed, and choose weather and local time. A jump replaces the flight for everyone. The crew keeps its stations. The clock and weather designer also work during flight.

Custom presets store a free-flight setup in the browser. Only the built-in legacy presets have briefings, objectives, special rules and completion outcomes. Starting a custom flight from one of those setups drops all objective state. See the [flight guide](README.md) for the playable presets.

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

### 11.4 Sandbox data

Keep reusable starting settings separate from a checkpoint of a flight in progress. The host validates starting conditions and creates a fresh ship. An objective flight must be selected by built-in ID.

---

## 12. Production sequence and acceptance criteria

Build in vertical slices, using the same ship definition throughout. Establish early that the airship is enjoyable to fly.

| Stage | Deliverable | Exit criterion |
|---|---|---|
| A — Flight sandbox | Basic airship, lake terrain, helm, altitude and engine views | Stable cruise, turn, climb, descent and trim are understandable and enjoyable. |
| B — Weather and navigation | 3D wind, landmark chart, bearings, dead reckoning, clouds | Players can detect and correct drift using real observations; terrain/wind routes differ meaningfully. |
| C — Cooperative slice | Authoritative rooms, station leases, assistants, orders, reconnect | One and several players can fly the same delivery without station contention or hidden control resets. |
| D — Survival and celestial slice | Gas-cell damage, engine faults, repair queue, sky observations, transfer zones, defensive encounters | Failures are readable and recoverable; celestial sights constrain position; damage has physical consequences. |
| E — Campaign | Deferred | Scope and acceptance criteria to be defined separately. |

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
| SB-01 | Save a setup during an objective flight and launch it | Free flight starts with the selected conditions and no objectives. |
| SB-02 | Jump to another town in co-op | Everyone sees the new flight and retains their station. |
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
| View architecture | Fixed ship stations for flight operations (plus a planned passenger compartment), paired with first-person walking on the ground and building drawing rooms for NPC interactions. |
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

If the crew wants to take the _Meridian_ out again simply to see what the sky is doing, the demo has succeeded.

