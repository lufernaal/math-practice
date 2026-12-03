// Answer checkers shared by all generators. Each returns {result, errorTags}.
// result: correct | incorrect | invalid_input (incomplete entry) | pending_review (complete but unsupported).
import { readAnswer, nonOkGrade, FINAL_FORMS } from './answer.js';
import { Rational, gcd } from './rational.js';
import { prepare, parseExpr, evaluate, variables, hasDecimal, close, splitTop, parseMatrix, walk, Incomplete, Unsupported } from './expr.js';

const R = (o) => Rational.fromJSON(o);
const ok = (tags = []) => ({ result: 'correct', errorTags: tags });
const no = (tags = []) => ({ result: 'incorrect', errorTags: tags });
const fromError = (e) => (e instanceof Incomplete ? { result: 'invalid_input', errorTags: [] }
  : e instanceof Unsupported ? { result: 'pending_review', errorTags: [] } : { result: 'pending_review', errorTags: [] });
function safe(fn) { try { return fn(); } catch (e) { return fromError(e); } }
const latexOf = (a) => (a && typeof a.latex === 'string' ? a.latex : '');

// Exact rational, any final form (integer, decimal, single fraction, mixed number).
export function rational(expected, answer, opts = {}) {
  const wrong = opts.wrong || {};
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const want = R(expected);
  if (!FINAL_FORMS.has(r.form)) return no(r.value.eq(want) ? ['unevaluated_expression'] : []);
  if (r.value.eq(want)) return ok();
  return no(tagsFor(r.value, wrong));
}
function tagsFor(value, wrong) {
  const tags = [];
  for (const [tag, v] of Object.entries(wrong)) {
    const list = Array.isArray(v) && v.length && typeof v[0] === 'object' ? v : [v];
    if (list.some((x) => x && value.eq(R(x)))) tags.push(tag);
  }
  return tags;
}
// Plain integer only (counts, facts, place values).
export function integer(expected, answer, opts = {}) {
  const wrong = opts.wrong || {};
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const want = R(expected);
  if (r.form !== 'integer') return no(r.value.eq(want) ? [r.form === 'expression' ? 'unevaluated_expression' : 'not_in_required_form'] : []);
  return r.value.eq(want) ? ok() : no(tagsFor(r.value, wrong));
}
// Single fraction in lowest terms (or integer when the value is an integer).
export function lowest(expected, answer, opts = {}) {
  const wrong = opts.wrong || {};
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const want = R(expected);
  if (!r.value.eq(want)) return no(tagsFor(r.value, wrong));
  if (r.form === 'fraction' && gcd(r.rawN, r.rawD) === 1n && r.rawD !== 1n) return ok();
  if (r.form === 'integer' && want.isInteger()) return ok();
  if (r.form === 'fraction') return no(['equivalent_not_fully_simplified']);
  return no([r.form === 'expression' ? 'unevaluated_expression' : 'not_in_required_form']);
}
// Decimal (or integer) form required, e.g. "write 3/4 as a decimal".
export function decimal(expected, answer, opts = {}) {
  const wrong = opts.wrong || {};
  const r = readAnswer(answer, { allowVariablePrefix: true });
  const bad = nonOkGrade(r); if (bad) return bad;
  const want = R(expected);
  if (!r.value.eq(want)) return no(tagsFor(r.value, wrong));
  return r.form === 'decimal' || r.form === 'integer' ? ok() : no(['not_in_required_form']);
}
// Exact real value (radicals, π, logs): no decimals, no variables, numerically equal.
// opts.radicalSimplified: every square root must have a square-free integer radicand.
export function exact(expected, answer, opts = {}) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    const body = /^[a-zA-Z]=/.test(s) ? s.slice(2) : s;
    const t = parseExpr(body);
    if (variables(t).length) return no(['contains_variable']);
    const v = evaluate(t), want = expected.value;
    if (!Number.isFinite(v)) return no(['undefined_value']);
    if (!close(v, want)) return no(opts.wrong ? Object.entries(opts.wrong).filter(([, w]) => close(v, w)).map(([k]) => k) : []);
    if (hasDecimal(t) && !opts.allowDecimal) return no(['decimal_not_exact']);
    if (opts.radicalSimplified) {
      let fine = true;
      walk(t, (n) => { if (n.t === 'root' && !n.idx) { const x = evaluate(n.a); if (!Number.isInteger(x) || x < 2 || hasSquareFactor(x)) fine = false; } });
      if (!fine) return no(['radical_not_simplified']);
    }
    if (opts.single && t.t !== 'num' && unevaluated(t)) return no(['unevaluated_expression']);
    if (opts.sciForm && !isSci(t)) return no(['not_scientific_notation']);
    return ok();
  });
}
function isSci(t) { // a × 10^n with 1 ≤ |a| < 10, or 10^n
  while (t.t === 'paren') t = t.a;
  const ten = (n) => n.t === '^' && n.a.t === 'num' && n.a.v === 10 && Number.isInteger(evaluate(n.b));
  if (ten(t)) return true;
  if (t.t !== '*') return false;
  const a = evaluate(t.a);
  return ten(t.b) && t.a.t === 'num' && Math.abs(a) >= 1 && Math.abs(a) < 10;
}
const hasSquareFactor = (n) => { for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return true; return false; };
// An expression is "unevaluated" when it still contains a + or − between two pure numbers.
function unevaluated(t) { let u = false; walk(t, (n) => { if ((n.t === '+' || n.t === '-') && !variables(n).length && n.a.t === 'num' && n.b.t === 'num') u = true; }); return u; }

