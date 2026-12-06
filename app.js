(function () {
  const test = window.TEST;
  const reports = window.REPORTS || [];
  const app = document.getElementById('app');
  const timerEl = document.getElementById('timer');
  const key = 'apw:' + test.id;
  let state = { section: 0, q: 0, sections: {} };
  try { state = JSON.parse(localStorage.getItem(key)) || state; } catch (e) {}
  let view = 'test';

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

  function tick() {
    const s = sec(state.section), limit = test.sections[state.section].minutes * 60;
    if (view !== 'test' || !s.start) { timerEl.textContent = ''; return; }
    const left = limit - used(s);
    timerEl.textContent = left >= 0 ? clock(left) : 'Over by ' + clock(-left);
    timerEl.className = left < 0 ? 'over' : '';
  }

  function render() {
    app.replaceChildren();
    if (view === 'reports') return renderReports();
    const section = test.sections[state.section], s = sec(state.section);
    app.append(el('div', { className: 'card' },
      el('h2', { textContent: test.title }),
      el('p', { className: 'note', textContent: 'Test ID ' + test.id + ' · ' + test.date + ' · Practice questions, not College Board material.' }),
      el('div', { className: 'row' }, ...test.sections.map((x, i) =>
        button(x.name, () => { state.section = i; state.q = 0; save(); render(); }, { className: i === state.section ? 'primary' : '' })))));
    if (!s.start) {
      app.append(el('div', { className: 'card' },
        el('p', { textContent: section.name + ': ' + section.minutes + ' minutes. No notes. The timer keeps running if you leave the page.' }),
        button('Start timer', () => { s.start = Date.now(); save(); render(); }, { className: 'primary' })));
    } else if (section.type === 'mcq') renderMcq(section, s);
    else renderSaq(section, s);
    if (s.start) renderFinish(s);
    tick();
  }

  function sourceCard(src) {
    return el('div', { className: 'card' },
      el('p', { className: 'note', textContent: src.label }),
      el('p', { className: 'source', textContent: src.text }));
  }

  function renderMcq(section, s) {
    const q = section.questions[state.q], locked = !!s.end;
    const right = el('div', { className: 'card' }, el('p', { textContent: (state.q + 1) + '. ' + q.prompt }));
    q.choices.forEach((c, i) => {
      const letter = 'ABCD'[i];
      const input = el('input', { type: 'radio', name: 'c', checked: s.answers[state.q] === letter, disabled: locked,
        onchange: () => { s.answers[state.q] = letter; save(); render(); } });
      right.append(el('label', { className: 'choice' }, input, ' ' + letter + '. ' + c));
    });
    const toggle = (map, text) => el('label', null, el('input', { type: 'checkbox', checked: !!map[state.q], disabled: locked,
      onchange: e => { map[state.q] = e.target.checked; save(); render(); } }), ' ' + text);
    right.append(el('div', { className: 'row' }, toggle(s.guesses, 'I guessed'), toggle(s.flags, 'Flag for review')));
    right.append(el('div', { className: 'row' },
      button('Back', () => { state.q--; save(); render(); }, { disabled: state.q === 0 }),
      button('Next', () => { state.q++; save(); render(); }, { disabled: state.q === section.questions.length - 1 })));
    right.append(el('div', { className: 'row' }, ...section.questions.map((_, i) =>
      button((i + 1) + (s.flags[i] ? ' ⚑' : ''), () => { state.q = i; save(); render(); },
        { className: 'dot' + (s.answers[i] ? ' done' : '') + (i === state.q ? ' current' : '') }))));
    app.append(el('div', { className: 'split' }, sourceCard(section.sources[q.source]), right));
  }

  function renderSaq(section, s) {
    const right = el('div', { className: 'card' });
    section.parts.forEach((p, i) => {
      right.append(el('p', { textContent: 'abc'[i] + ') ' + p }));
      right.append(el('textarea', { value: s.answers[i] || '', readOnly: !!s.end, spellcheck: false,
        oninput: e => { s.answers[i] = e.target.value; save(); } }));
    });
    app.append(el('div', { className: 'split' }, sourceCard(section.source), right));
  }

  function report(section, s) {
    const secs = used(s), over = secs > section.minutes * 60;
    const out = ['TEST ' + test.id + ' | ' + test.title, 'SECTION ' + section.name,
      'TIME ' + clock(secs) + ' of ' + section.minutes + ':00' + (over ? ' (OVER TIME)' : ''),
      'Grade this strictly using Quiz Rules, then update the Test Log and Weak Spots.', ''];
    if (section.type === 'mcq') {
      section.questions.forEach((q, i) => {
        const src = section.sources[q.source];
        out.push('SOURCE (' + src.label + '): ' + src.text, (i + 1) + '. ' + q.prompt);
        q.choices.forEach((c, j) => out.push('   ' + 'ABCD'[j] + '. ' + c));
        out.push('MY ANSWER: ' + (s.answers[i] || 'blank') + (s.guesses[i] ? ' (guess)' : ''), '');
      });
    } else {
      out.push('SOURCE (' + section.source.label + '): ' + section.source.text, '');
      section.parts.forEach((p, i) => out.push('abc'[i] + ') ' + p, 'MY ANSWER: ' + (s.answers[i] || 'blank'), ''));
    }
    return out.join('\n');
  }

  function renderFinish(s) {
    const section = test.sections[state.section];
    const card = el('div', { className: 'card' });
    if (!s.end) {
      card.append(button('Finish section', () => { s.end = Date.now(); save(); render(); }, { className: 'primary' }));
    } else {
      const box = el('textarea', { readOnly: true, value: report(section, s) });
      const msg = el('span', { className: 'note' });
      card.append(el('p', { textContent: 'Finished. Copy this and paste it into your project chat.' }), box,
        el('div', { className: 'row' }, button('Copy answers', () => {
          const fail = () => { box.select(); msg.textContent = 'Could not copy. The text is selected, so copy it yourself.'; };
          if (!navigator.clipboard) return fail();
          navigator.clipboard.writeText(box.value).then(() => { msg.textContent = 'Copied.'; }, fail);
        }, { className: 'primary' }), msg));
    }
    app.append(card);
  }

  function renderReports() {
    timerEl.textContent = '';
    if (!reports.length) app.append(el('div', { className: 'card', textContent: 'No reports yet.' }));
    reports.slice().reverse().forEach(r => app.append(el('div', { className: 'card' },
      el('h3', { textContent: r.date + ' · ' + r.title }), el('p', { className: 'source', textContent: r.body }))));
  }

  document.getElementById('nav-test').onclick = () => { view = 'test'; render(); };
  document.getElementById('nav-reports').onclick = () => { view = 'reports'; render(); };
  setInterval(tick, 500);
  render();
})();
