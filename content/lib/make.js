// Generator factory. A node's families each build one item; the factory adds the contract fields
// (family, parameters, prompt, latex, expected, responseKind, visual) and grading by checker kind.
import { CHECKERS } from './check.js';
import { Rational } from './rational.js';

export const Q = (n, d = 1) => Rational.of(BigInt(n), BigInt(d)).toJSON();
export const fracTex = (n, d) => { const r = Rational.of(BigInt(n), BigInt(d)); return r.d === 1n ? `${r.n}` : `${r.n < 0n ? '-' : ''}\\frac{${r.n < 0n ? -r.n : r.n}}{${r.d}}`; };

// spec: { id, nodeId, version?, families: { name: (rng) => ({ prompt, latex?, kind, value, opts?, answer, parameters, responseKind? }) }, requiredFamilies? }
// `answer` is a canonical correct answer (LaTeX, or text for text items) kept in `expected` for testing and review.
export function make(spec) {
  const families = Object.keys(spec.families);
  const kinds = new Set();
  const gen = {
    id: spec.id, version: spec.version || '1.0.0', nodeId: spec.nodeId,
    families, requiredFamilies: spec.requiredFamilies || [],
    gradingRuleVersion: `${spec.id.replace(/^gen\./, '')}-rule-1`,
    acceptanceRule: 'per-item',
    generate(rng, opts = {}) {
      const family = opts.family && families.includes(opts.family) ? opts.family : families[Math.floor(rng() * families.length)];
      const it = spec.families[family](rng);
      kinds.add(it.kind);
      // JSON round trip: the item is exactly what will be persisted (also turns -0 into 0).
      return JSON.parse(JSON.stringify({
        family, parameters: it.parameters, prompt: it.prompt, latex: it.latex || '',
        expected: { kind: it.kind, value: it.value, opts: it.opts || {}, answer: it.answer },
        responseKind: it.kind === 'text' ? 'text' : 'math', visual: null,
      }));
    },
    grade(item, answer) {
      const e = item && item.expected;
      const check = e && CHECKERS[e.kind];
      if (!check) return { result: 'pending_review', errorTags: ['no_checker'] };
      let a = answer || { latex: '', text: '' };
      if (e.opts && e.opts.percent && typeof a.latex === 'string') a = { ...a, latex: a.latex.replace(/\\%$|%$/, '') };
      return check(e.value, a, e.opts || {});
    },
  };
  return gen;
}
