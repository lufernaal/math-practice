// Run: node --test tests/m4/content/checkers.test.mjs — checker semantics on realistic MathLive LaTeX.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECKERS } from '../../../content/lib/check.js';
import { Q } from '../../../content/lib/make.js';

const A = (latex, text = '') => ({ latex, text });
const res = (kind, value, latex, opts = {}) => CHECKERS[kind](value, A(latex), opts);
const is = (r, result, tag) => { assert.equal(r.result, result, JSON.stringify(r)); if (tag) assert.ok(r.errorTags.includes(tag), JSON.stringify(r)); };

test('exact: radicals, π, decimals, simplification', () => {
  const v = { value: 2 * Math.sqrt(3) };
  is(res('exact', v, '2\\sqrt{3}', { radicalSimplified: true }), 'correct');
  is(res('exact', v, '2\\sqrt3', { radicalSimplified: true }), 'correct');
  is(res('exact', v, '\\sqrt{12}', { radicalSimplified: true }), 'incorrect', 'radical_not_simplified');
  is(res('exact', v, '3.464101615137754', {}), 'incorrect', 'decimal_not_exact');
  is(res('exact', v, '3\\sqrt{2}', {}), 'incorrect');
  is(res('exact', { value: 10 * Math.PI }, '10\\pi'), 'correct');
  is(res('exact', { value: 10 * Math.PI }, '\\pi\\cdot10'), 'correct');
  is(res('exact', { value: Math.PI / 6 }, '\\frac{\\pi}{6}'), 'correct');
  is(res('exact', { value: Math.sqrt(3) / 2 }, '\\frac{\\sqrt{3}}{2}'), 'correct');
  is(res('exact', { value: 2 }, '\\sqrt{'), 'invalid_input');
  is(res('exact', { value: 45000 }, '4.5\\times10^{4}', { allowDecimal: true, sciForm: true }), 'correct');
  is(res('exact', { value: 45000 }, '45\\times10^{3}', { allowDecimal: true, sciForm: true }), 'incorrect', 'not_scientific_notation');
});

test('expression: equivalence, forms, left side, constants, variables', () => {
  const e = { latex: '(x+2)(x-3)' };
  is(res('expression', e, '(x-3)(x+2)', { form: 'factored', vars: ['x'] }), 'correct');
  is(res('expression', e, 'x^2-x-6', { form: 'factored', vars: ['x'] }), 'incorrect', 'not_factored');
  is(res('expression', { latex: 'x^2-x-6' }, '(x+2)(x-3)', { form: 'expanded', vars: ['x'] }), 'incorrect', 'not_expanded');
  is(res('expression', { latex: 'x^2-x-6' }, 'x^2-x-6', { form: 'expanded', vars: ['x'] }), 'correct');
  is(res('expression', { latex: 'x^{7}' }, 'x^{7}', { form: 'power' }), 'correct');
  is(res('expression', { latex: 'x^{7}' }, 'x^3x^4', { form: 'power' }), 'incorrect', 'not_single_power');
  is(res('expression', { latex: '\\frac{v-u}{a}' }, 't=\\frac{v-u}{a}', { lhs: 't', vars: ['v', 'u', 'a'] }), 'correct');
  is(res('expression', { latex: '\\frac{v-u}{a}' }, 'a=\\frac{v-u}{t}', { lhs: 't', vars: ['v', 'u', 'a'] }), 'incorrect', 'wrong_left_side');
  is(res('expression', { latex: '2x+3' }, 'f^{-1}(x)=2x+3', { lhsAny: true, vars: ['x'] }), 'correct');
  is(res('expression', { latex: '2x+3' }, 'y=2x+3', { lhsAny: true, vars: ['x'] }), 'correct');
  is(res('expression', { latex: '2x+3' }, '2y+3', { vars: ['x'] }), 'incorrect', 'wrong_variable');
  is(res('expression', { latex: 'x^3' }, 'x^3+C', { upToConstant: true, vars: ['x'] }), 'correct');
  is(res('expression', { latex: 'x^3' }, 'x^3+7', { upToConstant: true, vars: ['x'] }), 'correct');
  is(res('expression', { latex: 'x^3' }, 'x^3+x', { upToConstant: true, vars: ['x'] }), 'incorrect');
  is(res('expression', { latex: '-5x^{-2}+4x^{-\\frac{1}{2}}' }, '-\\frac{5}{x^2}+\\frac{4}{\\sqrt{x}}', { vars: ['x'] }), 'correct', undefined);
  is(res('expression', { latex: '3e^{2x}' }, 'y=3e^{2x}', { lhs: 'y', vars: ['x'] }), 'correct');
  is(res('expression', { latex: '-3\\left|x\\right|-1' }, '-3|x|-1', { lhsAny: true, vars: ['x'] }), 'correct');
});

