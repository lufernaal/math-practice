// Answer checkers shared by all generators. Each returns {result, errorTags}.
// result: correct | incorrect | invalid_input (incomplete entry) | pending_review (complete but not
// automatically decidable). Equality is decided EXACTLY (rationals, radical/π numbers, rational
// functions). When an answer is outside the exact subset, a numerical mismatch proves "incorrect",
// but a numerical match never proves "correct": it goes to review unless the answer is structurally
// identical to the canonical form.
import { readAnswer, nonOkGrade, FINAL_FORMS } from './answer.js';
import { Rational, gcd } from './rational.js';
import { prepare, parseExpr, evaluate, variables, hasDecimal, close, splitTop, parseMatrix, walk, Incomplete, Unsupported } from './expr.js';
import { toNumber, numEqual, numTerms, toRF, rfEqual, rfMinus, rfDependsOn, polyDegree, polyContent, zerosExcluded } from './exact.js';

const R = (o) => Rational.fromJSON(o);
const ok = (tags = []) => ({ result: 'correct', errorTags: tags });
const no = (tags = []) => ({ result: 'incorrect', errorTags: tags });
const review = (tags = []) => ({ result: 'pending_review', errorTags: tags });
const invalid = () => ({ result: 'invalid_input', errorTags: [] });
const fromError = (e) => (e instanceof Incomplete ? invalid() : review());
function safe(fn) { try { return fn(); } catch (e) { return fromError(e); } }
const latexOf = (a) => (a && typeof a.latex === 'string' ? a.latex : '');
const tryExact = (f) => { try { return f(); } catch (e) { if (e instanceof Unsupported) return null; throw e; } };
const VAR = (opts) => opts.variable || 'x';
// Structural key: the parse tree without redundant parenthesis nodes (grouping is kept by the tree).
const unparen = (n) => { if (!n || typeof n !== 'object') return n; while (n.t === 'paren') n = n.a; const o = {}; for (const k of Object.keys(n).sort()) o[k] = k === 'raw' || k === 'decimal' ? n[k] : unparen(n[k]); return o; };
const astKey = (s) => { try { return JSON.stringify(unparen(parseExpr(s))); } catch (e) { return null; } };
// Token-safe text form: whitespace removed; braces around a single-character script are optional.
const tokenForm = (s) => s.replace(/\s+/g, '').replace(/([\^_])\{([^{}\\])\}/g, '$1$2');

// ---------------- rational answers (BigInt-exact) ----------------
function labelled(r, opts) { return r.variable && r.variable !== VAR(opts) ? no(['wrong_variable']) : null; }
export function rational(expected, answer, opts = {}) {
  const wrong = opts.wrong || {};
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const lab = labelled(r, opts); if (lab) return lab;
  const want = R(expected);
  if (!FINAL_FORMS.has(r.form)) return no(r.value.eq(want) ? ['unevaluated_expression'] : []);
  if (r.value.eq(want)) return ok();
  return no(tagsFor(r.value, wrong));
}
function tagsFor(value, wrong) {
  const tags = [];
  for (const [tag, v] of Object.entries(wrong)) {
    const list = Array.isArray(v) ? v : [v];
    if (list.some((x) => x && typeof x === 'object' && 'n' in x && value.eq(R(x)))) tags.push(tag);
  }
  return tags;
}
export function integer(expected, answer, opts = {}) {
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const lab = labelled(r, opts); if (lab) return lab;
  const want = R(expected);
  if (r.form !== 'integer') return no(r.value.eq(want) ? [r.form === 'expression' ? 'unevaluated_expression' : 'not_in_required_form'] : []);
  return r.value.eq(want) ? ok() : no(tagsFor(r.value, opts.wrong || {}));
}
export function lowest(expected, answer, opts = {}) {
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const lab = labelled(r, opts); if (lab) return lab;
  const want = R(expected);
  if (!r.value.eq(want)) return no(tagsFor(r.value, opts.wrong || {}));
  if (r.form === 'fraction' && gcd(r.rawN, r.rawD) === 1n && r.rawD !== 1n && r.rawD > 0n) return ok();
  if (r.form === 'integer' && want.isInteger()) return ok();
  if (r.form === 'fraction') return no(['equivalent_not_fully_simplified']);
  return no([r.form === 'expression' ? 'unevaluated_expression' : 'not_in_required_form']);
}
export function decimal(expected, answer, opts = {}) {
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const lab = labelled(r, opts); if (lab) return lab;
  const want = R(expected);
  if (!r.value.eq(want)) return no(tagsFor(r.value, opts.wrong || {}));
  return r.form === 'decimal' || r.form === 'integer' ? ok() : no(['not_in_required_form']);
}