// Expression equivalence by evaluation at fixed pseudo-random points (polynomial identity testing).
// opts.form: 'expanded' | 'factored' | 'any'; opts.vars: allowed variable names.
const POINTS = [0.37, -1.29, 2.71, 1.618, -0.577, 3.14159];
export function expression(expected, answer, opts = {}) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    let body = s;
    const eq = splitTop(s, ['=']);
    if (eq.length === 2) {
      const left = eq[0];
      const lhsOk = opts.lhsAny ? /^[a-zA-Z](\^\{-1\})?(\([a-z]\))?$|^[a-zA-Z]$/.test(left) : left === opts.lhs;
      if (!lhsOk) return no(['wrong_left_side']);
      body = eq[1];
    } else if (eq.length > 2) throw new Unsupported();
    const t = parseExpr(body), w = parseExpr(prepare(expected.latex));
    const vars = opts.vars || variables(w);
    const allowed = opts.upToConstant ? [...vars, 'C'] : vars;
    const extra = variables(t).filter((v) => !allowed.includes(v));
    if (extra.length) return no(['wrong_variable']);
    const envs = POINTS.map((p, k) => ({ C: 0, ...Object.fromEntries(vars.map((v, j) => [v, p + j * 0.731 + k * 0.113])) }));
    // Use only points where the expected expression is defined (e.g. √x needs x ≥ 0); need at least 3.
    let pts = envs.filter((env) => Number.isFinite(evaluate(w, env)));
    if (pts.length < 3) pts = envs.map((env) => Object.fromEntries(Object.entries(env).map(([k, v]) => [k, k === 'C' ? 0 : Math.abs(v) + 0.5])));
    const diffs = pts.map((env) => evaluate(t, env) - evaluate(w, env));
    const same = opts.upToConstant ? diffs.every((d) => close(d, diffs[0], 1e-7) && Number.isFinite(d))
      : pts.every((env) => close(evaluate(t, env), evaluate(w, env), 1e-7));
    if (!same) return no();
    if (opts.upToConstant && !variables(t).includes('C') && opts.requireConstant) return no(['missing_constant']);
    if (opts.form === 'expanded' && !isExpanded(t)) return no(['not_expanded']);
    if (opts.form === 'factored' && !isFactored(t)) return no(['not_factored']);
    if (opts.form === 'simplified' && countNodes(t) > countNodes(w) + 2) return no(['not_simplified']);
    if (opts.form === 'power' && !(t.t === 'var' || (t.t === '^' && t.a.t === 'var' && t.b.t !== 'paren' && !variables(t.b).length && (t.b.t === 'num' || t.b.t === 'neg')))) return no(['not_single_power']);
    return ok();
  });
}
const countNodes = (t) => { let c = 0; walk(t, () => c++); return c; };
function isSum(n) { while (n.t === 'paren') n = n.a; return n.t === '+' || n.t === '-'; }
function isExpanded(t) {
  let fine = true;
  walk(t, (n) => { if ((n.t === '*' && (isSum(n.a) || isSum(n.b))) || (n.t === '^' && isSum(n.a))) fine = false; });
  return fine;
}
function isFactored(t) {
  while (t.t === 'paren') t = t.a;
  if (t.t === 'neg') return isFactored(t.a);
  if (t.t === '^') return isSum(t.a);
  if (t.t !== '*') return false;
  const factors = []; (function f(n) { if (n.t === '*') { f(n.a); f(n.b); } else factors.push(n); })(t);
  return factors.filter((x) => variables(x).length).length >= 1 && factors.some((x) => isSum(x) || (x.t === '^' && isSum(x.a)));
}

