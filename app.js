(function () {
  const test = window.TEST;
  const reports = window.REPORTS || [];
  const app = document.getElementById('app');
  const key = 'apw:' + test.id;
  let state = { section: 0, q: 0, sections: {} };
  try { state = JSON.parse(localStorage.getItem(key)) || state; } catch (e) {}
  let view = 'test', navOpen = false, reviewing = false, timerHidden = false;

  function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} }
  function sec(i) {
    return state.sections[i] || (state.sections[i] = { start: null, end: null, answers: {}, flags: {}, guesses: {} });
  }
  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids.filter(k => k != null));
    return n;
  }
  function button(text, onclick, extra) { return el('button', Object.assign({ textContent: text, onclick }, extra)); }
  function clock(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function used(s) { return s.start ? Math.round(((s.end || Date.now()) - s.start) / 1000) : 0; }
  function go(fn) { return () => { fn(); save(); render(); }; }
  const isDemo = /^DEMO/.test(test.id);

  // ---------- timer ----------
  function tick() {
    const t = document.getElementById('exam-timer');
    if (!t) return;
    const s = sec(state.section), limit = test.sections[state.section].minutes * 60, left = limit - used(s);
    t.textContent = timerHidden ? '' : (left >= 0 ? clock(left) : 'Over by ' + clock(-left));
    t.className = 'timer' + (left < 0 ? ' over' : left <= 300 ? ' low' : '');
  }

  // ---------- views ----------
  function render() {
    app.replaceChildren();
    const section = test.sections[state.section], s = sec(state.section);
    const inExam = view === 'test' && s.start && !s.end;
    document.body.classList.toggle('exam', !!inExam);
    if (view === 'reports') return renderReports();
    if (!s.start) return renderStart(section);
    if (s.end) return renderDone(section, s);
    renderExam(section, s);
    tick();
  }

  function sectionTabs() {
    return el('div', { className: 'row' }, ...test.sections.map((x, i) =>
      button(x.name + (sec(i).end ? ' (done)' : ''), go(() => { state.section = i; state.q = 0; reviewing = false; }),
        { className: i === state.section ? 'primary' : '' })));
  }

  function renderStart(section) {
    app.append(el('div', { className: 'card intro' },
      el('h2', { textContent: test.title }),
      el('p', { className: 'note', textContent: 'Test ID ' + test.id + ' · ' + test.date + ' · Questions written by Claude, not College Board.' }),
      sectionTabs(),
      el('p', { textContent: section.name + ': ' + section.minutes + ' minutes' +
        (section.questions ? ', ' + section.questions.length + ' questions' : '') +
        '. No notes. The timer keeps running if you leave the page.' }),
      el('p', { className: 'note', textContent: 'Tick "I guessed" on any answer you are not sure of. Use "Mark for Review" to come back to a question.' }),
      button('Start ' + section.name, go(() => { sec(state.section).start = Date.now(); state.q = 0; reviewing = false; }), { className: 'primary big' })));
  }

  function topBar(section) {
    return el('div', { className: 'exam-top' },
      el('div', { className: 'exam-title' }, el('strong', { textContent: section.name === 'MCQ' ? 'Section: Multiple Choice' : 'Section: Short Answer' }),
        el('span', { className: 'note', textContent: test.title })),
      el('div', { className: 'exam-clock' }, el('span', { id: 'exam-timer', className: 'timer' }),
        button(timerHidden ? 'Show' : 'Hide', () => { timerHidden = !timerHidden; render(); }, { className: 'link' })),
      el('div', { className: 'exam-right' }));
  }

  function sourcePane(src) {
    return el('div', { className: 'pane left' },
      el('p', { className: 'src-label', textContent: src.label }),
      el('div', { className: 'source', textContent: src.text }));
  }

  function renderExam(section, s) {
    const wrap = el('div', { className: 'exam-wrap' });
    wrap.append(topBar(section));
    const n = section.questions ? section.questions.length : 0;
    if (section.type === 'mcq' && reviewing) wrap.append(reviewPage(section, s));
    else if (section.type === 'mcq') {
      const q = section.questions[state.q];
      wrap.append(el('div', { className: 'panes' }, sourcePane(section.sources[q.source]), questionPane(q, s)));
    } else wrap.append(el('div', { className: 'panes' }, sourcePane(section.source), saqPane(section, s)));

    const bottom = el('div', { className: 'exam-bottom' }, el('div', { className: 'note', textContent: test.id }));
    if (section.type === 'mcq') {
      bottom.append(el('div', { className: 'navwrap' },
        navOpen ? navPopup(section, s) : null,
        button(reviewing ? 'Review page' : 'Question ' + (state.q + 1) + ' of ' + n + (navOpen ? ' ▼' : ' ▲'),
          () => { navOpen = !navOpen; render(); }, { className: 'navbtn' })));
      bottom.append(el('div', { className: 'row tight' },
        button('Back', go(() => { if (reviewing) { reviewing = false; state.q = n - 1; } else state.q--; navOpen = false; }),
          { disabled: !reviewing && state.q === 0 }),
        reviewing ? button('Submit section', go(() => { s.end = Date.now(); reviewing = false; }), { className: 'primary' })
          : button('Next', go(() => { if (state.q === n - 1) reviewing = true; else state.q++; navOpen = false; }), { className: 'primary' })));
    } else {
      bottom.append(el('div'), el('div', { className: 'row tight' },
        button('Submit section', go(() => { s.end = Date.now(); }), { className: 'primary' })));
    }
    wrap.append(bottom);
    app.append(wrap);
  }

  function questionPane(q, s) {
    const i = state.q;
    const pane = el('div', { className: 'pane right' });
    pane.append(el('div', { className: 'qhead' },
      el('span', { className: 'qnum', textContent: i + 1 }),
      el('label', { className: 'mark' + (s.flags[i] ? ' on' : '') },
        el('input', { type: 'checkbox', checked: !!s.flags[i], onchange: go(() => { s.flags[i] = !s.flags[i]; }) }),
        (s.flags[i] ? '⚑ ' : '⚐ ') + 'Mark for Review'),
      el('label', { className: 'guess' },
        el('input', { type: 'checkbox', checked: !!s.guesses[i], onchange: go(() => { s.guesses[i] = !s.guesses[i]; }) }),
        ' I guessed')));
    pane.append(el('p', { className: 'prompt', textContent: q.prompt }));
    q.choices.forEach((c, j) => {
      const letter = 'ABCD'[j], picked = s.answers[i] === letter;
      pane.append(el('button', { className: 'option' + (picked ? ' picked' : ''), onclick: go(() => { s.answers[i] = letter; }) },
        el('span', { className: 'letter', textContent: letter }), el('span', { textContent: c })));
    });
    return pane;
  }

  function saqPane(section, s) {
    const pane = el('div', { className: 'pane right' });
    section.parts.forEach((p, i) => {
      pane.append(el('p', { className: 'prompt', textContent: 'abc'[i] + ') ' + p }));
      pane.append(el('textarea', { value: s.answers[i] || '', spellcheck: false,
        oninput: e => { s.answers[i] = e.target.value; save(); } }));
    });
    return pane;
  }

  function grid(section, s, after) {
    return el('div', { className: 'grid' }, ...section.questions.map((_, i) =>
      button(String(i + 1), go(() => { state.q = i; reviewing = false; navOpen = false; if (after) after(); }),
        { className: 'cell' + (s.answers[i] ? ' done' : '') + (s.flags[i] ? ' flag' : '') + (!reviewing && i === state.q ? ' current' : '') })));
  }
  function legend() {
    return el('p', { className: 'note', textContent: 'Blue = answered · White = unanswered · ⚑ = marked for review' });
  }
  function navPopup(section, s) {
    return el('div', { className: 'navpop' }, legend(), grid(section, s),
      button('Go to Review Page', go(() => { reviewing = true; navOpen = false; }), { className: 'link' }));
  }
  function reviewPage(section, s) {
    const blank = section.questions.filter((_, i) => !s.answers[i]).length;
    return el('div', { className: 'review card' },
      el('h2', { textContent: 'Check your work' }),
      el('p', { textContent: blank ? blank + ' question(s) unanswered. Click a number to go back.' : 'All questions answered. Click a number to go back, or submit.' }),
      legend(), grid(section, s));
  }

  function report(section, s) {
    const secs = used(s), over = secs > section.minutes * 60;
    const out = ['TEST ' + test.id + ' | ' + test.title, 'SECTION ' + section.name,
      'TIME ' + clock(secs) + ' of ' + section.minutes + ':00' + (over ? ' (OVER TIME)' : '')];
    out.push(isDemo ? 'DEMO: check the site only. Do not grade or log.' : 'Grade this strictly using Quiz Rules, then update the Test Log and Weak Spots.', '');
    if (section.type === 'mcq') {
      let last = null;
      section.questions.forEach((q, i) => {
        if (q.source !== last && q.source !== 'ns') {
          const src = section.sources[q.source];
          out.push('SOURCE (' + src.label + '): ' + src.text, '');
        }
        last = q.source;
        out.push((i + 1) + '. ' + q.prompt);
        q.choices.forEach((c, j) => out.push('   ' + 'ABCD'[j] + '. ' + c));
        out.push('MY ANSWER: ' + (s.answers[i] || 'blank') + (s.guesses[i] ? ' (guess)' : '') + (s.flags[i] ? ' (marked)' : ''), '');
      });
    } else {
      out.push('SOURCE (' + section.source.label + '): ' + section.source.text, '');
      section.parts.forEach((p, i) => out.push('abc'[i] + ') ' + p, 'MY ANSWER: ' + (s.answers[i] || 'blank'), ''));
    }
    return out.join('\n');
  }

  function renderDone(section, s) {
    const box = el('textarea', { readOnly: true, value: report(section, s), className: 'reportbox' });
    const msg = el('span', { className: 'note' });
    app.append(el('div', { className: 'card intro' },
      el('h2', { textContent: test.title }), sectionTabs(),
      el('p', { textContent: section.name + ' finished. Copy this and paste it into your project chat.' }), box,
      el('div', { className: 'row' }, button('Copy answers', () => {
        const fail = () => { box.focus(); box.select(); msg.textContent = 'Could not copy automatically. The text is selected: press Ctrl+C.'; };
        if (!navigator.clipboard) return fail();
        navigator.clipboard.writeText(box.value).then(() => { msg.textContent = 'Copied. Now paste it into the chat.'; }, fail);
      }, { className: 'primary' }), msg)));
  }

  function renderReports() {
    if (!reports.length) app.append(el('div', { className: 'card intro', textContent: 'No reports yet.' }));
    reports.slice().reverse().forEach(r => app.append(el('div', { className: 'card intro' },
      el('h3', { textContent: r.date + ' · ' + r.title }), el('p', { className: 'source', textContent: r.body }))));
  }

  document.getElementById('nav-test').onclick = () => { view = 'test'; render(); };
  document.getElementById('nav-reports').onclick = () => { view = 'reports'; render(); };
  setInterval(tick, 500);
  render();
})();
