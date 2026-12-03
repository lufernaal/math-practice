// Generator factory. A node's families each build one item; the factory adds the contract fields
// (family, parameters, prompt, latex, expected, responseKind, visual) and grading by checker kind.
import { CHECKERS } from './check.js';
import { Rational } from './rational.js';
import { mixRng } from './random.js';

export const Q = (n, d = 1) => Rational.of(BigInt(n), BigInt(d)).toJSON();
export const fracTex = (n, d) => { const r = Rational.of(BigInt(n), BigInt(d)); return r.d === 1n ? `${r.n}` : `${r.n < 0n ? '-' : ''}\\frac{${r.n < 0n ? -r.n : r.n}}{${r.d}}`; };

// spec: { id, nodeId, version?, families: { name: (rng) => ({ prompt, latex?, kind, value, opts?, answer, parameters, responseKind? }) }, requiredFamilies? }
// `answer` is a canonical correct answer (LaTeX, or text for text items) kept in `expected` for testing and review.
export function make(spec) {
  const families = Object.keys(spec.families);
  const kinds = new Set();
  const gen = {
    id: spec.id, version: spec.version || '1.1.0', nodeId: spec.nodeId,
    families, requiredFamilies: spec.requiredFamilies || [],
    gradingRuleVersion: `${spec.id.replace(/^gen\./, '')}-rule-2`,
    generate(rng, opts = {}) {
      const r = mixRng(rng);
      const family = opts.family && families.includes(opts.family) ? opts.family : families[Math.floor(r() * families.length)];
      const it = spec.families[family](r);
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
      if (e.opts && e.opts.degrees && typeof a.latex === 'string') a = { ...a, latex: a.latex.replace(/\^\{?\\circ\}?$|\\degree$|°$/, '') };
      return check(e.value, a, { ...(e.opts || {}), canonical: e.answer });
    },
  };
  // Per-family acceptance rule (CONSTITUTION §9), derived from one deterministic sample of each family.
  gen.acceptanceRules = Object.fromEntries(families.map((f) => [f, ruleOf(gen.generate(() => 0.5, { family: f }).expected)]));
  const rules = new Set(Object.values(gen.acceptanceRules));
  gen.acceptanceRule = rules.size === 1 ? [...rules][0] : 'per-family';
  return gen;
}
function ruleOf(e) {
  const o = e.opts || {};
  if (e.kind === 'text') return 'human-reviewed';
  if (['integer', 'lowest', 'decimal', 'symbol', 'literal'].includes(e.kind)) return 'form-required';
  if (e.kind === 'exact') return 'form-required'; // exact value in simplest exact form
  if (e.kind === 'expression' && o.form) return 'form-required';
  return 'value-equivalent';
}
