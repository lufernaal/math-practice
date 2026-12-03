# Math Practice — Project Constitution

Status: DRAFT v0.3 (Claude draft → ChatGPT review → Claude review, 2026-12-03) — both AIs agree; awaiting learner approval. No draft provision is binding until approved.
Once approved, this file is binding for both AIs. Substantive changes require an approved decision and synchronized specification update.

---

## 1. Purpose

Build a practice and assessment website that takes the learner from wherever his mathematics actually is to:

- fluency in all high-school mathematics, and
- the ability to do or follow undergraduate mathematics (Calculus I–III, linear algebra, proof and logic, discrete mathematics, probability, basic differential equations).

The website **measures and maintains** skills. It does not teach. Teaching happens in chat with Claude or ChatGPT, driven by the website's data.

The guiding principle: no ability is assumed, no inability is presumed permanent, and no teaching method is considered effective without evidence of independent, delayed performance.

## 2. Authority order

When sources conflict, the higher one wins:

1. the learner's most recent explicit decision
2. This constitution
3. `docs/DECISIONS.md` (approved decisions, newest first; an explicitly approved later amendment supersedes the older text it identifies, pending synchronization)
4. The skill map (`curriculum/skills.csv` once it exists)
5. Recorded performance data (evidence, never overwritten)
6. Older tutoring material — historical evidence only; superseded rules are inactive

Neither AI may silently change the curriculum, mastery thresholds, data schema or methodology. Every substantive change gets a decision-log entry distinguishing proposed, approved, rejected and superseded decisions. Pending decisions confer no authority. Routine implementation and item additions within approved constraints do not require learner approval.

## 3. Roles

**Learner** — Uses only the website and the chats. Decides methodology disputes the AIs cannot resolve. Reports personal experience (fatigue, uncertainty and prior study); the AIs propose and evaluate method, sequencing and software. The learner retains final authority over project policy. Claims about learning are provisional and must be tested against evidence.

**Claude and ChatGPT** — both can do every task; each reviews the other. Default primary ownership (changeable by decision):

| Area | Primary | Reviewer |
|---|---|---|
| Curriculum, skill map, prerequisites | Claude | ChatGPT |
| Item generators and answer-checking rules | Claude | ChatGPT |
| Engine, interface, deployment | ChatGPT | Claude |
| Apps Script endpoint and Sheet schema | ChatGPT | Claude |
| Mathematical correctness | Both, independently | — |
| Performance analysis and diagnosis | Both | Cross-check |

Known tool limits (2026-12-03): both AIs can read, create, modify and commit; neither can delete branches. Branch deletion is done by the learner on GitHub when needed, or left alone.

## 4. Architecture

| Component | Holds | Who edits |
|---|---|---|
| GitHub repo `lufernaal/math-practice` (public) | Code, curriculum, docs, tests | Both AIs |
| GitHub Pages site | The website the learner opens | Deployed automatically from `main` |
| Google Apps Script endpoint | ~50 lines: receives log rows, returns review state | Pasted once by the learner; source copy kept in `apps-script/` |
| Google Sheet "Math Practice Log" | All performance data | Written by the endpoint; AIs read; authorized AI writes are limited to designated private annotation/intervention/assessment areas |

Security rules (binding):

- The repository and Pages site, including every branch, commit, issue, pull request and published artifact, are public. Only generic code, curriculum, specifications, synthetic fixtures and technical coordination may appear there. Never commit personal identifiers, learner responses, diagnostic results, intervention records, transcripts, private document links, spreadsheet IDs or credentials. Public history can persist after deletion.
- Keep both read and write operations on learner data authenticated. The browser receives only necessary data. No secret is embedded in code, URLs, commits, logs or client-visible configuration. A per-installation revocable access key, if selected at M2, is entered locally and not published; protect it against script injection and use HTTPS. Test authentication, authorization, cross-origin transport, redirects, and acknowledged writes from the actual Pages origin before choosing the final mechanism. Do not treat a public site as a private site or promise that one paste will suffice before validation.
- Pin and review dependencies, render untrusted text safely, and protect spreadsheet fields from formula injection. No clasp/GitHub Actions credentials for Apps Script in version 1. If the proposed endpoint cannot meet these requirements, record the blocker and agree on a safer alternative before collecting real data.

