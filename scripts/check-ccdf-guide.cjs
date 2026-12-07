#!/usr/bin/env node
/* check-ccdf-guide.cjs — re-runnable coverage check for the Claude Certified
   Developer – Foundations (CCDV-F) track.

   Source of truth: scripts/ccdf-guide-terms.json, which lists every term named
   in the objectives of exam guide v1.1 (effective 2026-12-07), per domain.

   For each domain it checks, and prints, three things:
     TAUGHT   every guide term appears in that domain's lesson (English text only;
              the Roman Urdu data-ur attributes are stripped first)
     DRILLED  every guide term appears in at least one question of that domain
              (scenario, options or explanation) in the ccdf-* banks
     BANKS    the domain quiz has 20 questions and the mock matches the real
              paper's shape (70 questions, 12/14/6/7/8/10/6/7 by domain)

   Run:  npm run check:ccdf     Exits 1 if anything is missing, so "covered"
   can never be claimed without this passing. */

const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TERMS = require('./ccdf-guide-terms.json');
const NAMES = { 1: 'Agents & Workflows', 2: 'Applications & Integration', 3: 'Claude Code',
  4: 'Eval, Testing & Debugging', 5: 'Model Selection & Optimization',
  6: 'Prompt & Context Engineering', 7: 'Security & Safety', 8: 'Tools & MCP' };
const MOCK_SHAPE = { 1: 12, 2: 14, 3: 6, 4: 7, 5: 8, 6: 10, 7: 6, 8: 7 };

const strip = html => html
  .replace(/\sdata-ur="[^"]*"/g, ' ')        // drop the Roman Urdu copy
  .replace(/<script[\s\S]*?<\/script>/g, m => m.replace(/<[^>]+>/g, ' '))
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ').toLowerCase();
const has = (text, term) => text.includes(term.toLowerCase());

// Every ccdf question, grouped by domain.
const QDIR = path.join(ROOT, 'exams', 'questions');
const byDomain = {}; const banks = {};
fs.readdirSync(QDIR).filter(f => /^ccdf-.*\.json$/.test(f) && !/^ccdf-day-/.test(f)).forEach(f => {
  const data = JSON.parse(fs.readFileSync(path.join(QDIR, f), 'utf8'));
  banks[data.meta.id] = data.questions;
  data.questions.forEach(q => {
    const text = [q.scenario, ...(q.options || []), q.explain].join(' ').toLowerCase();
    (byDomain[q.domain] = byDomain[q.domain] || []).push(text);
  });
});

let problems = 0, taught = 0, drilled = 0, total = 0;
for (const d of Object.keys(NAMES)) {
  const { lesson, terms } = TERMS[d];
  const file = path.join(ROOT, 'src', 'content-html', 'lessons', lesson);
  const lessonText = fs.existsSync(file) ? strip(fs.readFileSync(file, 'utf8')) : null;
  const qText = (byDomain[d] || []).join(' \n ');
  const notTaught = lessonText === null ? terms : terms.filter(t => !has(lessonText, t));
  const notDrilled = terms.filter(t => !has(qText, t));
  total += terms.length; taught += terms.length - notTaught.length; drilled += terms.length - notDrilled.length;
  const quiz = banks['ccdf-d' + d];
  const bankMsg = quiz ? `${quiz.length} quiz q` : 'NO QUIZ BANK';
  const ok = !notTaught.length && !notDrilled.length && quiz && quiz.length === 20;
  if (!ok) problems++;
  console.log(`${ok ? '✔' : '✘'} D${d} ${NAMES[d]} — taught ${terms.length - notTaught.length}/${terms.length}, ` +
    `drilled ${terms.length - notDrilled.length}/${terms.length}, ${bankMsg}, ${(byDomain[d] || []).length} questions in all banks`);
  if (lessonText === null) console.log(`    lesson file missing: ${lesson}`);
  else if (notTaught.length) console.log(`    not taught: ${notTaught.join(', ')}`);
  if (notDrilled.length) console.log(`    not drilled: ${notDrilled.join(', ')}`);
}

const mock = banks['ccdf-mock-01'];
if (!mock) { problems++; console.log('✘ mock: exams/questions/ccdf-mock-01.json is missing'); }
else {
  const got = {}; mock.forEach(q => { got[q.domain] = (got[q.domain] || 0) + 1; });
  const bad = Object.keys(MOCK_SHAPE).filter(d => (got[d] || 0) !== MOCK_SHAPE[d]);
  if (mock.length !== 70 || bad.length) {
    problems++;
    console.log(`✘ mock: ${mock.length} questions; wrong count in domain(s) ${bad.join(', ') || '-'} ` +
      `(want ${Object.values(MOCK_SHAPE).join('/')}, got ${Object.keys(MOCK_SHAPE).map(d => got[d] || 0).join('/')})`);
  } else console.log(`✔ mock: 70 questions, ${Object.values(MOCK_SHAPE).join('/')} by domain`);
}

const allQ = Object.values(banks).reduce((a, q) => a + q.length, 0);
console.log(`\nCCDV-F: taught ${taught}/${total} guide terms · drilled ${drilled}/${total} · ${Object.keys(banks).length} banks · ${allQ} questions`);
if (problems) { console.log(`${problems} problem(s).`); process.exit(1); }
