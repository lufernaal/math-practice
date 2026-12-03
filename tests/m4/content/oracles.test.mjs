// Run: node --test tests/m4/content/oracles.test.mjs
// Independent mathematical checks (not the generator's own canonical answer): uniqueness, solutions
// substituted back, numerical calculus oracles, graphicality, display-order variety, wrong/alternative
// forms for tuples and matrices, and termination with degenerate random sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generators } from '../../../content/index.js';
import { prepare, parseExpr, evaluate } from '../../../content/lib/expr.js';

const seeded = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const G = (id) => generators.find((g) => g.id === id);
const items = (id, fam, n = 300, seed = 7) => { const g = G(id), r = seeded(seed); return Array.from({ length: n }, () => g.generate(r, { family: fam })); };
const grade = (id, item, latex) => G(id).grade(JSON.parse(JSON.stringify(item)), { latex, text: '' }).result;
const ev = (latex, env = {}) => evaluate(parseExpr(prepare(latex)), env);
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

test('ALG-SYSTEM-2: unique solution that satisfies both equations', () => {
  for (const fam of ['elimination', 'substitution']) for (const it of items('gen.alg.system-2', fam)) {
    const p = it.parameters;
    const [A, B, C, D] = fam === 'elimination' ? [p.a, p.b, p.c, p.d] : [-p.m, 1, p.a, p.b];
    const det = A * D - B * C; assert.notEqual(det, 0, JSON.stringify(p));
    const [x, y] = it.expected.value.values;
    const e1 = fam === 'elimination' ? p.a * x + p.b * y : y - p.m * x, e2 = fam === 'elimination' ? p.c * x + p.d * y : p.a * x + p.b * y;
    const r1 = fam === 'elimination' ? p.a * p.x + p.b * p.y : p.k, r2 = fam === 'elimination' ? p.c * p.x + p.d * p.y : p.a * p.x + p.b * (p.m * p.x + p.k);
    assert.equal(e1, r1); assert.equal(e2, r2);
    assert.equal(grade('gen.alg.system-2', it, `(${y},${x})`) === 'correct', x === y);
    assert.equal(grade('gen.alg.system-2', it, `y=${y},x=${x}`), 'correct');
  }
});

test('quadratics and absolute-value equations: listed solutions satisfy the equation, nothing missing', () => {
  for (const it of items('gen.alg.quad-solve', 'two-roots')) { const { p, q } = it.parameters; for (const r of it.expected.value.values) assert.equal(r * r - (p + q) * r + p * q, 0); assert.notEqual(p, q); }
  for (const it of items('gen.alg.quad-formula', 'irrational-roots')) { const lhs = it.latex.replace('=0', ''); for (const r of it.expected.value.values) assert.ok(near(ev(lhs, { x: r }), 0, 1e-9), it.latex); }
  for (const it of items('gen.alg.abs-eq', 'plain')) { const { b, c } = it.parameters; for (const r of it.expected.value.values) assert.equal(Math.abs(r + b), c); }
});

test('single-choice items: one correct option, position varies', () => {
  for (const [id, fam, pickFn] of [['gen.num.compare', 'largest', Math.max], ['gen.num.compare', 'smallest-mixed-length', Math.min], ['gen.num.neg-order', 'smallest', Math.min], ['gen.num.neg-order', 'largest-negatives', Math.max]]) {
    const positions = new Set();
    for (const it of items(id, fam, 200)) {
      const xs = it.parameters.xs, v = pickFn(...xs);
      assert.equal(xs.filter((x) => x === v).length, 1, `${id}/${fam} tie ${xs}`);
      assert.equal(Number(it.expected.answer), v);
      positions.add(xs.indexOf(v));
    }
    assert.ok(positions.size >= 2, `${id}/${fam} answer always in the same position`);
  }
  for (const it of items('gen.num.dec-compare', 'larger', 200)) assert.notEqual(it.parameters.a / 10, it.parameters.b / 100);
});