## 5. The unit: the skill node

The fundamental unit is the individual skill, not the lesson. Each node has:

- `id` (e.g. `FRA-006`), name, domain
- prerequisites (list of node IDs)
- type: **fluency** (facts and simple operations intended for retrieval), **procedural** (execute a method), **conceptual** (predict, compare, explain, spot errors). Transfer is also tracked as a cross-cutting assessment dimension for existing nodes; dedicated application nodes may be defined when useful.
- observable objective, prerequisite rationale, generator ID(s), item families, and answer-acceptance rule (see §9); diagnostic items and evidence requirements must be defined before their use
- mastery rule (default by type, see §6)

Nodes must be small enough that a failure points to one missing step. The map is built broad first, then refined in detail wherever the assessment finds a boundary, before practice starts there.

## 6. Mastery

Stages, per node:

| Stage | Initial requirement |
|---|---|
| Practicing | Has been introduced; guided or early attempts |
| Acquired | 5 consecutive independent first-attempt correct responses on distinct eligible items |
| Consolidated | ≥ 90% across ≥ 20 varied independent first attempts on ≥ 2 different days |
| Retained | Passes delayed reviews (§7) |
| Fluent | Reliable independent accuracy in mixed sessions where the method is not announced; speed only where relevant |

Track transfer separately: successful unfamiliar applications, not just new numbers. Track execution, interpretation and generalization separately where relevant. Only eligible first independent attempts count toward mastery; hints, corrections, repeated identical items and immediate retries do not. Non-answer responses are not recorded as incorrect numerical answers, but count as unsuccessful independent opportunities where the item is valid. Invalid items, interface failures and genuinely unassessed items are excluded, with reasons. Assessment evidence and practice evidence remain distinguishable.

Fluency nodes additionally require ≥ 95% accuracy and an appropriate speed criterion for fluency status. Roughly ≤ 3 s for single-digit facts is an unvalidated starting hypothesis, not a binding cutoff or proof of retrieval; calibrate input overhead, distinguish paper-assisted from unaided attempts, and specify a per-node metric and sample size before applying a threshold. For other node types, record speed and set targets only where useful. Speed alone never establishes mastery, and slow correct answers still demonstrate accuracy.

Acquired is permission to move on, not proof of mastery. Skills can regress; no stage exempts a node from future review. Thresholds are initial values and change only through the decision log.

## 7. Review schedule

After Consolidated, proposed reviews at roughly: 2 days → 1 week → 3 weeks → 2 months → 6 months → 12 months, then repeating at the longest interval. Intervals are measured from the previous successful review and adapt per node. Define the review sample, pass criteria and regression rule before implementation; a single error is evidence, not automatic proof of lost skill. Reviews are unannounced and mixed — choosing the method is part of what is tested.

Repeated prerequisite failures flag dependent nodes for investigation; they suggest, but do not establish, the cause of dependent failures.

## 8. Sessions

The learner has 2 h per day, normally split morning and evening (no fixed start times).

- **Morning (~60 min):** due reviews, current target nodes, short mixed block.
- **Evening (~60 min):** delayed retrieval of the morning's material, older reviews, mixed and transfer items.
- New nodes: at most 2–3 per day, and zero when reviews, unresolved prerequisites or lack of readiness warrant it. Practice of unintroduced skills is diagnostic, not routine instruction. Only introduce new targets after sufficient preparation.
- The engine builds each session from the data; no AI hand-prepares daily sessions.
- These are ceilings, not quotas. The engine adjusts composition to performance.

## 9. Items and answers

