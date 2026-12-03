// Run: node --test tests/m4/content/placement.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlacement, selectNext, recordEvidence, resolveReview, classifyNode, fingerprint, CLASSIFICATIONS, LIMITS, NOTATION_FOLLOWUP } from '../../../placement/index.js';

const L = 8;
const nodes = [];
for (const strand of ['algebra', 'geometry']) for (let i = 0; i < L; i++) nodes.push({ node_id: `${strand}-${i}`, strand, level: i + 1 });
nodes.push({ node_id: NOTATION_FOLLOWUP.algebra, strand: 'notation', level: 1 });
nodes.push({ node_id: 'gamma-0', strand: 'gamma', level: 1 }); // no generator
const registry = Object.fromEntries(nodes.filter((n) => n.strand !== 'gamma').map((n) => [n.node_id, [{ generatorId: 'g.' + n.node_id, families: ['f1', 'f2'] }]]));
const idx = (id) => Number(id.split('-').pop());

// answer(next, n) → string result or {result, modality, parameters}
function run(answer, { max = 600, reg = registry } = {}) {
  let st = createPlacement({ nodes, registry: reg }); let k = 0; const asked = [];
  for (;;) {
    const { state, next } = selectNext(st); st = state;
    if (next.kind === 'complete') return { st, out: next.classifications, asked };
    assert.ok(++k < max, 'planner must terminate');
    asked.push({ ...next, attemptId: 'a' + (k) });
    let a = answer(next, st.nodes[next.nodeId].evidence.length); if (typeof a === 'string') a = { result: a };
    st = recordEvidence(st, { attemptId: 'a' + k, nodeId: next.nodeId, generatorId: next.generatorId, family: next.family,
      parameters: a.parameters ?? { k }, result: a.result, modality: a.modality ?? 'unaided', strand: next.strand, followupOf: next.followupOf });
  }
}
const C = (out, id) => out.nodes[id].classification;
const only = (strand, f, other = 'correct') => (next, n) => (next.strand === strand && next.nodeId.startsWith(strand) ? f(idx(next.nodeId), n, next) : other);

test('classification: eligibility rules', () => {
  const reg = [{ families: ['f1', 'f2'] }];
  const e = (result, family, fp, modality = 'unaided') => ({ result, family, fingerprint: fp, modality });
  assert.equal(classifyNode([], reg), 'not_assessed');
  assert.equal(classifyNode([e('correct', 'f1', 'x1')], reg), 'unverified');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('correct', 'f2', 'x2')], reg), 'demonstrated');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('correct', 'f1', 'x2')], reg), 'unverified', 'two families required when available');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('correct', 'f1', 'x2')], [{ families: ['only'] }]), 'demonstrated');
  assert.equal(classifyNode([e('correct', 'only', 'same'), e('correct', 'only', 'same')], [{ families: ['only'] }]), 'unverified', 'identical item counts once');
  assert.equal(classifyNode([e('correct', 'f1', 'x1', 'other_assistance'), e('correct', 'f2', 'x2', 'other_assistance')], reg), 'not_assessed', 'aided answers never classify');
  assert.equal(classifyNode([e('correct', 'f1', 'x1', 'paper'), e('correct', 'f2', 'x2', 'paper')], reg), 'demonstrated', 'paper is independent');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('incorrect', 'f2', 'x2')], reg), 'inconsistent');
  assert.equal(classifyNode([e('incorrect', 'f1', 'x1'), e('dont_know_how', 'f2', 'x2')], reg), 'not_acquired');
  assert.equal(classifyNode([e('dont_recognise_notation', 'f1', 'x1'), e('dont_understand_question', 'f2', 'x2')], reg), 'not_understood');
  assert.equal(classifyNode([e('pending_review', 'f1', 'x1'), e('pending_review', 'f2', 'x2')], reg), 'unverified');
  assert.equal(classifyNode([e('invalid', 'f1', 'x1'), e('invalid', 'f2', 'x2')], reg), 'not_assessed');
});

