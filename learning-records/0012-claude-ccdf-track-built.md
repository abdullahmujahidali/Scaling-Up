# 0012 — Pivot to Claude Certified Developer – Foundations; track built

**Date:** 2026-11-29
**Status:** Active — follows the AIF-C01 pass (722, 2026-11-26)

## What changed

On 2026-11-27 the team lead added Abdullah to the Anthropic Partner Network and
asked for **Claude Certified Developer – Foundations (CCDV-F)**. This becomes the
active mission ([MISSION-CLAUDE.md](../MISSION-CLAUDE.md)). CLF-C02 and DVA-C02
stay built and wait.

## A near miss worth recording

The link first opened was the **Associate – Foundations** prep path, not the
Developer one. The names are almost the same. Associate is for consultants and
sellers (99 USD, 8 short lessons); Developer is for engineers (125 USD, 5 modules,
about 13 hours). The cert the team lead sent is Developer. Check the exam code
(**CCDV-F**) on the registration page, not the page title.

## Scope source and a date trap

The exam is re-issued on **2026-12-07**. Two guides exist; this track follows
**v1.1** (effective 7 December): 70 questions (60 scored), 120 minutes, 720/1000,
eight domains weighted 17/20/8/10/12/15/8/10.

## How the content was sourced

1. The exam guide v1.1 was read in full; every term its objectives name is listed
   in `scripts/ccdf-guide-terms.json`.
2. All five modules of the official prep course were read from the page source
   (not by clicking through, so no quiz was submitted and no module marked
   complete). A script counted screens and characters for modules 2–5:
   29 / 22 / 23 / 25 screens. Notes are in `course-notes/` (git-ignored).
3. Checking the guide terms against the course notes found 108 of 155 word for
   word. The real gaps in the course — taken from official docs instead — are:
   grounding with citations and "not found"; workspace vs admin keys and
   server-side proxying; headless mode, surfaces and built-in commands; the named
   failure modes and golden sets; cache breakpoint patterns; tool response shaping
   and execution side; Agent SDK hooks.

## What the course teaches that shapes every lesson

The course is organised around one idea: **development hides the failures that
production reveals**. Each topic is a production failure plus the one decision that
prevents it, and its "watch out" stories all end the same way — the symptom pointed
at the wrong layer:

- tool selection got worse after turn 8 → the context window was full, not the schema;
- a validation error on a retry → a half-built `tool_use` from a dropped stream;
- a parser `KeyError` in production → an unpinned model alias moved;
- a rule in CLAUDE.md was ignored → the file had grown to 847 lines (dilution);
- an agent wrote a file nobody asked for → the instruction came from a fetched page.

So the lessons and quizzes train one habit: **name the cause before choosing the fix.**

## What was built

| Piece | Where |
|---|---|
| Hub | `src/content-html/ccdf-index.html` |
| Lessons D1–D8 | `src/content-html/lessons/0068…0075-ccdf-*.html` |
| Domain quizzes (8 × 20, hard) | `exams/questions/ccdf-d1…d8.json` |
| Full mock (70 q, 120 min) | `exams/questions/ccdf-mock-01.json` |
| Quiz hub | `src/content-html/ccdf-quizzes.html` |
| Trigger sheet | `src/content-html/reference/ccdf-triggers.html` |
| Builder support | `exams/build.cjs` — cert `ccdf`, `meta.focusDomain` for one-domain banks |
| Coverage check | `npm run check:ccdf` |

## Rule carried forward

AIF mock scores ran about 70 points above the real result. For CCDV-F the booking
bar is **800+ on the mock**, not 720.