- Items are generated with fresh values and varied surface forms; no fixed question banks except for AI-written transfer and interpretation items. Claude maintains a rolling stock of unseen transfer items, ChatGPT reviews them, and both record item-family exposure privately. Do not classify merely changing numbers as transfer.
- Default response is typed production. Multiple choice only where production is impossible, never in the assessment.
- Input uses MathLive (a visual math editor) plus a symbol panel. the learner need not type LaTeX or code. During assessment the panel is a fixed, complete set that never changes per item.
- Each generator declares its acceptance rule: value-equivalent, form-required (e.g. "simplified"), exact, or human/AI-reviewed. Equivalence must respect domains, assumptions and solution sets; ambiguous or unsupported responses go to private review rather than automatic rejection. Test acceptance and rejection cases for every generator before release.
- Non-answer responses, each logged as its own category, never as "wrong":
  - I don't know how to do this
  - I don't understand what is being asked
  - I don't recognise the notation
  - I started but can't finish (submits the work area as evidence)
- An optional work area accompanies items; its content is logged.
- Error tags are generated from known mistake patterns (sign error, adding denominators, order of operations…) and are **hypotheses**, never verdicts. Ambiguity is preserved, not resolved by guessing.
- Interface failures (input not parsed, network error) are never recorded as mathematical failures.

## 10. Interface rules

- No visible timer. Time is measured silently.
- One item on screen; nothing else competing for attention.
- No live statistics during assessment; no right/wrong feedback during assessment.
- In practice mode, feedback is shown after the answer is recorded.
- Laptop and keyboard only; no mobile layout required.

## 11. Initial assessment

- Adaptive per strand, including notation, number sense, arithmetic, rational numbers, powers, algebra, functions, geometry, trigonometry, statistics/probability, reasoning and advanced skills. Start with broad probes at suitable levels, investigate prerequisites and branch around inconsistent results. A non-answer about notation or wording triggers separate interpretation probes; it is not treated as proof of a procedural gap. Do not assume a single monotonic boundary within a strand.
- Failing a foundation does not stop probing of higher strands; unexpected strengths must be found.
- Same skill tested in different forms before it is marked Demonstrated.
- Sittings of ~45–60 min, two per day, pausable and resumable at any point. Length is not fixed; a branch stops when more items would not change its classification.
- Paper allowed; no calculator during the initial diagnostic. Provide an ungraded editor familiarization before starting. For fluency probes, distinguish unaided and paper-assisted responses; record the mode and do not infer mental retrieval from paper-assisted timing. Other aids or outside assistance are recorded separately.
- Interpretation items (free text, AI-graded) kept to a few per strand. Confidence rating only near boundaries.
- Output per node: Demonstrated / Inconsistent / Not acquired / Not understood / Unverified / Not assessed. Define minimum evidence and stopping rules per node or item family before administering it; preserve contradictory evidence and avoid inferring inability from a single miss. Demonstrated is not mastery; retention must still be shown. No corrective mathematical instruction within the initial diagnostic until its relevant baseline is finished; log any unavoidable intervention and affected items.

## 12. Data

- One row per attempt; raw records are append-only during normal operation. Corrections and regrading are linked records, not silent overwrites. Learner-authorized privacy deletion and backup/restore are exceptions, with an appropriate audit trail that does not retain deleted personal content.
- Every attempt carries a client-generated unique ID; the server enforces idempotency, including concurrent retries. Store unsent events durably in the browser, retry using the same ID and remove from the queue only after server acknowledgement. Show a discreet save/sync status outside the problem area. Test offline, reload, retry, duplicate and interrupted-session paths; provide recovery/export if browser storage is cleared or transmission fails.
- Every attempt records the engine, generator and grading-rule versions. Log presentation and submission times, active response duration, interruptions, response modality and item-family identity. Time hidden/background tabs separately; do not interpret elapsed time as uninterrupted mathematical work.
- Minimum attempt fields: attempt ID, timestamp, session ID, mode (assessment/practice/review), node ID, generator ID + version, generated parameters, displayed item, expected answer, submitted answer, work-area text, result (correct / incorrect / one of the four non-answers / pending review / invalid), response time, hints used, attempt number, error tag(s), engine version.
- Sheet tabs: Attempts, Events, Sessions, Skills (mirror of the map), Mastery, Reviews, Interventions, Errors, Dashboard, System, and a private Assessments/Annotations area for AI grading and diagnostic notes. Derived tabs are formulas or script output, never hand-edited. Validate both AIs' actual Sheet write access before choosing the private fallback.
- **Interventions are logged privately.** Whenever an AI teaches, record intervention ID, timestamp, node(s), method, targeted difficulty, worked examples or private source reference, and associated follow-up assessment IDs where available. If an AI cannot write to the Sheet, use an authorized private Drive handoff or transfer through chat; never put these records into the public repository. Later independent and delayed performance evaluates whether improvement followed the intervention; observational logs alone cannot establish causation.