// ---------------- exact real numbers (radicals, π) ----------------
const bodyOf = (s, opts) => { const m = /^([a-zA-Z])=(.*)$/.exec(s); if (!m) return [s, null]; return [m[2], m[1]]; };
function canonicalNumber(opts) { if (typeof opts.canonical !== 'string') throw new Unsupported(); const [b] = bodyOf(prepare(opts.canonical, opts), opts); return toNumber(parseExpr(b)); }
// Normal form: a sum of terms, each = [−] number [· π] [· √(square-free integer)] [/ integer]; like terms combined.
function normalForm(t, value) {
  const terms = []; (function f(n, neg) { while (n.t === 'paren') n = n.a; if (n.t === '+') { f(n.a, neg); f(n.b, neg); } else if (n.t === '-') { f(n.a, neg); f(n.b, !neg); } else terms.push(n); })(t, false);
  for (const term of terms) {
    let n = term; if (n.t === 'neg') n = n.a;
    let numer = n, denom = null;
    if (n.t === '/') { numer = n.a; denom = n.b; while (denom.t === 'paren') denom = denom.a; if (denom.t !== 'num' || !Number.isInteger(denom.v)) return false; }
    const factors = []; (function g(m) { while (m.t === 'paren') m = m.a; if (m.t === '*') { g(m.a); g(m.b); } else factors.push(m); })(numer);
    let nums = 0, roots = 0, pis = 0;
    for (const x of factors) {
      if (x.t === 'num') nums++;
      else if (x.t === 'const' && x.name === 'pi') pis++;
      else if (x.t === 'root' && !x.idx) { roots++; const v = tryExact(() => toNumber(x.a)); if (!v || v.size !== 1 || !v.has('0|1') || !v.get('0|1').isInteger() || v.get('0|1').n < 2n) return false; const k = v.get('0|1').n; for (let f = 2n; f * f <= k; f++) if (k % (f * f) === 0n) return false; }
      else if (x.t === 'neg') return false;
      else return false;
    }
    if (nums > 1 || roots > 1 || pis > 1) return false;
  }
  return terms.length === numTerms(value);
}
const isZeroLiteral = (t) => { while (t.t === 'paren') t = t.a; return t.t === 'num' && t.v === 0 && !/^-/.test(t.raw ?? ''); };
export function exact(expected, answer, opts = {}) {
  return safe(() => {
    const s = prepare(latexOf(answer), opts);
    const [body, label] = bodyOf(s, opts);
    if (label && label !== VAR(opts)) return no(['wrong_variable']);
    const t = parseExpr(body);
    if (variables(t).length) return no(['contains_variable']);
    if (opts.sciForm) {
      const v = evaluate(t); if (!close(v, expected.value, 1e-12)) return no();
      const A = tryExact(() => toNumber(t)), W = tryExact(() => canonicalNumber(opts));
      if (A && W && !numEqual(A, W)) return no();
      return isSci(t) ? ok() : no(['not_scientific_notation']);
    }
    const A = tryExact(() => toNumber(t));
    const W = tryExact(() => canonicalNumber(opts));
    if (A && W) {
      if (!numEqual(A, W)) return no(hasDecimal(t) && close(evaluate(t), evaluate(parseExpr(bodyOf(prepare(opts.canonical, opts), opts)[0])), 1e-6) ? ['decimal_not_exact'] : wrongTags(evaluate(t), opts));
      if (hasDecimal(t) && !opts.allowDecimal) return no(['decimal_not_exact']);
      if (numTerms(A) === 0) return isZeroLiteral(t) ? ok() : no(['not_simplified']);
      if (!normalForm(t, A)) return no([opts.radicalSimplified ? 'radical_not_simplified' : 'not_simplified']);
      return ok();
    }
    const v = evaluate(t);
    if (!Number.isFinite(v)) return no(['undefined_value']);
    if (!close(v, expected.value, 1e-6)) return no(wrongTags(v, opts));
    return review(['not_exactly_decidable']);
  });
}
const wrongTags = (v, opts) => (opts.wrong ? Object.entries(opts.wrong).filter(([, w]) => typeof w === 'number' && close(v, w)).map(([k]) => k) : []);
function isSci(t) {
  while (t.t === 'paren') t = t.a;
  const ten = (n) => n.t === '^' && n.a.t === 'num' && n.a.v === 10 && Number.isInteger(evaluate(n.b));
  if (ten(t)) return true;
  if (t.t !== '*') return false;
  const a = evaluate(t.a);
  return ten(t.b) && t.a.t === 'num' && Math.abs(a) >= 1 && Math.abs(a) < 10;
}

