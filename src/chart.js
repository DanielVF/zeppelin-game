import {cityLimit} from './milan.js'
import {conditions} from './conditions.js'
import {estates} from './towns/plans.js'
import {railways} from './railways.js'
import {lines,banks} from './rivers.js'
import peaks from './peaks.js'
import {station,instruments} from './instruments.js'
import {inkMarkup,pencilPoints,restoreMark} from './chartInk.js'
import {chartPainter} from './wallChart.js'
import { destination, dock, mandello, varenna, departure, home, havens, sights, landmarks, lakes, terrainHeight, region } from './terrain.js';

const w = 420;
const h = 350;
const scale = 0.012;
const mapNorth = 9300;
const coordinate = (east, north) => [
  (w / 2 + east * scale).toFixed(2),
  (11 + (mapNorth - north) * scale).toFixed(2),
].join(' ');
const bearing = (value) => String(Math.round(value) % 360).padStart(3, '0') + '°';

function drawRailways(){
  return railways.map(({points,stops})=>{
    const path=points.filter((p,i)=>i%12===0||i===points.length-1).map(p=>coordinate(p.x,p.n)).join('L')
    return `<path d="M${path}" fill="none" stroke="#554941" stroke-width="1.45"/>
      <path d="M${path}" fill="none" stroke="#f4ebd0" stroke-width=".75" stroke-dasharray="2 2"/>
      ${stops.map(p=>`<rect transform="translate(${coordinate(p.x,p.n)})" x="-1.7" y="-1.7" width="3.4" height="3.4" fill="#fff1c8" stroke="#554941"><title>${p.name} · Railway station</title></rect>`).join('')}`
  }).join('')
}

// Ink the rivers wide enough to matter for navigation: thin for streams,
// thicker for rivers. The widest show their mapped banks and islands.
function drawRivers(){
  const classes=[[5,.3],[9,.5],[1e9,.8]],paths=['','','']
  for(const {canal,points} of lines){
    const half=points.reduce((s,p)=>s+p.half,0)/points.length
    if(half<(canal?3.5:3))continue
    let path='',last
    points.forEach((p,i)=>{
      if(last&&i<points.length-1&&Math.hypot(p.x-last.x,p.n-last.n)<90)return
      path+=(last?'L':'M')+coordinate(p.x,p.n)
      last=p
    })
    paths[classes.findIndex(([limit])=>half<limit)]+=path
  }
  const wide=banks.map(({points})=>'M'+points.filter((_,i)=>i%3===0).map(p=>coordinate(p.x,p.n)).join('L')+'Z').join('')
  return `<g class="chart-rivers" fill="none" stroke="#5f9298" stroke-linejoin="round" stroke-linecap="round">
    ${paths.map((d,i)=>`<path d="${d}" stroke-width="${classes[i][1]}"/>`).join('')}
    <path fill-rule="evenodd" d="${wide}" fill="#8ab8bc" stroke-width=".3"/></g>`
}

function drawLake() {
  return lakes.flat().map(ring=>'M'+ring.map(p=>coordinate(...p)).join('L')+'Z').join('')
}

