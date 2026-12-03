// Run: node --test tests/m3/content/
import test from 'node:test';
import assert from 'node:assert/strict';
import { generators, familiarization, CONTENT_VERSION } from '../../../content/index.js';
import { readAnswer } from '../../../content/lib/answer.js';

const byId = Object.fromEntries(generators.map((g) => [g.id, g]));
const A = (latex) => ({ latex, text: '' });
function seeded(seed) { // mulberry32
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const grade = (g, item, latex) => g.grade(JSON.parse(JSON.stringify(item)), A(latex));

test('contract shape', () => {
  assert.match(CONTENT_VERSION, /^content-m[34]-\d+$/);
  for (const g of generators) {
    for (const k of ['id', 'version', 'nodeId', 'gradingRuleVersion', 'acceptanceRule']) assert.equal(typeof g[k], 'string', `${g.id}.${k}`);
    assert.ok(['value-equivalent', 'form-required', 'exact', 'human-reviewed', 'per-family'].includes(g.acceptanceRule));
    const rng = seeded(1);
    for (let i = 0; i < 300; i++) {
      const item = g.generate(rng);
      const round = JSON.parse(JSON.stringify(item));
      assert.deepEqual(round, item, 'item must be JSON-safe');
      for (const k of ['family', 'parameters', 'prompt', 'latex', 'expected']) assert.ok(k in item, `${g.id} missing ${k}`);
    }
  }
  assert.equal(new Set(generators.map((g) => g.id)).size, generators.length);
});

test('parser: forms, statuses and normalization', () => {
  const ok = (l, o) => { const r = readAnswer(A(l), o); assert.equal(r.status, 'ok', l); return r; };
  const st = (l, o) => readAnswer(A(l), o).status;
  assert.equal(ok('\\frac{6}{8}').form, 'fraction');
  assert.equal(ok('\\frac{6}{8}').value.toString(), '3/4');
  assert.equal(ok('\\dfrac34').value.toString(), '3/4');
  assert.equal(ok('-\\frac{1}{2}').value.toString(), '-1/2');
  assert.equal(ok('-\\frac{1}{2}').form, 'fraction');
  assert.equal(ok('\\frac3{12}').value.toString(), '1/4');
  assert.equal(ok('\\frac{12}5').value.toString(), '12/5');
  assert.equal(ok('\\frac{1}{3+\\frac14}').value.toString(), '4/13'); // real MathLive nesting
  assert.equal(ok('0.75').form, 'decimal');
  assert.equal(ok('.5').value.toString(), '1/2');                         // review item 3
  assert.equal(ok('2\\cdot\\left(3+1\\right)').value.toString(), '8');
  assert.equal(ok('2(3+1)').value.toString(), '8');                       // implicit multiplication
  assert.equal(ok('(1)(2)').value.toString(), '2');
  assert.equal(ok('2\\times3').value.toString(), '6');
  assert.equal(ok('2^3').value.toString(), '8');
  assert.equal(ok('2^{-2}').value.toString(), '1/4');
  assert.equal(ok('1\\frac{3}{4}').form, 'mixed');
  assert.equal(ok('1\\frac{3}{4}').value.toString(), '7/4');
  assert.equal(ok('1\\,000').value.toString(), '1000');                 // thousands separator only
  assert.equal(ok('x=5', { allowVariablePrefix: true }).value.toString(), '5');
  assert.equal(ok('x=5', { allowVariablePrefix: true }).variable, 'x');
  assert.equal(ok('\\frac13+\\frac14').form, 'expression');
  // incomplete → engine keeps the item open
  for (const l of ['', '   ', '15\\placeholder{}', '\\frac{\\placeholder{}}{4}', '3+', '((1)', '\\frac{1}{}', '2^', '3+*4', '=5'])
    assert.equal(st(l), 'incomplete', `incomplete: ${l}`);
  // complete but outside grammar → pending review
  for (const l of ['\\sqrt{2}', 'abc', '2^{100}', '1\\,2', '1\\,23', 'x=5', '\\pi', '1'.repeat(19)])
    assert.equal(st(l), 'unsupported', `unsupported: ${l}`);
  assert.equal(st('a'.repeat(400)), 'unsupported', 'length bound');
  assert.equal(st('('.repeat(30) + '1' + ')'.repeat(30)), 'unsupported', 'depth bound');
  // arithmetic budget (review blocker): nested powers are refused before any large integer is built
  assert.equal(st('((2^{12})^{12})^{12}'), 'unsupported', 'nested power over budget');
  assert.equal(st('(((((9^{12})^{12})^{12})^{12})^{12})^{12}'), 'unsupported', 'extreme nesting refused cheaply');
  assert.equal(ok('(2^{12})^{12}').value.toString(), (2n ** 144n).toString(), 'within budget still exact');
  assert.equal(st(Array(6).fill('999999999999999999').join('*')), 'unsupported', 'product chain over budget');
  assert.equal(st('1 000'), 'unsupported', 'ASCII-space digit grouping preserved for review');
  // well-formed but undefined
  for (const l of ['1/0', '\\frac{1}{0}', '\\frac{2}{3-3}', '0^{-1}']) assert.equal(st(l), 'undefined', `undefined: ${l}`);
});

test('ARI-ADD-1D exact', () => {
  const g = byId['gen.ari.add-1d'];
  const item = { ...g.generate(seeded(2)), parameters: { a: 7, b: 8 }, latex: '7+8', expected: { value: '15' } };
  assert.equal(grade(g, item, '15').result, 'correct');
  assert.deepEqual(grade(g, item, '16'), { result: 'incorrect', errorTags: ['off_by_one'] });
  assert.ok(grade(g, item, '56').errorTags.includes('multiplied_instead'));
  assert.ok(grade(g, item, '1').errorTags.includes('subtracted_instead'));
  assert.deepEqual(grade(g, item, '7+8'), { result: 'incorrect', errorTags: ['unevaluated_expression'] });
  assert.deepEqual(grade(g, item, '\\frac{30}{2}'), { result: 'incorrect', errorTags: ['not_in_required_form'] });
  assert.equal(grade(g, item, '').result, 'invalid_input');
  assert.equal(grade(g, item, '1+').result, 'invalid_input');
  assert.equal(grade(g, item, '15\\placeholder{}').result, 'invalid_input', 'review item 2: placeholder never stripped into a correct answer');
  assert.equal(grade(g, item, '1\\,5').result, 'pending_review', 'review item 2: no silent digit concatenation');
  assert.equal(grade(g, item, '\\sqrt{225}').result, 'pending_review');
  assert.deepEqual(grade(g, item, '1/0'), { result: 'incorrect', errorTags: ['undefined_value'] });
  const rng = seeded(3);
  for (let i = 0; i < 500; i++) { const it = g.generate(rng); assert.equal(grade(g, it, it.expected.value).result, 'correct'); }
});

test('FRA-ADD-UNLIKE value-equivalent', () => {
  const g = byId['gen.fra.add-unlike'];
  const item = { family: 'x', prompt: '', latex: '', parameters: { a: 1, b: 3, c: 1, d: 4 }, expected: { n: '7', d: '12' } };
  for (const ok of ['\\frac{7}{12}', '\\frac{14}{24}', '7/12', '\\frac{-7}{-12}']) assert.equal(grade(g, item, ok).result, 'correct', ok);
  // review item 1: copying the prompt or any unevaluated calculation is not a result
  for (const l of ['\\frac{1}{3}+\\frac{1}{4}', '\\frac13+\\frac14', '\\frac{4+3}{12}', '\\frac{1\\cdot4+1\\cdot3}{12}'])
    assert.deepEqual(grade(g, item, l), { result: 'incorrect', errorTags: ['unevaluated_expression'] }, l);
  assert.deepEqual(grade(g, item, '\\frac{2}{7}'), { result: 'incorrect', errorTags: ['added_numerators_and_denominators'] });
  assert.ok(grade(g, item, '\\frac{2}{12}').errorTags.includes('multiplied_denominators_not_numerators'));
  assert.ok(grade(g, item, '\\frac{1}{12}').errorTags.includes('multiplied_instead'));
  assert.equal(grade(g, item, '0.58').result, 'incorrect', 'inexact decimal is not equal');
  const half = { ...item, parameters: { a: 1, b: 4, c: 1, d: 4 }, expected: { n: '1', d: '2' } };
  assert.equal(grade(g, half, '0.5').result, 'correct', 'exact decimal accepted');
  assert.equal(grade(g, half, '.5').result, 'correct', 'leading-dot decimal accepted');
  const improper = { ...item, parameters: { a: 3, b: 4, c: 2, d: 3 }, expected: { n: '17', d: '12' } };
  assert.equal(grade(g, improper, '1\\frac{5}{12}').result, 'correct', 'mixed number accepted');
  assert.equal(grade(g, improper, '\\frac{17}{12}').result, 'correct');
  const rng = seeded(4);
  for (let i = 0; i < 500; i++) {
    const it = g.generate(rng); const { a, b, c, d } = it.parameters;
    assert.notEqual(b, d); assert.ok(a < b && c < d && a >= 1 && c >= 1);
    assert.equal(grade(g, it, `\\frac{${a * d + c * b}}{${b * d}}`).result, 'correct');
  }
});

test('FRA-SIMPLIFY form-required', () => {
  const g = byId['gen.fra.simplify'];
  const item = { family: 'x', prompt: '', latex: '\\frac{6}{8}', parameters: { p: 3, q: 4, k: 2 }, expected: { n: '3', d: '4' } };
  assert.equal(grade(g, item, '\\frac{3}{4}').result, 'correct');
  assert.deepEqual(grade(g, item, '\\frac{6}{8}'), { result: 'incorrect', errorTags: ['equivalent_not_fully_simplified'] });
  assert.deepEqual(grade(g, item, '0.75'), { result: 'incorrect', errorTags: ['not_in_required_form'] });
  assert.deepEqual(grade(g, item, '\\frac{3}{8}'), { result: 'incorrect', errorTags: ['divided_one_part_only'] });
  assert.equal(grade(g, item, '\\frac{4}{3}').result, 'incorrect');
  assert.deepEqual(grade(g, item, '\\frac{6}{8}\\cdot1'), { result: 'incorrect', errorTags: ['unevaluated_expression'] });
  assert.equal(grade(g, item, '-\\frac{3}{4}').result, 'incorrect', 'negative is a different value');
  const rng = seeded(5);
  for (let i = 0; i < 500; i++) {
    const it = g.generate(rng); const { p, q, k } = it.parameters;
    assert.ok(k >= 2 && p < q);
    assert.equal(it.latex, `\\frac{${p * k}}{${q * k}}`);
    assert.equal(grade(g, it, `\\frac{${p}}{${q}}`).result, 'correct');
    assert.equal(grade(g, it, it.latex).result, 'incorrect');
  }
});

test('ALG-LIN-1STEP', () => {
  const g = byId['gen.alg.lin-1step'];
  const add = { family: 'x', prompt: '', latex: 'x+4=9', parameters: { kind: 'add', a: 4, x: 5 }, expected: { n: '5', d: '1' } };
  for (const ok of ['5', 'x=5', '\\frac{10}{2}', '5.0']) assert.equal(grade(g, add, ok).result, 'correct', ok);
  assert.deepEqual(grade(g, add, 'x=9-4'), { result: 'incorrect', errorTags: ['unevaluated_expression'] }, 'review item 1');
  assert.deepEqual(grade(g, add, 'y=5'), { result: 'incorrect', errorTags: ['wrong_variable'] }, 'review item 3');
  assert.deepEqual(grade(g, add, 'y=6'), { result: 'incorrect', errorTags: ['wrong_variable', 'wrong_value'] });
  assert.equal(grade(g, add, 'x=').result, 'invalid_input');
  assert.ok(grade(g, add, '13').errorTags.includes('inverse_operation_wrong'));
  assert.ok(grade(g, add, '-5').errorTags.includes('sign_error'));
  const mul = { ...add, latex: '-3x=12', parameters: { kind: 'mul', a: -3, x: -4 }, expected: { n: '-4', d: '1' } };
  assert.equal(grade(g, mul, '-4').result, 'correct');
  assert.ok(grade(g, mul, '4').errorTags.includes('sign_error'));
  assert.ok(grade(g, mul, '-36').errorTags.includes('inverse_operation_wrong'));
  const rng = seeded(6); const kinds = new Set();
  for (let i = 0; i < 600; i++) {
    const it = g.generate(rng); kinds.add(it.parameters.kind);
    assert.equal(grade(g, it, String(it.parameters.x)).result, 'correct');
    assert.ok(!/\+-|--/.test(it.latex), `bad sign rendering: ${it.latex}`);
    // equation actually holds
    const [lhs, rhs] = it.latex.split('='); const x = it.parameters.x;
    const val = eval(lhs.replace(/(-?\d+)x/, `($1*${x})`).replace(/x/, `(${x})`)); // test-only check
    assert.ok(val === Number(rhs), it.latex); // === treats -0 and 0 as equal
  }
  assert.deepEqual([...kinds].sort(), ['add', 'mul', 'sub']);
});

test('familiarization copy tasks', () => {
  assert.ok(familiarization.length >= 10);
  for (const f of familiarization) {
    assert.ok(f.id && f.instruction && f.targetLatex);
    assert.equal(f.check(A(f.targetLatex)), true, f.id);
    assert.equal(f.check(A(f.targetLatex + '1')), false, f.id);
  }
  const get = (id) => familiarization.find((f) => f.id === id);
  // MathLive-style variants must be accepted
  assert.equal(get('fam-04-fraction').check(A('\\frac34')), true);
  assert.equal(get('fam-06-power').check(A('x^{2}')), true);
  assert.equal(get('fam-08-sqrt').check(A('\\sqrt2')), true);
  assert.equal(get('fam-11-inequality').check(A('x\\le3')), true);
  assert.equal(get('fam-13-log').check(A('\\log_{2}8')), true);
  assert.equal(get('fam-14-abs').check(A('\\left\\vert x-3\\right\\vert')), true);
  // ambiguous or incomplete input never matches (regression: two null canonicals once compared equal)
  assert.equal(get('fam-13-log').check(A('\\log_2 81')), false);
  assert.equal(get('fam-01-number').check(A('4 7')), false);
  assert.equal(get('fam-04-fraction').check(A('\\frac{3}{\\placeholder{}}')), false);
});