test('threshold profile: both sides of the change classified', () => {
  const { out } = run((next) => (idx(next.nodeId) <= (next.strand === 'algebra' ? 4 : 1) ? 'correct' : 'incorrect'));
  assert.equal(C(out, 'algebra-4'), 'demonstrated'); assert.equal(C(out, 'algebra-5'), 'not_acquired');
  assert.equal(C(out, 'geometry-1'), 'demonstrated'); assert.equal(C(out, 'geometry-2'), 'not_acquired');
  assert.equal(C(out, 'algebra-0'), 'not_assessed', 'no inference below a strength');
  for (const id of Object.keys(out.nodes)) assert.ok(CLASSIFICATIONS.includes(C(out, id)));
});

test('isolated top-only strength is found and confirmed (review blocker 1)', () => {
  const { out, asked } = run(only('algebra', (i) => (i === L - 1 ? 'correct' : 'incorrect')));
  assert.ok(asked.some((a) => a.nodeId === `algebra-${L - 1}`), 'top node probed');
  assert.equal(C(out, `algebra-${L - 1}`), 'demonstrated');
  assert.equal(C(out, `algebra-${L - 2}`), 'not_acquired');
});

test('hole below a strength is found (floor check)', () => {
  const { out } = run(only('algebra', (i) => (i === 3 || i === 7 ? 'incorrect' : 'correct')));
  assert.equal(C(out, 'algebra-3'), 'not_acquired');
  assert.equal(C(out, 'algebra-6'), 'demonstrated');
});

test('all pending review: nothing labelled failed (review blocker 2)', () => {
  const { out } = run(only('algebra', () => 'pending_review'));
  const s = out.strands.algebra;
  assert.deepEqual(s.notAcquired, []); assert.deepEqual(s.notUnderstood, []);
  assert.ok(s.unresolved.length >= 1 && s.reassessmentSuggested);
  for (const id of s.unresolved) assert.equal(C(out, id), 'unverified');
});

test('interpretation response triggers a notation probe and an alternative form (review blocker 2)', () => {
  const { out, asked } = run(only('algebra', (i, n) => (i === 3 && n === 0 ? 'dont_recognise_notation' : i <= 3 ? 'correct' : 'incorrect')));
  const f = asked.find((a) => a.selectionReason === 'algebra:interpretation-followup');
  const orig = asked.find((a) => a.nodeId === 'algebra-3');
  assert.ok(f && f.nodeId === NOTATION_FOLLOWUP.algebra && f.followupOf === orig.attemptId, 'notation follow-up linked to the original attempt');
  const alt = asked.find((a) => a.nodeId === 'algebra-3' && a.selectionReason === 'algebra:alternative-form');
  assert.ok(alt && alt.followupOf === orig.attemptId && alt.family !== orig.family, 'alternative form linked, different family');
  const top = asked.findIndex((a) => a.selectionReason === 'algebra:survey-top'), fu = asked.indexOf(f);
  assert.ok(top >= 0 && top < fu, 'top survey runs before follow-ups');
  assert.equal(C(out, 'algebra-3'), 'inconsistent', 'interpretation evidence kept distinct, not silently dropped');
});

test('budget exhaustion is reported as such, with unresolved nodes (review blocker 3)', () => {
  const { out } = run(only('algebra', (i, n) => (n % 2 ? 'incorrect' : 'correct')));
  const s = out.strands.algebra;
  assert.equal(s.items, LIMITS.firstPassItemsPerStrand);
  assert.equal(s.stopReason, 'first-pass budget reached');
  assert.ok(s.reassessmentSuggested);
  assert.ok(s.inconsistent.length + s.unresolved.length > 0);
});

test('repeated identical item and outside assistance never demonstrate (review blocker 4)', () => {
  const one = [{ generatorId: 'g', families: ['only'] }];
  const e = (fp, modality = 'unaided') => ({ result: 'correct', family: 'only', modality, fingerprint: fp });
  const same = fingerprint('g', 'only', { a: 1, b: 2 }), sameReordered = fingerprint('g', 'only', { b: 2, a: 1 });
  assert.equal(same, sameReordered, 'fingerprint is canonical');
  assert.equal(classifyNode([e(same), e(sameReordered), e(same)], one), 'unverified', 'identical item counts once');
  const aided = run(only('algebra', () => ({ result: 'correct', modality: 'other_assistance' })));
  assert.deepEqual(aided.out.strands.algebra.demonstrated, []);
  assert.ok(Object.values(aided.out.nodes).some((n) => n.aidedCount > 0));
});