test('DIS-GRAPH handshake: degree sequence is graphical (Erdős–Gallai) and answer = Σd/2', () => {
  for (const it of items('gen.dis.graph', 'handshake')) {
    const d = [...it.parameters.ds].sort((a, b) => b - a), n = d.length, sum = d.reduce((a, b) => a + b, 0);
    assert.equal(sum % 2, 0);
    for (let k = 1; k <= n; k++) { const left = d.slice(0, k).reduce((a, b) => a + b, 0); const right = k * (k - 1) + d.slice(k).reduce((a, x) => a + Math.min(x, k), 0); assert.ok(left <= right, JSON.stringify(d)); }
    assert.equal(Number(it.expected.answer), sum / 2);
  }
});

test('calculus: canonical answers agree with numerical differentiation/integration of the displayed item', () => {
  const D = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
  const strip = (s) => s.replace(/^\\int(_\{[^}]*\})?(\^\{[^}]*\})?/, '').replace(/\\,dx$/, '');
  for (const fam of ['polynomial', 'negative-and-root-powers']) for (const it of items('gen.cal.deriv-power', fam, 100)) {
    const f = (x) => ev(it.latex, { x }); for (const x of [0.7, 1.3, 2.2]) assert.ok(near(D(f, x), ev(it.expected.answer, { x }), 1e-5), it.latex);
  }
  for (const fam of ['product', 'chain']) for (const it of items('gen.cal.deriv-rules', fam, 100)) {
    const f = (x) => ev(it.latex, { x }); for (const x of [0.4, 1.1]) assert.ok(near(D(f, x), ev(it.expected.answer, { x }), 1e-5), it.latex);
  }
  for (const fam of ['polynomial', 'negative-power']) for (const it of items('gen.cal.antideriv', fam, 100)) {
    const F = (x) => ev(it.expected.answer.replace('+C', ''), { x }); for (const x of [0.6, 1.7]) assert.ok(near(D(F, x), ev(strip(it.latex), { x }), 1e-5), it.latex);
  }
  for (const fam of ['linear', 'quadratic']) for (const it of items('gen.cal.def-int', fam, 100)) {
    const m = /^\\int_\{(-?\d+)\}\^\{(-?\d+)\}/.exec(it.latex); const [a, b] = [Number(m[1]), Number(m[2])]; const f = (x) => ev(strip(it.latex), { x });
    let s = 0; const N = 200, h = (b - a) / N; for (let k = 0; k <= N; k++) s += (k === 0 || k === N ? 1 : k % 2 ? 4 : 2) * f(a + k * h);
    assert.ok(near(s * h / 3, ev(it.expected.answer), 1e-8), it.latex);
  }
  for (const it of items('gen.cal.limit', 'trinomial', 100)) { const x0 = -it.parameters.p; const f = (x) => ev(it.latex.replace(/^\\lim_\{x\\to -?\d+\}/, ''), { x }); assert.ok(near(f(x0 + 1e-7), Number(it.expected.answer), 1e-5), it.latex); }
});

test('trigonometry: exact canonical values match Math.sin/cos', () => {
  for (const fam of ['cosine', 'sine']) for (const it of items('gen.trg.unit-circle', fam, 100)) { const { p, q } = it.parameters; const v = (fam === 'cosine' ? Math.cos : Math.sin)(p * Math.PI / q); assert.ok(near(ev(it.expected.answer), v, 1e-12), it.latex); }
  for (const it of items('gen.trg.laws', 'cosine-60', 50)) { const { a, b } = it.parameters; assert.ok(near(Math.sqrt(a * a + b * b - a * b), Number(it.expected.answer))); }
  for (const it of items('gen.trg.laws', 'cosine-120', 50)) { const { a, b } = it.parameters; assert.ok(near(Math.sqrt(a * a + b * b + a * b), Number(it.expected.answer))); }
});

