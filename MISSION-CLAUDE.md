# Mission: Pass Claude Certified Developer – Foundations (CCDV-F)

> Active mission as of 2026-11-29. AIF-C01 was passed on 2026-11-26 (722).
> CLF-C02 and DVA-C02 are not cancelled; their tracks stay built and wait.
> See [learning record 0012](./learning-records/0012-claude-ccdf-track-built.md).

## Why

On 2026-11-27 the team lead (Abdullah Ajmal) added Abdullah to the Anthropic
Partner Network and asked him to take **Claude Certified Developer – Foundations**.
The partner-only prep course and the exam registration live at
`anthropic-partners.skilljar.com`.

Abdullah uses Claude Code every day. He has built much less directly on the
Messages API and the Agent SDK. So about half the exam is home ground and half is new.

## The exam (exam guide v1.1, effective 2026-12-07)

| | |
|---|---|
| Code | CCDV-F |
| Questions | 70 (60 scored, 10 unscored) |
| Time | 120 minutes |
| Format | Scenario multiple choice; each item says how many answers to pick |
| Pass | 720 / 1000 |
| Fee | 125 USD |
| Delivery | Pearson VUE, online proctored or test centre |
| Valid | 12 months, then a free non-proctored renewal |
| Retakes | wait 14 days, then 30, then 90; max four attempts in twelve months |

| Domain | Weight |
|---|---|
| 1 Agents and Workflows | 17% |
| 2 Applications and Integration | 20% |
| 3 Claude Code | 8% |
| 4 Eval, Testing, and Debugging | 10% |
| 5 Model Selection and Optimization | 12% |
| 6 Prompt and Context Engineering | 15% |
| 7 Security and Safety | 8% |
| 8 Tools and MCP | 10% |

**The exam changes on 2026-12-07.** Exams through 6 December use guide v1.0. This
track is built on v1.1. Re-check the guide before booking if the date moves.

## What kind of exam this is

Not "which service?". Each question shows a broken or under-specified system and
four plausible engineering fixes. The right answer fixes the **cause**, not the
symptom. Typical wrong answers: raise `max_tokens`, retry, add a line to the system
prompt, switch model, add another tool.

## Sources, in order of authority

1. **The exam guide v1.1** — defines scope. `scripts/ccdf-guide-terms.json` lists
   every term its objectives name; `npm run check:ccdf` checks lessons and banks
   against it.
2. **The official prep course** (5 modules, about 13 hours) — same authors as the
   exam, so its framing is what the exam rewards. Private notes on all five modules
   are in `course-notes/` (git-ignored: the course is partner-only and this site is
   public; lessons restate the ideas in our own words).
3. **Official docs** (platform.claude.com/docs, code.claude.com/docs,
   modelcontextprotocol.io) — for what the course does not cover: citations and
   "not found" grounding, workspace vs admin keys, headless mode and surfaces, the
   named failure modes, cache breakpoint patterns, tool response shaping, Agent SDK hooks.

## How the track is built

- One lesson per domain, numbered by the guide's domain (D1–D8), studied in weight
  order: D2, D1, D6, D5, D4, D8, D3, D7.
- One hard 20-question quiz per domain (`ccdf-d1` … `ccdf-d8`) and one
  70-question / 120-minute mock at the real domain weights (`ccdf-mock-01`).
- A trigger sheet: symptom → cause → fix.

## Rules carried over from AIF

- **Mocks ran about 70 points above the real AIF score.** Target 800+ here, not 720.
- Quizzes are harder than the exam and carry no length or position tell
  (`"hard": true`; the builder enforces it).
- English is the binding constraint: plain sentences, and an "Exam English" box in
  every lesson. Questions stay in English; explanations have Roman Urdu in simple
  everyday words.
- Never claim coverage without `npm run check:ccdf` passing.

## Still to do

- Exam date not set. A day-by-day plan follows the date.
- The guide recommends building one real tool-using agent (custom tool or MCP server,
  structured output, prompt caching, an eval on a golden set, deterministic guardrails).
  Not started.
- Only one mock exists. Add more after the first attempt shows the weak domains.
