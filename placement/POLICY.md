# Placement policy — placement-2 (proposed)

Status: proposed by Claude, revised after ChatGPT review (2026-12-03). Not binding until ChatGPT review and learner approval (DECISIONS entry with this exact version). Implements CONSTITUTION §11; no change to mastery thresholds.

## Map
- `curriculum/skills.csv` (built by `tools/build_map.py`, which fails on unresolved prerequisites, duplicates and cycles): 132 nodes, 17 strands. A **provisional probe map**, not a full curriculum.
- `level` is search order inside a strand, never a gate. Prerequisites serve later diagnosis/teaching only.
- Broad nodes (e.g. CAL-DERIV-RULES = product and chain rule) are only reported for the facets their generators actually test; generators declare facets as families. A node whose required facets are not all covered is not reported as demonstrated for the whole objective.
- Nodes without a generator: **Not assessed — no probe available**, listed in the report.

## Evidence eligibility
- Only mathematical responses in an independent modality count: **unaided** or **paper**. Answers with **other assistance** are kept and reported (`aidedCount`) but never classify a node.
- Each exact item (generator + family + parameters fingerprint) counts once per node. Repeating an identical item adds no evidence.
- **Pending review** never counts as wrong or right; the node waits for review and other probes are chosen meanwhile.
- **Invalid** (interface or item failure) is excluded; after 2 invalid items the node is marked *item unavailable*.
- An attempt ID is used once; an identical replay is ignored, a conflicting replay is rejected.

## Classification (per node, eligible evidence only)
- **Demonstrated:** ≥ 2 correct, no unsuccessful or interpretation responses, two different families when the node has more than one.
- **Inconsistent:** ≥ 1 correct and ≥ 1 unsuccessful/interpretation response. Contradictions are kept.
- **Not acquired:** no correct and ≥ 2 unsuccessful responses (incorrect / don't know how / started-can't-finish), or interpretation responses outnumbered by them.
- **Not understood:** no correct, ≥ 2 responses, interpretation responses at least as many as procedural failures.
- **Unverified:** some evidence, not enough for the above (single items, pending review).
- **Not assessed:** no eligible evidence. Nothing is inferred below a strength or above a weakness.
- Demonstrated ≠ mastery. The planner never sets mastery stages.

## Scheduling (per strand; strands interleaved; no strand ever blocked by another)
Signals used for scheduling: a node's classification when decisive, otherwise its latest eligible correct/unsuccessful response. Pending and interpretation responses give no direction. Scheduling signals are hints, never reported as conclusions.
1. **Interpretation follow-up:** an interpretation response schedules (a) one probe of the strand's notation node (e.g. algebra → NOT-VARIABLE, functions → NOT-FUNC, calculus → NOT-CALC) and (b) one alternative form of the same item. Both are logged as follow-ups; no teaching.
2. **Survey:** the middle node, then the **top** node of the strand — strengths at the top are always looked for.
3. **Search:** bisect every gap whose nearest known signals differ (finds every change point between tested nodes).
4. **Downward:** if the lowest known signal is a failure, keep stepping down until a success or the bottom; if it is a success, one floor check below it.
5. **Gap checks:** one probe inside any run of equal signals with ≥ 2 untested nodes between (strengths between failures, holes between successes). A surprise opens a new search.
6. **Confirm:** every success and every node next to a change of signal is followed up until classified (distinct families first; up to 3 eligible items for an inconsistent node).
7. Nodes with only interpretation evidence get another form; nodes awaiting review wait.

## Budgets and stopping (proposed values — need learner approval)
- **First pass:** 12 items per strand, 4 per node. These end the *first pass*, not the question: the strand is reported with `stopReason: first-pass budget reached`, its unresolved nodes listed, and `reassessmentSuggested: true` for a later targeted pass.
- Otherwise a strand stops when no informative probe remains (`no informative probe left`). Untested nodes stay Not assessed; strengths outside the probed nodes can still be missed, and the report says so.
- No total length; the engine suggests a break at 45–60 min.
- Confidence is requested only on confirm items.

## Report (per strand)
`demonstrated`, `notAcquired`, `notUnderstood`, `inconsistent`, `unresolved` (tested but unverified), `untested`, `items`, `stopReason`, `reassessmentSuggested`; per node: classification, evidence/eligible/aided/pending/invalid counts, item-unavailable flag, probe availability. No single "level" or boundary is reported as a conclusion.

## Contract (engine ↔ planner)
- `createPlacement({nodes, registry})`, `selectNext(state) → {state, next}`, `recordEvidence(state, evidence) → state`, `classifications(state)`. Pure, JSON-safe, deterministic.
- `next`: `{kind:'item', nodeId, generatorId, family, strand, followupOf, selectionReason, confidenceRequested}` or `{kind:'complete', classifications}`. Persist the returned state with the presented item before showing it.
- Evidence: `{attemptId, nodeId, generatorId, family, parameters, result, modality, confidence?, strand, followupOf?}` where `strand` and `followupOf` are copied from `next`, `family` is the family the generator actually produced (engine verifies it equals the requested one), and `parameters` are the generated parameters (fingerprint input).
- Generators accept `generate(rng, {family})` and honour the requested family.
