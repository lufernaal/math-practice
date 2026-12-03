// Helpers over the engine-supplied rng() in [0,1). Pure.
export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const nonZeroInt = (rng, lo, hi) => { let v; do v = int(rng, lo, hi); while (v === 0); return v; };
// Wrap a negative number for display inside an expression: -3 → (-3)
export const paren = (v) => (v < 0 ? `(${v})` : `${v}`);

// Wraps the engine's rng so that rejection-sampling loops always terminate, even for a constant or
// degenerate rng: each draw is offset by a golden-ratio step (equidistributed), and a hard cap on the
// number of draws turns a runaway loop into an explicit error (the engine treats it as an item failure).
export function mixRng(rng, cap = 20000) {
  let k = 0;
  return () => { if (++k > cap) throw new Error('generator draw limit exceeded'); const x = rng(); const v = (Number.isFinite(x) ? x : 0) + k * 0.6180339887498949; return v - Math.floor(v); };
}
