# Math Practice — Project Constitution

Status: DRAFT v0.1 (Claude, 2026-12-03) — awaiting ChatGPT review and Nando's approval.
Once approved, this file is binding for both AIs. Changes only through `docs/DECISIONS.md`.

---

## 1. Purpose

Build a practice and assessment website that takes Nando from wherever his mathematics actually is to:

- fluency in all high-school mathematics, and
- the ability to do or follow undergraduate mathematics (Calculus I–III, linear algebra, proof and logic, discrete mathematics, probability, basic differential equations).

The website **measures and maintains** skills. It does not teach. Teaching happens in chat with Claude or ChatGPT, driven by the website's data.

The guiding principle: no ability is assumed, no inability is presumed permanent, and no teaching method is considered effective without evidence of independent, delayed performance.

## 2. Authority order

When sources conflict, the higher one wins:

1. Nando's most recent explicit decision
2. This constitution
3. `docs/DECISIONS.md` (approved decisions, newest first)
4. The skill map (`curriculum/skills.csv` once it exists)
5. Recorded performance data (evidence, never overwritten)
6. Older material, including the Drive folder "AI math tutor" — reference only; its rules are inactive

Neither AI may silently change the curriculum, mastery thresholds, data schema or methodology. Every substantive change gets a decision-log entry.

## 3. Roles

**Nando** — the learner. Uses only the website and the chats. Decides methodology disputes the AIs cannot resolve. Is the authority on his own experience (fatigue, what felt like guessing, what he has studied before); the AIs are the authority on method, sequencing and software.

**Claude and ChatGPT** — both can do every task; each reviews the other. Default primary ownership (changeable by decision):

| Area | Primary | Reviewer |
|---|---|---|
| Curriculum, skill map, prerequisites | Claude | ChatGPT |
| Item generators and answer-checking rules | Claude | ChatGPT |
| Engine, interface, deployment | ChatGPT | Claude |
| Apps Script endpoint and Sheet schema | ChatGPT | Claude |
| Mathematical correctness | Both, independently | — |
| Performance analysis and diagnosis | Both | Cross-check |

Known tool limits (2026-12-03): both AIs can read, create, modify and commit; neither can delete branches. Branch deletion is done by Nando on GitHub when needed, or left alone.

## 4. Architecture

| Component | Holds | Who edits |
|---|---|---|
| GitHub repo `lufernaal/math-practice` (public) | Code, curriculum, docs, tests | Both AIs |
| GitHub Pages site | The website Nando opens | Deployed automatically from `main` |
| Google Apps Script endpoint | ~50 lines: receives log rows, returns review state | Pasted once by Nando; source copy kept in `apps-script/` |
| Google Sheet "Math Practice Log" | All performance data | Written by the endpoint; AIs read; AIs write only to the Interventions tab |

Security rules (binding):

- No performance data, personal information, passwords, keys or tokens in the repository.
- The write key is entered once by Nando in the website and stored only in his browser.
- No clasp/GitHub Actions credentials for Apps Script in version 1.

## 5. The unit: the skill node

The fundamental unit is the individual skill, not the lesson. Each node has:

- `id` (e.g. `FRA-006`), name, domain
- prerequisites (list of node IDs)
- type: **fluency** (facts and simple operations that must be retrieved, not calculated), **procedural** (execute a method), **conceptual** (predict, compare, explain, spot errors), **transfer** (unfamiliar application; written by an AI, not generated)
- generator ID(s) and answer-acceptance rule (see §9)
- mastery rule (default by type, see §6)

Nodes must be small enough that a failure points to one missing step. The map is built broad first, then refined in detail wherever the assessment finds a boundary, before practice starts there.

## 6. Mastery

Stages, per node:

| Stage | Initial requirement |
|---|---|
| Practicing | Has been introduced; guided or early attempts |
| Acquired | 5 consecutive independent correct answers |
| Consolidated | ≥ 90% across ≥ 20 varied items on ≥ 2 different days |
| Retained | Passes delayed reviews (§7) |
| Fluent | Reliable in mixed sessions where the method is not announced |

Fluency nodes additionally require ≥ 95% accuracy and retrieval speed. Starting target for single-digit facts and equivalent items: roughly ≤ 3 s per item, to be revised from data. For other node types, speed is recorded from the start and targets are set from baseline later. Speed alone never establishes mastery.

Acquired is permission to move on, not proof of mastery. Skills can regress; no stage exempts a node from future review. Thresholds are initial values and change only through the decision log.

## 7. Review schedule

After Consolidated, reviews at roughly: 2 days → 1 week → 3 weeks → 2 months → 4–6 months, then repeating at the longest interval. Intervals adapt per node: a pass extends, a failure shortens and may drop the node one stage. Reviews are unannounced and mixed — choosing the method is part of what is tested.

A prerequisite that keeps failing is flagged, because it explains failures in the nodes that depend on it.

