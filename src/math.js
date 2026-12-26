export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)}
export const nextSeed=seed=>(Math.imul(seed,1664525)+1013904223)>>>0
export function rng(seed){
  return ()=>(seed=nextSeed(seed))/4294967296
}
