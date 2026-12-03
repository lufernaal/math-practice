// Run: node --test tests/m4/content/checkers.test.mjs — checker semantics on realistic MathLive LaTeX.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECKERS } from '../../../content/lib/check.js';
import { Q } from '../../../content/lib/make.js';

const A = (latex, text = '') => ({ latex, text });
const res = (kind, value, latex, opts = {}) => CHECKERS[kind](value, A(latex), opts);
const ex = (canonical, latex, opts = {}) => CHECKERS.exact({ value: NaN }, A(latex), { ...opts, canonical });
const li = (canonical, latex, opts = {}) => CHECKERS.list({ values: [] }, A(latex), { ...opts, canonical });
const is = (r, result, tag) => { assert.equal(r.result, result, JSON.stringify(r)); if (tag) assert.ok(r.errorTags.includes(tag), JSON.stringify(r)); };

test('exact: radicals, π, decimals, simplification (exact arithmetic)', () => {
  is(ex('2\\sqrt{3}', '2\\sqrt{3}', { radicalSimplified: true }), 'correct');
  is(ex('2\\sqrt{3}', '2\\sqrt3', { radicalSimplified: true }), 'correct');
  is(ex('2\\sqrt{3}', '\\sqrt{12}', { radicalSimplified: true }), 'incorrect', 'radical_not_simplified');
  is(ex('6', '\\sqrt{2}\\sqrt{2}\\sqrt{3}\\sqrt{3}', { radicalSimplified: true }), 'incorrect', 'radical_not_simplified');
  is(ex('2\\sqrt{3}', '3.464101615137754'), 'incorrect', 'decimal_not_exact');
  is(ex('2\\sqrt{3}', '3\\sqrt{2}'), 'incorrect');
  is(ex('10\\pi', '10\\pi'), 'correct');
  is(ex('10\\pi', '\\pi\\cdot10'), 'correct');
  is(ex('10\\pi', '2\\cdot5\\pi'), 'incorrect', 'not_simplified');
  is(ex('\\frac{\\pi}{6}', '\\frac{\\pi}{6}'), 'correct');
  is(ex('\\frac{\\sqrt{3}}{2}', '\\frac{\\sqrt{3}}{2}'), 'correct');
  is(ex('\\frac{\\sqrt{3}}{3}', '\\frac{1}{\\sqrt{3}}'), 'incorrect', 'not_simplified');
  is(CHECKERS.exact({ value: 0.5 }, A('\\sin\\frac{\\pi}{6}'), { canonical: '\\frac{1}{2}' }), 'pending_review', undefined);
  is(ex('2', '\\sqrt{'), 'invalid_input');
  is(CHECKERS.exact({ value: 45000 }, A('4.5\\times10^{4}'), { allowDecimal: true, sciForm: true, canonical: '4.5\\times10^{4}' }), 'correct');
  is(CHECKERS.exact({ value: 45000 }, A('45\\times10^{3}'), { allowDecimal: true, sciForm: true, canonical: '4.5\\times10^{4}' }), 'incorrect', 'not_scientific_notation');
  is(ex('7', '7^{\\circ}'), 'pending_review');
  is(ex('7', '7^{\\circ}', { degrees: true }), 'correct');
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
  is(res('expression', { latex: 'x^3' }, 'x^3+Cx', { upToConstant: true, vars: ['x'] }), 'incorrect');
  is(res('expression', { latex: 'x+1' }, '\\frac{(x+1)(x-1)}{x-1}', { form: 'simplified', vars: ['x'] }), 'incorrect', 'not_simplified');
  is(res('expression', { latex: 'x+1' }, 'x+1+0.000000001', { vars: ['x'] }), 'incorrect');
  is(res('expression', { latex: '2x+7' }, '3x+7-x', { form: 'simplified', vars: ['x'] }), 'incorrect', 'not_simplified');
  is(res('expression', { latex: '6(x+2)' }, '2(3x+6)', { form: 'factored', vars: ['x'] }), 'incorrect', 'not_factored');
  is(res('expression', { latex: '6(x+2)' }, '6(x+2)', { form: 'factored', vars: ['x'] }), 'correct');
  is(res('expression', { latex: '3x(x+2)' }, '3x(x+2)', { form: 'factored', vars: ['x'] }), 'correct');
  is(res('expression', { latex: '3e^{2x}' }, '3e^{2x}+0.001', { vars: ['x'] }), 'incorrect');
  is(res('expression', { latex: '3e^{2x}' }, 'e^{2x}\\cdot3', { vars: ['x'] }), 'pending_review');
  is(res('expression', { latex: '-5x^{-2}+4x^{-\\frac{1}{2}}' }, '-\\frac{5}{x^2}+\\frac{4}{\\sqrt{x}}', { vars: ['x'], domain: { positive: ['x'] } }), 'correct', undefined);
  is(res('expression', { latex: '-5x^{-2}+4x^{-\\frac{1}{2}}' }, '-\\frac{5}{x^2}+\\frac{4}{\\sqrt{x}}', { vars: ['x'] }), 'pending_review'); // no x > 0 stated
  is(res('expression', { latex: '3e^{2x}' }, 'y=3e^{2x}', { lhs: 'y', vars: ['x'] }), 'correct');
  is(res('expression', { latex: '-3\\left|x\\right|-1' }, '-3|x|-1', { lhsAny: true, vars: ['x'] }), 'correct');
});