// Unordered list of exact values ("x=2, x=3", "2, 3", "x=\pm 2" not supported → review). expected.values: numbers.
export function list(expected, answer) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    if (/^(no|∅|\\emptyset|\\varnothing)$/.test(s)) return expected.values.length ? no(['claimed_no_solution']) : ok();
    let parts = splitTop(s, [',', ';']).filter((p) => p !== '');
    parts = parts.flatMap((p) => { const k = (p.match(/\\pm/g) || []).length; if (k > 1) throw new Unsupported(); return k ? [p.replace('\\pm', '+'), p.replace('\\pm', '-')] : [p]; });
    const vals = parts.map((p) => { const b = /^[a-zA-Z]=/.test(p) ? p.slice(2) : p; const t = parseExpr(b); if (variables(t).length) throw new Unsupported(); if (hasDecimal(t) && !expected.allowDecimal) return { v: evaluate(t), dec: true }; return { v: evaluate(t) }; });
    if (vals.some((x) => x.dec)) return no(['decimal_not_exact']);
    const want = [...expected.values];
    const got = vals.map((x) => x.v);
    const unmatched = want.filter((w) => !got.some((g) => close(g, w)));
    const extra = got.filter((g) => !want.some((w) => close(g, w)));
    if (!unmatched.length && !extra.length && got.length === want.length) return ok();
    if (!extra.length && unmatched.length && got.length) return no(['missing_solution']);
    return no();
  });
}
// Inequality "x < 3", "x \ge -2", also reversed "3 > x". expected: {variable, op ('<','≤','>','≥'), value}.
const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
export function inequality(expected, answer) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    const m = /^(.*?)(≤|≥|<|>|≠)(.*)$/.exec(s);
    if (!m) return /=/.test(s) ? no(['equation_instead_of_inequality']) : no(['not_an_inequality']);
    let [, l, op, r] = m;
    if (/≤|≥|<|>|≠/.test(r)) throw new Unsupported(); // compound inequality
    if (op === '≠') FLIP['≠'] = '≠';
    if (l === expected.variable) { /* ok */ } else if (r === expected.variable) { [l, r] = [r, l]; op = FLIP[op]; } else return no(['wrong_variable']);
    const v = evaluate(parseExpr(r));
    if (!close(v, expected.value)) return no();
    if (op !== expected.op) return no(op === FLIP[expected.op] || op.replace('≤', '<').replace('≥', '>') === FLIP[expected.op].replace('≤', '<').replace('≥', '>') ? ['inequality_direction'] : ['strict_vs_inclusive']);
    return ok();
  });
}
// Ordered tuple/vector: "(3,-1)", "\begin{pmatrix}3\\-1\end{pmatrix}". expected.values: numbers.
export function tuple(expected, answer) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    let parts;
    const mat = parseMatrix(s);
    if (mat) { parts = mat.length === 1 ? mat[0] : mat.every((r) => r.length === 1) ? mat.map((r) => r[0]) : null; if (!parts) return no(['wrong_shape']); }
    else {
      const m = /^[([⟨](.*)[)\]⟩]$/.exec(s);
      if (m) parts = splitTop(m[1], [',']).map((p) => parseExpr(p));
      else if (expected.names) { // "x=2, y=3" in any order
        const kv = splitTop(s, [',', ';']).map((p) => /^([a-zA-Z])=(.+)$/.exec(p));
        if (kv.some((x) => !x)) return no(['not_a_tuple']);
        const map = Object.fromEntries(kv.map((x) => [x[1], x[2]]));
        if (expected.names.some((nm) => !(nm in map)) || kv.length !== expected.names.length) return no(['wrong_shape']);
        parts = expected.names.map((nm) => parseExpr(map[nm]));
      } else return no(['not_a_tuple']);
    }
    const got = parts.map((p) => evaluate(p));
    if (got.length !== expected.values.length) return no(['wrong_shape']);
    return got.every((g, k) => close(g, expected.values[k])) ? ok() : no();
  });
}
// Matrix. expected.rows: number[][].
export function matrix(expected, answer) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    const m = parseMatrix(s);
    if (!m) return no(['not_a_matrix']);
    if (m.length !== expected.rows.length || m[0].length !== expected.rows[0].length) return no(['wrong_shape']);
    return m.every((r, i) => r.every((c, j) => close(evaluate(c), expected.rows[i][j]))) ? ok() : no();
  });
}
// A single relation symbol between two given quantities.
export function symbol(expected, answer) {
  return safe(() => {
    const s = prepare(latexOf(answer));
    if (!['<', '>', '=', '≤', '≥'].includes(s)) return s ? no(['not_a_symbol']) : { result: 'invalid_input', errorTags: [] };
    return s === expected.symbol ? ok() : no(s === FLIP[expected.symbol] ? ['inequality_direction'] : []);
  });
}
// Free-text interpretation items: never auto-graded.
export function text(_expected, answer) {
  const t = answer && typeof answer.text === 'string' ? answer.text.trim() : '';
  return t ? { result: 'pending_review', errorTags: [] } : { result: 'invalid_input', errorTags: [] };
}
export const CHECKERS = { rational, integer, lowest, decimal, exact, expression, list, inequality, tuple, matrix, symbol, text };