test('required facets: two of three is not demonstrated; all three is (second review 1)', () => {
  const reg3 = [{ generatorId: 'g', families: ['f1', 'f2', 'f3'], requiredFamilies: ['f1', 'f2', 'f3'] }];
  const e = (family, i) => ({ result: 'correct', family, modality: 'unaided', fingerprint: 'x' + i });
  assert.equal(classifyNode([e('f1', 1), e('f2', 2)], reg3), 'unverified');
  assert.equal(classifyNode([e('f1', 1), e('f2', 2), e('f3', 3)], reg3), 'demonstrated');
  const regAll = Object.fromEntries(Object.entries(registry).map(([k, v]) => [k, k === 'algebra-7' ? reg3 : v]));
  const { out, asked } = run(only('algebra', () => 'correct'), { reg: regAll });
  assert.deepEqual(out.nodes['algebra-7'].facetsRequired, ['f1', 'f2', 'f3']);
  assert.deepEqual([...asked.filter((a) => a.nodeId === 'algebra-7').map((a) => a.family)].sort(), ['f1', 'f2', 'f3'], 'planner asks each required facet');
  assert.equal(out.nodes['algebra-7'].classification, 'demonstrated');
});

test('interpretation gives no direction and never recurses (second review 2)', () => {
  const { out, asked } = run(only('algebra', () => 'dont_understand_question'));
  assert.ok(!asked.some((a) => a.selectionReason === 'algebra:search-down'), 'no downward search from interpretation evidence');
  assert.ok(!asked.some((a) => a.selectionReason === 'algebra:search'), 'no bisection from interpretation evidence');
  const fu = asked.filter((a) => a.followupOf);
  for (const f of fu) assert.ok(!fu.some((g) => g.followupOf === f.attemptId), 'follow-ups do not spawn follow-ups');
  assert.deepEqual(out.strands.algebra.notAcquired, []);
  assert.ok(out.strands.algebra.reassessmentSuggested);
});

test('invalid items terminate, are excluded and are reported as unresolved coverage (review blocker 5, second review 3)', () => {
  const { out } = run(only('algebra', () => 'invalid'));
  const s = out.strands.algebra;
  assert.ok(s.items <= LIMITS.firstPassItemsPerStrand);
  assert.deepEqual(s.notAcquired, []);
  assert.ok(s.itemUnavailable.length > 0);
  assert.equal(s.stopReason, 'paused: items unavailable');
  assert.equal(s.reassessmentSuggested, true);
});

test('report: no-probe nodes per strand, first pass only, outstanding review count', () => {
  const extraNodes = [...nodes, { node_id: 'algebra-np', strand: 'algebra', level: 99 }];
  let st = createPlacement({ nodes: extraNodes, registry });
  let { state, next } = selectNext(st);
  st = recordEvidence(state, { attemptId: 'p1', nodeId: next.nodeId, generatorId: next.generatorId, family: next.family, parameters: { a: 1 }, result: 'pending_review', modality: 'unaided', strand: next.strand, followupOf: next.followupOf });
  let c = (selectNext(st)).state; const out = (() => { let s2 = st; for (;;) { const r = selectNext(s2); if (r.next.kind === 'complete') return r.next.classifications; s2 = recordEvidence(r.state, { attemptId: 'q' + r.state.turn, nodeId: r.next.nodeId, generatorId: r.next.generatorId, family: r.next.family, parameters: { r: r.state.turn }, result: 'correct', modality: 'unaided', strand: r.next.strand, followupOf: r.next.followupOf }); } })();
  void c;
  assert.equal(out.firstPassOnly, true);
  assert.equal(out.outstandingReview, 1);
  const strandName = next.strand;
  if (strandName === 'algebra') assert.deepEqual(out.strands.algebra.noProbe, ['algebra-np']);
});

