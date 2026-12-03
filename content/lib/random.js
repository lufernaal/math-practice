// Helpers over the engine-supplied rng() in [0,1). Pure.
export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const nonZeroInt = (rng, lo, hi) => { let v; do v = int(rng, lo, hi); while (v === 0); return v; };
// Wrap a negative number for display inside an expression: -3 → (-3)
export const paren = (v) => (v < 0 ? `(${v})` : `${v}`);
