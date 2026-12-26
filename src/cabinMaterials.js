import * as T from 'three'

// Every surface on the bridge, by name, so the cabin can be tuned in one
// place. Dull varnished aluminium and doped cotton carry the room. Brass
// stays on the compass, the speaking tube and the camera. Wood is only for
// hands. These are labels for cabinBatch.js, which gathers the parts and
// draws them with the shaders in cabinShader.js.
//
// `rough` runs from polished to matt and `wear` is how much that varies.
// `steady` picks a special case, noted where it's used.
export function look(name,color,{metal=0,rough=.5,wear=.3,glow=0,steady=0,draw='solid',side=T.FrontSide}={}){
 const material=Object.assign(new T.Material(),{name,side})
 const tint=new T.Color(color)
 material.look={draw,tint:[...tint.getHex().toString(16).padStart(6,'0').match(/../g).map(v=>parseInt(v,16)),Math.round(metal*255)],
   finish:[rough,wear,glow,steady].map(v=>Math.round(v*255))}
 return material
}

export const cabin={
 aluminium:look('aluminium',0xc4c9cb,{metal:.8,rough:.44,wear:.13}),
 nickel:look('nickel',0xdcd8cf,{metal:.96,rough:.24,wear:.12}),
 steel:look('steel',0x9aa0a3,{metal:.88,rough:.38,wear:.3}),
 paint:look('paint',0x9da898,{rough:.52,wear:.22}),
 black:look('black',0x181a1b,{rough:.36,wear:.08}),
 // Dull enough that no window shows in it.
 blackout:look('blackout',0x050505,{rough:.95,wear:0}),
 brass:look('brass',0xd6aa66,{metal:.94,rough:.33,wear:.2}),
 // Boards run along x, and the tripod's legs along y.
 wood:look('wood',0x6a3a1e,{rough:.32,wear:.3,steady:.2}),
 leg:look('wood',0x6a3a1e,{rough:.32,wear:.3,steady:.4}),
 leather:look('leather',0x46332a,{rough:.62,wear:.6}),
 rubber:look('rubber',0x1a1918,{rough:.78,wear:.2}),
 // Pointers have a touch of luminous paint.
 needle:look('needle',0xf4e8c8,{glow:.3,steady:1}),
 ivory:look('ivory',0xf5ead0,{rough:.4,wear:.12}),
 red:look('red',0x8e2a1c,{rough:.32,wear:.12}),
 green:look('green',0x1f5040,{rough:.32,wear:.12}),
 lens:look('lens',0x1c3a4c,{metal:.35,rough:.1,wear:0}),
 curtain:look('curtain',0x3c463c,{rough:.92,wear:.25,draw:'drape',side:T.DoubleSide}),
 floor:look('floor',0x303236,{rough:.36,wear:.13,draw:'floor'}),
 // Doped cotton. Most of its light comes through from outside.
 fabric:look('fabric',0xf1e6c9,{draw:'cloth',side:T.DoubleSide}),
 // `steady` is how much a pane reflects head-on. `wear` marks instrument
 // covers, which have a dark dial behind them instead of the landscape.
 glass:look('glass',0xffffff,{wear:0,steady:.04,draw:'glass',side:T.DoubleSide}),
 cover:look('cover',0xffffff,{wear:1,steady:.04,draw:'glass',side:T.DoubleSide}),
 bulb:look('bulb',0xffd9a0,{rough:.35,wear:0,glow:1}),
 // Lit only when someone switches a dome lamp on.
 dome:look('dome',0xffd9a0,{rough:.35,wear:0,glow:1,steady:.48}),
 // The lamps over the altitude panel burn all day, turned low at night.
 tube:look('tube',0xffe1a8,{rough:.35,wear:0,glow:1,steady:1})
}
