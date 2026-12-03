# Placement policy — placement-3 (approved by the learner 2026-12-03; implementation placement-3.1)

Status: APPROVED. Proposed by Claude, revised after two ChatGPT reviews, approved by the learner on 2026-12-03 (DECISIONS entry "placement-3", commit a076992), including the budgets below. Implementation build placement-3.1 (PLANNER_BUILD) changes no methodology. Implements CONSTITUTION §11; no change to mastery thresholds.

## Map
- `curriculum/skills.csv` (built by `tools/build_map.py`, which fails on unresolved prerequisites, duplicates and cycles): 132 nodes, 17 strands. A **provisional probe map**, not a full curriculum.
- `level` is search order inside a strand, never a gate. Prerequisites serve later diagnosis/teaching only.
- Broad nodes declare **mandatory facets** (`requiredFamilies` in the generator registry, e.g. CAL-DERIV-RULES: product, chain). Whole-node Demonstrated needs a correct eligible item in every mandatory facet; otherwise the report lists demonstrated facets and leaves the node unresolved. Other families are variants (two different ones needed when available).
- Nodes without a generator: **Not assessed — no probe available**, listed in the report.

## Evidence eligibility
- Only mathematical responses in an independent modality count: **unaided** or **paper**. Answers with **other assistance** are kept and reported (`aidedCount`) but never classify a node.
- Each exact item (generator + family + parameters fingerprint) counts once per node. Repeating an identical item adds no evidence.
- **Pending review** never counts as wrong or right; the node waits and other probes are chosen meanwhile. A later AI/human review is attached as a **linked review** (`resolveReview`); the raw record is never rewritten, and a paused strand resumes.
- **Invalid** (interface or item failure) is excluded; after 2 invalid items the node is marked *item unavailable*.
- An attempt ID is used once; an identical replay (parameter key order irrelevant) is ignored, a conflicting replay is rejected.
- Evidence must match the item the planner selected (node, generator, family, strand, follow-up link) and use a registered generator/family, a known result and a known modality.

## Classification (per node, eligible evidence only)
- **Demonstrated:** ≥ 2 correct, no unsuccessful or interpretation responses, every mandatory facet covered, and two different families when the node has more than one.
- **Inconsistent:** ≥ 1 correct and ≥ 1 unsuccessful/interpretation response. Contradictions are kept.
- **Not acquired:** no correct and ≥ 2 unsuccessful responses (incorrect / don't know how / started-can't-finish), or interpretation responses outnumbered by them.
- **Not understood:** no correct, ≥ 2 responses, interpretation responses at least as many as procedural failures.
- **Unverified:** some evidence, not enough for the above (single items, pending review).
- **Not assessed:** no eligible evidence. Nothing is inferred below a strength or above a weakness.
- Demonstrated ≠ mastery. The planner never sets mastery stages.

## Scheduling (per strand; strands interleaved; no strand ever blocked by another)
Signals used for scheduling: Demonstrated → success, Not acquired → failure, otherwise the latest eligible correct/unsuccessful response. Pending responses, interpretation responses and Not understood give **no direction**. Scheduling signals are hints, never reported as conclusions.
1. **Survey:** the middle node, then the **top** node of the strand — strengths at the top are always looked for, before anything else.
2. **Interpretation follow-up:** an interpretation response schedules (a) one probe of the strand's notation node (provisional strand-level mapping, e.g. algebra → NOT-VARIABLE, functions → NOT-FUNC, calculus → NOT-CALC; item-specific notation probes to be reviewed with each content increment) and (b) one alternative form of the same item in a different family. Both carry `followupOf` = the original attempt ID; follow-ups never trigger further follow-ups; no teaching.
3. **Search:** bisect every gap whose nearest known signals differ (finds every change point between tested nodes).
4. **Downward:** if the lowest known signal is a failure, keep stepping down until a success or the bottom; if it is a success, one floor check below it.
5. **Gap checks:** one probe inside any run of equal signals with ≥ 2 untested nodes between (strengths between failures, holes between successes). A surprise opens a new search.
6. **Confirm:** every success and every node next to a change of signal is followed up until classified (distinct families first; up to 3 eligible items for an inconsistent node).
7. Nodes with only interpretation evidence get another form; nodes awaiting review wait.

## Budgets and stopping (approved with placement-3)
- **First pass:** 12 items per strand, 4 per node. These end the *first pass*, not the question: the strand is reported with `stopReason: first-pass budget reached`, its unresolved nodes listed, and `reassessmentSuggested: true` for a later targeted pass.
- Otherwise the strand's first pass ends with the reason stated: `paused: awaiting review`, `paused: items unavailable`, `open questions remain` (unverified / inconsistent / not understood nodes), or `no informative probe left`. Anything but the last sets `reassessmentSuggested`. Untested nodes stay Not assessed; strengths outside the probed nodes can still be missed, and the report says so.
- The placement result is always a **first pass** (`firstPassOnly: true`) and states the number of answers still awaiting review.
- No total length; the engine suggests a break at 45–60 min.
- Confidence is requested only on confirm items.

## Report (per strand)
`demonstrated`, `notAcquired`, `notUnderstood`, `inconsistent`, `unresolved` (tested but unverified), `untested`, `itemUnavailable`, `noProbe` (nodes of the strand without any generator), `coverage`, `items`, `stopReason`, `reassessmentSuggested`; per node: classification, evidence/eligible/aided/pending/invalid counts, demonstrated and required facets, item-unavailable flag, probe availability. No single "level" or boundary is reported as a conclusion.

## Contract (engine ↔ planner)
- `createPlacement({nodes, registry})`, `selectNext(state) → {state, next}`, `recordEvidence(state, evidence) → state`, `resolveReview(state, {attemptId, result, reviewer})`, `classifications(state)`. Registry: `{nodeId: [{generatorId, families, requiredFamilies?}]}`. Pure, JSON-safe, deterministic.
- `next`: `{kind:'item', nodeId, generatorId, family, strand, followupOf, selectionReason, confidenceRequested}` or `{kind:'complete', classifications}`. Persist the returned state with the presented item before showing it.
- Evidence: `{attemptId, nodeId, generatorId, family, parameters, result, modality, confidence?, strand, followupOf?}` where `strand` and `followupOf` are copied from `next`, `family` is the family the generator actually produced (engine verifies it equals the requested one), and `parameters` are the generated parameters (fingerprint input).
- Generators accept `generate(rng, {family})` and honour the requested family.

## Implementation notes (placement-3.1, no policy change)
- A strand with no success at all confirms its lowest failure, so a learner who can answer nothing still gets a classified weakness.
- The first exposure of an exact item is consumed even when it was answered with help or was invalid; a later repeat of that item is not new evidence.
- An alternative form excludes the original family; if no different form exists the follow-up is recorded as deferred, never as a completed rephrasing.
- Every map strand appears in the report (strands without any generator: `no probe available`). Reassessment is also suggested when less than half of a strand's probe-able skills were tested or when the strand has skills without probes; aided-or-invalid-only skills are listed.
- A linked review reopens both the skill's strand and the strand that scheduled the reviewed item.
