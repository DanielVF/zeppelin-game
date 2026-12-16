import { dock, havens, departure, sights, landmarks, shoreline, terrainHeight, spines, innerBank, region, lake as basin, tracks } from './terrain.js';

const w = 420;
const h = 350;
const scale = 0.0165;
const mapNorth = 16400;
const coordinate = (east, north) => [
  (w / 2 + east * scale).toFixed(2),
  (11 + (mapNorth - north) * scale).toFixed(2),
].join(' ');
const bearing = (value) => String(Math.round(value) % 360).padStart(3, '0') + '°';
const clock = (time = 0) => new Date(Math.floor(time) * 1000).toISOString().slice(11, 19);

function drawLake() {
  const shore = (side) => Array.from({ length: 421 }, (_, index) => {
    const north = basin.south + (basin.north-basin.south)*index/420;
    return coordinate(shoreline(side, north), north);
  });
  return 'M' + shore(-1).concat(shore(1).reverse()).join(' L') + ' Z';
}

function drawContours() {
  const spacing = 270;
  const cols = 132;
  const rows = 150;
  const east = region.west;
  const north = region.south;
  const samples = Array.from({ length: rows + 1 }, (_, y) =>
    Array.from({ length: cols + 1 }, (_, x) => terrainHeight(east + x * spacing, north + y * spacing))
  );
  const paths = [];
  for (const level of [80, 200, 400, 650, 900, 1150]) {
    const segments = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const corners = [
          [x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1],
        ];
        const crossings = [];
        corners.forEach(([ax, ay], edge) => {
          const [bx, by] = corners[(edge + 1) % 4];
          const a = samples[ay][ax];
          const b = samples[by][bx];
          if ((a < level) === (b < level)) return;
          const t = (level - a) / (b - a);
          crossings.push(coordinate(east + (ax + (bx - ax) * t) * spacing, north + (ay + (by - ay) * t) * spacing));
        });
        for (let i = 0; i < crossings.length; i += 2) segments.push('M' + crossings[i] + 'L' + crossings[i + 1]);
      }
    }
    paths.push('<path d="' + segments.join('') + '" opacity="' + (level < 400 ? '.44' : '.65') + '"/>');
  }
  return paths.join('');
}

function drawIslands(){
  return spines.map(spine=>{
    const bank=side=>Array.from({length:101},(_,i)=>{
      const n=spine[0][0]+(spine.at(-1)[0]-spine[0][0])*i/100
      return coordinate(innerBank(spine,n,side),n)
    })
    return '<path d="M'+bank(-1).concat(bank(1).reverse()).join('L')+'Z"/>'
  }).join('')
}

function drawRoutes(){
  const channels=tracks.map((track,i)=>'<path fill="none" stroke="'+(i?'#315e85':'#8e4933')+'" stroke-width="1.3" stroke-dasharray="3 2" d="M'+track.map(p=>coordinate(...p)).join('L')+'"/>').join('')
  const features=[
    ['Three Sisters',265,3170,1],['The Saddle · 437 m',-520,6950,-1],
    ['Black Peak · 1,182 m',250,8420,1],['The Narrows',0,11150,-1],
    ['South Pass · 512 m',390,-7650,1],['River delta',0,15500,-1]
  ]
  return channels+features.map(([title,x,n,side])=>`<g transform="translate(${coordinate(x,n)})">
    <path d="M-3 2L0 -3L3 2Z" fill="#665537"/>
    <path d="M0 0h${side*46}" stroke="#665537" stroke-width=".7"/>
    <text x="${side*49}" y="3" text-anchor="${side<0?'end':'start'}" fill="#5d4828" font-size="9" font-style="italic" paint-order="stroke" stroke="#eee2c1" stroke-width="2">${title}</text>
  </g>`).join('')
}

function drawLandmarks() {
  return landmarks.map(({ name, east, north, side }, index) => {
    const destination = name === 'Porto Alto';
    return '<g transform="translate(' + (destination ? coordinate(dock.east, dock.north) : coordinate(east, north)) + ')">'
      + '<path d="' + (destination ? 'M0 -5L5 0L0 5L-5 0Z' : 'M-2 -2h4v4h-4Z') + '" fill="' + (destination ? '#a25135' : '#30494a') + '"/>'
      + '<text x="' + side * 8 + '" y="3" text-anchor="' + (side === -1 ? 'end' : 'start') + '"'
      + ' fill="#304140" font-size="10" font-weight="600" paint-order="stroke" stroke="#eee2c1" stroke-width="2">' + (destination ? 'Porto Alto dock' : name) + '</text></g>';
  }).join('');
}

function drawSightLines(plot) {
  return plot.map(({ i, b }) => {
    const landmark = sights[i];
    if (!landmark) return '';
    const angle = b * Math.PI / 180;
    const end = coordinate(landmark.east - Math.sin(angle) * 25_000, landmark.north - Math.cos(angle) * 25_000);
    return '<path d="M' + coordinate(landmark.east, landmark.north) + 'L' + end + '"/>';
  }).join('');
}

