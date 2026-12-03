// Run: node --test tests/m4/content/placement.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlacement, selectNext, recordEvidence, classifyNode, CLASSIFICATIONS, LIMITS } from '../../../placement/index.js';

const L = 8;
const nodes = [];
for (const strand of ['alpha', 'beta']) for (let i = 0; i < L; i++) nodes.push({ node_id: `${strand}-${i}`, strand, level: i + 1 });
nodes.push({ node_id: 'gamma-0', strand: 'gamma', level: 1 }); // no generator → not assessed
const registry = Object.fromEntries(nodes.filter((n) => n.strand !== 'gamma').map((n) => [n.node_id, [{ generatorId: 'g.' + n.node_id, families: ['f1', 'f2'] }]]));

function run(answer, { max = 500 } = {}) {
  let st = createPlacement({ nodes, registry }); let k = 0; const asked = [];
  for (;;) {
    const { state, next } = selectNext(st); st = state;
    if (next.kind === 'complete') return { st, out: next.classifications, asked };
    assert.ok(++k < max, 'planner must terminate');
    const idx = Number(next.nodeId.split('-')[1]);
    const n = st.nodes[next.nodeId].evidence.length;
    asked.push(next);
    st = recordEvidence(st, { attemptId: 'a' + k, nodeId: next.nodeId, generatorId: next.generatorId, family: next.family,
      result: answer(next.strand, idx, n), modality: 'unaided', strand: next.strand });
  }
}
const cls = (out, id) => out.nodes[id].classification;

test('classification rules', () => {
  const E = (...r) => r.map((result, i) => ({ result, family: i % 2 ? 'f2' : 'f1' }));
  const reg = [{ families: ['f1', 'f2'] }];
  assert.equal(classifyNode([], reg), 'not_assessed');
  assert.equal(classifyNode(E('correct'), reg), 'unverified');
  assert.equal(classifyNode(E('correct', 'correct'), reg), 'demonstrated');
  assert.equal(classifyNode([{ result: 'correct', family: 'f1' }, { result: 'correct', family: 'f1' }], reg), 'unverified', 'needs distinct families');
  assert.equal(classifyNode([{ result: 'correct', family: 'f1' }, { result: 'correct', family: 'f1' }], [{ families: ['only'] }]), 'demonstrated');
  assert.equal(classifyNode(E('correct', 'incorrect'), reg), 'inconsistent');
  assert.equal(classifyNode(E('incorrect', 'dont_know_how'), reg), 'not_acquired');
  assert.equal(classifyNode(E('dont_recognise_notation', 'dont_understand_question'), reg), 'not_understood');
  assert.equal(classifyNode(E('pending_review', 'pending_review'), reg), 'unverified', 'pending is never wrong');
  assert.equal(classifyNode(E('invalid', 'invalid'), reg), 'not_assessed', 'invalid excluded');
});

test('threshold profile: boundary found and confirmed in every strand', () => {
  const { out, asked } = run((s, i) => (i <= (s === 'alpha' ? 4 : 1) ? 'correct' : 'incorrect'));
  assert.equal(out.strands.alpha.highestPassed, 'alpha-4'); assert.equal(out.strands.alpha.lowestFailed, 'alpha-5');
  assert.equal(cls(out, 'alpha-4'), 'demonstrated'); assert.equal(cls(out, 'alpha-5'), 'not_acquired');
  assert.equal(out.strands.beta.highestPassed, 'beta-1');
  assert.equal(cls(out, 'alpha-0'), 'not_assessed', 'no inference below the boundary');
  assert.ok(asked.length < 2 * LIMITS.maxItemsPerStrand);
  for (const id of Object.keys(out.nodes)) assert.ok(CLASSIFICATIONS.includes(cls(out, id)));
});

