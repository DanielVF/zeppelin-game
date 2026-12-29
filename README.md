# Zeppelin · Lake Como Sandbox

Free flight and four built-in presets for one to six desktop browsers with six positions. It uses a simplified flight model and modern elevation data with stylized scenery.

[Lake Como town checklist](data/town-coverage.md) tracks layouts, custom landmarks and photo studies within 10 km of the lake. It also lists the [two object towns](data/plain.md) on the plain around Milan.

[Building Milan](MILAN-BUILDING.md) sets out the 1890–1900 reconstruction campaign. See the [historical atlas](data/milan/README.md) for period maps, work areas and the city boundary.

Open the [Milan survey](http://localhost:9341/milan.html) for the 1898 atlas on the flight terrain. Use **M** to toggle it in the survey or free flight. Start from the survey or choose **Sandbox → Jump to → Milan** for the northern approach, Duomo or southern circuit. City construction has yet to begin.

## GitHub Pages (solo)

In the repository’s **Settings → Pages**, choose **Deploy from a branch**, select `master` and `/docs`, then save. The checked-in site works at a project URL such as `https://username.github.io/zeppelins/`.

After changing the game, run `npm ci` once per checkout and `npm run build:pages` for each release. Commit and push the updated `docs/` files. The build refreshes `index.html`, `milan.html`, `.nojekyll`, `elevation-credits.txt` and the generated `assets/` directory. Pages also serves the existing research files in `docs/`.

Preview locally with `python3 -m http.server 9341 --directory docs` and open [localhost](http://localhost:9341/). Free flight, all four presets and controller settings work in the browser. Hosting and joining rooms require the LAN server below.

## Run a flight

Extract **Zeppelin-LAN.zip**. The host needs Python 3.9 or newer. The Python WebSocket library is bundled in the vendor directory. No Node.js, pip or internet connection is required to play.

From the extracted directory run:

```sh
python3 server.py
```

The Python server defaults to [http://localhost:9341/](http://localhost:9341/). Set the `PORT` environment variable before launching to use a different port.

On Windows, double-click **Start Zeppelin.cmd** or use `py server.py`. Use Ctrl+C in the terminal to stop the server.

For solo play only, `python3 -m http.server 9341 --directory dist` also works. Serve the contents of dist at the site root. The standard static server doesn't handle the /signal WebSocket used for room codes.

1. Open the printed localhost address on the host in a desktop browser with WebGL2 enabled. A solo flight starts immediately. Press P to pause while everyone joins.
2. Choose **Crew → Host this flight** and share the five-character room code and printed LAN address. Keep the server terminal running and this browser tab visible.
3. Each of the other five computers opens that LAN address, selects **Crew**, enters a name and code, then selects **Join**. No software installation on the guests is needed.
4. Close the crew panel. The host can resume with P. Select any position, including one already occupied. Players share the controls and each has an independent view. Solo and co-op share the same controls.

Use a trusted private LAN. Allow TCP 9341 on your home network if necessary. Direct WebRTC peer connections must be permitted between computers. Avoid guest Wi-Fi with client isolation. No external signaling, STUN or TURN service is configured. The Python process serves static files and connects peers. The host browser runs the simulation. Hiding the host tab pauses the flight. Refreshing or closing it ends the session.

## Gamepads and joysticks

Open **Crew**, move the stick or press a controller button, and check the live percentages. Choose a device and axis for each surface. By default the left stick steers right when pushed right and raises the nose when pulled back. Use **Invert** to reverse either axis. The browser remembers your mapping. Check **Rudder**, **Elevator**, or both to take control from any station. Joysticks work when exposed through the browser Gamepad API.

Each checked surface has one pilot. Its automatic hold, orders and station inputs are disabled. Uncheck it to resume the last automatic target. The host and anyone at Captain can also use **Release** in Crew. Losing a device, leaving, or missing heartbeats or stick updates for about two seconds releases the affected controls. Reconnecting requires checking the boxes again.

For browsers that require a secure context, use localhost on the host. For LAN guests, both servers support HTTPS. Set `TLS_CERT` and `TLS_KEY` to paths outside `dist/` for a PEM certificate chain and private key before starting the server. Use a certificate trusted by each computer and open the HTTPS address matching the certificate on all computers. For example, in a Unix shell run `TLS_CERT=/path/server.crt TLS_KEY=/path/server.key python3 server.py`. Without these variables the server uses HTTP.

## Webcam stripe control

In **Crew**, choose a webcam color for each axis, for example **Webcam · Red** for Rudder and **Webcam · Blue** for Elevator. Click **Enable webcam**, then check the surfaces you want to control. You can do this with no stripes in view. Only **Enable webcam** requests camera access. Use localhost or HTTPS. Video stays on your device and the microphone stays off. A reload remembers your mappings and inversion settings and starts with the camera off.

Use long, straight orange, black, red, blue, green or white stripes against a contrasting background. Each color tracks independently. If several stripes share a color, the tracker favors the largest, giving preference to the current stripe when sizes are close. **Webcam · Automatic** follows the most prominent stripe across all colors.

In the mirrored preview, tilting the top right gives positive input. Vertical is neutral within 3° and 45° gives full input. Use **Invert** at any time to reverse an axis. The wheels follow the commands while the gauges show the actual control surfaces.

Tracking smooths movement across several frames. A missing stripe leaves its axis assigned at zero until it returns. Closing Crew keeps the camera running. Uncheck a surface to resume its automatic hold, or click **Disable webcam** to stop capture and release all webcam controls.

## Restart the server from a source checkout

With Python 3 and tmux installed, run this from the project root in a Unix shell.

```sh
./restart-server.sh
```

The command starts or restarts the Python server in the background in the `zeppelins` tmux session. It serves the existing `dist/` on [port 9341](http://localhost:9341/). To use another port, pass it each time, for example `PORT=9441 ./restart-server.sh`. Restarting clears active room codes.

After editing towns or other client files, rebuild first so the server picks up your changes.

```sh
npm run build && ./restart-server.sh
```

If you started `python3 server.py` directly in a terminal, stop it with Ctrl+C before switching to the script. The script only replaces a dedicated server session for this checkout.

## Forest preview

Open [Forest study](http://localhost:9341/forest.html?view=layers) after running `./restart-server.sh`. The page automatically renders all eleven views, including a close look at snowy firs on Monte Bregagno, on load and after each server restart, starting with the requested view. A check mark appears after the server confirms each image and profile. Use **Capture all** to repeat the batch, or select a view to capture it individually. Leave the page open between builds. Each view replaces its own JPEG and JSON report in `forest-captures/`. This directory stays outside the served files and is ignored by Git. Anyone using the preview on the trusted LAN can replace these captures. Starting `python3 server.py` directly leaves the receiver off unless `FOREST_CAPTURE=1` is set.

The report separates renderer setup, frame submission, completion including a one-pixel readback, and JPEG encoding. Counts cover all passes. Warm frames advance the clock by half a second each to refresh reflections. The preview takes five samples, or one if the first frame exceeds five seconds. Compare results at the same resolution and on the same hardware. The readback forces synchronization, so these timings include overhead beyond normal gameplay.

## Town survey

Browse the [Building index](http://localhost:9341/buildings.html) to find existing models by name, town, type or source file. Select a thumbnail to rotate the model, check its dimensions or save a PNG.

Open [Town survey](http://localhost:9341/towns.html) to inspect a settlement without starting a flight. Choose a town, season and time of day, then switch viewpoints and adjust zoom. The URL preserves these choices. Try [Varenna on an autumn afternoon](http://localhost:9341/towns.html?town=Varenna&view=water&season=autumn&period=afternoon). Press **H** to hide the controls for a screenshot. The [town building guide](TOWN-BUILDING.md) covers the reusable scenery tools and the source checkout.

Steam trains serve 16 stations on Lecco–Bellano–Colico, Varese–Porto Ceresio and Saronno–Como. The navigation chart marks the tracks and stations. Select **Station** or **Night train** in the town survey to see a scheduled stop. Try the [Varenna viaduct](http://localhost:9341/towns.html?town=Varenna&view=viaduct) for the mountain railway. See the [historical and photographic references](data/README.md#railways).


## Controls

- Drag the world to look around. Scroll to zoom. Double-click to reset. V switches between exterior and gondola.
- **1 Captain** lets you walk inside the Captain’s Gondola. The elevator panel on the left faces Engineering on the right wall. Click either panel, the helm ahead on the right or the aft door to Navigation. Press **Escape** or click **Disconnect** to stand beside the station you just left in Captain mode. Escape from Exterior returns you to your previous spot. Number keys and bottom buttons still take you straight to a station. Several players can use the same controls together.
  - Click Speed, Direction or Altitude to edit an order. Enter or the check mark sends it. Escape cancels. The white pointer shows the current value and the gold triangle marks the target. Speed hold adjusts engine power until Engineering changes a throttle. Heading orders take effect immediately, even with a crew member at Helm.
  - Use **WASD** to walk around the bridge and drag to look in any direction. Walk up to a window and drag upward to look down. Click the binoculars on the window shelf for 5× magnification and the bearing you’re looking along. Look up from a window to see the envelope overhead. Click the preset card for arrival instructions.
  - Everything in the cabin answers a click. The speaking tube leads to Engineering for now, the control chains to the Helm or Altitude station they serve, and the curtain to Navigation. Click a dome lamp to switch it on or off. Click a recorder in either front corner to step up to it, then click again, walk or press **Escape** to step back. The **barograph** to port shows the last half hour of altitude, and the **thermograph** to starboard shows air and gas temperature.
  - The captain’s view leans slightly with the deck, lags behind turns and shifts as the gondola accelerates. Zoom dampens the movement. Binoculars, recorder close-ups and the helm stay steady. Turn on **Reduce motion** in your operating system to disable the added movement.
  - At night each instrument has its own small shaded lamp and the dome lamps stay off, so the windows stay clear. The recorders burn low until you step up to one. Lamps and recorder charts are local to each player.
- **2 Helm** lets you drag the wheel horizontally or use A/D to adjust the rudder by one degree per step. The −5° and +5° buttons adjust the rudder by five degrees. Click the centre plate or press **0** to centre the rudder. All these actions disengage heading hold. The rudder keeps its setting across station changes until the captain issues a new heading order.
- **3 Altitude** looks out the port windows of the front gondola. Drag the wheel vertically or click the scale to set the elevator between −26° and +26°. W/S adjust it by one degree per step. The wheel holds its setting when released. **0°** centres it. The pointer tracks actual elevator movement. Moving the wheel turns **Kapitän** off. Toggle it on to follow the captain’s last altitude, or off to keep the present angle. Switching stations preserves the setting. A new altitude order immediately turns **Kapitän** on, even with a crew member at the wheel. Heading orders leave the elevator alone.
  - Releases happen immediately and are permanent. A numbered valve vents 1.2 kg from that cell. **Alle Zellen** vents 0.1 kg from each of the 12 cells.
  - **Heck** drops 20 kg of aft ballast and **Bug** drops 20 kg forward. **Beide** drops 10 kg from each tank.
- **4 Engineering** controls all four engines individually or together. Drag the ivory master lever in the middle to set all four engines. The left column controls port motors A and B. The right column controls starboard motors C and D. Pull below the centre mark for reverse.
  - The levers show your orders immediately. The gauges show actual thrust, with the master showing the average. For ordinary changes, the crew takes one second to respond, then the propellers speed up or slow down under load.
  - **All stop** lets the propellers coast after that one-second delay. **Back 25%** orders reverse and **Ahead 10%** orders forward thrust. A reversal immediately brakes each propeller turning the wrong way, pauses at rest to change gear, then builds thrust in the new direction. The ship takes longer to change direction. Negative speed means you are moving backwards.
- **5 Navigation** sights nearby landmarks. Take two well-separated bearings within 30 seconds. Click the chart to set a waypoint, then share the course with the captain. The crew shares one chart. Small brown dots mark the main summits at least 1,000 m above the lake. The board on the back wall of the bridge follows the navigator’s pencil work, pan and zoom.
- **6 Exterior** orbits the ship. Press V to return to Captain.
- **7 Onshore** puts you on foot below the ship or on nearby dry land. Use **WASD** to walk, hold **Shift** to run and drag or use the arrow keys to look around. On touchscreens, move with the thumbstick. Click **Camera** to take a picture and **Escape** to step back. Switching stations leaves your captain ashore, visible from the ship. Select Onshore again to resume walking, or click the **up arrow** at bottom left to bring the captain aboard. The next trip ashore starts at a new spot near the ship’s current position. You can walk through trees.
- **Field camera**. Click the tripod at the back on the port side in Captain to stand behind it. Use WASD to roll the tripod and drag to aim. Click the camera or press **Enter** to look through the inverted ground glass. Drag the glass to fine-tune your aim, then slide the brass focus carriage or scroll to focus. Hold the right mouse button over a detail to use the loupe. A black strip is a window post. Roll forward until the lens is just above the sill, then move sideways to clear the post.
  - Click a lens in the lower-left rack to fit the 120 mm wide, 200 mm standard or 300 mm long lens. The empty socket shows which lens is mounted.
  - Drag or scroll the brass rings. Double-click to reset one. Tilt changes the focus plane, shift and rise reframe the image. Depth of field follows real lenses on a 13 × 18 cm plate. Distant scenery is sharp throughout, while subjects within a few dozen metres need focusing. The rack focuses down to 2 m. Stop down to sharpen more of the scene. Compensate with a longer shutter time, at the risk of motion blur.
  - Squeeze the pneumatic release by holding down the rubber bulb, or press **Space** to see the print. Press **Space** again to return to the glass, then **Escape** to step back behind the camera. A second **Escape** returns you to Captain. Settings and position are local to each player. Prints are temporary. See the [camera reference](docs/camera/field-camera.pdf) for the historic plates behind the effect.

## Sandbox

On your first visit, **Morning Dispatch** starts in flight over Argegno with you facing forward from the back of the gondola. Click the route for the briefing. Reopening the base URL starts Free Flight, while a saved flight link restores your position and view. Open **Sandbox** from any station to choose a town, jump to a plotted chart waypoint, or enter east and north coordinates in metres. Set altitude above lake level, heading, speed, season, local date, exact time or time of day and weather. Check the terrain ahead before flying. **Jump & fly** starts a fresh free flight for the whole crew, with no delivery or timer. Only the host can change the shared setup.

For a custom sky, use **Edit live weather** and return to Sandbox with **Current** weather selected. Enter a name and choose **Save** to keep a setup in this browser. Pick it from **My presets** and choose **Jump & fly** to reuse it. Live time follows the clock each time you launch.

The airship wears the clear-doped linen of 1915. Tick **Silver-doped hull** in **Sandbox** for the aluminium finish of later ships. The cloth of the control car always matches the hull. It changes at once, and each browser keeps its own choice.

The four built-in presets below retain their objectives. Choose one at the top of **Sandbox** to read its briefing. Saving a setup during a preset creates a free flight without the objectives.

### Render performance

Click **FPS** in the header or press **F** to cycle through the counter, detailed timings and off. Each client measures its own 3D draws. Paused or chart-only views can show zero when the scene stays unchanged.

The panel averages CPU work, draw calls and triangles per rendered frame over roughly half a second. GPU times show the last completed sample where supported. CPU and GPU work can overlap. Frame intervals also include browser scheduling and time outside the 3D renderer. Lake reflections include their own scenery and clouds.

### Finding your way around the lake

Presets 01 and 02 depart over the water at **Argegno**. Preset 03 begins beside **Lomazzo** station. The 80 × 100 km map uses a 50 m elevation grid, with [rivers and canals](data/rivers.md) cut into it. The altimeter measures from the centre of the front cab’s underside, accounting for pitch and roll. Altitude orders and sandbox starts use the same point. The altimeter and chart use Lake Como as zero. Town sizes reflect selected 1910–1911 population figures. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap. See the bundled map data and credits for sources.

At Navigation, use **Fit lake** to see Lake Como, scroll to zoom around the pointer and drag to pan. Plot a waypoint to check the terrain there. A shared course gives a straight bearing. Check for intervening ridges. The preset card shows direct distance, which can be substantially shorter than the path over water.

### Preset 01 · Morning Dispatch

Depart at 11:00 local time on a clear summer morning. Fly the dispatch 16.5 km to Como. Fly south along the lake past Brienno, bend southwest at Laglio and pass Cernobbio before turning into Como bay. For a visual fix near departure, sight Argegno and Brienno within 30 seconds.

### Time and season

Click the header clock to see the local date, time and wind at the ship. Set the date and time in **Sandbox** before choosing **Jump & fly**. Live time uses the host’s current instant in **Europe/Rome**, including summer time. It follows the wall clock through a pause or reload. Custom time advances one second per second of flight and pauses with the ship. The URL remembers your choice. Navigation and the flight instruments keep elapsed flight time.

Choose a season to jump to 15 January, April, July or October. Dawn and dusk follow the approximate solar horizon at Lake Como. Ridges can hide the sun. Winter snow settles mainly on higher slopes, leaving the mild lakeshore clear. In the evening the promenade lamps and windows light up. Lights fade from 22:00 to 01:00 and remain off until 05:00.

Set **Local date** to explore lunar phases. Compare 3 January 2026 and 18 January 2026 at **Late night** for a moonlit and a moonless flight. The clock shows the Moon’s illuminated percentage, bearing and altitude. The astronomical calculations approximate the lunar orbit and sidereal rotation. They omit atmospheric refraction, eclipses, precession and stellar proper motion.

The night sky holds 1,014 stars: every entry to magnitude 4.5 (excluding the Sun), plus the fainter ones needed to complete the figures of all 88 IAU constellations. They are selected and rounded from [HYG v4.1 by David Nash / Astronexus](https://github.com/astronexus/HYG-Database). The figures come from [Stellarium’s modern IAU sky culture](https://github.com/Stellarium/stellarium/tree/master/skycultures/modern_iau). The derived catalogue in `src/stars.js` is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Rebuild it with `python3 scripts/build-stars.py WORK --fetch`. Magnitudes and B−V colour indices control brightness and tint.

The [local wind guide](https://lagodicomo.com/it/i-venti/) describes the morning **Tivano** from the northeast and afternoon **Breva** from the south. [Unione Sportiva Derviese](https://www.usderviese.it/usd/webcam.htm) describes stronger warm-season breezes, shelter on the Como arm and evening downslope winds. The [local climate guide](https://www.discovercomo.com/plan-your-visit/lake-como-weather/) describes mountain snow above the mild lake. Wind speeds, the snowline and household lighting schedules are gameplay approximations. Preset 02 retains its training crosswind near the surface and northward current aloft.

### Design weather

Open **Sandbox** and choose **Edit live weather**. The host can change the weather for everyone during flight or while paused. Start with **Broken ceiling** and fly below 320 m, inside the bank around 440 m and above it at 700 m. Heights refer to Lake Como. **Fold** keeps the panel nearby while you fly. **Clear air** removes all layers.

| Preset | What to look for |
|---|---|
| First light at Bellagio | Look east across the junction from 440 m. The early sun lights the upper cloud while mist clings to the shaded lake. |
| Winter islands | At 1,780 m look northeast toward Monte Legnone. The inversion rises over 12 minutes and then breaks up. |
| Sunbreak at Bellagio | Look southwest from just north of the point. The shower retreats up the lake over 22 minutes. |
| Lake-wide fog | Look south from 1,000 m over Argegno. The shallow bank follows the lake into the distance. Set radius to zero for regional coverage on any layer. |
| Autumn departure | Try October at dawn. Look down from Argegno for a shallow bank and gaps on the Brienno approach. The first bank lifts and thins over 30 minutes. |
| Above the White Sea | Climb above the 1,200 m deck to see peaks and a second layer. |
| Disappearing shoreline | Near Bellagio, the ceiling lowers to 160 m by minute six and opens by minute fourteen. |
| Summer over the Grigne | Try July afternoon. Look east near Mandello for mountain caps, growing cumulus and moving shade. |
| Passing shower | Follow a rain curtain down the Como arm. Rain fades out over 15 minutes. |

Each of the first three named scenes above includes a photo from the simulator. Select **Match clock** to use that photo's date and time across the crew. This leaves position, altitude, camera and elapsed weather time unchanged. [Compare the original and revised rendering](scenery-previews/lighting.html) with a draggable divider.

**Build a scenario.** Combine up to three layers. Pick the layer, set its type and adjust base, top, coverage and sight range. Under **Geographic extent**, drag from the centre of a bank to its edge on the map. Enter zero radius for regional cover. Under **Shape & motion**, set patch size, edge softness, top relief, turbulent detail and response to the wind. Use rain intensity on rain curtains. Raising the base lets rain end above the water.

**Time the changes.** Enter elapsed seconds from departure, click **+ Keyframe**, then edit the selected key. Up to six keys per layer can change the shape, location and intensity. Changes blend between keys. Restarting free flight retains the weather and starts its timeline again. Restarting a mission restores its departure time and weather. Weather presets preserve the current date and time. Give a design a name and press **Save** to keep it in this browser. The flight URL includes the active design.

**Read the atmosphere.** Seed sets the pattern. Temperature, dew point, water temperature and ground wetness affect condensation. The inversion limits fog and cumulus growth. Stability, heating, growth and decay control how much cloud survives. The weather model uses procedural approximations. It does not download forecasts or simulate a complete water cycle. Cloud shadows affect thermals and gradual envelope warming. The gas model retains its existing atmospheric temperature profile.

**Take a sight.** A bearing needs a clear path to the landmark within 4.5 km. The navigator may see a boat directly below while a long slant path through the same bank hides the shore. The simulation uses the broad cloud density for sights. Small curls and individual drops add visual detail. Check that a mission still has a viable route and enough visible landmarks before sharing a dense scenario.

### Reading the wind

The compass shows where the wind comes from at the Zeppelin’s altitude. Flags stream downwind, so a northerly breeze pushes them south. Watch for slack flags and smoother water behind headlands. The wind changes with height, along the shore and as gusts pass. Sailboats beat upwind on alternating tacks, sheet in the mainsail and jib when close-hauled, ease both on a beam reach and spread them wing-and-wing when running downwind.

Zero airspeed still allows drift. Near the pier, watch your speed over the ground and use small power corrections to stay over the deck.

### Terrain and weather

Near the lake, expect a shifting valley breeze. Above 250 m it blends into a stronger wind from the west, reaching the upper layer at 1,700 m. Wind bends along slopes, accelerates over crests and becomes more turbulent behind ridges. Watch for lift on the windward face and sinking air on the far side.

Sunlit land produces intermittent rising columns that broaden and drift downwind as they climb. Expect sinking air around the rising core. A thermal under the nose can pitch the ship up before lifting the tail. Uneven lift across the beam can roll the ship, and a crosswind that hits the nose first can yaw it. Heading and altitude hold take time to correct these disturbances.

The simulation averages wind at the eight corners of a 150 × 22 × 22 m box aligned with the envelope. Differences between samples drive damped attitude changes. Terrain and thermal effects use a procedural approximation with fixed morning sunlight. All players share the same weather at a given place and flight time.

### Motion on the bridge

The captain feels acceleration at the forward gondola, about 42 m ahead of the hull centre. A sudden pitch can lift the bridge before the ship gains altitude. The view settles as speed steadies and follows a small fraction of the deck angle. Added pitch and roll are limited to 1.25° each. These are comfort settings for the fictional ship.

[Mary Day Winn’s account of Hindenburg](https://thehistorypress.co.uk/article/zeppelin-hindenburg-transatlantic-workhorse/) describes smooth travel with very little engine noise or vibration. [C. E. Rosendahl recalled occasional rolls in crosswinds](https://pdhonline.com/courses/m481/m481handout.pdf#page=89), seldom exceeding 3–4°. [NACA flight tests on USS Los Angeles](https://ntrs.nasa.gov/citations/19930091394) recorded much higher tail loads in gusts than during smooth-air turns. These observations informed the choice to let gusts and manoeuvres drive the view and keep steady cruising quiet.

### Arrival

Start descending to about 25–30 m at least 2.5 km before Como. Follow the dock bearing shown within 2 km. Center the front gondola over the white ring on the red and white striped pier in the bay. The red diamond on the chart marks the dock. At the initial cruising speed, cut power about 280 m before the ring. Use short bursts of reverse to brake. Hold the front gondola over the deck at 15–45 m, below 8 km/h over the ground with less than 0.5 m/s vertical speed for three seconds. Select Captain → Orders → Lower ropes & deliver. A successful delivery without a visual fix gives partial credit.

## Preset 02 · The Windward Shore

Choose **The Windward Shore** from **Sandbox**. The flight starts at 15:00 local time in autumn with **Sunbreak at Bellagio** weather.

Fly 60 kg of machine parts about 22 km to Mandello del Lario. Round Bellagio to the north before turning south past Lierna. The lake passage starts at 180 m on a heading of 062°. Allow for drift when turning around the ridge. Descend to 30 m as you approach Mandello.

Near Argegno, take a two-landmark fix in Navigation. Repeat at least 30 seconds later. The chart compares your fix with dead reckoning to estimate drift. Change your heading or altitude after the estimate appears for full credit. Aim slightly west of the ring as you coast to the pier. Keep at least 2,000 kg of ballast and avoid engine temperatures above 90°C.

For a safe diversion with cargo intact, open **Captain → Orders**, select a blue diamond by name and choose **Divert with cargo**. Bellagio, Menaggio, Lierna, Abbadia Lariana and Como all have receiving piers. Follow the same approach limits and choose **Moor with cargo**. This earns partial credit.

## Preset 03 · Race the Train

At the Captain station, open the flight dropdown, choose **Race the Train** and select **Start race**. You start airborne beside Lomazzo at 15:00 local time on a spring afternoon with **Passing shower** weather. The train left Lomazzo two minutes earlier and is already 1.4 km ahead.

Fly about 13.7 km north to Como pier. Check your drift, clear the final ridge and slow down for the descent into the bay. Lower ropes before the train reaches Como station, about 15 minutes after you start. You can still finish the landing if the train wins.

## Preset 04 · Through the Pass

Depart at 15:00 local time in winter with **First light at Bellagio** weather. Start northwest of Lake Como at 1,533 m, heading 125° at 76 km/h. Climb early to clear the ridges. Use Navigation to find Varenna on the eastern shore and allow room for a descending turn over the lake.

Center the front gondola over the striped pier at Varenna. Hold 15–45 m above the lake, below 8 km/h over ground and under 0.5 m/s vertical speed for three seconds. Choose **Lower ropes & land** in Captain’s orders.

## Refresh during a flight

Flight links from the earlier fictional map restart on the new map. Solo pilots and hosts can refresh the page to load a new build. The address bar updates every second of flight with a Base64URL checkpoint after `#flight=`. Pause before copying the URL to bookmark a specific moment and resume with P.

The link includes mission progress, flight controls and resources, chart data, station and camera. Held keys are released. Reloading a host ends the LAN session and restores the flight in solo mode. Host again to invite the crew back. Guests can rejoin using the room code while the original host is still connected.

## Source development and verification

In a source checkout, use Node.js 22 with `npm ci` and `npm run build` to rebuild the front end. Start the Python launcher as above, or run the original Node helper with `node server.mjs`. Run `python3 checks/package.py` to package the built client with the offline Python launcher. The bundled websockets 15.0.1 pure Python wheel includes its own license. Set the PYTHON environment variable to your Python executable to run both browser tests against server.py.


`npm test` runs the flight scenarios. For browser tests, run `npm run build`, install Chromium with `npx playwright install chromium` or set CHROMIUM to a Chromium executable, then run `npm run test:lan` and `npm run test:crew`. The crew test suppresses scene drawing and exercises station controls across six pages. Test real graphics performance and network reachability on your own household hardware.

Full atmospheric and damage systems, complete six-degree-of-freedom physics and the last three stations are design targets in GAMESPEC.md and TECHSPEC.md.