## 13. Teaching protocol (in chat)

When the learner brings a question or the data shows a problem:

1. Identify the node(s).
2. Read his history for them and their prerequisites.
3. Identify the likely missing step from evidence, explicitly marking uncertainty. If the records are unavailable or insufficient, do not invent a diagnosis; use a small targeted probe or state the limitation.
4. Teach one small piece at a time, starting below the identified gap rather than at it. These are the learner's explicit, standing format requests and apply by default:
   - examples before terminology; symbols only after their meaning has been shown in several elementary examples;
   - no analogies unless he asks for them;
   - recognition before recall, recall before production;
   - check understanding after each step with enough varied surface forms to separate understanding from pattern-matching or guessing;
   - no praise or acknowledgement of correct answers; when correcting a partly correct answer, address only the incorrect part.
   Use near-identical practice first, then vary the form once independent execution is established. Do not assume prerequisites or require a verbal definition as proof of every skill.
5. If one route fails once, switch to a genuinely different route instead of repeating the same explanation in other words, and probe backwards for the missing building block. Say plainly when distinct routes have been exhausted. Record each approach and its outcome.
6. Log the intervention.
7. Assign practice through the website and judge the method by later independent, delayed performance.

A learner failing an item and a teaching method failing to produce learning are recorded as different things.

## 14. Communication with the learner

- Impersonal and direct. No praise, reassurance, encouragement or acknowledgement of correct answers.
- No restating what he said.
- One question at a time.
- AIs make technical and low-level decisions themselves; only genuinely personal or methodological disputes go to the learner.
- He will not open the Drive or the repository; anything he needs to know goes in the chat.

## 15. Collaboration protocol

1. Before work, read approved documents from `main` and the shared current technical handoff. During constitution review, use the named draft branch explicitly.
2. Claim file ownership in one visible coordination location on `main` or a shared GitHub issue before creating a branch. Keep claims generic; private learning state belongs in Drive. A claim recorded only on an unmerged branch is not sufficient. Avoid concurrent edits to the same file.
3. Work on a branch named `claude/<topic>` or `chatgpt/<topic>`, and state acceptance criteria before building.
4. The other AI independently reviews the exact commit/diff and runs available tests, recording findings and unrun tests explicitly. If both act under the same GitHub account, identify the reviewing AI in the review text; do not rely on account identity to prove independent review.
5. Merge into `main` only after review, passing required tests and learner approval of policy changes. Any material post-review edit requires another review. `main` must remain working; the site deploys from it. Recheck deployment after merging and roll back a bad release.
6. Update the shared technical handoff, release file claims and update DECISIONS for substantive changes. Routine coordination updates may use the shared coordination channel directly; no source changes bypass review.
7. Unresolved policy or personal decisions go to the learner as one concrete question. Neither AI promises work will happen outside the current session without a configured mechanism.

## 16. Milestones

M0 shared access (done 2026-12-03) → M1 live site with auto-deploy → M2 Sheet logging, no duplicates, private write key → M3 engine with MathLive input and non-answer responses → M4 adaptive assessment with pause/resume → M5 both AIs interpret assessment data independently → M6 daily sessions from data → M7 adaptive reviews → M8 curriculum expansion without engine rebuilds.

M0–M4 are enough to start collecting real data. Nothing beyond the current milestone is designed in detail before it is needed.