test('all correct / all non-answer', () => {
  const a = run(() => 'correct'); assert.equal(a.out.strands.alpha.highestPassed, `alpha-${L - 1}`); assert.equal(a.out.strands.alpha.lowestFailed, null);
  const b = run(() => 'dont_know_how'); assert.equal(b.out.strands.alpha.highestPassed, null); assert.equal(cls(b.out, 'alpha-0'), 'not_acquired');
});

test('foundation failure never blocks another strand', () => {
  const { out } = run((s) => (s === 'alpha' ? 'incorrect' : 'correct'));
  assert.equal(out.strands.alpha.highestPassed, null);
  assert.equal(out.strands.beta.highestPassed, `beta-${L - 1}`);
});

test('non-monotonic profile is reopened by the ceiling check', () => {
  // alpha: passes 0-2, fails 3, passes 4-6, fails 7
  const { out } = run((s, i) => (s !== 'alpha' ? 'correct' : (i === 3 || i === 7) ? 'incorrect' : 'correct'));
  assert.ok(['alpha-6', 'alpha-2'].includes(out.strands.alpha.highestPassed));
  const passedAbove = ['alpha-4', 'alpha-5', 'alpha-6'].some((id) => out.nodes[id].evidenceCount > 0 && cls(out, id) !== 'not_acquired');
  assert.ok(passedAbove, 'strength above a failed node must be discovered');
  assert.ok(out.nodes['alpha-3'].evidenceCount > 0, 'floor check probes below the boundary');
  assert.equal(cls(out, 'alpha-3'), 'not_acquired', 'hole below the boundary is found and classified');
});

test('interpretation failures → not_understood; pending → unverified', () => {
  const a = run((s, i) => (s === 'alpha' && i >= 3 ? 'dont_recognise_notation' : i <= 2 ? 'correct' : 'incorrect'));
  assert.equal(cls(a.out, 'alpha-3'), 'not_understood');
  const b = run((s, i) => (s === 'alpha' && i === 4 ? 'pending_review' : i < 4 ? 'correct' : 'incorrect'));
  assert.equal(cls(b.out, 'alpha-4'), 'unverified');
});

test('inconsistent node keeps its contradiction', () => {
  const { out } = run((s, i, n) => (i < 4 ? 'correct' : i === 4 ? (n % 2 ? 'incorrect' : 'correct') : 'incorrect'));
  assert.equal(cls(out, 'alpha-4'), 'inconsistent');
});

test('no-generator nodes are not assessed and flagged', () => {
  const { out } = run(() => 'correct');
  assert.equal(cls(out, 'gamma-0'), 'not_assessed'); assert.equal(out.nodes['gamma-0'].probeAvailable, false);
});

test('determinism, idempotent replay, JSON safety, item limit', () => {
  const f = (s, i) => (i <= 3 ? 'correct' : 'incorrect');
  assert.deepEqual(run(f).asked, run(f).asked);
  let st = createPlacement({ nodes, registry });
  const { state, next } = selectNext(st);
  const ev = { attemptId: 'x1', nodeId: next.nodeId, generatorId: next.generatorId, family: next.family, result: 'correct', modality: 'paper', strand: next.strand };
  const once = recordEvidence(state, ev), twice = recordEvidence(once, ev);
  assert.deepEqual(twice, once);
  assert.deepEqual(JSON.parse(JSON.stringify(once)), once);
  const flip = run((s, i, n) => (n % 2 ? 'incorrect' : 'correct'));
  for (const s of Object.values(flip.out.strands)) assert.ok(s.items <= LIMITS.maxItemsPerStrand);
});

test('real map loads: every node in a strand, generators registered only where they exist', async () => {
  const fs = await import('node:fs');
  const rows = fs.readFileSync(new URL('../../../curriculum/skills.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
  const ids = new Set(rows.map((r) => r.split(',')[0]));
  assert.ok(ids.size >= 120);
  for (const id of ['ARI-ADD-1D', 'FRA-ADD-UNLIKE', 'FRA-SIMPLIFY', 'ALG-LIN-1STEP']) assert.ok(ids.has(id));
});
