# Notes & Preferences

## ⚠️ ACTIVE MISSION (as of 2026-11-29): Claude Certified Developer – Foundations (CCDV-F)

AIF-C01 was **passed on 2026-11-26 (722)**. The team lead then asked for the Claude
developer cert. See [MISSION-CLAUDE.md](./MISSION-CLAUDE.md) and
[record 0012](./learning-records/0012-claude-ccdf-track-built.md). The CLF/AIF/DVA
notes below stay true for those tracks.

- **Scope = exam guide v1.1 (effective 2026-12-07).** `npm run check:ccdf` checks every
  guide term is taught in its lesson and drilled in a bank (155/155 on 2026-11-30).
  Re-run after touching any CCDV-F lesson or bank.
- **It is a debugging exam.** Questions show a broken system and four plausible fixes;
  the answer fixes the cause. Teach "name the cause first".
- **He uses Claude Code daily** — never teach its basics. The API detail (stream events,
  stop reasons, error classes, cache breakpoints, Agent SDK) is the new part.
- **Builder:** `meta.cert: "ccdf"`; a one-domain bank sets `meta.focusDomain`.
- **`course-notes/` is git-ignored on purpose** (partner-only course, public site).
  Never paste course text into a lesson; restate it.
- **Booking bar: 800+ on the mock**, because AIF mocks ran ~70 points high.
- Some facts in the lessons rest on the course only, or are our reading of an undefined
  guide phrase (listed in the 2026-11-30 session report): Managed Agents and ZDR/HIPAA,
  "layered/rolling" cache breakpoints, "application boundary", server-side proxying.

---

## ⚠️ ACTIVE MISSION (as of 2026-08-03): TWO exams — CLF-C02 **and** AIF-C01

The system design track below is **paused**. The team lead asked for **both
Foundational certs together**: Cloud Practitioner and AI Practitioner, studied
**in parallel**, DVA-C02 later. See
[record 0009](./learning-records/0009-pivot-to-foundational-certs-and-astro.md)
for the pivot and [record 0010](./learning-records/0010-clf-track-built.md) for
both tracks as built.

**⚠️ The "never teach basics" rule is AWS-only — it does NOT apply to AI.** He
has hands-on AWS but said of AI: *"barely any — mostly new to me."* So AIF
lessons build vocabulary from zero and assume nothing. CLF lessons still skip
fundamentals.

**AIF has two question types CLF lacks:** **Ordering** and **Matching**, with
**no partial credit** — every element must be right. Teach sequences (the AI/ML
lifecycle) as sequences, not lists.

**Book CLF first, AIF a few weeks later.** CLF's security/pricing material feeds
AIF Domain 5 (14% of AIF is CLF content); the dependency does not run the other
way.

**Coverage: 100% on BOTH certs, taught AND drilled — `npm run check:clf` and
`npm run check:aif`.** The old claim here ("112 services, verified by script")
was wrong: the list has **127**, no script existed, and 18 were missing. Audited
2026-08-12/13. CLF gaps closed by lessons **C8/C9/C10** + banks **clf-08/09/10**;
AIF was worse (**25/49 services taught**) and closed by lesson **I5** + bank
**aif-09**. The checker reports CLF 127/127 services · 22/22 concepts · 22/22
drilled, and AIF 49/49 · 39/39 · 39/39. The RETRIEVAL section is the one that
catches "taught but never asked" — it found the 7 Rs (CLF) and Transformer,
Kendra, Glacier (AIF). **Re-run both after touching any lesson or bank.**
Totals: CLF 10 quizzes + mock = 265 q; AIF 9 quizzes + mock = 245 q. See
[record 0011](./learning-records/0011-coverage-audit-against-maarek-deck.md).
CLF C1–C10 covers all 4 domains, AIF I1–I5 covers all 5,

**Rule: never assert coverage without a committed script that reproduces it.**
The "112 services, verified by script" line was asserted, propagated into
NOTES.md *and* into lesson C7's own text, then trusted for nine days. A claim
that cannot be re-run silently rots. Same for any "100% / nothing is missing"
phrasing in a lesson.

**⚠️ `exams/build.js` is now `exams/build.cjs`** — `package.json` has
`"type": "module"`, which breaks CommonJS `.js`. The builder is multi-cert
(`meta.cert` = `dva`|`clf`|`aif`, DVA is the default); DVA keeps its exact
65-question 21/17/15/12 validation while quizzes are checked proportionally.
Regenerate with `npm run exams`; never hand-edit `exams/*.html`.

**Ordering and matching ARE supported** (added 2026-08-03). Set `type:
'ordering'` (correct = the required order of option indices) or `type:
'matching'` (`prompts` + one correct index each). Both score all-or-nothing like
the real exam, and a partly-filled one counts as unanswered so the palette never
misleads. Matching uses selects, not drag-and-drop, so it works on a phone.

**Do not tell the learner he has made progress on DVA.** He has not started it.
The "88% complete" figure in record 0008 refers to a *Udemy course*, and stating
it as exam progress is a false claim about work he has not done — he corrected
this directly. What is true: hands-on AWS from his day job, and billing/pricing
is the domain that work never exposes him to.