export function initChart(element, send) {
  const lake = drawLake();
  const options = sights.map(({ name }, index) => '<option value="' + index + '">' + name + '</option>').join('');
  element.innerHTML = `
    <style>
      #chart .chart-top {display:flex; align-items:baseline; justify-content:space-between; gap:8px; margin-bottom:8px}
      #chart .chart-top h2 {font-size:22px}
      #chart .chart-clock {color:var(--gold); font:500 12px 'IBM Plex Mono',monospace}
      #chart .paper-map {display:block; width:100%; max-height:46vh; touch-action:none; cursor:grab;
        border:1px solid #bda16f; border-radius:4px; background:#eee2c1}
      #chart .paper-map:active {cursor:grabbing}
      #chart .paper-map:focus-visible {outline:2px solid var(--gold); outline-offset:2px}
      #chart .chart-actions {display:flex; gap:6px; margin-top:8px}
      #chart .chart-actions select {min-width:0; padding:5px; font-size:13px}
      #chart .chart-actions button {border:1px solid var(--line); padding:5px 8px; white-space:nowrap; font-size:13px}
      #chart .chart-reading {color:#e2d7bb; margin:6px 0 0; font:500 11px 'IBM Plex Mono',monospace; line-height:1.5}
    </style>
    <div class="chart-top"><h2>Lake chart</h2><div class="chart-actions"><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="0">Fit lake</button><button data-zoom="1" aria-label="Zoom in">+</button></div><time class="chart-clock"></time></div>
    <svg class="paper-map" viewBox="0 0 ${w} ${h}" tabindex="0"
      aria-label="Lake chart. Drag or use arrow keys to pan. Click or press Enter to plot a waypoint when you have control.">
      <defs>
        <pattern id="chart-grid" width="33" height="33" patternUnits="userSpaceOnUse">
          <path d="M0 33V0H33" fill="none" stroke="#a89367" stroke-width=".7" opacity=".55"/>
        </pattern>
        <pattern id="water-lines" width="6" height="4" patternUnits="userSpaceOnUse">
          <path d="M1 2h3" stroke="#698f8c" stroke-width=".45" opacity=".48"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#eee2c1"/>
      <g class="chart-world">
        <rect x="-1000" y="-1000" width="2420" height="2358" fill="url(#chart-grid)" />

        <path d="${lake}" fill="#b1c6ad" stroke="#567972" stroke-width="1.3"/>
        <path d="${lake}" fill="url(#water-lines)"/>
        <g fill="#bbc191" stroke="#65765b" stroke-width=".75">${drawIslands()}</g>
        <g fill="none" stroke="#96835b" stroke-width=".65">${drawContours()}</g>
        ${drawRoutes()}
        <g class="chart-bearings" fill="none" stroke="#a25135" stroke-width="1.2" stroke-dasharray="5 3"></g>
        ${drawLandmarks()}
        <g class="diversion" fill="#315e85" stroke="#f4ebd0" stroke-width=".6">
          ${havens.map(p=>`<path transform="translate(${coordinate(p.east,p.north)})" d="M0 -5L5 0L0 5L-5 0Z"/>`).join('')}
        </g>
        <g class="departure">
          <circle r="3" fill="#eee2c1" stroke="#314c4d" stroke-width="1.1"/>
          <text x="8" y="4" font-size="10" fill="#304140">Departure</text>
        </g>
        <g class="chart-fix" style="display:none" fill="none" stroke="#3b6c64" stroke-width="1.4">
          <circle r="6"/><path d="M-4 0h8M0 -4v8"/>
        </g>
        <g class="chart-waypoint" style="display:none" fill="#a25135">
          <path d="M0 -6L6 0L0 6L-6 0Z" stroke="#eee2c1" stroke-width="1.3"/>
        </g>
      </g>
      <g fill="#344847" font-family="Barlow Condensed, sans-serif">
        <path d="M27 48V26m-5 7 5-9 5 9" stroke="#344847" fill="none" stroke-width="1.2"/>
        <text x="27" y="21" text-anchor="middle" font-size="13" font-weight="700">N</text>
        <path d="M366 330v4h33v-4m-16.5 0v4" fill="none" stroke="#344847"/>
        <text class="scale" x="382.5" y="327" text-anchor="middle" font-size="9">2 km</text>
      </g>
    </svg>
    <div class="chart-actions">
      <select aria-label="Landmark">${options}</select>
      <button type="button" data-chart="sight">Sight</button>
      <button type="button" data-chart="share">Share course</button>
      <button type="button" data-chart="clear">Clear</button>
    </div>
    <p class="chart-reading"></p>`;

  const get = (selector) => element.querySelector(selector);
  const map = get('.paper-map');
  const world = get('.chart-world');
  const time = get('.chart-clock');
  const lines = get('.chart-bearings');
  const reading = get('.chart-reading');
  const landmark = get('select');
  const share = get('[data-chart=share]');
  const sight = get('[data-chart=sight]');
  const clear = get('[data-chart=clear]');
  const waypoint = get('.chart-waypoint');
  const fix = get('.chart-fix');
  const diversion = get('.diversion');
  const origin = get('.departure');
  const offset = { x: 0, y: 0 };
  let zoom=1
  function resize(change,center={x:w/2,y:h/2}){
    const next=change===0?2/3:Math.max(.5,Math.min(4,zoom*1.5**change))
    offset.x=change===0?w*(1-next)/2:center.x-(center.x-offset.x)*next/zoom
    offset.y=change===0?12:center.y-(center.y-offset.y)*next/zoom
    zoom=next
    get('.scale').textContent=+(2/zoom).toFixed(1)+' km'
    pan(0,0)
  }
  element.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>resize(+b.dataset.zoom))
  map.addEventListener('wheel',e=>{e.preventDefault();resize(-Math.sign(e.deltaY),pointer(e))},{passive:false})
  let currentPlot;
  let enabled;
  let drag;

  function pan(x, y) {
    offset.x = Math.max(w/2-510*zoom,Math.min(w/2+90*zoom,offset.x+x));
    offset.y = Math.max(h/2-580*zoom,Math.min(h/2+90*zoom,offset.y+y));
    world.setAttribute('transform', 'translate(' + offset.x + ' ' + offset.y + ') scale('+zoom+')');
  }

  function place(x, y) {
    if (!enabled) return;
    const east = Math.round(((x - offset.x)/zoom - w / 2) / scale);
    const north = Math.round(mapNorth - ((y - offset.y)/zoom - 11) / scale);
    if(diversion.style.display!=='none'){
      const haven=havens.find(p=>Math.hypot(east-p.east,north-p.north)*scale*zoom<8)
      if(haven){
        send({type:'waypoint',value:haven.east,north:haven.north})
        return
      }
    }
    if (Math.hypot(east-dock.east,north-dock.north)*scale*zoom < 8) {
      send({ type:'waypoint', value:dock.east, north:dock.north });
      return;
    }
    if (east>=region.west && east<=region.east && north>=region.south && north<=region.north) {
      send({ type: 'waypoint', value: east, north });
    }
  }

  function pointer(event) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
  }

  map.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const point = pointer(event);
    drag = { id: event.pointerId, start: point, last: point, moved: false };
    map.setPointerCapture(event.pointerId);
  });
  map.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const point = pointer(event);
    if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 4) drag.moved = true;
    if (drag.moved) pan(point.x - drag.last.x, point.y - drag.last.y);
    drag.last = point;
  });
  map.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved) {
      const point = pointer(event);
      place(point.x, point.y);
    }
    drag = undefined;
  });
  map.addEventListener('pointercancel', () => { drag = undefined; });
  map.addEventListener('keydown', (event) => {
    const arrows = { ArrowUp: [0, 18], ArrowDown: [0, -18], ArrowLeft: [18, 0], ArrowRight: [-18, 0] };
    if (event.key in arrows) {
      event.preventDefault();
      event.stopPropagation();
      pan(...arrows[event.key]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      place(w / 2, h / 2);
    }
  });

  sight.addEventListener('click', () => send({ type: 'sight', value: Number(landmark.value) }));
  share.addEventListener('click', () => send({ type: 'share', value: 0 }));
  clear.addEventListener('click', () => send({ type: 'clear', value: 0 }));

  return function update(state, canControl) {
    diversion.style.display=state.mission===2?'':'none';
    origin.setAttribute('transform','translate('+coordinate(0,departure(state))+')');
    enabled = canControl && !state.paused && !state.end;
    landmark.disabled = !enabled;
    sight.disabled = !enabled;
    share.disabled = !enabled || !state.waypoint;
    clear.disabled = !enabled || (!state.waypoint && !state.plot?.length);
    time.textContent = clock(state.time);
    const plot = state.plot ?? [];
    const nextPlot = plot.map(({ i, b }) => i + ':' + b).join(',');
    if (nextPlot !== currentPlot) {
      currentPlot = nextPlot;
      lines.innerHTML = drawSightLines(plot);
    }
    for (const [marker, point] of [[waypoint, state.waypoint], [fix, state.fix?.point]]) {
      marker.style.display = point ? '' : 'none';
      if (point) marker.setAttribute('transform', 'translate(' + coordinate(...point) + ')');
    }
    const last = plot.at(-1);
    const notes = [];
    if(state.waypoint)notes.push('Ground '+Math.round(terrainHeight(...state.waypoint))+' m')
    if(!state.plot.length&&!state.waypoint)notes.push('West · rust / East · blue')

    if (last && sights[last.i]) notes.push(sights[last.i].name + ' ' + bearing(last.b));
    if (state.fix) notes.push('Fix ' + clock(state.fix.at));
    if(state.mission===2)notes.push(state.drift ? 'Drift '+Math.hypot(...state.drift).toFixed(1)+' m/s toward '+bearing((360+Math.atan2(...state.drift)*180/Math.PI)%360)+(state.corrected?' · Corrected':' · Adjust heading or altitude') : state.fix?'Next fix in '+Math.max(0,Math.ceil(30-state.time+state.fix.at))+' s':'Take two fixes 30 s apart');
    if (Number.isFinite(state.proposal)) notes.push('Shared course ' + bearing(state.proposal));
    reading.textContent = notes.join(' · ') || 'Sight two landmarks to plot a fix.';
  };
}
