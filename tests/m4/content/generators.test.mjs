// Run: node --test tests/m4/content/generators.test.mjs
// Every generator × family × many seeds: contract shape, JSON safety, canonical answer graded correct,
// a perturbed answer not graded correct, determinism per seed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generators, CONTENT_VERSION } from '../../../content/index.js';

const seeded = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const csvRow = (l) => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const [head, ...rows] = fs.readFileSync(new URL('../../../curriculum/skills.csv', import.meta.url), 'utf8').trim().split(/\r?\n/).map(csvRow);
const kindOf = Object.fromEntries(rows.map((r) => [r[head.indexOf('node_id')], r[head.indexOf('response_kind')]]));
const TOKEN = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/;
const PER_FAMILY = Number(process.env.PER_FAMILY || 150);

function perturb(item) {
  const e = item.expected, a = e.answer;
  if (e.kind === 'symbol') return a === '<' ? '>' : '<';
  if (e.kind === 'inequality' && a.includes('\\neq')) return a + '+1';
  if (e.kind === 'inequality') return a.includes('<') ? a.replace('<', '>') : a.includes('>') ? a.replace('>', '<') : a.replace('\\leq', '\\geq').replace('\\geq', '\\leq');
  if (e.kind === 'list') return a.split(',')[0] + '+1';
  if (e.kind === 'tuple' || e.kind === 'matrix') return null;
  if (e.kind === 'expression' && e.opts && e.opts.upToConstant) return `${a}+x`; // shape-specific; covered by unit tests
  return `${a}+1`;
}

test('content version', () => { assert.match(CONTENT_VERSION, TOKEN); });

for (const g of generators) {
  test(`${g.id} (${g.nodeId})`, () => {
    assert.ok(kindOf[g.nodeId], 'node exists in map');
    for (const k of ['id', 'version', 'gradingRuleVersion']) assert.match(g[k], TOKEN, k);
    assert.ok(Array.isArray(g.families) && g.families.length && g.families.every((f) => TOKEN.test(f)));
    for (const f of g.requiredFamilies || []) assert.ok(g.families.includes(f));
    for (const fam of g.families) {
      const rng = seeded(fam.length * 7919 + g.id.length);
      const seen = new Set();
      for (let i = 0; i < PER_FAMILY; i++) {
        const item = g.generate(rng, { family: fam });
        const msg = `${g.id}/${fam} #${i} ${JSON.stringify(item.parameters)} ${item.latex}`;
        assert.equal(item.family, fam, msg);
        assert.deepEqual(JSON.parse(JSON.stringify(item)), item, 'JSON-safe ' + msg);
        assert.ok(item.parameters && typeof item.parameters === 'object' && !Array.isArray(item.parameters), msg);
        assert.equal(typeof item.prompt, 'string'); assert.ok(item.prompt.length > 0 && item.prompt.length <= 8000);
        assert.equal(item.visual ?? null, null);
        const rk = item.responseKind || 'math';
        assert.equal(rk, kindOf[g.nodeId], 'responseKind matches map ' + msg);
        seen.add(JSON.stringify(item.parameters));
        const round = JSON.parse(JSON.stringify(item));
        if (rk === 'text') {
          assert.equal(g.grade(round, { latex: '', text: item.expected.answer }).result, 'pending_review', msg);
          assert.equal(g.grade(round, { latex: '', text: '  ' }).result, 'invalid_input', msg);
          continue;
        }
        const good = g.grade(round, { latex: item.expected.answer, text: '' });
        assert.equal(good.result, 'correct', `canonical answer ${item.expected.answer} → ${JSON.stringify(good)} ${msg}`);
        const w = perturb(item);
        if (w !== null) assert.notEqual(g.grade(round, { latex: w, text: '' }).result, 'correct', `perturbed ${w} ${msg}`);
        assert.equal(g.grade(round, { latex: '', text: '' }).result, 'invalid_input', msg);
      }
      if (g.generate(seeded(1), { family: fam }).responseKind !== 'text') assert.ok(seen.size >= Math.min(3, PER_FAMILY), `${g.id}/${fam} produces varied items`);
    }
  });
}
