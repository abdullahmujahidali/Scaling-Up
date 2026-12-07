/* exam-engine.js — mock-exam and quiz runner for every AWS track (DVA, CLF, AIF).
   Every exam page is just a data file (QUESTIONS array + EXAM_META) plus this script.

   WHAT IT DOES
   - Real exam conditions: one question at a time, a countdown, flag for review.
   - No feedback during the exam. Feedback is the whole point of the REVIEW screen after.
   - Scores on the AWS scale (100-1000) and per-domain, so weak areas surface. The pass
     mark, domain names and weightings come from EXAM_META (DVA 720; CLF/AIF 700),
     defaulting to the DVA values when absent.
   - Saves progress to localStorage, so closing the tab mid-exam doesn't lose the attempt.
   - Records the best score per exam so the hub page can show progress.

   QUESTION FORMAT (in each exam file):
     { id: 1,
       domain: 1,                       // 1..4 (DVA/CLF) or 1..5 (AIF); per-domain scoring
       multi: false,                    // true => "choose TWO/THREE", checkboxes not radios
       scenario: 'HTML string',
       scenarioUr: 'Roman Urdu',        // optional; shown when Urdu mode is on
       options: ['a','b','c','d'],
       correct: [1],                    // zero-based indices
       explain: 'why the right answer is right AND the others are wrong',
       explainUr: 'Roman Urdu'          // optional
     }

   AIF also uses two extra types, which AWS scores all-or-nothing:
     type: 'ordering'   options are the steps; `correct` is the required ORDER
                        of option indices, e.g. correct: [2,0,3,1]
     type: 'matching'   `prompts` are the left-hand items; `correct[i]` is the
                        option index that pairs with prompts[i]
   Both are graded strictly — every position must match to earn the mark.
   Practice questions stay in ENGLISH on purpose — the real exam is English-only.
   Roman Urdu is available for explanations, where it helps comprehension not muscle memory. */