// ---------------- expressions ----------------
const POINTS = [0.37, -1.29, 2.71, 1.618, -0.577, 3.14159, 0.83, 5.2];
function lhsSplit(s, opts) {
  const eq = splitTop(s, ['=']);
  if (eq.length === 1) return { body: s };
  if (eq.length > 2) throw new Unsupported();
  const left = eq[0];
  const lhsOk = opts.lhsAny ? /^[a-zA-Z](\^\{-1\})?(\([a-z]\))?$|^[a-zA-Z]'?$/.test(left) : left === opts.lhs;
  return lhsOk ? { body: eq[1] } : { wrongLhs: true };
}
const flatSum = (t) => { const out = []; (function f(n) { while (n.t === 'paren') n = n.a; if (n.t === '+' || n.t === '-') { f(n.a); f(n.b); } else out.push(n.t === 'neg' ? n.a : n); })(t); return out; };
const flatProd = (t) => { const out = []; (function f(n) { while (n.t === 'paren') n = n.a; if (n.t === '*') { f(n.a); f(n.b); } else out.push(n); })(t); return out; };
const hasVarDivision = (t) => { let h = false; walk(t, (n) => { if (n.t === '/' && variables(n.b).length) h = true; }); return h; };
// Every term is a single monomial and no monomial repeats.
function monomialSum(t) {
  if (hasVarDivision(t)) return false;
  const keys = new Set();
  for (const term of flatSum(t)) {
    const p = tryExact(() => toRF(term)); if (!p) return false;
    if (polyDegree(p.d) !== 0 || p.n.size > 1) return false;
    let inner = false; walk(term, (n) => { if (n.t === '+' || n.t === '-') inner = true; }); if (inner) return false;
    const k = [...p.n.keys()][0] ?? '0'; if (keys.has(k)) return false; keys.add(k);
  }
  return true;
}
function factoredCompletely(t) {
  while (t.t === 'paren') t = t.a;
  if (t.t === 'neg') return factoredCompletely(t.a);
  const factors = t.t === '^' ? [t] : flatProd(t);
  let nonConst = 0;
  for (let f of factors) {
    let times = 1; if (f.t === '^') { const e = tryExact(() => toNumber(f.b)); if (!e || e.size !== 1 || !e.has('0|1') || !e.get('0|1').isInteger()) return false; times = Number(e.get('0|1').n); f = f.a; }
    const p = tryExact(() => toRF(f)); if (!p || polyDegree(p.d) !== 0) return false;
    const deg = polyDegree(p.n);
    if (deg === 0) continue;
    nonConst += times;
    if (deg > 1 && p.n.size > 1) return false;            // a non-monomial factor of degree ≥ 2 is not fully factored
    if (deg === 1 && p.n.size > 1 && polyContent(p.n) !== 1n) return false; // e.g. (2x+4)
  }
  return factors.length >= 2 && nonConst >= 1;
}
export function expression(expected, answer, opts = {}) {
  return safe(() => {
    const s = prepare(latexOf(answer), opts);
    const sp = lhsSplit(s, opts); if (sp.wrongLhs) return no(['wrong_left_side']);
    const t = parseExpr(sp.body), w = parseExpr(prepare(expected.latex, opts));
    const vars = opts.vars || variables(w);
    const allowed = opts.upToConstant ? [...vars, 'C'] : vars;
    if (variables(t).some((v) => !allowed.includes(v))) return no(['wrong_variable']);
    const domain = opts.domain || {};
    const positiveAll = vars.length > 0 && vars.every((v) => (domain.positive || []).includes(v));
    const canonKeys = [expected.latex, opts.canonical].filter(Boolean).map((c) => { const q = lhsSplit(prepare(c, opts), { ...opts, lhsAny: true }); return q.body ? astKey(q.body) : null; }).filter(Boolean);
    const structural = canonKeys.includes(astKey(sp.body));
    let T = tryExact(() => toRF(t)), W = tryExact(() => toRF(w)), tt = t;
    if (!(T && W) && positiveAll) { // half-integer powers: substitute v = s², valid only on a stated v > 0 domain
      const t2 = tryExact(() => halfPowers(t)), w2 = tryExact(() => halfPowers(w));
      if (t2 && w2) { T = tryExact(() => toRF(t2)); W = tryExact(() => toRF(w2)); tt = t2; }
    }
    if (T && W) {
      const equal = opts.upToConstant ? !vars.some((v) => rfDependsOn(rfMinus(T, W), v)) : rfEqual(T, W);
      if (!equal) return no();
      // Cross-multiplied equality holds only where both sides are defined: every variable denominator
      // in the response must be nonzero on the item's stated domain, unless the response is the canonical form.
      const f = opts.upToConstant ? ok() : formCheck(t, opts);
      if (f.result !== 'correct') return f; // a required final form not met is decided regardless of domain
      if (!structural && !denominatorsSafe(tt, domain)) return review(['domain_not_verified']);
      return f;
    }
    // Outside the exact subset: a clear numerical disagreement at several points disproves; agreement
    // only allows a structural match with the canonical form; everything else is reviewed.
    const envs = POINTS.map((p, k) => ({ C: 0, ...Object.fromEntries(vars.map((v, j) => [v, p + j * 0.731 + k * 0.113])) }));
    const pts = envs.filter((env) => Number.isFinite(evaluate(w, env)) && Number.isFinite(evaluate(t, env)));
    if (pts.length < 4) return review(['not_exactly_decidable']);
    const far = (a, b) => !close(a, b, 1e-4);
    if (opts.upToConstant) {
      const d = pts.map((env) => evaluate(t, env) - evaluate(w, env));
      if (d.filter((x) => far(x, d[0])).length >= 2) return no();
    } else if (pts.filter((env) => far(evaluate(t, env), evaluate(w, env))).length >= 2) return no();
    if (structural) return formCheck(t, opts);
    return review(['not_exactly_decidable']);
  });
}
// Denominators of the response: divisors and bases of negative powers that contain a variable.
function denominatorsSafe(t, domain) {
  const dens = [];
  walk(t, (n) => {
    if (n.t === '/' && variables(n.b).length) dens.push(n.b);
    if (n.t === '^' && variables(n.a).length) { const e = tryExact(() => toNumber(n.b)); if (!e || (e.size === 1 && e.get('0|1')?.n < 0n)) dens.push(n.a); }
  });
  return dens.every((d) => { const p = tryExact(() => toRF(d)); return !!p && zerosExcluded(p.n, domain); });
}
function halfPowers(t) {
  let used = false;
  const conv = (n) => {
    if (!n || typeof n !== 'object') return n;
    if (n.t === 'root' && !n.idx && n.a.t === 'var') { used = true; return { t: 'var', name: n.a.name + '§' }; }
    if (n.t === '^' && n.a.t === 'var') {
      const e = tryExact(() => toNumber(n.b));
      if (e && e.size === 1 && e.has('0|1') && e.get('0|1').d === 2n) { used = true; return { t: '^', a: { t: 'var', name: n.a.name + '§' }, b: { t: 'num', v: Number(e.get('0|1').n) } }; }
    }
    if (n.t === 'var' && !n.name.endsWith('§')) return { t: '^', a: { t: 'var', name: n.name + '§' }, b: { t: 'num', v: 2 } };
    if (n.t === 'root') throw new Unsupported();
    const out = { ...n }; for (const k of ['a', 'b', 'idx', 'base', 'pow']) if (n[k]) out[k] = conv(n[k]); return out;
  };
  const r = conv(t); if (!used) throw new Unsupported(); return r;
}
function formCheck(t, opts) {
  if ((opts.form === 'expanded' || opts.form === 'simplified') && !monomialSum(t)) return no([opts.form === 'expanded' ? 'not_expanded' : 'not_simplified']);
  if (opts.form === 'factored' && !factoredCompletely(t)) return no(['not_factored']);
  if (opts.form === 'power' && !(t.t === 'var' || (t.t === '^' && t.a.t === 'var' && !variables(t.b).length && (t.b.t === 'num' || t.b.t === 'neg')))) return no(['not_single_power']);
  return ok();
}