test('list: order, ±, missing, decimals, labels, trailing comma', () => {
  is(li('x=2,x=-3', 'x=2,x=-3'), 'correct');
  is(li('x=2,x=-3', '-3, 2'), 'correct');
  is(li('x=2,x=-3', '2'), 'incorrect', 'missing_solution');
  is(li('x=2,x=-3', '2,-3,5'), 'incorrect');
  is(li('x=2,x=-3', 'y=2,z=-3'), 'incorrect', 'wrong_variable');
  is(li('x=2,x=-3', '2,-3,'), 'invalid_input');
  is(li('1+\\sqrt{2},1-\\sqrt{2}', '1\\pm\\sqrt{2}'), 'correct');
  is(li('1+\\sqrt{2},1-\\sqrt{2}', 'x=1\\pm\\sqrt2'), 'correct');
  is(li('1+\\sqrt{2},1-\\sqrt{2}', '2.414,-0.414'), 'incorrect', 'decimal_not_exact');
  is(li('\\frac{\\pi}{6},\\frac{5\\pi}{6}', '\\frac{\\pi}{6},\\frac{5\\pi}{6}'), 'correct');
  is(li('\\frac{-1+\\sqrt{5}}{2},\\frac{-1-\\sqrt{5}}{2}', '\\frac{-1\\pm\\sqrt{5}}{2}'), 'correct');
  is(li('2,5', '\\{2,5\\}'), 'correct');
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
  is(res('integer', Q(30), '30'), 'correct');
  is(res('rational', Q(5), 'y=5'), 'incorrect', 'wrong_variable');
  is(res('rational', Q(5), 'x=5'), 'correct');
  assert.equal(CHECKERS.text({}, A('', 'some explanation')).result, 'pending_review');
  assert.equal(CHECKERS.text({}, A('', '   ')).result, 'invalid_input');
});

test('percent markup accepted where meaningful', async () => {
  const { make } = await import('../../../content/lib/make.js');
  const g = make({ id: 'gen.test.pct', nodeId: 'X', families: { f: () => ({ prompt: 'p', kind: 'rational', value: Q(25), opts: { percent: true }, answer: '25', parameters: {} }) } });
  const item = g.generate(() => 0.5, { family: 'f' });
  assert.equal(g.grade(item, A('25\\%')).result, 'correct');
});

