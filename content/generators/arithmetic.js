import { Rational } from '../lib/rational.js';
import { readAnswer, nonOkGrade } from '../lib/answer.js';
import { mixRng, int } from '../lib/random.js';

// ARI-ADD-1D — single-digit addition fact (fluency node). Exact integer answer.
export const addSingleDigit = {
  id: 'gen.ari.add-1d',
  version: '1.4.0',
  nodeId: 'ARI-ADD-1D',
  families: ['add-1d'],
  acceptanceRules: { 'add-1d': 'exact' },
  requiredFamilies: [],
  gradingRuleVersion: 'exact-integer-2',
  acceptanceRule: 'exact',
  generate(rng0, _opts = {}) {
    const rng = mixRng(rng0);
    const a = int(rng, 2, 9), b = int(rng, 2, 9);
    return {
      family: 'add-1d',
      parameters: { a, b },
      prompt: 'Calculate.',
      latex: `${a}+${b}`,
      expected: { value: String(a + b), answer: String(a + b) },
      responseKind: 'math', visual: null,
    };
  },
  grade(item, answer) {
    const r = readAnswer(answer);
    const bad = nonOkGrade(r); if (bad) return bad;
    // Exact rule: a plain non-negative integer is required; "7+8" or "30/2" are not answers to a fact item.
    if (r.form !== 'integer' || r.value.n < 0n) {
      return r.value.eq(Rational.of(BigInt(item.expected.value)))
        ? { result: 'incorrect', errorTags: [r.form === 'expression' ? 'unevaluated_expression' : 'not_in_required_form'] }
        : { result: 'incorrect', errorTags: [] };
    }
    const got = Number(r.value.n), want = Number(item.expected.value);
    if (got === want) return { result: 'correct', errorTags: [] };
    const { a, b } = item.parameters;
    const tags = [];
    if (Math.abs(got - want) === 1) tags.push('off_by_one');
    if (got === Math.abs(a - b)) tags.push('subtracted_instead');
    if (got === a * b) tags.push('multiplied_instead');
    return { result: 'incorrect', errorTags: tags };
  },
};