// ---------------- lists, inequalities, tuples, matrices ----------------
function exactOrNull(latexPart) { const t = parseExpr(latexPart); if (variables(t).length) throw new Unsupported(); return { t, X: tryExact(() => toNumber(t)), v: evaluate(t) }; }
function partsOf(s, opts) {
  let body = s.replace(/^\\\{(.*)\\\}$/, '$1');
  const parts = splitTop(body, [',', ';']);
  if (parts.some((p) => p === '')) throw new Incomplete();
  return parts.flatMap((p) => {
    const m = /^([a-zA-Z])=(.*)$/.exec(p); let b = p;
    if (m) { if (m[1] !== VAR(opts)) throw Object.assign(new Error('label'), { wrongLabel: true }); b = m[2]; }
    const k = (b.match(/\\pm/g) || []).length; if (k > 1) throw new Unsupported();
    return k ? [b.replace('\\pm', '+'), b.replace('\\pm', '-')] : [b];
  });
}
function matchMultiset(got, want) {
  // got/want: [{X, v}] — exact when both sides exact; returns 'equal' | 'unequal' | 'undecided'
  const used = new Array(want.length).fill(false); let undecided = false;
  for (const g of got) {
    let hit = -1;
    for (let k = 0; k < want.length; k++) { if (used[k]) continue; if (g.X && want[k].X ? numEqual(g.X, want[k].X) : close(g.v, want[k].v, 1e-9)) { hit = k; if (!(g.X && want[k].X)) undecided = true; break; } }
    if (hit < 0) return 'unequal'; used[hit] = true;
  }
  return used.every(Boolean) ? (undecided ? 'undecided' : 'equal') : 'unequal';
}
export function list(expected, answer, opts = {}) {
  return safe(() => {
    const s = prepare(latexOf(answer), opts);
    if (/^(no|∅|\\emptyset|\\varnothing)$/.test(s)) return expected.values.length ? no(['claimed_no_solution']) : ok();
    let got;
    try { got = partsOf(s, opts).map(exactOrNull); } catch (e) { if (e.wrongLabel) return no(['wrong_variable']); throw e; }
    if (got.some((g) => hasDecimal(g.t)) && !expected.allowDecimal) return no(['decimal_not_exact']);
    const want = typeof opts.canonical === 'string' ? partsOf(prepare(opts.canonical, opts), opts).map(exactOrNull) : expected.values.map((v) => ({ X: null, v }));
    const m = matchMultiset(got, want);
    if (m === 'equal') return ok();
    if (m === 'undecided') return review(['not_exactly_decidable']);
    if (got.length < want.length && matchMultiset(got, want.slice(0, got.length)) !== 'unequal') return no(['missing_solution']);
    if (got.length < want.length && got.every((g) => want.some((w) => (g.X && w.X ? numEqual(g.X, w.X) : close(g.v, w.v))))) return no(['missing_solution']);
    return no();
  });
}
const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '≠': '≠' };
function intervalToIneq(s, v) {
  const m = /^([[(])(.*),(.*)([\])])$/.exec(s); if (!m) return null;
  const [, lb, a, b, rb] = m, inf = (x) => /^\+?\\infty$/.test(x), ninf = (x) => /^-\\infty$/.test(x);
  if ((inf(b) && rb === ']') || (ninf(a) && lb === '[')) return { closedInfinity: true };
  if (inf(b) && !ninf(a)) return { l: v, op: lb === '[' ? '≥' : '>', r: a };
  if (ninf(a) && !inf(b)) return { l: v, op: rb === ']' ? '≤' : '<', r: b };
  throw new Unsupported(); // bounded intervals: review
}
export function inequality(expected, answer, opts = {}) {
  return safe(() => {
    const s = prepare(latexOf(answer), opts);
    let l, op, r;
    const u = /^\(-\\infty,(.*)\)\\cup\((.*),\\infty\)$/.exec(s);
    if (u) {
      const A = tryExact(() => toNumber(parseExpr(u[1]))), B = tryExact(() => toNumber(parseExpr(u[2])));
      if (!(A && B)) return review(['not_exactly_decidable']);
      if (!numEqual(A, B)) return no();
      [l, op, r] = [expected.variable, '≠', u[1]];
    }
    else {
      const iv = intervalToIneq(s, expected.variable);
      if (iv && iv.closedInfinity) return no(['closed_infinite_endpoint']);
      if (iv) ({ l, op, r } = iv);
      else {
        const m = /^(.*?)(≤|≥|<|>|≠)(.*)$/.exec(s);
        if (!m) return /=/.test(s) ? no(['equation_instead_of_inequality']) : no(['not_an_inequality']);
        [, l, op, r] = m;
        if (/≤|≥|<|>|≠/.test(r)) throw new Unsupported();
      }
    }
    if (l !== expected.variable) { if (r === expected.variable) { [l, r] = [r, l]; op = FLIP[op]; } else return no(['wrong_variable']); }
    const X = tryExact(() => toNumber(parseExpr(r)));
    const W = Rational.of(BigInt(Math.round(expected.value * 1e6)), 1000000n);
    const same = X ? (X.size === 0 ? W.n === 0n : X.size === 1 && X.has('0|1') && X.get('0|1').eq(W)) : null;
    if (same === false) return no();
    if (same === null) { if (!close(evaluate(parseExpr(r)), expected.value)) return no(); return review(['not_exactly_decidable']); }
    if (op !== expected.op) {
      const strictOf = (o) => o.replace('≤', '<').replace('≥', '>');
      return no(strictOf(op) === strictOf(FLIP[expected.op]) ? ['inequality_direction'] : ['strict_vs_inclusive']);
    }
    return ok();
  });
}
function tupleParts(s, expected) {
  const mat = parseMatrix(s);
  if (mat) return mat.length === 1 ? mat[0] : mat.every((r) => r.length === 1) ? mat.map((r) => r[0]) : 'shape';
  const m = /^[([⟨](.*)[)\]⟩]$/.exec(s);
  if (m) { const ps = splitTop(m[1], [',']); if (ps.some((p) => p === '')) throw new Incomplete(); return ps.map((p) => parseExpr(p)); }
  if (expected.names) {
    const kv = splitTop(s, [',', ';']).map((p) => /^([a-zA-Z])=(.+)$/.exec(p));
    if (kv.some((x) => !x)) return 'not';
    const map = Object.fromEntries(kv.map((x) => [x[1], x[2]]));
    if (expected.names.some((nm) => !(nm in map)) || kv.length !== expected.names.length) return 'shape';
    return expected.names.map((nm) => parseExpr(map[nm]));
  }
  return 'not';
}
const decide = (pairs) => { let und = false; for (const [a, b] of pairs) { const A = tryExact(() => toNumber(a)); const B = b.X; if (A && B) { if (!numEqual(A, B)) return 'unequal'; } else { if (!close(evaluate(a), b.v)) return 'unequal'; und = true; } } return und ? 'undecided' : 'equal'; };
const wantValues = (values) => values.map((v) => ({ X: tryExact(() => toNumber(parseExpr(fracLatex(v)))), v }));
function fracLatex(v) { // exact latex for a small rational given as a JS number
  for (let d = 1; d <= 1000; d++) { const n = Math.round(v * d); if (Math.abs(n / d - v) < 1e-12) return d === 1 ? `${n}` : `${n}/${d}`; }
  throw new Unsupported();
}
export function tuple(expected, answer) {
  return safe(() => {
    const parts = tupleParts(prepare(latexOf(answer)), expected);
    if (parts === 'shape') return no(['wrong_shape']);
    if (parts === 'not') return no(['not_a_tuple']);
    if (parts.length !== expected.values.length) return no(['wrong_shape']);
    const d = decide(parts.map((p, k) => [p, wantValues(expected.values)[k]]));
    return d === 'equal' ? ok() : d === 'undecided' ? review(['not_exactly_decidable']) : no();
  });
}
export function matrix(expected, answer) {
  return safe(() => {
    const m = parseMatrix(prepare(latexOf(answer)));
    if (!m) return no(['not_a_matrix']);
    if (m.length !== expected.rows.length || m[0].length !== expected.rows[0].length) return no(['wrong_shape']);
    const pairs = []; m.forEach((row, i) => row.forEach((c, j) => pairs.push([c, wantValues([expected.rows[i][j]])[0]])));
    const d = decide(pairs);
    return d === 'equal' ? ok() : d === 'undecided' ? review(['not_exactly_decidable']) : no();
  });
}
export function symbol(expected, answer) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    if (!['<', '>', '=', '≤', '≥'].includes(s)) return no(['not_a_symbol']);
    return s === expected.symbol ? ok() : no(s === FLIP[expected.symbol] ? ['inequality_direction'] : []);
  });
}
// Notation-only answers: the answer must be one of the accepted written forms (no calculation implied).
export function literal(expected, answer) {
  return safe(() => {
    const raw = prepare(latexOf(answer)); if (!raw.trim()) throw new Incomplete();
    const forms = expected.forms.map((f) => prepare(f));
    if (forms.map(tokenForm).includes(tokenForm(raw))) return ok();
    const k = astKey(raw); // same structure, different spelling: a person decides whether the notation is the one asked for
    if (k && forms.map(astKey).includes(k)) return review(['alternative_notation']);
    return no(['different_notation']);
  });
}
export function text(_expected, answer) {
  const t = answer && typeof answer.text === 'string' ? answer.text.trim() : '';
  return t ? review() : invalid();
}
export const CHECKERS = { rational, integer, lowest, decimal, exact, expression, list, inequality, tuple, matrix, symbol, literal, text };