**ESL +30 minutes** — AWS gives non-native English speakers 30 extra minutes on
request, free, requested once, applies to every future exam. Must be requested
*before* booking. Given the English constraint below, this is the single biggest
lever in the mission.

**⚠️ Support plans: the exam guide disagrees with the AWS website.** AWS
restructured its plans in Dec 2025 (Business Support+, Unified Operations) and
retires Developer/Business/Enterprise On-Ramp on 1 Jan 2027. The CLF-C02 exam
guide still tests the **old** ladder. Teach the old names; the live pricing page
will mislead him. Full detail and the re-verify instruction in
[record 0010](./learning-records/0010-clf-track-built.md).

### AWS-track rules (in addition to everything below)

- **English is the binding constraint.** Learner said directly: *"i am not that good at
  english so you have to help me with it."* AWS questions are long and wordy by design.
  Teach the *English of the exam* in every lesson, not just the AWS content.
- **Practice questions stay in ENGLISH.** The real exam is English-only, so drilling in
  Roman Urdu would train an unusable skill. Roman Urdu is for the *explanation* and the
  teaching prose — via the normal `data-ur` toggle, which stays on everything.
- **He has real AWS hands-on experience.** Never teach "what is a server" or basic
  concepts. Teach: the exact numbers/limits, AWS's *opinions* about best practice, and
  the traps. The gap is exam technique, not AWS familiarity.
- **Lean on the Django/Celery bridge** the same way the system design track leans on
  Django — "you already do this at work, AWS just calls it something else."
- **Optimise for passing, not completeness.** Externally motivated + time-pressured.
  Depth for its own sake is off-mission here.
- Uses `assets/exam.css` in addition to `lesson.css`. Exam questions are deliberately
  styled to look dense/grey like the real thing, not friendly like `.quiz`.
- Content spine = Stephane Maarek's Udemy DVA-C02 course (88% done). This workspace is
  the retention + exam-technique layer on top, not a replacement.

## Learner profile
- Backend engineer, strong Python + Django. Has built real apps with the ORM, migrations, request/response cycle.
- Self-rates as weak across all four system design areas (databases, scaling/caching, distributed theory, async/messaging) — but Django gives a head start on database and request-handling intuition. Use that bridge constantly: "you already know X from Django, here's how it generalizes."

## How they want to be taught
- Simple, plain English. Human tone. Not too lengthy, not too short.
- Wants ALL of: quizzes/active recall, real-world scenarios ("traffic 10x'd"), diagrams/visuals, tradeoff drills.
- Goal blends interview prep + on-the-job architecture + promotion. Frame lessons so they serve all three: teach the concept, then show both "how this comes up in an interview" and "how this bites you at work."

## Teaching approach
- Each lesson: one tangible win, in their zone of proximal development.
- Lean on the Django bridge to lower difficulty during knowledge acquisition.
- Use desirable difficulty for skills: retrieval practice, spacing (revisit prior concepts), interleaving (mix related ideas in drills).
- Every lesson ends with a primary source + a reminder to ask me (the teacher) followup questions.

## Lesson design rules (HARD constraints — learner struggled when violated)
- **ONE concept per lesson.** Never pack 2-3 big ideas into one page. Lesson 2's original version (consistency + failover + nines math) was too much — learner said "too much at once." Split dense Primer sections across multiple short lessons.
- **Analogy-first.** Learner learns best from a simple everyday (non-tech) analogy, THEN map each part of the analogy to the technical concept, THEN the Django/work example. Order: analogy → mechanism → real example.
- Speed of coverage is not the goal. A learner who deeply gets one idea > a learner who skimmed three.

## Steering decisions (learner stated these directly)
- **Path: follow ONE source in order.** Learner does NOT want me choosing topics top-down. March through a single resource section by section. Default spine = the System Design Primer (already started it: Consistency & Availability). Confirm the source with them; don't free-style a curriculum.
- **The real goal is RETENTION, not coverage.** Learner self-describes as forgetting things easily, and worries AI is eroding their recall. They want lessons that "stick after one read." Reframe: nothing sticks from one read — so BUILD SPACED RETRIEVAL INTO THE COURSE. Every new lesson opens with a ~30-sec recall of the previous lesson(s). Learner should never have to organize their own review; the course spaces it for them.
- **System design specifically must live in THEIR head, not the AI's.** They lean on AI for coding (fine), but design judgment is what they carry into interviews / design reviews / promotion conversations — can't be outsourced. So weight lessons toward retrieval + reasoning-out-loud over info-dumps.
- Difficulty calibration: TBD — learner hadn't finished Lesson 1 when asked. Revisit after they've done a couple.

## Open threads / next ideas
- Glossary will be important here (CAP, sharding, replication, idempotency, etc.) — build it as terms are genuinely understood, not on first exposure.
- Lesson 1 candidate: the system design interview FRAMEWORK itself — gives an immediate interview win and a scaffold to hang every later lesson on.