test('tuples and matrices: wrong entries rejected, alternative notations accepted', () => {
  for (const it of items('gen.geo.midpoint', 'integer', 100)) { const [x, y] = it.expected.value.values; assert.equal(grade('gen.geo.midpoint', it, `\\begin{pmatrix}${x}\\\\${y}\\end{pmatrix}`), 'correct'); assert.equal(grade('gen.geo.midpoint', it, `(${x + 1},${y})`), 'incorrect'); }
  for (const it of items('gen.lin.vector', 'three-d', 100)) { const v = it.expected.value.values; assert.equal(grade('gen.lin.vector', it, `(${v.join(',')})`), 'correct'); assert.equal(grade('gen.lin.vector', it, `(${v.slice(0, 2).join(',')})`), 'incorrect'); }
  for (const fam of ['two-by-two']) for (const it of items('gen.lin.mat-mul', fam, 100)) {
    const M = it.expected.value.rows; const tex = (m) => `\\begin{pmatrix}${m.map((r) => r.join(' & ')).join('\\\\ ')}\\end{pmatrix}`;
    assert.equal(grade('gen.lin.mat-mul', it, tex(M)), 'correct');
    const T = [[M[0][0], M[1][0]], [M[0][1], M[1][1]]]; if (M[0][1] !== M[1][0]) assert.equal(grade('gen.lin.mat-mul', it, tex(T)), 'incorrect');
    assert.equal(grade('gen.lin.mat-mul', it, tex([[M[0][0] + 1, M[0][1]], M[1]])), 'incorrect');
  }
  for (const it of items('gen.lin.inverse', 'determinant-two', 100)) { const I = it.expected.value.rows; const dec = `\\begin{pmatrix}${I.map((r) => r.join('&')).join('\\\\')}\\end{pmatrix}`; assert.equal(grade('gen.lin.inverse', it, dec), 'correct'); }
});

test('notation-only items: the answer uses the numbers shown, without calculating', () => {
  for (const [id, fams] of [['gen.not.arith-sym', ['division-as-fraction', 'repeated-addition-as-product']], ['gen.not.frac-pow', ['product-as-power', 'fraction-as-division']], ['gen.not.variable', ['implicit-multiplication', 'repeated-factor-as-power']]]) for (const f of fams) for (const it of items(id, f, 100)) {
    assert.equal(it.expected.kind, 'literal');
    const shown = new Set((it.latex.match(/\d+/g) || [])); for (const n of it.expected.answer.match(/\d+/g) || []) assert.ok(shown.has(n) || f.includes('repeated') || f === 'product-as-power', `${id}/${f}: ${it.latex} → ${it.expected.answer}`);
  }
});

test('every generator terminates with degenerate random sources', () => {
  for (const g of generators) for (const f of g.families) for (const c of [0, 0.5, 0.999999999, NaN]) assert.doesNotThrow(() => g.generate(() => c, { family: f }), `${g.id}/${f}/${c}`);
});

test('zero answers: every generated item whose canonical answer is 0 grades "0" as correct', () => {
  let zeros = 0;
  for (const g of generators) for (const f of g.families) { const r = seeded(11); for (let k = 0; k < 150; k++) { const it = g.generate(r, { family: f }); if (it.responseKind !== 'math' || !/^(\w=)?-?0$/.test(String(it.expected.answer))) continue; zeros++; assert.equal(grade(g.id, it, String(it.expected.answer)), 'correct', `${g.id}/${f}`); } }
  assert.ok(zeros > 0, 'expected some generated zero answers');
});

test('stated domains: non-canonical equivalent forms are decided automatically only on the stated domain', () => {
  for (const it of items('gen.cal.deriv-power', 'negative-and-root-powers', 40)) { const { a, b } = it.parameters; assert.equal(grade('gen.cal.deriv-power', it, `-\\frac{${a}}{x^{2}}+${b}x^{-\\frac{1}{2}}`), 'correct'); assert.equal(grade('gen.cal.deriv-power', it, `-\\frac{${a}}{x^{2}}+${b + 1}x^{-\\frac{1}{2}}`), 'incorrect'); }
  for (const it of items('gen.cal.antideriv', 'negative-power', 40)) { const { a } = it.parameters; assert.equal(grade('gen.cal.antideriv', it, `-${a}x^{-1}+C`), 'correct'); assert.equal(grade('gen.cal.antideriv', it, `${a}x^{-1}+C`), 'incorrect'); }
  for (const it of items('gen.alg.rational-expr', 'difference-of-squares', 40)) { const { a } = it.parameters; assert.equal(grade('gen.alg.rational-expr', it, `${a}+x`), 'correct'); assert.equal(grade('gen.alg.rational-expr', it, `\\frac{x^{2}-${a * a}}{x-${a}}`), 'incorrect'); }
});
