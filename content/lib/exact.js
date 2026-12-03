// Exact arithmetic for (a) numbers of the form Σ c·π^p·√r (c rational, r square-free) and
// (b) rational functions over Q in named variables. Anything else throws Unsupported, so callers
// can fall back to review instead of claiming equality from floating-point samples. Pure module.
import { Rational } from './rational.js';
import { Unsupported } from './expr.js';

const MAX_TERMS = 64, MAX_BITS = 512, MAX_RADICAND = 10_000_000n;
const bits = (x) => (x < 0n ? -x : x).toString(2).length;
const guard = (r) => { if (bits(r.n) > MAX_BITS || bits(r.d) > MAX_BITS) throw new Unsupported(); return r; };
const R = (n, d = 1n) => Rational.of(BigInt(n), BigInt(d));
const ZERO = R(0), ONE = R(1);

// ---------------- radical/π numbers ----------------
// value: Map key `${p}|${r}` → Rational   (π^p · √r)
function squareFree(n) { // n: BigInt > 0 → [k, m] with n = k²·m, m square-free
  if (n > MAX_RADICAND) throw new Unsupported();
  let k = 1n, m = n;
  for (let f = 2n; f * f <= m; f++) while (m % (f * f) === 0n) { m /= f * f; k *= f; }
  return [k, m];
}
const num = (c, p = 0, r = 1n) => (c.n === 0n ? new Map() : new Map([[`${p}|${r}`, c]]));
function nAdd(a, b, sign = 1) {
  const out = new Map(a);
  for (const [k, c] of b) { const v = guard((out.get(k) || ZERO)[sign > 0 ? 'add' : 'sub'](c)); if (v.n === 0n) out.delete(k); else out.set(k, v); }
  if (out.size > MAX_TERMS) throw new Unsupported();
  return out;
}
function nMul(a, b) {
  let out = new Map();
  for (const [ka, ca] of a) for (const [kb, cb] of b) {
    const [pa, ra] = ka.split('|'), [pb, rb] = kb.split('|');
    const [k, m] = squareFree(BigInt(ra) * BigInt(rb));
    out = nAdd(out, num(guard(ca.mul(cb).mul(R(k))), Number(pa) + Number(pb), m));
  }
  return out;
}
function nInvMonomial(a) { // only single-term values can be inverted exactly
  if (a.size !== 1) throw new Unsupported();
  const [[key, c]] = [...a]; const [p, r] = key.split('|');
  if (c.n === 0n) throw new Unsupported();
  // 1/(c·π^p·√r) = √r / (c·r·π^p)
  return num(guard(ONE.div(c.mul(R(BigInt(r))))), -Number(p), BigInt(r));
}
function nSqrt(a) {
  if (a.size === 0) return a;
  if (a.size !== 1) throw new Unsupported();
  const [[key, c]] = [...a]; const [p, r] = key.split('|');
  if (p !== '0' || r !== '1' || c.n < 0n) throw new Unsupported();
  // √(n/d) = √(n·d)/d
  const [k, m] = squareFree(c.n * c.d);
  return num(guard(R(k, c.d)), 0, m);
}