(function () {
  'use strict';

  if (typeof QUESTIONS === 'undefined' || typeof EXAM_META === 'undefined') return;

  // Pass mark and domain labels differ per certification: DVA passes at 720,
  // CLF and AIF at 700, and each has its own domain names and weightings. The
  // build writes these into EXAM_META; the DVA values remain the fallback so
  // any older page without them keeps behaving exactly as before.
  var PASS_SCORE = EXAM_META.pass || 720;
  var SCALE_MIN = 100, SCALE_MAX = 1000;
  var DOMAIN_NAMES = EXAM_META.domainNames || {
    1: 'Development with AWS Services',
    2: 'Security',
    3: 'Deployment',
    4: 'Troubleshooting & Optimization'
  };
  var DOMAIN_WEIGHTS = EXAM_META.domainWeights || { 1: 32, 2: 26, 3: 24, 4: 18 };

  var STORE_PROGRESS = 'dva-exam-progress-' + EXAM_META.id;
  var STORE_RESULTS  = 'dva-exam-results';

  var state = {
    idx: 0,
    answers: {},            // qIndex -> array of selected option indices
    flagged: {},            // qIndex -> true
    startedAt: null,
    endsAt: null,
    submitted: false,
    reviewFilter: 'all',
    learn: false,           // Learn mode: feedback right after each answer, no time limit
    checked: {}             // qIndex -> true once Learn mode has revealed the answer
  };

  // ---------- storage helpers (all wrapped: private browsing can throw) ----------
  function save() {
    try { localStorage.setItem(STORE_PROGRESS, JSON.stringify(state)); } catch (e) {}
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_PROGRESS);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }
  function clearProgress() {
    try { localStorage.removeItem(STORE_PROGRESS); } catch (e) {}
  }
  function recordResult(res) {
    try {
      var all = JSON.parse(localStorage.getItem(STORE_RESULTS) || '{}');
      var prev = all[EXAM_META.id];
      // Keep the BEST attempt, but always update attempt count and last date.
      all[EXAM_META.id] = {
        best: (prev && prev.best > res.scaled) ? prev.best : res.scaled,
        last: res.scaled,
        attempts: (prev ? prev.attempts : 0) + 1,
        passed: (prev && prev.passed) || res.scaled >= PASS_SCORE,
        when: new Date().toISOString().slice(0, 10)
      };
      localStorage.setItem(STORE_RESULTS, JSON.stringify(all));
    } catch (e) {}
  }

  function isUrdu() {
    return document.documentElement.getAttribute('data-lang') === 'ur';
  }

  // ---------- question types ----------
  // 'single' / 'multi'  — options + correct indices (the original two types)
  // 'ordering'          — put q.options into the right sequence; the answer is
  //                       an ordered array of option indices, and q.correct is
  //                       the required order.
  // 'matching'          — pair each q.prompts[i] with an option; the answer is
  //                       an array where answer[i] is the option index chosen
  //                       for prompt i, and q.correct holds the right indices.
  // AWS awards NO partial credit on ordering and matching, so both are scored
  // strictly: every position must match.
  function typeOf(q) {
    if (q.type) return q.type;
    return q.multi ? 'multi' : 'single';
  }

  // ---------- scoring ----------
  function isCorrect(qi) {
    var q = QUESTIONS[qi];
    var given = state.answers[qi] || [];
    var t = typeOf(q);

    if (t === 'ordering' || t === 'matching') {
      // Order matters, and every slot must be filled and exact.
      if (given.length !== q.correct.length) return false;
      for (var i = 0; i < q.correct.length; i++) {
        if (given[i] !== q.correct[i]) return false;
      }
      return true;
    }

    var g = given.slice().sort().join(',');
    var want = q.correct.slice().sort().join(',');
    return g === want && g !== '';
  }

  function computeResult() {
    var correct = 0, byDomain = {};
    // Seed from DOMAIN_NAMES rather than a fixed 1..4 range — AIF has five
    // domains, so a hardcoded loop would silently drop Domain 5 from scoring.
    Object.keys(DOMAIN_NAMES).forEach(function (d) { byDomain[d] = { correct: 0, total: 0 }; });

    QUESTIONS.forEach(function (q, i) {
      var d = q.domain || 1;
      byDomain[d].total++;
      if (isCorrect(i)) { correct++; byDomain[d].correct++; }
    });

    var pct = correct / QUESTIONS.length;
    // AWS reports 100–1000 scaled. Real scaling is proprietary; this is a linear
    // approximation, which is honest enough for practice and keeps 720 ≈ 72%.
    var scaled = Math.round(SCALE_MIN + pct * (SCALE_MAX - SCALE_MIN));

    return {
      correct: correct,
      total: QUESTIONS.length,
      pct: pct,
      scaled: scaled,
      passed: scaled >= PASS_SCORE,
      byDomain: byDomain
    };
  }

  // ---------- timer ----------
  var timerHandle = null;
  function startTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = setInterval(tickTimer, 1000);
    tickTimer();
  }
  function tickTimer() {
    if (state.submitted) return;
    if (state.learn) {
      var used = Math.floor((Date.now() - state.startedAt) / 1000);
      var te = document.getElementById('exam-timer');
      if (te) {
        te.textContent = '📘 Learn · ' + Math.floor(used / 60) + ':' + (used % 60 < 10 ? '0' : '') + (used % 60);
        te.className = 'exam-timer';
      }
      return;
    }
    var left = Math.max(0, Math.floor((state.endsAt - Date.now()) / 1000));
    var el = document.getElementById('exam-timer');
    if (el) {
      var m = Math.floor(left / 60), s = left % 60;
      el.textContent = m + ':' + (s < 10 ? '0' : '') + s;
      el.className = 'exam-timer' + (left < 300 ? ' danger' : left < 900 ? ' warn' : '');
    }
    if (left <= 0) {
      clearInterval(timerHandle);
      submitExam(true);
    }
  }

  // ---------- rendering: the exam itself ----------
  function renderQuestion() {
    var q = QUESTIONS[state.idx];
    var root = document.getElementById('exam-body');
    var sel = state.answers[state.idx] || [];
    var needed = q.correct.length;

    var t = typeOf(q);
    var body, note = '';

    if (t === 'ordering') {
      // Click options in sequence; a numbered badge shows the position chosen.
      // Clicking a chosen option again removes it and renumbers the rest.
      note = '<p class="multi-note">Click the steps in the correct order. ' +
             'Click again to remove. <strong>All must be correct — there is no partial credit.</strong></p>';
      body = '<div class="eopts">' + q.options.map(function (opt, i) {
        var pos = sel.indexOf(i);
        var on = pos !== -1;
        return '<button class="eopt' + (on ? ' selected' : '') + '" data-i="' + i + '">' +
                 '<span class="eopt-mark">' + (on ? (pos + 1) : '○') + '</span>' +
                 '<span class="eopt-text">' + opt + '</span>' +
               '</button>';
      }).join('') + '</div>' +
      '<p class="multi-note">' + sel.length + ' of ' + q.options.length + ' placed.</p>';

    } else if (t === 'matching') {
      // One dropdown per prompt. Selects work well with a keyboard and on mobile,
      // where drag-and-drop would be unusable.
      note = '<p class="multi-note">Match each item to its answer. ' +
             '<strong>All pairs must be correct — there is no partial credit.</strong></p>';
      body = '<div class="ematch">' + q.prompts.map(function (pr, pi) {
        var chosen = (sel[pi] === undefined || sel[pi] === null) ? '' : sel[pi];
        var opts = ['<option value="">— choose —</option>'].concat(
          q.options.map(function (opt, oi) {
            return '<option value="' + oi + '"' + (String(chosen) === String(oi) ? ' selected' : '') +
                   '>' + opt + '</option>';
          })).join('');
        return '<div class="ematch-row">' +
                 '<div class="ematch-prompt">' + pr + '</div>' +
                 '<select class="ematch-select" data-p="' + pi + '">' + opts + '</select>' +
               '</div>';
      }).join('') + '</div>';

    } else {
      body = '<div class="eopts">' + q.options.map(function (opt, i) {
        var on = sel.indexOf(i) !== -1;
        return '<button class="eopt' + (on ? ' selected' : '') + '" data-i="' + i + '">' +
                 '<span class="eopt-mark">' + (q.multi ? (on ? '☑' : '☐') : (on ? '●' : '○')) + '</span>' +
                 '<span class="eopt-text">' + opt + '</span>' +
               '</button>';
      }).join('') + '</div>';
      note = q.multi
        ? '<p class="multi-note">Choose ' + (needed === 2 ? 'TWO' : needed === 3 ? 'THREE' : needed) + '.</p>'
        : '';
    }

    var feedback = '';
    if (state.learn && state.checked[state.idx]) {
      var ok = isCorrect(state.idx);
      body = '';
      note = '';
      feedback = '<div class="review-item learn-feedback ' + (ok ? 'ok' : 'no') + '">' +
        '<div class="review-head"><span class="rv">' + (ok ? '✔ Correct!' : '✘ Not quite') + '</span></div>' +
        '<ul class="review-opts">' + reviewOptionsHtml(q, state.idx) + '</ul>' +
        '<div class="review-explain"' + (q.explainUr ? ' data-ur="' + q.explainUr.replace(/"/g, '&quot;') + '"' : '') +
          '><strong>Why:</strong> ' + explainHtml(q, state.idx, ok) + '</div>' +
        whyUrHtml(q) +
        (state.idx < QUESTIONS.length - 1
          ? '<button class="btn-primary learn-next" id="learn-next">Next question →</button>'
          : '<button class="btn-primary learn-next" id="learn-finish">See my results →</button>') +
      '</div>';
    } else if (state.learn && t !== 'single') {
      // Single answers are checked on click; the others need a deliberate check
      // so a half-built order or match is not marked wrong mid-way.
      body += '<button class="btn-primary learn-check" id="learn-check"' +
              (isAnswered(state.idx) ? '' : ' disabled') + '>Check answer ✓</button>';
    }

    // Optional hint (review banks only): a nudge toward the rule, shown on
    // request before answering. Hidden once Learn mode reveals the answer.
    var hint = '';
    if (q.hint && !(state.learn && state.checked[state.idx]) && !state.submitted) {
      state.hints = state.hints || {};
      hint = state.hints[state.idx]
        ? '<div class="exam-hint"><strong>💡 Hint:</strong> ' + q.hint + '</div>'
        : '<button class="flag-btn" id="hint-btn" style="margin:0 0 12px">💡 Show hint</button>';
    }

    root.innerHTML =
      '<div class="exam-qhead">' +
        '<span class="exam-qnum">Question ' + (state.idx + 1) + ' of ' + QUESTIONS.length + '</span>' +
        '<button class="flag-btn' + (state.flagged[state.idx] ? ' on' : '') + '" id="flag-btn">' +
          (state.flagged[state.idx] ? '🚩 Flagged' : '⚑ Flag for review') +
        '</button>' +
      '</div>' +
      '<div class="exam-scenario">' + q.scenario + '</div>' +
      hint +
      note +
      body +
      feedback;

    var hb = document.getElementById('hint-btn');
    if (hb) hb.addEventListener('click', function () { state.hints[state.idx] = true; save(); renderQuestion(); });
    var lc = document.getElementById('learn-check');
    if (lc) lc.addEventListener('click', function () { checkCurrent(); });
    var ln = document.getElementById('learn-next');
    if (ln) ln.addEventListener('click', function () { state.idx++; save(); renderQuestion(); window.scrollTo(0, 0); });
    var lf = document.getElementById('learn-finish');
    if (lf) lf.addEventListener('click', function () { submitExam(false); });
    if (feedback && window.__applyLang) window.__applyLang();

    root.querySelectorAll('.eopt').forEach(function (b) {
      b.addEventListener('click', function () { pick(parseInt(b.dataset.i, 10)); });
    });
    root.querySelectorAll('.ematch-select').forEach(function (s) {
      s.addEventListener('change', function () {
        var cur = (state.answers[state.idx] || []).slice();
        // Keep the array dense so length checks in isCorrect() stay meaningful.
        while (cur.length < q.prompts.length) cur.push(null);
        cur[parseInt(s.dataset.p, 10)] = s.value === '' ? null : parseInt(s.value, 10);
        state.answers[state.idx] = cur;
        save(); renderPalette();
        var btn = document.getElementById('learn-check');
        if (btn) btn.disabled = !isAnswered(state.idx);
      });
    });
    document.getElementById('flag-btn').addEventListener('click', function () {
      state.flagged[state.idx] = !state.flagged[state.idx];
      save(); renderQuestion(); renderPalette();
    });

    document.getElementById('prev-btn').disabled = state.idx === 0;
    document.getElementById('next-btn').disabled = state.idx === QUESTIONS.length - 1;
    renderPalette();
  }

  function checkCurrent() {
    if (!isAnswered(state.idx)) return;
    state.checked[state.idx] = true;
    save(); renderQuestion();
  }

  function pick(i) {
    if (state.learn && state.checked[state.idx]) return;
    var q = QUESTIONS[state.idx];
    var sel = state.answers[state.idx] || [];
    var t = typeOf(q);
    if (t === 'ordering') {
      // Append to the sequence, or remove it (the rest renumber automatically).
      var op = sel.indexOf(i);
      if (op === -1) sel = sel.concat([i]);
      else sel = sel.filter(function (x) { return x !== i; });
    } else if (q.multi) {
      var at = sel.indexOf(i);
      if (at === -1) sel = sel.concat([i]); else sel = sel.filter(function (x) { return x !== i; });
    } else {
      sel = [i];
    }
    state.answers[state.idx] = sel;
    if (state.learn && t === 'single') state.checked[state.idx] = true;
    save();
    renderQuestion();
  }

  // A question counts as answered only when it is COMPLETE — a half-finished
  // ordering or matching question would otherwise look done in the palette and
  // score zero, which is exactly the surprise we want to avoid.
  function isAnswered(i) {
    var q = QUESTIONS[i];
    var a = state.answers[i];
    if (!a || !a.length) return false;
    var t = typeOf(q);
    if (t === 'ordering') return a.length === q.options.length;
    if (t === 'matching') {
      if (a.length !== q.prompts.length) return false;
      return a.every(function (x) { return x !== null && x !== undefined; });
    }
    return true;
  }

  function renderPalette() {
    var p = document.getElementById('exam-palette');
    if (!p) return;
    p.innerHTML = QUESTIONS.map(function (q, i) {
      var cls = 'pal';
      if (isAnswered(i)) cls += ' answered';
      if (state.learn && state.checked[i]) cls += isCorrect(i) ? ' pal-ok' : ' pal-no';
      if (state.flagged[i]) cls += ' flagged';
      if (i === state.idx) cls += ' current';
      return '<button class="' + cls + '" data-i="' + i + '">' + (i + 1) + '</button>';
    }).join('');
    p.querySelectorAll('.pal').forEach(function (b) {
      b.addEventListener('click', function () {
        state.idx = parseInt(b.dataset.i, 10); save(); renderQuestion();
      });
    });

    var answered = QUESTIONS.filter(function (_, i) { return isAnswered(i); }).length;
    var c = document.getElementById('answered-count');
    if (c) {
      if (state.learn) {
        var done = Object.keys(state.checked).length;
        var right = Object.keys(state.checked).filter(function (k) { return isCorrect(+k); }).length;
        c.textContent = right + ' / ' + done + ' correct so far · ' + done + ' of ' + QUESTIONS.length + ' done';
      } else {
        c.textContent = answered + ' / ' + QUESTIONS.length + ' answered';
      }
    }
  }

  // ---------- rendering: results ----------
  function submitExam(auto) {
    var answered = QUESTIONS.filter(function (_, i) { return isAnswered(i); }).length;

    if (!auto && answered < QUESTIONS.length) {
      var miss = QUESTIONS.length - answered;
      if (!confirm(miss + ' question' + (miss > 1 ? 's are' : ' is') +
                   ' unanswered. Blank answers score as wrong — there is no penalty for ' +
                   'guessing, so it is always better to guess.\n\nSubmit anyway?')) return;
    }

    state.submitted = true;
    if (timerHandle) clearInterval(timerHandle);

    var res = computeResult();
    recordResult(res);
    clearProgress();
    renderResults(res);
    window.scrollTo(0, 0);
  }

  function renderResults(res) {
    document.getElementById('exam-live').style.display = 'none';
    var root = document.getElementById('exam-results');
    root.style.display = 'block';

    var timeUsed = Math.round((Date.now() - state.startedAt) / 60000);

    // Iterate the cert's own domain list, not a fixed 1..4 — AIF has five.
    var DOMAIN_IDS = Object.keys(DOMAIN_NAMES).map(Number).sort(function (a, b) { return a - b; });

    var domainRows = DOMAIN_IDS.map(function (d) {
      var b = res.byDomain[d];
      if (!b.total) return '';
      var p = Math.round((b.correct / b.total) * 100);
      var cls = p >= 72 ? 'ok' : p >= 55 ? 'mid' : 'bad';
      return '<tr>' +
        '<td>Domain ' + d + ' · ' + DOMAIN_NAMES[d] + ' <span class="wt">' + DOMAIN_WEIGHTS[d] + '%</span></td>' +
        '<td class="num">' + b.correct + '/' + b.total + '</td>' +
        '<td class="num"><span class="pill ' + cls + '">' + p + '%</span></td>' +
        '<td><div class="bar"><i class="' + cls + '" style="width:' + p + '%"></i></div></td>' +
      '</tr>';
    }).join('');

    // Name the weakest domain explicitly — that's the actionable output of a mock exam.
    var weakest = null, weakestPct = 2;
    DOMAIN_IDS.forEach(function (d) {
      var b = res.byDomain[d];
      if (b.total && (b.correct / b.total) < weakestPct) { weakestPct = b.correct / b.total; weakest = d; }
    });

    var advice;
    if (res.scaled >= 800) {
      advice = 'Strong pass. You are comfortably above the ' + PASS_SCORE + ' line. Keep doing exams to hold this level, ' +
               'and read every explanation below — even for questions you got right by guessing.';
    } else if (res.passed) {
      advice = 'You passed — but ' + res.scaled + ' is close enough to ' + PASS_SCORE + ' that a slightly harder exam form ' +
               'could push you under. Aim for 800+ consistently before booking.';
    } else if (res.scaled >= PASS_SCORE - 100) {
      advice = 'Close. You are within reach of ' + PASS_SCORE + '. Focus on your weakest domain below rather than ' +
               'studying everything again — that is where the fastest points are.';
    } else {
      advice = 'More study needed before booking. Do not treat this as failure — this is exactly what a ' +
               'practice exam is FOR: finding gaps while it is still free to find them.';
    }
    if (weakest) {
      advice += ' Your weakest area is <strong>Domain ' + weakest + ' — ' + DOMAIN_NAMES[weakest] +
                '</strong>; revisit those notes first.';
    }

    root.innerHTML =
      '<div class="result-hero ' + (res.passed ? 'pass' : 'fail') + '">' +
        '<div class="result-verdict">' + (res.passed ? 'PASS' : 'NOT YET') + '</div>' +
        '<div class="result-score">' + res.scaled + '<span>/1000</span></div>' +
        '<div class="result-sub">' + res.correct + ' of ' + res.total + ' correct · ' +
          Math.round(res.pct * 100) + '% · pass mark is ' + PASS_SCORE + ' · ' + timeUsed + ' min used</div>' +
      '</div>' +
      '<div class="result-advice">' + advice + '</div>' +
      '<h2>Score by domain</h2>' +
      '<p class="hint-line">The real exam is compensatory — you only need to pass overall, not each domain. ' +
      'But a weak domain here tells you exactly where to study next.</p>' +
      '<table class="domain-table"><tbody>' + domainRows + '</tbody></table>' +
      '<h2>Review every question</h2>' +
      '<p class="hint-line">This is the most valuable part. Read the explanation for each one you got ' +
      'wrong — and work out <em>why</em>: did you not know the service, or did you misread the question?</p>' +
      '<div class="review-filters">' +
        '<button class="rf active" data-f="all">All ' + res.total + '</button>' +
        '<button class="rf" data-f="wrong">Wrong ' + (res.total - res.correct) + '</button>' +
        '<button class="rf" data-f="flagged">Flagged</button>' +
      '</div>' +
      '<div id="review-list"></div>' +
      '<div class="result-actions">' +
        '<button class="btn-primary" id="copy-mistakes-btn">📋 Copy my mistakes</button> ' +
        '<button class="btn-secondary" id="retake-btn">Retake this exam</button> ' +
        '<a class="btn-secondary" href="../' + (EXAM_META.backTo || 'exams.html') + '">' +
          (EXAM_META.backLabel || 'All exams') + '</a>' +
      '</div>';

    root.querySelectorAll('.rf').forEach(function (b) {
      b.addEventListener('click', function () {
        root.querySelectorAll('.rf').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.reviewFilter = b.dataset.f;
        renderReview();
      });
    });
    document.getElementById('copy-mistakes-btn').addEventListener('click', function () {
      copyText(mistakesText(res), this);
    });
    document.getElementById('retake-btn').addEventListener('click', function () {
      if (confirm('Start this exam again from question 1?')) { clearProgress(); location.reload(); }
    });

    renderReview();
    if (window.__applyLang) window.__applyLang();
  }

  // The answer breakdown shown after submitting, and right after each answer in
  // Learn mode: correct options in green, a wrong choice in red.
  function reviewOptionsHtml(q, i) {
    var sel = state.answers[i] || [];
    var t = typeOf(q);
    var opts;

    if (t === 'ordering') {
      // Show the required sequence. For each slot, say what he actually put
      // there — including "nothing", when the sequence was left incomplete.
      var incomplete = sel.length < q.options.length;
      opts = q.correct.map(function (oi, pos) {
        var theirs = sel[pos];
        var same = theirs === oi;
        var tag;
        if (same) tag = '<span class="tag good">you had this right</span>';
        else if (theirs === undefined || theirs === null) tag = '<span class="tag bad">you placed nothing here</span>';
        else tag = '<span class="tag bad">you put: ' + q.options[theirs] + '</span>';
        return '<li class="' + (same ? 'r-correct' : 'r-wrong') + '">' +
                 '<strong>' + (pos + 1) + '.</strong> ' + q.options[oi] + ' ' + tag +
               '</li>';
      }).join('');
      if (incomplete) {
        opts += '<li class="r-wrong"><em>You placed only ' + sel.length + ' of ' +
                q.options.length + ' items. Ordering questions score zero unless every ' +
                'position is filled and correct.</em></li>';
      }
    } else if (t === 'matching') {
      opts = q.prompts.map(function (pr, pi) {
        var want = q.correct[pi], got = sel[pi];
        var same = got === want;
        var tag = same ? '<span class="tag good">correct</span>'
                       : (got === undefined || got === null
                           ? '<span class="tag bad">you left this blank</span>'
                           : '<span class="tag bad">you chose: ' + q.options[got] + '</span>');
        return '<li class="' + (same ? 'r-correct' : 'r-wrong') + '">' +
                 '<strong>' + pr + '</strong> → ' + q.options[want] + ' ' + tag +
               '</li>';
      }).join('');
    } else {
      opts = q.options.map(function (opt, oi) {
        var right = q.correct.indexOf(oi) !== -1;
        var chose = sel.indexOf(oi) !== -1;
        var cls = right ? 'r-correct' : (chose ? 'r-wrong' : '');
        var tag = right ? '<span class="tag good">correct</span>'
                        : (chose ? '<span class="tag bad">you chose</span>' : '');
        return '<li class="' + cls + '">' + opt + ' ' + tag + '</li>';
      }).join('');
    }

    return opts;
  }

  // A clearer "why" for a wrong answer: a "You chose / Right answer" box, the
  // explanation split into one point per line, the line about HIS choice and
  // the line about the right answer marked, and the Trick in its own box.
  var STOP = ' the and for with that this from into each only more less than your have will what which when they them their there about does make made used uses using just also very most best like over under same other some such data model models amazon aws '.split(' ');
  function words(s) {
    var txt = String(s).replace(/<[^>]+>/g, ' ');
    // Initials of a capitalised name, so "Mean absolute error" also matches "MAE".
    var caps = (txt.match(/\b[A-Z][a-z]+(?:\s+[a-z]+){1,3}/g) || []).map(function (p) {
      return p.split(/\s+/).map(function (w) { return w[0]; }).join('').toLowerCase();
    });
    var list = (txt.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter(function (w) { return w.length >= 3 && STOP.indexOf(w) === -1; })
      .map(function (w) { return w.slice(0, 4); });
    return list.concat(caps.filter(function (c) { return c.length >= 3; }));
  }
  // The sentence that talks about these options: words that appear in THESE
  // options but in none of the others count most. Weak matches are not marked.
  function bestSentence(q, sentences, picked, skip) {
    var others = [];
    q.options.forEach(function (o, oi) { if (picked.indexOf(oi) === -1) others = others.concat(words(o)); });
    var ow = [];
    picked.forEach(function (oi) { ow = ow.concat(words(q.options[oi])); });
    var best = -1, bestScore = 0.99;
    sentences.forEach(function (s, si) {
      if (si === skip) return;
      var sw = words(s), score = 0;
      ow.forEach(function (w) { if (sw.indexOf(w) !== -1) score += others.indexOf(w) === -1 ? 1 : 0.25; });
      if (score > bestScore) { bestScore = score; best = si; }
    });
    return best;
  }
  // Daily drills carry a short Roman Urdu reason (q.whyUr). It is shown under
  // the English explanation in BOTH languages: the learner asked for a short
  // reason in simple Roman Urdu without having to flip the page language.
  function whyUrHtml(q) {
    if (!q.whyUr) return '';
    var safe = String(q.whyUr).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return '<div class="why-ur"><span class="why-ur-tag">Roman Urdu</span> ' +
      safe.replace(/(Yaad rakho:)/, '<strong>$1</strong>') + '</div>';
  }
  function explainHtml(q, i, ok) {
    var raw = String(q.explain);
    var trick = '';
    var tm = raw.match(/\s*Trick:\s*([\s\S]*)$/);
    if (tm) { trick = tm[1]; raw = raw.slice(0, tm.index); }
    var sentences = raw.split(/(?<=[.!?])\s+(?=[A-Z'"(])/).filter(function (s) { return s.trim(); });

    var t = typeOf(q), sel = state.answers[i] || [];
    var top = '', mineIdx = -1, rightIdx = -1;
    if (!ok && (t === 'single' || q.multi || t === 'multi') && q.options) {
      var wrongPicks = sel.filter(function (oi) { return q.correct.indexOf(oi) === -1; });
      var missed = q.correct.filter(function (oi) { return sel.indexOf(oi) === -1; });
      top = '<div class="why-box">' +
        (wrongPicks.length
          ? '<div class="why-mine">✘ <strong>You chose:</strong> ' + wrongPicks.map(function (oi) { return q.options[oi]; }).join(' · ') + '</div>'
          : (sel.length ? '' : '<div class="why-mine">✘ <strong>You did not answer.</strong></div>')) +
        '<div class="why-right">✔ <strong>Right answer:</strong> ' + missed.map(function (oi) { return q.options[oi]; }).join(' · ') + '</div>' +
      '</div>';
      if (wrongPicks.length) mineIdx = bestSentence(q, sentences, wrongPicks, -1);
      rightIdx = bestSentence(q, sentences, missed, mineIdx);
    }

    var list = '<ul class="why-list">' + sentences.map(function (s, si) {
      if (si === mineIdx) return '<li class="why-li mine"><span class="why-tag bad">about your choice</span> ' + s + '</li>';
      if (si === rightIdx) return '<li class="why-li right"><span class="why-tag good">why the right one</span> ' + s + '</li>';
      return '<li class="why-li">' + s + '</li>';
    }).join('') + '</ul>';

    return top + list + (trick ? '<div class="why-trick">🧠 <strong>Trick:</strong> ' + trick + '</div>' : '');
  }

  function renderReview() {
    var list = document.getElementById('review-list');
    if (!list) return;

    var html = QUESTIONS.map(function (q, i) {
      var ok = isCorrect(i);
      if (state.reviewFilter === 'wrong' && ok) return '';
      if (state.reviewFilter === 'flagged' && !state.flagged[i]) return '';

      var opts = reviewOptionsHtml(q, i);

      var explainUr = q.explainUr ? ' data-ur="' + q.explainUr.replace(/"/g, '&quot;') + '"' : '';

      return '<div class="review-item ' + (ok ? 'ok' : 'no') + '">' +
        '<div class="review-head">' +
          '<span class="rq">Q' + (i + 1) + '</span>' +
          '<span class="rd">Domain ' + q.domain + '</span>' +
          '<span class="rv">' + (ok ? '✔ correct' : (isAnswered(i) ? '✘ wrong' : '— unanswered')) + '</span>' +
        '</div>' +
        '<div class="review-scenario">' + q.scenario + '</div>' +
        '<ul class="review-opts">' + opts + '</ul>' +
        '<div class="review-explain"' + explainUr + '><strong>Why:</strong> ' + explainHtml(q, i, ok) + '</div>' +
        whyUrHtml(q) +
      '</div>';
    }).join('');

    list.innerHTML = html || '<p class="hint-line">Nothing matches this filter.</p>';
    if (window.__applyLang) window.__applyLang();
  }

  // Plain-text list of the wrong answers, to paste to the teacher instead of
  // printing the whole results page to PDF.
  function answerText(q, idxs) {
    var t = typeOf(q);
    if (t === 'matching') {
      return q.prompts.map(function (pr, pi) {
        var o = idxs[pi];
        return pr + ' → ' + (o === null || o === undefined ? '(blank)' : q.options[o]);
      }).join('; ');
    }
    if (!idxs.length) return '(blank)';
    return idxs.map(function (o) { return q.options[o]; }).join(t === 'ordering' ? ' → ' : ' + ');
  }
  function mistakesText(res) {
    var used = Math.round((Date.now() - state.startedAt) / 60000);
    var lines = [EXAM_META.title + (state.learn ? ' (Learn mode)' : '') + ' — ' + res.scaled + '/1000 (' +
                 res.correct + '/' + res.total + '), ' + used + ' min', ''];
    QUESTIONS.forEach(function (q, i) {
      if (isCorrect(i)) return;
      lines.push('Q' + (i + 1) + ' (Domain ' + q.domain + '): ' + q.scenario.replace(/<[^>]+>/g, ''));
      lines.push('  I chose: ' + answerText(q, state.answers[i] || []));
      lines.push('  Correct: ' + answerText(q, q.correct));
      lines.push('');
    });
    if (lines.length === 2) lines.push('No mistakes!');
    return lines.join('\n');
  }
  function copyText(text, btn) {
    var done = function () { btn.textContent = '✔ Copied — paste it to your teacher'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  // ---------- boot ----------
  function begin(resumed) {
    if (!resumed) {
      state.startedAt = Date.now();
      // Learn mode has no limit, but endsAt stays set so resume logic keeps working.
      state.endsAt = state.startedAt + (state.learn ? 24 * 60 : EXAM_META.minutes) * 60 * 1000;
    }
    state.checked = state.checked || {};
    document.getElementById('exam-intro').style.display = 'none';
    document.getElementById('exam-live').style.display = 'block';
    save();
    renderQuestion();
    startTimer();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var prev = load();
    var resumeBtn = document.getElementById('resume-btn');

    // Only offer resume if the saved attempt is unsubmitted AND still has time left.
    if (prev && !prev.submitted && prev.endsAt > Date.now() && resumeBtn) {
      resumeBtn.style.display = 'inline-block';
      var mins = Math.ceil((prev.endsAt - Date.now()) / 60000);
      resumeBtn.textContent = prev.learn ? 'Resume Learn mode' : 'Resume attempt (' + mins + ' min left)';
      resumeBtn.addEventListener('click', function () {
        state = prev;
        begin(true);
      });
    } else if (prev) {
      clearProgress();
    }

    document.getElementById('start-btn').addEventListener('click', function () {
      clearProgress();
      state = { idx: 0, answers: {}, flagged: {}, startedAt: null, endsAt: null,
                submitted: false, reviewFilter: 'all', learn: false, checked: {} };
      begin(false);
    });
    var learnBtn = document.getElementById('learn-btn');
    if (learnBtn) learnBtn.addEventListener('click', function () {
      clearProgress();
      state = { idx: 0, answers: {}, flagged: {}, startedAt: null, endsAt: null,
                submitted: false, reviewFilter: 'all', learn: true, checked: {} };
      begin(false);
    });

    document.getElementById('prev-btn').addEventListener('click', function () {
      if (state.idx > 0) { state.idx--; save(); renderQuestion(); }
    });
    document.getElementById('next-btn').addEventListener('click', function () {
      if (state.idx < QUESTIONS.length - 1) { state.idx++; save(); renderQuestion(); }
    });
    document.getElementById('submit-btn').addEventListener('click', function () {
      submitExam(false);
    });

    // Keyboard: 1-9 to answer, arrows to move. Matches how people work fast under time.
    document.addEventListener('keydown', function (e) {
      if (state.submitted || !document.getElementById('exam-live') ||
          document.getElementById('exam-live').style.display === 'none') return;
      if (e.key === 'ArrowRight' && state.idx < QUESTIONS.length - 1) { state.idx++; save(); renderQuestion(); }
      if (e.key === 'ArrowLeft' && state.idx > 0) { state.idx--; save(); renderQuestion(); }
      if (e.key === 'Enter' && state.learn) {
        if (!state.checked[state.idx]) checkCurrent();
        else if (state.idx < QUESTIONS.length - 1) { state.idx++; save(); renderQuestion(); }
        return;
      }
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= QUESTIONS[state.idx].options.length) pick(n - 1);
    });
  });
})();
