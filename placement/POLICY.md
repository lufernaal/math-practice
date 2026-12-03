# Placement policy — placement-1 (proposed)

Status: proposed by Claude, 2026-12-03. Not binding until ChatGPT review and learner approval (DECISIONS entry). Implements CONSTITUTION §11 without changing mastery thresholds.

## Map
- `curriculum/skills.csv` (built by `tools/build_map.py`): 132 nodes, 17 strands (notation, number, arithmetic, integers, rational, powers, algebra, functions, geometry, trigonometry, statistics, advanced-hs, reasoning, calculus, linear-algebra, discrete, differential-equations). Every prerequisite resolves; graph is acyclic.
- `level` is the **search order inside a strand**, not a gate. Prerequisites are for M5+ diagnosis and teaching, never for blocking a strand.
- `response_kind = text` marks interpretation items (free text → pending_review, AI-graded later).
- Nodes without a generator are reported as **Not assessed — no probe available**. Coverage grows as generators are added; the report always lists what was not probed.

## Search (per strand, independent of every other strand)
- Ladder = the strand's probe-able nodes in level order. Bounds: `lo` = highest index with a pass signal (start −1), `hi` = lowest index above `lo` with a fail signal (start = ladder length).
- **Search phase:** probe the midpoint between `lo` and `hi`, starting mid-strand. One item per probe; correct → `lo` moves up; incorrect / don't-know / started-can't-finish / interpretation response → `hi` moves down; pending review → treated as fail for direction only (conservative), never as wrong.
- **Confirm phase:** when `lo` and `hi` are adjacent, gather more items at both until each is classified (up to 4 items per node, distinct families first). Contradictions move the bound and resume search.
- **Ceiling check:** one probe above `hi`. A pass reopens the search above it (non-monotonic profiles).
- **Floor check:** one probe at the midpoint of the passed range (if the boundary is at index ≥ 2). A failure there is followed up until classified and reported as a gap below the boundary. Other holes are not searched exhaustively; untested nodes stay Not assessed.
- Strands are interleaved round-robin. Failing a foundation never stops a higher strand.
- Stop per strand: boundary confirmed + ceiling checked, or 12 items (stop reason recorded). No fixed total length; the engine suggests a break at 45–60 min.
- Confidence is requested only on confirm-phase items.

## Classification (per node, from all valid evidence; invalid input and interface errors excluded)
- **Demonstrated:** ≥ 2 correct, no unsuccessful responses, distinct families when the node has more than one.
- **Inconsistent:** ≥ 1 correct and ≥ 1 unsuccessful/interpretation response. Contradictions are kept, never averaged away.
- **Not acquired:** no correct, ≥ 2 unsuccessful (incorrect / don't know how / started-can't-finish), or interpretation responses fewer than these.
- **Not understood:** no correct, ≥ 2 responses with interpretation responses (don't understand the question / don't recognise the notation) at least as many as procedural failures.
- **Unverified:** some evidence, not enough for the above (including single items and pending review).
- **Not assessed:** no evidence. Nodes below a demonstrated boundary are *not* inferred as demonstrated.
- Demonstrated ≠ mastery. The planner never sets mastery stages.

## Contract (engine ↔ planner)
- `createPlacement({nodes, registry})`, `selectNext(state) → {state, next}`, `recordEvidence(state, evidence) → state`, `classifications(state)`. All pure, JSON-safe, deterministic.
- `next.kind`: `item` (`nodeId, generatorId, family, strand, selectionReason, confidenceRequested`) or `complete` (`classifications`).
- Generators accept `generate(rng, {family})` and must honour a requested family.
- Evidence: `{attemptId, nodeId, generatorId, family, result, modality, confidence?, strand}`. Each attemptId is used once; replay is idempotent.
- Persist the state returned by `selectNext` together with the presented item, before showing it.