function drawContours() {
  const spacing = 400;
  const cols = (region.east-region.west)/spacing;
  const rows = (region.north-region.south)/spacing;
  const east = region.west;
  const north = region.south;
  const samples = Array.from({ length: rows + 1 }, (_, y) =>
    Array.from({ length: cols + 1 }, (_, x) => terrainHeight(east + x * spacing, north + y * spacing))
  );
  const paths = [];
  for (const level of [-100, -50, 120, 400, 750, 1150, 1550, 2000, 2500]) {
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

function drawPeaks() {
  return peaks.map(([east,north]) =>
    `<path transform="translate(${coordinate(east,north)})" d="M0 -1.5L1.3 .75H-1.3Z"><title>Peak · ${Math.round(terrainHeight(east,north))} m</title></path>`
  ).join('');
}

function drawEstates() {
  return estates.map(({name,east,north}) =>
    `<g transform="translate(${coordinate(east,north)})">
      <title>${name}</title>
      <path d="M-1.2 -.4L0 -1.15L1.2 -.4H1V1H-1V-.4Z" stroke-width=".55"/>
      <text>${name}</text>
    </g>`
  ).join('');
}

// Reference only. Milan has no sightable scenery yet.
const chartSites=[...landmarks,{name:'Milano',east:-2054,north:-53446}]
function drawLandmarks() {
  return chartSites.map(({name,east,north}) =>
    `<g transform="translate(${coordinate(east,north)})">
      <title>${name}</title><circle r="1.6" fill="#4b5144"/>
      <text>${name}</text>
    </g>`
  ).join('');
}

// Try both sides of each town before moving its label above or below the marker.
function layoutSites(layer, estateLayer, zoom) {
  const size = Math.min(10, 8 / zoom ** .7);
  layer.setAttribute('font-size', size);
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '600 100px "Barlow Condensed", sans-serif';
  const labels = (sites,layer,size) => sites.map(({name,east,north}, i) => ({
    size,
    text: layer.children[i].querySelector('text'),
    x: east * scale, y: -north * scale,
    width: measure.measureText(name).width * size / 100,
  }));
  const towns = labels(chartSites, layer, size);
  const small = labels(estates, estateLayer, size * .8);
  estateLayer.setAttribute('font-size', size * .8);
  const close = zoom >= 3;
  for (const {text} of small) text.style.display = close ? '' : 'none';
  const occupied = towns.map(({x,y}) => ({x,y,rx:2.5,ry:2.5}));
  for (const {x,y} of small) occupied.push({x,y,rx:1.5,ry:1.5});
  for (const {east,north} of [...havens,mandello,varenna,{east:home[0],north:home[1]}]) {
    occupied.push({x:east*scale,y:-north*scale,rx:5,ry:5});
  }
  for (const {text,x,y,width,size} of close ? [...towns,...small] : towns) {
    const rx = width / 2 + 1, ry = size * .62;
    const side = x < 0 ? -1 : 1;
    let best, score = Infinity;
    for (const row of [0,-1,1,-2,2,-3,3]) {
      for (const dir of row ? [0,side,-side,side*.55,-side*.55] : [side,-side]) {
        const dx = dir * (rx + (text.textContent === "Argegno" && dir > 0 ? 14 : 3));
        const dy = row * (ry + 4);
        const box = {x:x+dx,y:y+dy,rx,ry};
        let cost = Math.abs(row);
        for (const other of occupied) {
          const overlapX = rx + other.rx - Math.abs(box.x - other.x);
          const overlapY = ry + other.ry - Math.abs(box.y - other.y);
          if (overlapX > 0 && overlapY > 0) cost += overlapX * overlapY * 10;
        }
        if (cost < score) {
          best = box;
          score = cost;
        }
      }
      if (score <= Math.abs(row)) break;
    }
    occupied.push(best);
    text.setAttribute('x', best.x - x);
    text.setAttribute('y', best.y - y + size * .34);
  }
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

// Everything the crew has worked out so far, on the table or on the wall.
function drawFlight(world, state) {
  const get = (selector) => world.querySelector(selector);
  const {mission} = state, target = destination(state);
  get('.diversion').style.display = mission === 2 ? '' : 'none';
  get('.arrival').style.display = mission === 0 ? 'none' : '';
  get('.arrival').setAttribute('transform', 'translate(' + coordinate(target.east, target.north) + ')');
  get('.departure').setAttribute('transform', 'translate(' + coordinate(...(mission === 0 ? [state.spawn.east, state.spawn.north] : departure(mission))) + ')');
  const lines = get('.chart-bearings'), plot = state.plot ?? [];
  const bearings = plot.map(({ i, b }) => i + ':' + b).join(',');
  if (lines.dataset.plot !== bearings) {
    lines.dataset.plot = bearings;
    lines.innerHTML = drawSightLines(plot);
  }
  for (const [marker, point] of [['.chart-waypoint', state.waypoint], ['.chart-fix', state.fix?.point]]) {
    get(marker).style.display = point ? '' : 'none';
    if (point) get(marker).setAttribute('transform', 'translate(' + coordinate(...point) + ')');
  }
}

const southern = state => state.mission === 0 && state.spawn.north < -20000 ? state.spawn : undefined;
// Pan and zoom that fit a flight on the paper.
function fitted(mission, south) {
  if (mission === 3) return {x: 150, y: -185, zoom: 1};
  if (south) return {x: -south.east * scale, y: h / 2 - (11 + (mapNorth - south.north) * scale), zoom: 1};
  return {x: w * .225, y: 130, zoom: .55};
}

export function initChart(element, send, view) {
  const lake = drawLake();
  // Sight commands and saved bearings use the original simulation index.
  const options = sights.map(({name}, index) => ({name, index}))
    .sort((a, b) => a.name.localeCompare(b.name, 'it'))
    .map(({name, index}) => `<option value="${index}"${index === 0 ? ' selected' : ''}>${name}</option>`)
    .join('');
  element.innerHTML = `
    ${station}
    <div class="sheet">
    <div class="chart-actions zoom"><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="0">Fit lake</button><button data-zoom="1" aria-label="Zoom in">+</button></div>
    <svg class="paper-map" viewBox="0 0 ${w} ${h}" tabindex="0"
      aria-label="Lake chart. Drag or use arrow keys to pan. Click or press Enter to plot a waypoint when you have control.">
      <defs>
        <pattern id="chart-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M0 30V0H30" fill="none" stroke="#a89367" stroke-width=".45" opacity=".52"/>
        </pattern>
        <pattern id="water-lines" width="6" height="4" patternUnits="userSpaceOnUse">
          <path d="M1 2h3" stroke="#698f8c" stroke-width=".45" opacity=".48"/>
        </pattern>
      </defs>

      <g class="chart-world">
        <rect x="-1000" y="-1000" width="2420" height="2358" fill="url(#chart-grid)" />

        ${drawRivers()}
        <path fill-rule="evenodd" d="${lake}" fill="#8ab8bc" stroke="#315d66" stroke-width=".85"/>
        <path fill-rule="evenodd" d="${lake}" fill="url(#water-lines)"/>

        <g fill="none" stroke="#ac9061" stroke-width=".38">${drawContours()}</g>
        <g class="peaks" fill="#6f4a2a">${drawPeaks()}</g>
        ${drawRailways()}
        <rect transform="translate(${coordinate(region.west,region.north)})"
          width="${(region.east-region.west)*scale}" height="${(region.north-region.south)*scale}"
          fill="none" stroke="#8e5841" stroke-dasharray="6 2"><title>Flight limit</title></rect>
        <g class="chart-bearings" fill="none" stroke="#a25135" stroke-width="1.2" stroke-dasharray="5 3"></g>
        <path d="M${cityLimit.map(p=>coordinate(...p)).join('L')}Z" fill="none" stroke="#8e5841" stroke-width=".85" stroke-dasharray="3 2"><title>Milano · survey limit</title></path>
        <g class="towns" font-family="Barlow Condensed, sans-serif" font-weight="600" text-anchor="middle"
           fill="#304140" paint-order="stroke" stroke="#eee2c1" stroke-width="1.6" stroke-linejoin="round">
          ${drawLandmarks()}
        </g>
        <g class="estates" font-family="Barlow Condensed, sans-serif" font-weight="600" text-anchor="middle"
           fill="#893f29" paint-order="stroke" stroke="#eee2c1" stroke-width=".9" stroke-linejoin="round">
          ${drawEstates()}
        </g>
        <g class="diversion" fill="#315e85" stroke="#f4ebd0" stroke-width=".6">
          ${havens.map(p=>`<path transform="translate(${coordinate(p.east,p.north)})" d="M0 -5L5 0L0 5L-5 0Z"/>`).join('')}
        </g>
        <path class="arrival" d="M0 -5L5 0L0 5L-5 0Z" fill="#a25135" stroke="#fff1c8"/>
        <g class="departure">
          <circle r="3" fill="#eee2c1" stroke="#314c4d" stroke-width="1.1"/>

        </g>
        <g class="chart-fix" style="display:none" fill="none" stroke="#3b6c64" stroke-width="1.4">
          <circle r="6"/><path d="M-4 0h8M0 -4v8"/>
        </g>
        <g class="chart-waypoint" style="display:none" fill="#a25135">
          <path d="M0 -6L6 0L0 6L-6 0Z" stroke="#eee2c1" stroke-width="1.3"/>
        </g>
        <g class="ink" fill="none" stroke="#283247" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"></g>
        <circle class="tip" hidden fill="#922e1c" r="2"/>
      </g>
    </svg>
    <svg class="rose" viewBox="-50 -60 100 110" fill="#354442">
     <circle r="32" stroke="currentColor" fill="none"/>
     ${Array.from({length:72},(_,i)=>`<path transform="rotate(${i*5})" d="M0 -36v${i%3?3:6}" stroke="currentColor"/>`).join('')}
     ${Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45}) scale(${i%2?.63:1})"><path d="M0 -43L7 0H-7Z"/><path d="M0 -40L6 0H0Z" fill="#f5e6bf"/></g>`).join('')}
     <text x="0" y="-45" text-anchor="middle">N</text>
    </svg>
    <div class="scale"></div>
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
    </div>
    <div class="ledger chart-actions">
      <select aria-label="Landmark">${options}</select>
      <button type="button" data-chart="sight">Sight</button>
      <button type="button" data-chart="share">Share course</button>
      <button type="button" data-chart="clear">Clear</button>
      <p class="chart-reading"></p>
      <time class="chart-clock"></time>
    </div>`;

  const get = (selector) => element.querySelector(selector);
  const map = get('.paper-map');
  const world = get('.chart-world');
  const time = get('.chart-clock');
  const reading = get('.chart-reading');
  const landmark = get('select');
  const share = get('[data-chart=share]');
  const sight = get('[data-chart=sight]');
  const clear = get('[data-chart=clear]');
  const diversion = get('.diversion');
  let target=dock;
  const offset = { x: 0, y: 0 };
  let zoom=1,mission,southernStart,atWork=false
  const towns = get('.towns'), estateLayer = get('.estates');
  layoutSites(towns, estateLayer, zoom);
  document.fonts.ready.then(() => layoutSites(towns, estateLayer, zoom));
  let tool='',space=false
  function tempPan(active){
    space=active
    map.classList.toggle('panning',active)
  }
  window.addEventListener('keydown',e=>{
    if(e.code!=='Space'||element.hidden||element.closest('[inert]')||(document.querySelector('dialog[open]')&&!element.closest('dialog[open]'))||e.target.matches('input,select,textarea'))return
    e.preventDefault()
    tempPan(true)
  })
  window.addEventListener('keyup',e=>{if(e.code==='Space')tempPan(false)})
  window.addEventListener('blur',()=>tempPan(false))
  const ink=get('.ink'),tip=get('.tip')
  function choose(name){
    tool=name
    map.dataset.tool=name
    for(const button of element.querySelectorAll('button[data-tool]'))button.setAttribute('aria-pressed',button.dataset.tool===name)
  }
  // Keep completed marks in chart order across both station and sight changes.
  const marks=new Map(),erased=new Set()
  function addMark(data,shared=false){
    const node=document.createElementNS(map.namespaceURI,'g')
    node.innerHTML=inkMarkup(data,scale)
    node.dataset.id=data.id
    if(data.kind!=='time'){
      // A wider invisible stroke keeps thin marks easy to erase at any zoom.
      const hit=node.firstChild.cloneNode()
      hit.setAttribute('stroke','transparent')
      hit.setAttribute('stroke-width','14')
      hit.setAttribute('vector-effect','non-scaling-stroke')
      node.append(hit)
    }
    marks.set(data.id,{data,node,sent:shared,shared})
    ink.append(node)
  }
  // Marks belong to the ship's chart once the navigator has made them. Those
  // made by a visitor stay private until they take the station.
  function shareInk(){
    if(atWork)for(const mark of marks.values())if(!mark.sent){
      mark.sent=true
      send({type:'ink',mark:mark.data})
    }
  }
  function receiveInk(list){
    const present=new Set()
    for(const data of list.map(restoreMark)){
      if(!data)continue
      present.add(data.id)
      const mark=marks.get(data.id)
      if(mark)mark.sent=mark.shared=true
      else if(!erased.has(data.id))addMark(data,true)
    }
    for(const id of erased)if(!present.has(id))erased.delete(id)
    for(const [id,mark] of marks)if(mark.shared&&!present.has(id)){
      mark.node.remove()
      marks.delete(id)
    }
    wallInk++
  }
  function show(visible){
    if(visible===!element.hidden)return
    if(!visible&&drag){
      const id=drag.id
      if(drag.mark)commit(drag.last)
      finish()
      if(map.hasPointerCapture(id))map.releasePointerCapture(id)
    }
    element.hidden=!visible
    atWork=false
    if(visible){
      ink.replaceChildren(...[...marks.values()].map(m=>m.node))
      fit()
    }
  }
  const desk=instruments(element,view,choose,show)
  for(const button of element.querySelectorAll('button[data-tool]'))button.onclick=()=>choose(tool===button.dataset.tool?'':button.dataset.tool)
  function fit(){
    if(!map.clientHeight)return
    const width=h*map.clientWidth/map.clientHeight
    map.setAttribute('viewBox',[(w-width)/2,0,width,h].join(' '))
    const pixelsPerKm=1000*scale*zoom*map.clientHeight/h
    const km=[.5,1,2,5,10,20].find(k=>k*pixelsPerKm>=48)??20
    get('.scale').style.width=km*pixelsPerKm+'px'
    get('.scale').textContent=km+' km'
  }
  new ResizeObserver(fit).observe(map)
  function resize(change,center={x:w/2,y:h/2}){
    const best=change===0&&fitted(mission,southernStart)
    const next=best?best.zoom:Math.max(.35,Math.min(4,zoom*1.5**change))
    offset.x=best?best.x:center.x-(center.x-offset.x)*next/zoom
    offset.y=best?best.y:center.y-(center.y-offset.y)*next/zoom
    zoom=next
    layoutSites(towns, estateLayer, zoom);
    fit()
    pan(0,0)
  }
  element.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>resize(+b.dataset.zoom))
  map.addEventListener('wheel',e=>{e.preventDefault();if(!drag)resize(-Math.sign(e.deltaY),pointer(e))},{passive:false})
  let enabled;
  let drag;

  function pan(x, y) {
    offset.x = Math.max(w/2-(w/2+region.east*scale)*zoom,Math.min(w/2-(w/2+region.west*scale)*zoom,offset.x+x));
    offset.y = Math.max(h/2-(11+(mapNorth-region.south)*scale)*zoom,Math.min(h/2-(11+(mapNorth-region.north)*scale)*zoom,offset.y+y));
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
    if (mission!==0&&Math.hypot(east-target.east,north-target.north)*scale*zoom < 8) {
      send({ type:'waypoint', value:target.east, north:target.north });
      return;
    }
    if (east>=region.west && east<=region.east && north>=region.south && north<=region.north) {
      send({ type: 'waypoint', value: east, north });
    }
  }

  function pointer(event) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
  }

  const newMark=()=>Math.floor(Math.random()*Number.MAX_SAFE_INTEGER)
  // Ink uses chart coordinates so measurements stay attached to the paper.
  function local(p){return [(p.x-offset.x)/zoom,(p.y-offset.y)/zoom]}
  function erase(e){
    const node=document.elementFromPoint(e.clientX,e.clientY)?.closest('.ink > g')
    const id=Number(node?.dataset.id),mark=marks.get(id)
    if(!mark||mark.shared&&!atWork)return
    if(mark.sent){
      erased.add(id)
      send({type:'erase',id})
    }
    marks.delete(id)
    node.remove()
  }
  const fine=x=>Math.round(x*100)/100
  function plot(point){
    let [x,y]=local(point)
    const {a,b,data,mark}=drag
    if(data.kind==='pencil'){
      const {points}=data
      // Leave out points closer together than the lead is wide.
      if(Math.hypot(x-points.at(-2),y-points.at(-1))*zoom<.7)return
      points.push(fine(x),fine(y))
      if(points.length>2*pencilPoints)data.points=points.filter((_,i)=>i%4<2)
    }else{
      if(data.kind==='angle'){
        const {u,v}=drag,length=(x-a)*u+(y-b)*v
        x=a+length*u
        y=b+length*v
        tip.setAttribute('cx',x)
        tip.setAttribute('cy',y)
      }
      data.x=fine(x)
      data.y=fine(y)
    }
    mark.innerHTML=inkMarkup(data,scale,true)
  }
  map.onpointerdown=e=>{
    if(!e.isPrimary||drag||![0,1].includes(e.button))return
    const start=pointer(e),[a,b]=local(start)
    const mode=e.button===1||e.shiftKey||space?'':tool
    drag={id:e.pointerId,start,last:start,a,b,mode,temporary:e.shiftKey||space}
    if(!mode)map.style.cursor='grabbing'
    map.setPointerCapture(e.pointerId)
    if(!mode)return
    if(mode==='Eraser')return erase(e)
    if(mode==='Timestamp'){
      drag.stamp=time.textContent.slice(0,5).replace(':','h')
      return
    }
    const angle=desk.angle*Math.PI/180
    drag.u=Math.sin(angle)
    drag.v=-Math.cos(angle)
    const at={a:fine(a),b:fine(b)}
    drag.data={id:newMark(),...(mode==='Pencil'?{kind:'pencil',points:[at.a,at.b,at.a,at.b]}:{kind:mode.toLowerCase(),...at,...(mode!=='Angle'&&{z:zoom})})}
    drag.mark=document.createElementNS(map.namespaceURI,'g')
    ink.append(drag.mark)
    if(mode==='Angle'){
      tip.removeAttribute('hidden')
      map.style.cursor='none'
    }
    plot(start)
  }
  map.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    if(drag.mode==='Eraser')return erase(e)
    const point=pointer(e)
    if(drag.mode==='Timestamp')return
    if(drag.mode){
      drag.last=point
      return plot(point)
    }
    if(Math.hypot(point.x-drag.start.x,point.y-drag.start.y)>3)drag.moved=true
    if(drag.moved)pan(point.x-drag.last.x,point.y-drag.last.y)
    drag.last=point
  }
  function finish(){
    tip.setAttribute('hidden','')
    map.style.cursor=''
    drag=undefined
  }
  map.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    const point=pointer(e)
    if(drag.mode)commit(point)
    else if(!drag.temporary&&!drag.moved&&e.button===0)place(point.x,point.y)
    finish()
  }
  function commit(point){
    const {mode,data,mark,start}=drag
    if(mode==='Timestamp')addMark({id:newMark(),kind:'time',a:fine(drag.a),b:fine(drag.b),z:zoom,text:drag.stamp})
    else if(mark){
      if(point!==drag.last)plot(point)
      mark.remove()
      if(mode!=='Bearing'||Math.hypot(point.x-start.x,point.y-start.y)>=2)addMark(data)
    }
    shareInk()
  }
  map.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return
    drag.mark?.remove()
    finish()
  }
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

  function update(state, canControl) {
    const south=southern(state)
    const moved=south?.east!==southernStart?.east||south?.north!==southernStart?.north
    if(mission!==state.mission||moved){
      southernStart=south
      const refit=moved||mission===3||state.mission===3
      mission=state.mission
      get('[data-zoom="0"]').textContent=mission===3?'Fit race':southernStart?'Fit start':'Fit lake'
      if(refit)resize(0)
    }
    const local = conditions(state.worldTime)
    desk.update(state, local.hour)
    target=destination(state)
    drawFlight(world,state)
    // The host may have missed marks made while the station changed hands.
    if(canControl&&!atWork)for(const mark of marks.values())mark.sent=mark.shared
    atWork=canControl
    shareInk()
    enabled = canControl && !state.paused && !state.end;
    landmark.disabled = !enabled;
    sight.disabled = !enabled;
    share.disabled = !enabled || !state.waypoint;
    clear.disabled = !enabled || (!state.waypoint && !state.plot?.length);
    time.textContent = local.clock;
    const plot = state.plot ?? [];
    const last = plot.at(-1);
    const notes = [];
    if(state.waypoint)notes.push('Ground '+Math.round(terrainHeight(...state.waypoint))+' m')
    if(!state.plot.length&&!state.waypoint)notes.push(mission===0?'Free flight':'Destination · '+target.name)

    if (last && sights[last.i]) notes.push(sights[last.i].name + ' ' + bearing(last.b));
    if (state.fix) {
      const at = state.fix.worldTime ?? state.worldTime - (state.time - state.fix.at) * 1000
      notes.push('Fix ' + conditions(at).clock)
    }
    if(state.mission===2)notes.push(state.drift ? 'Drift '+Math.hypot(...state.drift).toFixed(1)+' m/s toward '+bearing((360+Math.atan2(...state.drift)*180/Math.PI)%360)+(state.corrected?' · Corrected':' · Adjust heading or altitude') : state.fix?'Next fix in '+Math.max(0,Math.ceil(30-state.time+state.fix.at))+' s':'Take two fixes 30 s apart');
    if (Number.isFinite(state.proposal)) notes.push('Shared course ' + bearing(state.proposal));
    if(state.sightIssue)notes.unshift(state.sightIssue)
    reading.textContent = notes.join(' · ') || 'Sight two landmarks to plot a fix.';
  };
  // The navigator's window on the map: pan, zoom and visible width.
  function pose(){
    if(!map.clientHeight)return
    return [fine(offset.x),fine(offset.y),zoom,fine(h*map.clientWidth/map.clientHeight)]
  }
  let wallInk=0,wall
  // A copy of the map for the bridge wall. It follows the navigator, whatever
  // this player has done to their own view.
  function openWall(){
    const copy=world.cloneNode(true),ledger=copy.querySelector('.ink')
    const paint=chartPainter(map,get('.rose'),{size:[w,h],scale})
    let lettered,inked
    return (ctx,state)=>{
      const south=southern(state),start=state.mission===3||south?fitted(state.mission,south):{x:0,y:0,zoom:1}
      const seen=state.chartView??[start.x,start.y,start.zoom,w]
      if(lettered!==seen[2])layoutSites(copy.querySelector('.towns'),copy.querySelector('.estates'),lettered=seen[2])
      if(inked!==wallInk){
        inked=wallInk
        ledger.innerHTML=[...marks.values()].filter(m=>m.shared).map(m=>'<g>'+inkMarkup(m.data,scale)+'</g>').join('')
      }
      drawFlight(copy,state)
      paint(ctx,copy,seen)
    }
  }
  let fonts=0
  document.fonts.ready.then(()=>fonts++)
  return Object.assign(update,{show,pose,ink:receiveInk,leave:desk.leave,sight:desk.sight,wall:{
    // Changes whenever the wall chart needs repainting.
    key:s=>JSON.stringify([s.chartView,s.mission,s.mission===0&&s.spawn,s.divert,s.haven,s.waypoint,s.plot,s.fix?.point,wallInk,fonts]),
    paint:(ctx,state)=>(wall??=openWall())(ctx,state)
  }})
}