test('regressions from review 3d8e667: domains, zero, infinite endpoints, notation, roots', () => {
  const E = (want, got, opts) => res('expression', { latex: want }, got, { vars: ['x'], canonical: want, ...opts });
  // removable holes: identity only on the common domain
  is(E('x+1', '(x+1)\\frac{x-1}{x-1}'), 'pending_review', 'domain_not_verified');
  is(E('x+1', '\\frac{(x+1)(x-1)}{x-1}'), 'pending_review', 'domain_not_verified');
  is(E('x+1', '\\frac{(x+1)(x-1)}{x-1}', { domain: { excluded: { x: [1] } } }), 'correct');
  is(E('x+1', '\\frac{(x+1)(x-1)}{x-1}', { domain: { excluded: { x: [2] } } }), 'pending_review', 'domain_not_verified');
  is(E('x+1', '\\frac{(x+1)(x-1)}{x-1}', { form: 'simplified', domain: { excluded: { x: [1] } } }), 'incorrect', 'not_simplified');
  is(E('x+1', '\\frac{(x+1)(x-1)(x-2)}{(x-1)(x-2)}', { domain: { excluded: { x: [1] } } }), 'pending_review');
  is(E('x+1', 'x+2'), 'incorrect');                     // unequal rational functions differ almost everywhere
  is(E('x+1', '(x+1)\\frac{x}{x}'), 'pending_review');
  is(E('x^{3}', 'x^{3}+\\frac{x}{x}', { upToConstant: true }), 'pending_review'); // constant only away from 0
  is(E('-\\frac{3}{x}', '-\\frac{3}{x}+C', { upToConstant: true, canonical: '-\\frac{3}{x}+C' }), 'correct'); // canonical structure
  is(E('-\\frac{3}{x}', '-\\frac{3}{x}', { upToConstant: true, canonical: '-\\frac{3}{x}+C' }), 'correct');
  is(E('-\\frac{3}{x}', '-3x^{-1}+C', { upToConstant: true }), 'pending_review');
  is(E('-\\frac{3}{x}', '-3x^{-1}+C', { upToConstant: true, domain: { excluded: { x: [0] } } }), 'correct');
  // half powers need a stated x > 0
  is(E('2\\sqrt{x}', '2x^{\\frac{1}{2}}'), 'pending_review');
  is(E('2\\sqrt{x}', '2x^{\\frac{1}{2}}', { domain: { positive: ['x'] } }), 'correct');
  // grouping is part of the structure: braces are not stripped
  is(E('x^{12}', 'x^12'), 'incorrect');
  // zero
  is(ex('0', '0'), 'correct'); is(ex('0', '-0'), 'incorrect', 'not_simplified'); is(ex('0', '\\sqrt{2}-\\sqrt{2}'), 'incorrect', 'not_simplified');
  is(ex('0', '1'), 'incorrect');
  // infinite endpoints are open
  const I = (got, op = '≥') => CHECKERS.inequality({ variable: 'x', op, value: 2 }, A(got), {});
  is(I('[2,\\infty]'), 'incorrect', 'closed_infinite_endpoint'); is(I('[2,\\infty)'), 'correct');
  is(I('[-\\infty,2]', '≤'), 'incorrect', 'closed_infinite_endpoint'); is(I('(-\\infty,2]', '≤'), 'correct');
  is(I('(-\\infty,2)\\cup(\\frac{4}{2},\\infty)', '≠'), 'correct'); is(I('(-\\infty,2)\\cup(3,\\infty)', '≠'), 'incorrect');
  // notation-only answers compare tokens, not brace-stripped text
  const L = (got, forms) => CHECKERS.literal({ forms }, A(got), {});
  is(L('x^{12}', ['x^{12}']), 'correct'); is(L('x^12', ['x^{12}']), 'incorrect'); is(L('x^{2}', ['x^2']), 'correct');
  is(L('\\left(3\\right)\\cdot4', ['3\\cdot4']), 'pending_review', 'alternative_notation'); is(L('', ['3']), 'invalid_input');
  // n-th roots and fractional powers: bounded, exact, real only
  const t0 = Date.now();
  is(ex('2', '\\sqrt[1000000]{2}'), 'incorrect'); is(ex('2', '\\sqrt[65]{2}'), 'incorrect');
  is(ex('-3', '\\sqrt[3]{-27}'), 'incorrect', 'not_simplified'); is(ex('2', '\\sqrt[4]{-16}'), 'incorrect', 'undefined_value');
  is(ex('2', '8^{\\frac{1}{3}}'), 'incorrect', 'not_simplified');
  is(CHECKERS.exact({ value: Math.sqrt(3) / 3 }, A('\\left(\\frac{1}{3}\\right)^{\\frac{1}{2}}'), { canonical: '\\frac{\\sqrt{3}}{3}' }), 'pending_review', 'not_exactly_decidable');
  is(CHECKERS.exact({ value: Math.sqrt(3) / 3 }, A('\\left(\\frac{1}{3}\\right)^{\\frac{1}{3}}'), { canonical: '\\frac{\\sqrt{3}}{3}' }), 'incorrect');
  is(ex('123456789', '\\sqrt[3]{1881676371789154860897069}'), 'incorrect', 'not_simplified');
  assert.ok(Date.now() - t0 < 2000, 'root handling must stay bounded');
});
