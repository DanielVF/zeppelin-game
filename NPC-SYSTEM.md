# NPC & Narrative System — Technical Specification

Draft 0.1 · Companion to [GAMESPEC.md](GAMESPEC.md) and [TECHSPEC.md](TECHSPEC.md)

## 1. Goals & Scope

This document specifies the data model, runtime engine, authoring format, and integration boundaries for the world's NPC, faction, mission, and global-event system.

**Target scale (initial campaign slice):**
- **~5** multi-stage, potentially branching global events (e.g., Empress of Austria's visit, rail bridge construction).
- **~15** named NPCs distributed across multiple regional factions.
- **Generic role pools** (e.g., `fisherman`, `dockhand`, `rail_worker`, `clerk`) populating town streets.
- **Three interaction spaces:**
  1. **Town streets** (FPV walk-around): generic NPCs pulling from shared pools.
  2. **Drawing rooms** (click a building to enter a room with 1+ low-poly NPCs): primary narrative hub.
  3. **Zeppelin passenger compartment**: in-flight conversations with passengers aboard the ship.

**Core design principles:**
- **Progression via introductions:** Social trust and explicit introductions unlock new NPCs, rooms, and faction work rather than XP or level gates.
- **Hybrid dialogue flow:** Single-shot exchanges on the street and for high-priority `on_enter` room interrupts; **Greeting → Topic Menu** for named NPCs in drawing rooms and the passenger cabin.
- **YAML authoring, compiled JSON runtime:** Human- and LLM-friendly line-based YAML files compiled and statically validated into a single JSON bundle for the browser.
- **Deterministic, serializable state:** Pure-JS engine with zero DOM or Three.js dependencies so it runs identically in `host.worker.js`, Node unit tests, and CLI checks.

---

## 2. Architecture & File Layout

```text
data/narrative/                 # Authoring source (YAML)
  factions.yaml
  npcs.yaml
  events.yaml
  missions.yaml
  storylets/
    pools.yaml                  # Shared role/faction/town pools
    empress_visit.yaml          # Event-focused storylets
    rail_bridge.yaml
    <npc_id>.yaml               # Optional per-NPC files

scripts/build-narrative.mjs     # Parses YAML -> validates -> writes compiled JSON
checks/narrative.mjs            # Static analysis (broken refs, dead flags, reachability)
test/narrative.test.mjs         # Deterministic unit & scenario tests (node --test)

src/narrative/
  compiled.json                 # Generated runtime bundle (imported by engine)
  engine.js                     # Pure state transitions, salience, dialogue runner
  predicates.js                 # Declarative `when` evaluator
  effects.js                    # Declarative `do` mutator
  turnaround.js                 # Time-advance & global-event state machine
  roomUI.js                     # Drawing-room / dialogue presentation layer (DOM)
```

### Authority Boundary
- **Authoritative state** lives in the campaign/simulation state (inside `host.worker.js` when running a session, or serialized to save JSON).
- **UI layers** (FPV town walk, drawing room view, passenger cabin) never mutate narrative state directly. They dispatch plain action objects (`enter_room`, `talk_npc`, `talk_pool`, `select_topic`, `choose`, `leave_room`, `advance_time`) and render the returned view snapshot.

---

## 3. Runtime State Schema

All mutable narrative state is stored in one plain, JSON-serializable object:

```json
{
  "version": 1,
  "clock": {
    "hours": 144.0
  },
  "events": {
    "empress_visit": { "stage": "approaching", "enteredAt": 120.0 },
    "rail_bridge":   { "stage": "piers", "enteredAt": 48.0 }
  },
  "factions": {
    "austria":       { "standing": 0 },
    "rail_syndicate":{ "standing": 1 },
    "lakeside":      { "standing": 2 }
  },
  "npcs": {
    "contessa_visconti": {
      "known": true,
      "introducedBy": "harbormaster_como",
      "trust": 2,
      "lastSeenAt": 72.0,
      "memory": ["met_envoy", "delivered_letters"],
      "fired": ["contessa_first_meeting"],
      "cooldowns": { "contessa_weather_remark": 168.0 }
    }
  },
  "pools": {
    "firedGlobal": ["fisherman_empress_rumor_1"],
    "cooldownsGlobal": { "fisherman_wind_tip": 156.0 }
  },
  "missions": {
    "empress_mail": {
      "status": "active",
      "acceptedAt": 124.0,
      "outcome": null
    }
  },
  "worldFlags": {
    "bridge_survey_delayed": false
  },
  "session": {
    "context": "drawing_room",
    "roomId": "villa_serbelloni",
    "present": ["contessa_visconti", "austrian_envoy"],
    "visitSnapshot": {
      "contessa_visconti": { "daysAway": 3.0 }
    },
    "active": null
  }
}
```

**Design notes on state:**
- **Single clock (`clock.hours`):** Continuous hours since campaign start (e.g., `day = Math.floor(hours / 24) + 1`, `hourOfDay = hours % 24`). Avoids calendar edge cases while supporting both hour-scale turnaround and day-scale event timers.
- **Visit snapshot for `daysAway`:** When entering a room or starting a conversation with an NPC, compute `daysAway = (clock.hours - npc.lastSeenAt) / 24` (or `null` if never met) and cache it in `session.visitSnapshot` for the duration of that visit. Stamp `npc.lastSeenAt = clock.hours` when leaving the room/conversation so greetings and topics during the same visit see a consistent `daysAway`.
- **Cooldowns store expiry timestamps** (`clock.hours + cooldown_days * 24`), so nothing needs to decrement on every tick.

---

## 4. Authoring Schemas (YAML)

### 4.1 Factions (`factions.yaml`)

```yaml
factions:
  - id: lakeside
    name: Lakeside Guilds
    initial_standing: 1
    rivals: [rail_syndicate]
    allies: []
    description: Fishermen, boatmen, and small harbor masters around Lake Como.

  - id: rail_syndicate
    name: Lombard Rail Syndicate
    initial_standing: 0
    rivals: [lakeside]
    allies: [milan_industry]
```

### 4.2 Named NPCs (`npcs.yaml`)

```yaml
npcs:
  - id: contessa_visconti
    name: Contessa Elena Visconti
    faction: aristocracy
    tags: [aristocrat, bellagio, hostess]
    home_room: villa_serbelloni
    initial:
      known: false
      trust: 0
    # Evaluated top-to-bottom; first matching rule wins; falls back to home_room.
    placement:
      - when: { mission.escort_contessa: active }
        room: passenger_cabin
      - when: { event.empress_visit: in_como }
        room: villa_carlotta_salon
      - when: { event.empress_visit: departed, world.contessa_exiled: true }
        room: null   # temporarily absent from the region
```

### 4.3 Global Events (`events.yaml`)

Each event is a finite state machine supporting **time-driven** progression, **condition-driven branching**, and **stage-entry side effects**:

```yaml
events:
  - id: empress_visit
    name: Visit of the Empress of Austria
    initial_stage: rumored
    stages:
      rumored:
        duration_days: 4
        next: approaching
      approaching:
        duration_days: 5
        next: in_como
        on_enter:
          set_world: { empress_banners: true }
      in_como:
        duration_days: 3
        branches:
          - when: { world.empress_scandal: true }
            to: departed_scandal
        next: departed_smooth
      departed_smooth:
        terminal: true
        on_enter:
          set_world: { empress_banners: false }
      departed_scandal:
        terminal: true
        on_enter:
          set_world: { empress_banners: false }
          faction: { austria: -1 }
```

### 4.4 Missions (`missions.yaml`)

Missions bridge the narrative layer and the flight/world simulation:

```yaml
missions:
  - id: empress_mail
    title: Imperial Dispatches to Como
    giver: contessa_visconti
    faction: austria
    type: delivery                  # delivery | observation | rescue | passenger
    params:
      destination: como_pier
      cargo_kg: 120
    expires_when:
      event.empress_visit: "!approaching"
    on_complete:
      trust: { contessa_visconti: +2 }
      faction: { austria: +1 }
      set_memory: { contessa_visconti: [delivered_imperial_mail] }
    on_expire:
      trust: { contessa_visconti: -1 }
      set_memory: { contessa_visconti: [missed_imperial_mail] }
```

### 4.5 Storylets (`storylets/*.yaml`)

One unified format covers `on_enter` interrupts, `greeting` lines, `topic` menus, `ambient` street barks, and `passenger_cabin` conversations:

```yaml
storylets:
  - id: contessa_empress_intro
    speaker: contessa_visconti          # NPC id OR { tag: "fisherman" } / { faction: "lakeside" }
    trigger: on_enter                   # on_enter | greeting | topic | ambient
    priority: high                      # urgent | high | normal | fallback
    once: per_npc                       # never | per_npc | global
    cooldown_days: 0
    label: null                         # Required when trigger == "topic"

    when:
      context: drawing_room
      event.empress_visit: approaching
      present: [austrian_envoy]
      trust: ">= 1"
      not_memory: [met_envoy]

    nodes:
      start:
        speaker: contessa_visconti      # Optional; defaults to storylet speaker
        text: |
          Captain—just in time. You've been away {days_away} days, and half
          the lake is already hanging imperial bunting.
        choices:
          - text: "Who is your guest?"
            next: intro_envoy
          - text: "I have urgent dispatches first."
            when: { mission.como_mail: active }
            next: defer

      intro_envoy:
        speaker: austrian_envoy
        text: "Herr Kapitän. The Contessa speaks highly of your discretion."
        do:
          introduce: { target: austrian_envoy, by: contessa_visconti }
          set_memory: [met_envoy]
          trust: { contessa_visconti: +1 }
        choices:
          - text: "At your service."
            do: { trust: { austrian_envoy: +1 } }
            next: end
          - text: "Discretion depends on the wind, Excellency."
            do: { faction: { austria: -1, lakeside: +1 } }
            next: end

      defer:
        text: "Very well—speak to me when your hands are free."
        next: end
```

**Shared pool example:**

```yaml
  - id: fisherman_empress_rumor
    speaker: { tag: fisherman }
    trigger: ambient
    priority: normal
    once: global                        # Only one fisherman tells this rumor
    when:
      context: street
      event.empress_visit: approaching
    nodes:
      start:
        text: "Customs boats everywhere since Tuesday. They say the Empress won't tolerate a single smuggling skiff on the water."
        choices:
          - text: "Good to know."
            next: end
```

---

## 5. Declarative Predicates (`when`) & Effects (`do`)

No `eval` or arbitrary JS strings. Every key is statically checked at build time.

### Supported `when` Predicates
| Key | Meaning / Example |
|---|---|
| `context` | `"drawing_room"` \| `"passenger_cabin"` \| `"street"` |
| `room` / `town` | Exact room or town id (or array of allowed ids) |
| `present` | Array of NPC ids that must all be in the current room |
| `not_present` | Array of NPC ids that must not be in the room |
| `alone` | `true` if only the speaking NPC is in the room |
| `known` | `true` / `false` (whether the player has been introduced to speaker) |
| `introduced_by` | NPC id who introduced the speaker |
| `trust` | Comparison string (`">= 2"`, `"< 0"`, `"== 1"`) on speaker, or `{ npc_id: ">= 2" }` |
| `days_away` | Comparison string (`">= 7"`) against `visitSnapshot[speaker].daysAway` |
| `memory` / `not_memory` | Array of flags on speaker (or `{ npc_id: [flags] }`) |
| `faction.<id>` | Comparison string on faction standing (`">= 1"`) |
| `event.<id>` | Stage id, `"!stage"`, or array of stage ids (`[approaching, in_como]`) |
| `mission.<id>` | `"unstarted"` \| `"active"` \| `"completed"` \| `"failed"` \| `"expired"` |
| `world.<flag>` | Exact match or comparison on `worldFlags[flag]` |
| `flight.<prop>` | Passenger cabin hooks (e.g., `flight.weather: storm`, `flight.region: milan`) |

### Supported `do` Effects
- `trust`: `+1` (current speaker) or `{ npc_id: +1, other_id: -1 }`
- `faction`: `{ faction_id: +1 }`
- `set_memory` / `clear_memory`: `[flag]` (current speaker) or `{ npc_id: [flag] }`
- `introduce`: `{ target: npc_id, by: npc_id }` (sets `known = true`, `introducedBy = by`, and optionally seeds initial trust)
- `offer_mission` / `complete_mission` / `fail_mission`: `mission_id`
- `set_event`: `{ id: event_id, to: stage_id }` (immediately transitions and runs `on_enter`)
- `set_world`: `{ flag: value }`

---

## 6. Salience & Interaction Algorithms

### 6.1 Room Casting (`resolveRoomCast(state, roomId)`)
For each named NPC, evaluate their `placement` rules top-to-bottom; the first matching rule yields their current room (or `home_room` if none match). Return all NPCs whose resolved room equals `roomId`.

### 6.2 Salience Scoring (`rankStorylets(candidates, state, ctx)`)
1. **Filter** to storylets matching `trigger`, `speaker` (exact id or pool tag/faction match), `when`, and not blocked by:
   - `once: per_npc` (in `npc.fired`)
   - `once: global` (in `pools.firedGlobal`)
   - active cooldown (`clock.hours < cooldownExpiry`)
2. **Score** each eligible storylet by tuple:
   - **Primary:** `priority` tier (`urgent: 400`, `high: 300`, `normal: 200`, `fallback: 100`)
   - **Secondary:** `specificity` = count of `when` clauses (+10 bonus if `speaker` is an exact NPC id rather than a pool matcher)
   - **Tertiary:** deterministic tie-break (seeded RNG for `ambient` pool variety; declaration order for named NPCs)

### 6.3 Hybrid Interaction Flows

1. **Enter Drawing Room (`enter_room(roomId)`):**
   - Resolve `present = resolveRoomCast(state, roomId)` and snapshot `daysAway` for each present NPC.
   - Query `trigger: on_enter` across all present NPCs.
   - If one or more match, immediately start the single highest-salience storylet (its speaker addresses the player on entry).
   - Otherwise, render the room idle; all present NPCs wait to be clicked.

2. **Click Named NPC (`talk_npc(npcId)` in drawing room or passenger cabin):**
   - Only NPCs with `known: true` are clickable; unintroduced NPCs (`known: false`) remain present in the room as non-clickable figures until someone introduces you ("social rules").
   - Run `rankStorylets` for `trigger: greeting` → pick #1 (single line/node, no menu needed).
   - Run `rankStorylets` for `trigger: topic` → take top `N` (default `5`), displayed as selectable choices alongside *"Take your leave"*.
   - Selecting a topic runs its choice-driven node graph (`nodes`). Text supports simple `{variable}` interpolation (e.g., `{days_away}`, `{town}`, `{ship_name}`); no inline conditional markup. On `next: end`, return to the NPC's topic hub and **re-run** topic salience so newly unlocked or completed topics update immediately.

3. **Click Generic Street NPC (`talk_pool(roleTag, townId)`):**
   - Run `rankStorylets` for `trigger: ambient` with `context: "street"`, `town: townId`, and `speaker` matching `{ tag: roleTag }`.
   - Play the single top storylet to completion, record `firedGlobal` / cooldown, and return to FPV walking.

4. **Leave Room (`leave_room()`):**
   - For every NPC the player spoke with during the visit (or all present NPCs—configurable), stamp `npc.lastSeenAt = state.clock.hours` and clear `session`.

---

## 7. Turnaround / Time-Advance Pipeline

Whenever refueling, repairs, or resting advances the clock by `deltaHours`:

1. `state.clock.hours += deltaHours`
2. **Advance global events** (loop until no event changes, max 10 iterations as cycle guard):
   - For each non-terminal event:
     - Check `stage.branches` in order; if a branch's `when` matches, transition to `branch.to`.
     - Else if `stage.duration_days` is set and `(clock.hours - event.enteredAt) >= stage.duration_days * 24`, transition to `stage.next`.
   - On transition: update `event.stage`, `event.enteredAt = clock.hours`, and execute `stage.on_enter` effects.
3. **Expire missions:** For each `active` mission with `expires_when`, if true, set status to `expired` and run `on_expire`.
4. **Emit turnaround notes:** Return a structured diff (`eventTransitions`, `expiredMissions`, `worldVisuals`, `notes[]`) so the UI can display a brief turnaround summary / dispatch card (e.g., authored `turnaround_note` strings on event stages and expired missions) and the 3D world can update scenery (e.g., rail bridge construction stage, lakeside banners).

---

## 8. Build, Validation & Testing

- **YAML compilation (`scripts/build-narrative.mjs`):** Parses `data/narrative/**/*.yaml` (using the `yaml` npm package) into `src/narrative/compiled.json`.
- **Static checks (`checks/narrative.mjs`):** Runs in CI / pre-commit and fails on:
  - Unknown NPC, faction, event, stage, mission, or room IDs in any `when`, `do`, or `placement` block.
  - Broken `next` node targets or unreachable nodes inside a storylet.
  - Missing `label` on `trigger: topic` storylets.
  - **Orphaned memory/world flags:** warns if a flag is checked in `when` but never set anywhere in `do` (or vice versa)—catches typos immediately.
  - **Introduction reachability:** verifies every named NPC with `initial.known: false` has at least one `introduce` effect targeting them.
- **Headless scenario tests (`test/narrative.test.mjs`):** Uses `node --test` to simulate full event arcs (e.g., advancing time through all stages of `empress_visit`, verifying pre-visit topics expire and post-visit aftermath fires).

---

## 9. World & Multiplayer Integration Hooks

- **FPV town walk (`src/onshore.js` / `src/shoreScene.js`):** Building doors carry a `roomId`; clicking dispatches `enter_room(roomId)` and transitions to the low-poly drawing-room camera/UI. Generic town NPCs carry `{ role, townId }` and dispatch `talk_pool`.
- **3D world visuals:** `getWorldVisualState(state)` exposes event stages and relevant `worldFlags` (e.g., `rail_bridge: "piers"`, `empress_banners: true`) so scenery modules can toggle props/structures cleanly.
- **Multiplayer (`host.worker.js`):** Narrative state lives on the host worker. Broadcast snapshots let all crew members see active dialogue in the drawing room or passenger cabin, and **any crew member** may select dialogue choices (first valid command received by the worker advances the node).
- **Persistence:** Campaign narrative state is saved locally in the browser (`localStorage` plus optional JSON export/import); no server-side save storage is required.

---

## 10. Resolved Design Decisions

| Topic | Decision |
|---|---|
| Co-op dialogue control | Any crew member can click dialogue choices (first-received on host worker wins). |
| Unintroduced NPCs | Visible in drawing rooms if placed there, but non-clickable until `known: true` via an introduction. |
| Text interpolation | Simple `{variable}` substitution only (no inline conditional syntax). |
| Turnaround feedback | Display brief turnaround notes / dispatch summaries when time advancement triggers event transitions or mission expirations. |
| Save persistence | Local browser persistence (`localStorage` + JSON export/import). |