test('list: order, ±, missing, decimals, no solution', () => {
  const v = { values: [2, -3] };
  is(res('list', v, 'x=2,x=-3'), 'correct');
  is(res('list', v, '-3, 2'), 'correct');
  is(res('list', v, '2'), 'incorrect', 'missing_solution');
  is(res('list', v, '2,-3,5'), 'incorrect');
  const r = { values: [1 + Math.sqrt(2), 1 - Math.sqrt(2)] };
  is(res('list', r, '1\\pm\\sqrt{2}'), 'correct');
  is(res('list', r, 'x=1\\pm\\sqrt2'), 'correct');
  is(res('list', r, '2.414,-0.414'), 'incorrect', 'decimal_not_exact');
  is(res('list', { values: [Math.PI / 6, 5 * Math.PI / 6] }, '\\frac{\\pi}{6},\\frac{5\\pi}{6}'), 'correct');
});

test('inequality: direction, inclusive, reversed, ≠', () => {
  const v = { variable: 'x', op: '≥', value: -2 };
  is(res('inequality', v, 'x\\geq-2'), 'correct');
  is(res('inequality', v, 'x\\ge-2'), 'correct');
  is(res('inequality', v, '-2\\leq x'), 'correct');
  is(res('inequality', v, 'x\\leq-2'), 'incorrect', 'inequality_direction');
  is(res('inequality', v, 'x>-2'), 'incorrect', 'strict_vs_inclusive');
  is(res('inequality', v, 'x=-2'), 'incorrect', 'equation_instead_of_inequality');
  is(res('inequality', { variable: 'x', op: '≠', value: 3 }, 'x\\neq3'), 'correct');
  is(res('inequality', { variable: 'x', op: '≠', value: 3 }, 'x\\ne3'), 'correct');
});

test('tuple and matrix', () => {
  const v = { values: [2, -3], names: ['x', 'y'] };
  is(res('tuple', v, '(2,-3)'), 'correct');
  is(res('tuple', v, '\\left(2,-3\\right)'), 'correct');
  is(res('tuple', v, 'x=2,y=-3'), 'correct');
  is(res('tuple', v, 'y=-3,x=2'), 'correct');
  is(res('tuple', v, '(-3,2)'), 'incorrect');
  is(res('tuple', { values: [5, 1] }, '\\begin{pmatrix}5\\\\1\\end{pmatrix}'), 'correct');
  is(res('matrix', { rows: [[0.5, -1], [0, 2]] }, '\\begin{pmatrix}\\frac{1}{2}&-1\\\\0&2\\end{pmatrix}'), 'correct');
  is(res('matrix', { rows: [[1, 2], [3, 4]] }, '\\begin{pmatrix}1&2\\\\4&3\\end{pmatrix}'), 'incorrect');
  is(res('matrix', { rows: [[1, 2], [3, 4]] }, '\\begin{pmatrix}1&2\\end{pmatrix}'), 'incorrect', 'wrong_shape');
  // real MathLive output has spaces around & and after the row separator
  is(res('matrix', { rows: [[1, 2], [3, 4]] }, '\\begin{pmatrix}1 & 2\\\\ 3 & 4\\end{pmatrix}'), 'correct');
});

test('symbol, decimal form, lowest, integer, text', () => {
  is(res('symbol', { symbol: '<' }, '<'), 'correct');
  is(res('symbol', { symbol: '<' }, '\\lt'), 'correct');
  is(res('symbol', { symbol: '<' }, '>'), 'incorrect', 'inequality_direction');
  is(res('decimal', Q(3, 4), '0.75'), 'correct');
  is(res('decimal', Q(3, 4), '\\frac{3}{4}'), 'incorrect', 'not_in_required_form');
  is(res('lowest', Q(3, 4), '\\frac{6}{8}'), 'incorrect', 'equivalent_not_fully_simplified');
  is(res('integer', Q(15), '7+8'), 'incorrect', 'unevaluated_expression');
  is(res('integer', Q(30), '30^{\\circ}'.replace('^{\\circ}', '')), 'correct');
  assert.equal(CHECKERS.text({}, A('', 'some explanation')).result, 'pending_review');
  assert.equal(CHECKERS.text({}, A('', '   ')).result, 'invalid_input');
});

test('degrees and percent markup accepted where meaningful', async () => {
  const { make } = await import('../../../content/lib/make.js');
  const g = make({ id: 'gen.test.pct', nodeId: 'X', families: { f: () => ({ prompt: 'p', kind: 'rational', value: Q(25), opts: { percent: true }, answer: '25', parameters: {} }) } });
  const item = g.generate(() => 0.5, { family: 'f' });
  assert.equal(g.grade(item, A('25\\%')).result, 'correct');
  assert.equal(res('exact', { value: 7 }, '7^{\\circ}').result, 'correct');
});