test('pending review resolved by a linked review; raw record kept', () => {
  let st = createPlacement({ nodes, registry });
  let r = selectNext(st);
  st = recordEvidence(r.state, { attemptId: 'pr1', nodeId: r.next.nodeId, generatorId: r.next.generatorId, family: r.next.family, parameters: { a: 1 }, result: 'pending_review', modality: 'unaided', strand: r.next.strand, followupOf: null });
  const st2 = resolveReview(st, { attemptId: 'pr1', result: 'correct', reviewer: 'claude' });
  const ev = st2.nodes[r.next.nodeId].evidence[0];
  assert.equal(ev.result, 'pending_review', 'raw result untouched');
  assert.equal(ev.review.result, 'correct');
  assert.deepEqual(resolveReview(st2, { attemptId: 'pr1', result: 'correct' }), st2, 'same review idempotent');
  assert.throws(() => resolveReview(st2, { attemptId: 'pr1', result: 'incorrect' }), /conflicting review/);
});

test('evidence validation at the selection boundary (second review 4)', () => {
  const { state, next } = selectNext(createPlacement({ nodes, registry }));
  const ok = { attemptId: 'v1', nodeId: next.nodeId, generatorId: next.generatorId, family: next.family, parameters: { a: 1 }, result: 'correct', modality: 'unaided', strand: next.strand, followupOf: null };
  assert.throws(() => recordEvidence(state, { ...ok, generatorId: 'other' }), /not registered/);
  assert.throws(() => recordEvidence(state, { ...ok, family: 'zzz' }), /not registered/);
  assert.throws(() => recordEvidence(state, { ...ok, result: 'great' }), /unknown result/);
  assert.throws(() => recordEvidence(state, { ...ok, modality: 'calculator' }), /unknown modality/);
  assert.throws(() => recordEvidence(state, { ...ok, nodeId: 'geometry-0', generatorId: 'g.geometry-0' }), /selection/);
  assert.throws(() => recordEvidence(state, { ...ok, family: next.family === 'f1' ? 'f2' : 'f1' }), /selection/);
  const after = recordEvidence(state, ok);
  assert.deepEqual(recordEvidence(after, { ...ok, parameters: { a: 1 } }), after, 'replay idempotent');
  assert.throws(() => recordEvidence(after, { ...ok, attemptId: 'v2' }), /selection/, 'a second answer needs a new selection');
});

test('per-node cap holds on every path; foundation failure never blocks another strand', () => {
  const r = run((next, n) => (next.strand === 'algebra' ? (n % 2 ? 'incorrect' : 'correct') : 'incorrect'));
  for (const [id, n] of Object.entries(r.out.nodes)) assert.ok(n.evidenceCount <= LIMITS.itemsPerNode, id);
  const g = run((next) => (next.strand === 'algebra' ? 'incorrect' : 'correct'));
  assert.ok(g.out.strands.geometry.demonstrated.includes(`geometry-${L - 1}`));
});

test('replay: identical is idempotent, conflicting is rejected; deterministic; JSON-safe', () => {
  const f = (next) => (idx(next.nodeId) <= 3 ? 'correct' : 'incorrect');
  assert.deepEqual(run(f).asked, run(f).asked);
  const { state, next } = selectNext(createPlacement({ nodes, registry }));
  const ev = { attemptId: 'x1', nodeId: next.nodeId, generatorId: next.generatorId, family: next.family, parameters: { a: 1 }, result: 'correct', modality: 'paper', strand: next.strand };
  const once = recordEvidence(state, ev);
  assert.deepEqual(recordEvidence(once, ev), once);
  assert.throws(() => recordEvidence(once, { ...ev, result: 'incorrect' }), /conflicting/);
  assert.deepEqual(JSON.parse(JSON.stringify(once)), once);
});