## 8. Sessions

Nando has 2 h per day, normally split morning and evening (no fixed start times).

- **Morning (~60 min):** due reviews, current target nodes, short mixed block.
- **Evening (~60 min):** delayed retrieval of the morning's material, older reviews, mixed and transfer items.
- New nodes: at most 2–3 per day, so the review load stays sustainable.
- The engine builds each session from the data; no AI hand-prepares daily sessions.
- These are ceilings, not quotas. The engine adjusts composition to performance.

## 9. Items and answers

- Items are generated with fresh values and varied surface forms; no fixed question banks except for AI-written transfer and interpretation items.
- Default response is typed production. Multiple choice only where production is impossible, never in the assessment.
- Input uses MathLive (a visual math editor) plus a symbol panel. Nando never types LaTeX or code. During assessment the panel is a fixed, complete set that never changes per item.
- Each generator declares its acceptance rule: value-equivalent, form-required (e.g. "simplified"), or exact. Equivalence is never applied blindly.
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

- Adaptive per strand (arithmetic, rational numbers, powers, algebra, functions, geometry, trigonometry, statistics/probability, reasoning, advanced). Each strand starts mid-level: correct → jump up, wrong/non-answer → step down, then probe densely around the boundary.
- Failing a foundation does not stop probing of higher strands; unexpected strengths must be found.
- Same skill tested in different forms before it is marked Demonstrated.
- Sittings of ~45–60 min, two per day, pausable and resumable at any point. Length is not fixed; a branch stops when more items would not change its classification.
- Paper allowed; no calculator.
- Interpretation items (free text, AI-graded) kept to a few per strand. Confidence rating only near boundaries.
- Output per node: Demonstrated / Inconsistent / Not acquired / Not understood / Unverified / Not assessed. Demonstrated is not mastery; retention must still be shown.

## 12. Data

- One row per attempt; raw records are never edited or deleted. Reinterpretation happens in derived tabs.
- Every attempt carries a client-generated unique ID so retries never duplicate rows.
- Every attempt records the engine and generator versions.
- Minimum attempt fields: attempt ID, timestamp, session ID, mode (assessment/practice/review), node ID, generator ID + version, generated parameters, displayed item, expected answer, submitted answer, work-area text, result (correct / incorrect / one of the four non-answers), response time, hints used, attempt number, error tag(s), engine version.
- Sheet tabs: Attempts, Events, Sessions, Skills (mirror of the map), Mastery, Reviews, Interventions, Errors, Dashboard, System. Derived tabs are formulas or script output, never hand-edited.
- **Interventions are logged.** Whenever an AI teaches something in chat, it records node(s), method used, and date in the Interventions tab (or in `docs/HANDOFF.md` if it cannot write to Sheets, for the other AI to copy). This is what lets us tell whether an explanation worked or whether repetition alone did.

## 13. Teaching protocol (in chat)

When Nando brings a question or the data shows a problem:

1. Identify the node(s).
2. Read his history for them and their prerequisites.
3. Name the most likely missing step, from evidence.
4. Teach starting from below that step: one operation at a time, examples before terminology, no analogies unless asked, recognition → recall → production, check understanding with varied forms.
5. If one route fails once, switch route; do not repeat the same explanation reworded.
6. Log the intervention.
7. Assign practice through the website and judge the method by later independent, delayed performance.

A learner failing an item and a teaching method failing to produce learning are recorded as different things.

## 14. Communication with Nando

- Impersonal and direct. No praise, reassurance, encouragement or acknowledgement of correct answers.
- No restating what he said.
- One question at a time.
- AIs make technical and low-level decisions themselves; only genuinely personal or methodological disputes go to Nando.
- He will not open the Drive or the repository; anything he needs to know goes in the chat.

## 15. Collaboration protocol

1. Before work, check `docs/HANDOFF.md`: who holds which file, what is in progress.
2. Work on a branch named `claude/<topic>` or `chatgpt/<topic>`. Claim the files in HANDOFF.
3. State acceptance criteria before building.
4. The other AI reviews the actual diff and runs the tests, checking mathematical correctness, function, and compliance with this constitution.
5. Merge into `main` only after review. `main` must always work: the site deploys from it.
6. Update HANDOFF (and DECISIONS if anything substantive changed).
7. Disagreements the AIs cannot settle go to Nando as one concrete question.

## 16. Milestones

M0 shared access (done 2026-12-03) → M1 live site with auto-deploy → M2 Sheet logging, no duplicates, private write key → M3 engine with MathLive input and non-answer responses → M4 adaptive assessment with pause/resume → M5 both AIs interpret assessment data independently → M6 daily sessions from data → M7 adaptive reviews → M8 curriculum expansion without engine rebuilds.

M0–M4 are enough to start collecting real data. Nothing beyond the current milestone is designed in detail before it is needed.