// Exact n-th root of a rational (2 <= n <= 64); throws Unsupported when not an exact rational, too large,
// or undefined in the reals (even root of a negative number).
function iroot(x, n) { // floor(x^(1/n)) for x >= 0n, integer Newton iteration
  if (x < 2n) return x;
  const N = BigInt(n); let y = 1n << BigInt(Math.ceil(bits(x) / n));
  for (;;) { const z = ((N - 1n) * y + x / y ** (N - 1n)) / N; if (z >= y) return y; y = z; }
}
function rootOf(c, n) {
  if (n < 2 || n > 64 || bits(c.n) > 512 || bits(c.d) > 512) throw new Unsupported();
  const neg = c.n < 0n; if (neg && n % 2 === 0) throw new Unsupported();
  const N = BigInt(n), a = neg ? -c.n : c.n;
  const rn = iroot(a, n), rd = iroot(c.d, n);
  if (rn ** N !== a || rd ** N !== c.d) throw new Unsupported();
  return R(neg ? -rn : rn, rd);
}
export function toNumber(t) {
  switch (t.t) {
    case 'num': { const s = t.raw !== undefined ? t.raw.replace(/\.$/, '') : String(t.v); if (/e/i.test(s)) throw new Unsupported(); const [w0, f = ''] = s.split('.'); const w = w0 || '0'; return num(R(BigInt(w + f), 10n ** BigInt(f.length))); }
    case 'const': if (t.name === 'pi') return num(ONE, 1, 1n); throw new Unsupported();
    case 'paren': return toNumber(t.a);
    case 'neg': return nMul(num(R(-1)), toNumber(t.a));
    case '+': return nAdd(toNumber(t.a), toNumber(t.b));
    case '-': return nAdd(toNumber(t.a), toNumber(t.b), -1);
    case '*': return nMul(toNumber(t.a), toNumber(t.b));
    case '/': return nMul(toNumber(t.a), nInvMonomial(toNumber(t.b)));
    case 'root': {
      if (!t.idx) return nSqrt(toNumber(t.a));
      const k = toNumber(t.idx); if (!(k.size === 1 && k.has('0|1') && k.get('0|1').isInteger())) throw new Unsupported();
      const n = k.get('0|1').n; if (n < 2n || n > 64n) throw new Unsupported();
      const a = toNumber(t.a); if (n === 2n) return nSqrt(a);
      if (a.size === 0) return a;
      if (!(a.size === 1 && a.has('0|1'))) throw new Unsupported();
      return num(rootOf(a.get('0|1'), Number(n)));
    }
    case '^': {
      const e = toNumber(t.b); if (!(e.size <= 1 && (e.size === 0 || e.has('0|1')))) throw new Unsupported();
      const ev = e.size ? e.get('0|1') : ZERO;
      const base = toNumber(t.a);
      if (!ev.isInteger()) { // b^(p/q) for exact rational bases only, kept exact (no floating point)
        if (base.size === 0) { if (ev.n > 0n) return base; throw new Unsupported(); }
        if (!(base.size === 1 && base.has('0|1'))) throw new Unsupported();
        if (ev.d > 64n || ev.n > 64n || ev.n < -64n) throw new Unsupported();
        let out = num(rootOf(base.get('0|1'), Number(ev.d))); const p = Number(ev.n), q = out;
        out = num(ONE); for (let k = 0; k < Math.abs(p); k++) out = nMul(out, q);
        return p < 0 ? nInvMonomial(out) : out;
      }
      const n = Number(ev.n); if (Math.abs(n) > 64) throw new Unsupported();
      let out = num(ONE); for (let k = 0; k < Math.abs(n); k++) out = nMul(out, base);
      return n < 0 ? nInvMonomial(out) : out;
    }
    case 'abs': { const v = toNumber(t.a); if (v.size === 0) return v; if (v.size === 1 && v.has('0|1')) { const c = v.get('0|1'); return num(c.n < 0n ? c.neg() : c); } throw new Unsupported(); }
    case 'fact': { const v = toNumber(t.a); if (!(v.size === 1 && v.has('0|1') && v.get('0|1').isInteger())) throw new Unsupported(); const n = Number(v.get('0|1').n); if (n < 0 || n > 30) throw new Unsupported(); let f = 1n; for (let k = 2n; k <= BigInt(n); k++) f *= k; return num(R(f)); }
    default: throw new Unsupported(); // variables, functions, e
  }
}
export const numKey = (v) => JSON.stringify([...v].map(([k, c]) => [k, c.toString()]).sort());
export const numEqual = (a, b) => numKey(a) === numKey(b);
export const numTerms = (v) => v.size;