test('no-generator nodes are not assessed and flagged', () => {
  const { out } = run(() => 'correct');
  assert.equal(C(out, 'gamma-0'), 'not_assessed'); assert.equal(out.nodes['gamma-0'].probeAvailable, false);
});

test('real map: every notation follow-up target exists', async () => {
  const fs = await import('node:fs');
  const rows = fs.readFileSync(new URL('../../../curriculum/skills.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
  const ids = new Set(rows.map((r) => r.split(',')[0]));
  for (const t of Object.values(NOTATION_FOLLOWUP)) assert.ok(ids.has(t), t);
  assert.ok(ids.size >= 120);
});

test('placement-3.1: cannot answer anything → at least one confirmed weakness per strand', () => {
  const { out } = run(() => 'dont_know_how');
  for (const s of ['algebra', 'geometry']) assert.ok(out.strands[s].notAcquired.length >= 1, s);
});

test('placement-3.1: aided-only strand is open, flagged and suggests reassessment', () => {
  const { out } = run(only('algebra', () => ({ result: 'correct', modality: 'other_assistance' })));
  const s = out.strands.algebra;
  assert.equal(s.stopReason, 'open questions remain');
  assert.ok(s.aidedOrInvalidOnly.length >= 1 && s.reassessmentSuggested);
});

test('placement-3.1: every map strand is reported, including strands without generators', () => {
  const { out } = run(() => 'correct');
  assert.equal(out.strands.gamma.stopReason, 'no probe available');
  assert.deepEqual(out.strands.gamma.noProbe, ['gamma-0']);
  assert.equal(out.strands.gamma.reassessmentSuggested, true);
});

test('placement-3.1: alternative form never reuses the original family; deferred when impossible', () => {
  const reg1 = Object.fromEntries(Object.entries(registry).map(([k, v]) => [k, k.startsWith('algebra') ? [{ generatorId: v[0].generatorId, families: ['only'] }] : v]));
  const { out, asked } = run(only('algebra', (i, n) => (i === 3 && n === 0 ? 'dont_recognise_notation' : i <= 3 ? 'correct' : 'incorrect')), { reg: reg1 });
  assert.ok(!asked.some((a) => a.selectionReason === 'algebra:alternative-form'), 'no fake rephrasing with the same family');
  assert.ok(out.strands.algebra.followupsDeferred.includes('algebra-3'));
});

test('placement-3.1: first exposure is consumed by an aided answer', () => {
  const reg = [{ families: ['only'] }];
  const e = (modality, fp = 'same') => ({ result: 'correct', family: 'only', modality, fingerprint: fp });
  assert.equal(classifyNode([e('other_assistance'), e('unaided'), e('unaided', 'other')], reg), 'unverified', 'the repeat after help does not count');
  assert.equal(classifyNode([e('other_assistance'), e('unaided', 'b'), e('unaided', 'c')], reg), 'demonstrated');
});

test('placement-3.1: review of a cross-strand follow-up reopens the strand that scheduled it', () => {
  let st = createPlacement({ nodes, registry }); let k = 0; let fuAttempt = null;
  for (let guard = 0; guard < 400; guard++) {
    const r = selectNext(st); if (r.next.kind === 'complete') break;
    const n = r.next; const isFu = n.selectionReason === 'algebra:interpretation-followup';
    const result = isFu ? 'pending_review' : (n.nodeId === 'algebra-3' && r.state.nodes['algebra-3'].evidence.length === 0 ? 'dont_recognise_notation' : 'correct');
    const id = 'c' + (++k); if (isFu) fuAttempt = id;
    st = recordEvidence(r.state, { attemptId: id, nodeId: n.nodeId, generatorId: n.generatorId, family: n.family, parameters: { k }, result, modality: 'unaided', strand: n.strand, followupOf: n.followupOf });
  }
  assert.ok(fuAttempt, 'follow-up happened');
  st.strands.algebra.done = true; st.strands.algebra.stopReason = 'paused: awaiting review';
  const st2 = resolveReview(st, { attemptId: fuAttempt, result: 'correct', reviewer: 'claude' });
  assert.equal(st2.strands.algebra.done, false);
});
