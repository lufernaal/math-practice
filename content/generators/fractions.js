import { Rational, gcd } from '../lib/rational.js';
import { readAnswer, nonOkGrade, FINAL_FORMS } from '../lib/answer.js';
import { mixRng, int } from '../lib/random.js';

const R = (n, d = 1) => Rational.of(BigInt(n), BigInt(d));
const fromExpected = (e) => Rational.fromJSON(e);

// FRA-ADD-UNLIKE — add two proper fractions with different denominators.
// Value-equivalent over FINAL forms: any exactly equal integer, single fraction (simplified or not), mixed number
// or exact decimal. An unevaluated calculation (e.g. the prompt copied back) is not a result.
export const addUnlikeFractions = {
  id: 'gen.fra.add-unlike',
  version: '1.3.0',
  nodeId: 'FRA-ADD-UNLIKE',
  families: ['add-unlike-proper'],
  acceptanceRules: { 'add-unlike-proper': 'value-equivalent' },
  requiredFamilies: [],
  gradingRuleVersion: 'value-equivalent-final-2',
  acceptanceRule: 'value-equivalent',
  generate(rng0, _opts = {}) {
    const rng = mixRng(rng0);
    let b, d;
    do { b = int(rng, 2, 9); d = int(rng, 2, 9); } while (b === d);
    const a = int(rng, 1, b - 1), c = int(rng, 1, d - 1);
    const sum = R(a, b).add(R(c, d));
    return {
      family: 'add-unlike-proper',
      parameters: { a, b, c, d },
      prompt: 'Calculate. Give the result as one number or one fraction.',
      latex: `\\frac{${a}}{${b}}+\\frac{${c}}{${d}}`,
      expected: { ...sum.toJSON(), answer: sum.d === 1n ? `${sum.n}` : `\\frac{${sum.n}}{${sum.d}}` },
      responseKind: 'math', visual: null,
    };
  },
  grade(item, answer) {
    const r = readAnswer(answer);
    const bad = nonOkGrade(r); if (bad) return bad;
    const want = fromExpected(item.expected);
    if (!FINAL_FORMS.has(r.form)) {
      return { result: 'incorrect', errorTags: r.value.eq(want) ? ['unevaluated_expression'] : [] };
    }
    if (r.value.eq(want)) return { result: 'correct', errorTags: [] };
    const { a, b, c, d } = item.parameters;
    const tags = [];
    if (r.value.eq(R(a + c, b + d))) tags.push('added_numerators_and_denominators');
    if (r.value.eq(R(a + c, b)) || r.value.eq(R(a + c, d))) tags.push('kept_one_denominator');
    if (r.value.eq(R(a + c, b * d))) tags.push('multiplied_denominators_not_numerators');
    if (r.value.eq(R(a * c, b * d))) tags.push('multiplied_instead');
    return { result: 'incorrect', errorTags: tags };
  },
};

// FRA-SIMPLIFY — write a fraction in lowest terms.
// Form-required: the value must match AND the answer must be a single fraction in lowest terms
// (or an integer when the denominator reduces to 1). An equivalent but unreduced answer is incorrect
// for this objective and tagged so.
export const simplifyFraction = {
  id: 'gen.fra.simplify',
  version: '1.3.0',
  nodeId: 'FRA-SIMPLIFY',
  families: ['simplify-proper'],
  acceptanceRules: { 'simplify-proper': 'form-required' },
  requiredFamilies: [],
  gradingRuleVersion: 'form-lowest-terms-2',
  acceptanceRule: 'form-required',
  generate(rng0, _opts = {}) {
    const rng = mixRng(rng0);
    let p, q;
    do { q = int(rng, 2, 12); p = int(rng, 1, q - 1); } while (gcd(BigInt(p), BigInt(q)) !== 1n);
    const k = int(rng, 2, 9);
    return {
      family: 'simplify-proper',
      parameters: { p, q, k },
      prompt: 'Write in simplest form.',
      latex: `\\frac{${p * k}}{${q * k}}`,
      expected: { ...R(p, q).toJSON(), answer: `\\frac{${p}}{${q}}` },
      responseKind: 'math', visual: null,
    };
  },
  grade(item, answer) {
    const r = readAnswer(answer);
    const bad = nonOkGrade(r); if (bad) return bad;
    const want = fromExpected(item.expected);
    if (!r.value.eq(want)) {
      const { p, q, k } = item.parameters;
      const tags = [];
      const N = r.rawN, D = r.rawD, P = BigInt(p), Q = BigInt(q), K = BigInt(k);
      if (r.form === 'fraction' && ((N === P && D === Q * K) || (N === P * K && D === Q))) tags.push('divided_one_part_only');
      return { result: 'incorrect', errorTags: tags };
    }
    const lowest = r.form === 'fraction' ? gcd(r.rawN, r.rawD) === 1n : r.form === 'integer' && want.isInteger();
    if (lowest) return { result: 'correct', errorTags: [] };
    if (r.form === 'fraction') return { result: 'incorrect', errorTags: ['equivalent_not_fully_simplified'] };
    if (r.form === 'expression') return { result: 'incorrect', errorTags: ['unevaluated_expression'] };
    return { result: 'incorrect', errorTags: ['not_in_required_form'] }; // e.g. decimal 0.75 for 3/4
  },
};