// ---------------- rational functions ----------------
// polynomial: Map monomialKey ("x^2*y^1", "" for constants) → Rational
const mono = (m) => Object.keys(m).sort().filter((v) => m[v]).map((v) => `${v}^${m[v]}`).join('*');
const parseMono = (key) => (key ? Object.fromEntries(key.split('*').map((p) => { const [v, e] = p.split('^'); return [v, Number(e)]; })) : {});
function pAdd(a, b, sign = 1) { const out = new Map(a); for (const [k, c] of b) { const v = guard((out.get(k) || ZERO)[sign > 0 ? 'add' : 'sub'](c)); if (v.n === 0n) out.delete(k); else out.set(k, v); } if (out.size > 200) throw new Unsupported(); return out; }
function pMul(a, b) { let out = new Map(); for (const [ka, ca] of a) for (const [kb, cb] of b) { const m = parseMono(ka); for (const [v, e] of Object.entries(parseMono(kb))) m[v] = (m[v] || 0) + e; if (Object.values(m).some((e) => e > 40)) throw new Unsupported(); out = pAdd(out, new Map([[mono(m), guard(ca.mul(cb))]])); } return out; }
const pConst = (c) => (c.n === 0n ? new Map() : new Map([['', c]]));
const pVar = (v) => new Map([[`${v}^1`, ONE]]);
const rf = (n, d = pConst(ONE)) => ({ n, d });
function rAdd(a, b, s = 1) { return rf(pAdd(pMul(a.n, b.d), pMul(b.n, a.d), s), pMul(a.d, b.d)); }
const rMul = (a, b) => rf(pMul(a.n, b.n), pMul(a.d, b.d));
function rDiv(a, b) { if (b.n.size === 0) throw new Unsupported(); return rf(pMul(a.n, b.d), pMul(a.d, b.n)); }
export function toRF(t) {
  switch (t.t) {
    case 'num': { const v = toNumber(t); return rf(pConst(v.size ? v.get('0|1') : ZERO)); }
    case 'var': if (t.name === 'e') throw new Unsupported(); return rf(pVar(t.name));
    case 'paren': return toRF(t.a);
    case 'neg': return rMul(rf(pConst(R(-1))), toRF(t.a));
    case '+': return rAdd(toRF(t.a), toRF(t.b));
    case '-': return rAdd(toRF(t.a), toRF(t.b), -1);
    case '*': return rMul(toRF(t.a), toRF(t.b));
    case '/': return rDiv(toRF(t.a), toRF(t.b));
    case '^': {
      const e = toNumber(t.b); if (!(e.size === 0 || (e.size === 1 && e.has('0|1') && e.get('0|1').isInteger()))) throw new Unsupported();
      const n = e.size ? Number(e.get('0|1').n) : 0; if (Math.abs(n) > 40) throw new Unsupported();
      const b = toRF(t.a); let out = rf(pConst(ONE)); for (let k = 0; k < Math.abs(n); k++) out = rMul(out, b);
      return n < 0 ? rDiv(rf(pConst(ONE)), out) : out;
    }
    default: { const v = toNumber(t); if (v.size > 1 || (v.size === 1 && !v.has('0|1'))) throw new Unsupported(); return rf(pConst(v.size ? v.get('0|1') : ZERO)); }
  }
}
export const rfEqual = (a, b) => pAdd(pMul(a.n, b.d), pMul(b.n, a.d), -1).size === 0;
export const rfMinus = (a, b) => rAdd(a, b, -1);
// Does the rational function depend on variable v? (exact: (n·d' − n'·d) ≡ 0 is overkill; check by normal form)
export function rfDependsOn(a, v) {
  // a is constant in v iff n(v)·d(v0) − n(v0)·d(v) ≡ 0 for a fresh symbol v0
  const sub = (p) => new Map([...p].map(([k, c]) => [mono(Object.fromEntries(Object.entries(parseMono(k)).map(([x, e]) => [x === v ? '§' : x, e]))), c]));
  return pAdd(pMul(a.n, sub(a.d)), pMul(sub(a.n), a.d), -1).size !== 0;
}
export const polyMonomials = (p) => [...p.keys()];
export function polyDegree(p, v = null) { let d = 0; for (const k of p.keys()) { const m = parseMono(k); d = Math.max(d, v ? (m[v] || 0) : Object.values(m).reduce((a, b) => a + b, 0)); } return d; }
export function polyContent(p) { // gcd of integer numerators when all coefficients are integers, else 1n
  let g = 0n; for (const c of p.values()) { if (!c.isInteger()) return 1n; let a = c.n < 0n ? -c.n : c.n, b = g; while (b) [a, b] = [b, a % b]; g = a; }
  return g || 1n;
}

// Is every zero of the denominator polynomial p excluded by the item's stated domain?
// domain: { excluded: { v: [numbers] }, positive: [v] }. Only univariate denominators are decided;
// a positive variable admits monomial denominators (zero only at 0).
export function zerosExcluded(p, domain = {}) {
  const vs = new Set(); for (const k of p.keys()) for (const v of Object.keys(parseMono(k))) vs.add(v);
  if (vs.size === 0) return p.size > 0;
  if (vs.size > 1) return false;
  const [v] = [...vs], base = v.replace(/§$/, '');
  const ex = [...((domain.excluded || {})[base] || [])]; if ((domain.positive || []).includes(base)) ex.push(0);
  let deg = polyDegree(p, v); const co = []; for (let i = 0; i <= deg; i++) co.push(ZERO);
  for (const [k, c] of p) co[parseMono(k)[v] || 0] = c;
  for (const e of ex) {
    const E = R(BigInt(Math.round(e * 1e6)), 1000000n);
    for (;;) {
      if (deg === 0) break;
      let val = ZERO; for (let i = deg; i >= 0; i--) val = val.mul(E).add(co[i]);
      if (val.n !== 0n) break;
      const q = []; let carry = ZERO; for (let i = deg; i >= 1; i--) { carry = carry.mul(E).add(co[i]); q[i - 1] = carry; }
      for (let i = 0; i < deg; i++) co[i] = q[i]; co.length = deg; deg--;
    }
  }
  return deg === 0 && co[0].n !== 0n;
}
