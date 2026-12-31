'use strict';
(function () {
  const h = T.h, $ = T.$;
  const PH_ORDER = ['menstrual', 'follicular', 'ovulation', 'luteal'];

  T.view = 'today';
  T.selected = T.today();
  T.weekOf = T.today();
  T.trendWeeks = 8;
  T.bannerHidden = false;

  /* ------------------------------------------------------------ helpers */
  function icon(d) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'ico');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.append(p);
    return svg;
  }
  const TABS = [
    ['today', 'Today', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6'],
    ['week', 'Week', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
    ['trends', 'Trends', 'M4 19V5M4 19h16M8 15l3-4 3 2 5-6'],
    ['guide', 'Guide', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z'],
    ['settings', 'Settings', 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4']
  ];

  function go(view, keepScroll) {
    T.view = view; render(keepScroll);
  }
  T.go = go;

  function render(keepScroll) {
    const y = window.scrollY;
    const iso = T.view === 'today' ? T.selected : T.today();
    const ci = T.cycleInfo(iso);
    document.documentElement.dataset.phase = ci ? ci.phase : 'none';
    const main = $('#main');
    main.replaceChildren(({ today: viewToday, week: viewWeek, trends: viewTrends, guide: viewGuide, settings: viewSettings })[T.view]());
    drawTabs(); drawBanner();
    window.scrollTo(0, keepScroll ? y : 0);
  }

  function drawTabs() {
    $('#tabs').replaceChildren(...TABS.map(([id, label, d]) =>
      h('button', { type: 'button', class: 'tab', 'aria-current': T.view === id ? 'page' : null, onclick: () => go(id) }, icon(d), h('span', { text: label }))));
  }

  function drawBanner() {
    const b = $('#banner'); b.replaceChildren(); b.className = '';
    if (!T.storageOK) {
      b.className = 'on warn';
      b.append(h('span', { text: 'Your browser is blocking storage, so changes will not be saved. Check private browsing and site settings.' }));
      return;
    }
    if (T.bannerHidden) return;
    const s = T.state.settings, logged = Object.keys(T.state.days).length;
    if (logged >= 5 && (!s.lastBackup || T.diffDays(s.lastBackup, T.today()) >= 14)) {
      b.className = 'on';
      b.append(h('span', { text: 'Your data lives only on this device. Save a backup copy.' }),
        h('button', { type: 'button', class: 'btn small', text: 'Back up now', onclick: () => { exportJSON(); } }),
        h('button', { type: 'button', class: 'btn small ghost', text: 'Later', onclick: () => { T.bannerHidden = true; drawBanner(); } }));
    }
  }
  T.onStorageError = drawBanner;

  /* ------------------------------------------------------------ dialogs */
  function dialog(title, body, actions) {
    const d = $('#dlg');
    const close = () => d.close();
    d.replaceChildren(h('div', { class: 'dlg-body' },
      h('h2', { text: title }), body,
      h('div', { class: 'dlg-actions' }, actions.map((a) =>
        h('button', { type: 'button', class: 'btn ' + (a.kind || ''), text: a.label, onclick: () => { close(); if (a.fn) a.fn(); } })))));
    d.showModal();
  }
  function confirmDlg(title, text, okLabel, fn, danger) {
    dialog(title, h('p', { text }), [{ label: 'Cancel', kind: 'ghost' }, { label: okLabel, kind: danger ? 'danger' : 'primary', fn }]);
  }
  function dateDlg(title, text, initial, onPick) {
    const input = h('input', { type: 'date', value: initial, max: T.addDays(T.today(), 1), 'aria-label': title });
    dialog(title, h('div', null, h('p', { text }), input), [
      { label: 'Cancel', kind: 'ghost' },
      { label: 'Save', kind: 'primary', fn: () => { if (input.value) onPick(input.value); } }]);
  }

  function addPeriodStart(iso) {
    const set = new Set(T.state.periodStarts); set.add(iso);
    T.state.periodStarts = [...set].sort();
    T.save(); render(true);
  }

  /* ------------------------------------------------------------ field components */
  function numRow(o) {
    const iso = o.iso, cur = T.day(iso)[o.key];
    const input = h('input', { type: 'number', inputmode: 'decimal', step: o.step || 'any', min: 0, value: cur == null ? '' : cur, id: 'f-' + o.key, placeholder: o.placeholder || '' });
    const fill = o.target ? h('i') : null;
    const meter = o.target ? h('div', { class: 'meter', 'aria-hidden': 'true' }, fill) : null;
    const note = o.target ? h('p', { class: 'meter-txt' }) : h('p', { class: 'hint', text: o.hint || '' });
    const upd = () => {
      if (!o.target) return;
      const t = o.target(), v = T.day(iso)[o.key];
      fill.style.width = (v && t.value ? Math.min(100, (v / t.value) * 100) : 0) + '%';
      const hit = v != null && v >= t.value;
      meter.classList.toggle('hit', hit);
      note.textContent = (v == null ? '0' : o.fmt(v)) + ' of ' + o.fmt(t.value) + (o.unit && o.unit !== 'h' ? ' ' + o.unit : o.unit === 'h' ? ' h' : '') + (t.note ? ' (' + t.note + ')' : '') + (hit ? '  \u2713 target met' : '');
    };
    input.addEventListener('input', () => {
      const raw = input.value, v = raw === '' ? null : Number(raw);
      if (raw !== '' && !Number.isFinite(v)) return;
      T.setDay(iso, { [o.key]: v }); upd();
    });
    upd();
    return h('div', { class: 'row' },
      h('label', { for: 'f-' + o.key, text: o.label }),
      h('div', { class: 'field-wrap' }, input, o.unit ? h('span', { class: 'unit', text: o.unit }) : null),
      meter, note);
  }

  function chipRow(o) {
    const iso = o.iso;
    const cur = () => T.day(iso)[o.key];
    const btns = o.options.map((opt) => {
      const b = h('button', { type: 'button', class: 'chip ' + (opt.cls || ''), 'aria-pressed': String(cur() === opt.value), text: opt.label });
      b.addEventListener('click', () => {
        const nv = cur() === opt.value ? null : opt.value;
        T.setDay(iso, { [o.key]: nv });
        btns.forEach((x, i) => x.setAttribute('aria-pressed', String(nv === o.options[i].value)));
      });
      return b;
    });
    return h('div', { class: 'row stack' }, h('span', { class: 'lbl', text: o.label }), h('div', { class: 'chips', role: 'group', 'aria-label': o.label }, btns));
  }

  function scaleRow(o) {
    const iso = o.iso;
    const cur = () => T.day(iso)[o.key];
    const btns = [1, 2, 3, 4, 5].map((n) => {
      const b = h('button', { type: 'button', class: 'scale-btn', 'aria-pressed': String(cur() === n), 'aria-label': o.label + ' ' + n, text: String(n) });
      b.addEventListener('click', () => {
        const nv = cur() === n ? null : n;
        T.setDay(iso, { [o.key]: nv });
        btns.forEach((x, i) => x.setAttribute('aria-pressed', String(nv === i + 1)));
      });
      return b;
    });
    return h('div', { class: 'row stack' },
      h('span', { class: 'lbl', text: o.label }),
      h('div', { class: 'scale-btns', role: 'group', 'aria-label': o.label }, btns),
      h('div', { class: 'scale-hint' }, h('span', { text: o.low }), h('span', { text: o.high })));
  }

  function tick(label, on, fn) {
    const b = h('button', { type: 'button', class: 'tick', role: 'checkbox', 'aria-checked': String(on) }, h('span', { class: 'box', 'aria-hidden': 'true' }), h('span', { text: label }));
    b.addEventListener('click', () => { on = !on; b.setAttribute('aria-checked', String(on)); fn(on); });
    return b;
  }

  function section(title, ...kids) {
    return h('section', { class: 'sec' }, h('h2', { text: title }), kids);
  }
  function sectionLink(text, view, anchor) {
    return h('button', { type: 'button', class: 'link', text, onclick: () => { T.anchor = anchor; go(view); } });
  }

  /* ------------------------------------------------------------ TODAY */
  function viewToday() {
    const iso = T.selected, isToday = iso === T.today();
    const s = T.state.settings, ci = T.cycleInfo(iso), root = h('div', { class: 'view' });

    const date = h('input', { type: 'date', class: 'datepick', value: iso, max: T.today(), 'aria-label': 'Choose a date',
      onchange: (e) => { if (e.target.value) { T.selected = e.target.value; render(); } } });
    const shift = (n) => { T.selected = T.addDays(iso, n); render(); };
    root.append(h('header', { class: 'top' },
      h('div', { class: 'datebar' },
        h('button', { type: 'button', class: 'nav', 'aria-label': 'Previous day', onclick: () => shift(-1) }, icon('M15 5l-7 7 7 7')),
        h('div', { class: 'datetitle' },
          h('h1', { text: T.fmt(iso, { weekday: 'long' }) }),
          h('p', { text: T.fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' }) })),
        h('button', { type: 'button', class: 'nav', 'aria-label': 'Next day', disabled: isToday, onclick: () => shift(1) }, icon('M9 5l7 7-7 7'))),
      h('div', { class: 'datetools' }, date, isToday ? h('span', { class: 'tag', text: 'Today' }) : h('button', { type: 'button', class: 'link', text: 'Jump to today', onclick: () => { T.selected = T.today(); render(); } })),
      cycleBlock(iso, ci, s)));

    const d = T.day(iso);

    root.append(section('Body',
      numRow({ iso, key: 'sleep', label: 'Sleep', unit: 'h', step: '0.25', target: () => ({ value: s.sleepTarget }), fmt: T.n2 }),
      scaleRow({ iso, key: 'sleepQ', label: 'Sleep quality', low: 'Poor', high: 'Great' }),
      scaleRow({ iso, key: 'energy', label: 'Energy', low: 'Flat', high: 'Strong' }),
      numRow({ iso, key: 'weight', label: 'Weight', unit: 'kg', step: '0.05' })));

    const isPDay = !!(ci && ci.cd === s.photoDay);
    const photoTick = tick('Progress photo taken', !!d.photo, (on) => T.setDay(iso, { photo: on }));
    if (isPDay || d.photo) {
      root.append(section('Progress photo', isPDay ? h('p', { class: 'hint', text: 'Cycle day ' + s.photoDay + ' is your progress photo day. Photos stay in your phone camera; this just records that you took one.' }) : null, photoTick));
    } else {
      root.append(h('details', { class: 'sec' }, h('summary', { text: 'Progress photo' }), photoTick));
    }

    root.append(section('Movement',
      numRow({ iso, key: 'steps', label: 'Steps', step: '1', target: () => ({ value: s.stepTarget }), fmt: T.n0 }),
      chipRow({ iso, key: 'workout', label: 'Workout', options: T.state.lists.workouts.map((w) => ({ value: w, label: w })) }),
      sectionLink('Edit workout types', 'settings', 'lists')));

    const supps = T.activeSupps();
    root.append(section('Food',
      chipRow({ iso, key: 'eating', label: 'Eating day', options: [
        { value: 'on', label: '\u2713 On track', cls: 'good' }, { value: 'ok', label: '~ Okay', cls: 'warn' }, { value: 'off', label: '\u2715 Off track', cls: 'bad' }] }),
      numRow({ iso, key: 'protein', label: 'Protein', unit: 'g', step: '1', target: () => { const t = T.proteinTarget(iso); return { value: t.value, note: t.adjusted ? 'luteal +12%' : '' }; }, fmt: T.n0 }),
      numRow({ iso, key: 'fibre', label: 'Fibre', unit: 'g', step: '1', target: () => ({ value: s.fibreTarget }), fmt: T.n0 }),
      h('div', { class: 'row stack' }, h('span', { class: 'lbl', text: 'Supplements' }),
        supps.length ? h('div', { class: 'ticks' }, supps.map((sp) => tick(sp.name, !!(d.supps && d.supps[sp.id]), (on) => {
          const cur = Object.assign({}, T.day(iso).supps || {}); if (on) cur[sp.id] = true; else delete cur[sp.id];
          T.setDay(iso, { supps: cur });
        }))) : h('p', { class: 'hint', text: 'No supplements yet.' })),
      sectionLink('Edit supplements', 'settings', 'lists')));

    const habits = T.activeHabits();
    root.append(section('Habits',
      habits.length ? h('div', { class: 'habits' }, habits.map((hb) => habitRow(iso, hb))) : h('p', { class: 'hint', text: 'Add writing, reading, skills or anything else you want to track.' }),
      sectionLink('Add or edit habits', 'settings', 'lists')));

    const note = h('textarea', { id: 'f-note', rows: 3, placeholder: 'How did today go?', 'aria-label': 'Notes', value: d.note || '' });
    note.addEventListener('input', () => T.setDay(iso, { note: note.value.trim() ? note.value : null }));
    root.append(section('Notes', note));
    return root;
  }

  function habitRow(iso, hb) {
    const val = (T.day(iso).habits || {})[hb.id];
    const set = (v) => {
      const cur = Object.assign({}, T.day(iso).habits || {});
      if (v) cur[hb.id] = v; else delete cur[hb.id];
      T.setDay(iso, { habits: cur });
    };
    if (hb.type === 'number') {
      const input = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: 0, id: 'hb-' + hb.id, value: typeof val === 'number' ? val : '' });
      input.addEventListener('input', () => { const v = input.value === '' ? null : Number(input.value); if (v === null || Number.isFinite(v)) set(v); });
      return h('div', { class: 'row' }, h('label', { for: 'hb-' + hb.id, text: hb.name }), h('div', { class: 'field-wrap' }, input, hb.unit ? h('span', { class: 'unit', text: hb.unit }) : null));
    }
    return h('div', { class: 'ticks single' }, tick(hb.name, !!val, (on) => set(on ? true : null)));
  }

  function cycleBlock(iso, ci, s) {
    if (!s.showCycle) return null;
    if (!ci) {
      return h('div', { class: 'cycle' },
        h('p', { class: 'tip', text: T.state.periodStarts.length ? 'No cycle phase for this date, it is before your first logged period.' : 'Add the first day of your last period to see cycle phases and guidance.' }),
        T.state.periodStarts.length ? null : h('button', { type: 'button', class: 'btn small', text: 'Add period start', onclick: () => dateDlg('First day of your last period', 'Phases are estimated from this date and your cycle settings.', iso, addPeriodStart) }));
    }
    const P = T.PHASES[ci.phase];
    return h('div', { class: 'cycle' },
      h('div', { class: 'cycle-main' },
        h('span', { class: 'phase-pill ph-' + ci.phase, text: P.name }),
        h('span', { class: 'cd', text: 'Day ' + ci.cd + ' of ' + ci.len }),
        ci.projected ? h('span', { class: 'tag', text: 'estimated' }) : null,
        ci.cd === s.photoDay ? h('span', { class: 'tag weigh', text: 'Photo day' }) : null),
      h('p', { class: 'tip', text: P.short }),
      ci.lateLuteal ? h('p', { class: 'tip', text: 'Late luteal: a lighter week is reasonable if you feel it.' }) : null,
      h('div', { class: 'cycle-actions' },
        h('button', { type: 'button', class: 'link', text: 'Period started on this day', onclick: () => confirmDlg('Log a period start?', 'Cycle days will count from ' + T.fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' }) + '.', 'Log it', () => addPeriodStart(iso)) }),
        h('button', { type: 'button', class: 'link', text: 'Read the guidance', onclick: () => go('guide') })),
      ci.projected ? h('p', { class: 'hint', text: 'This phase is projected from your last logged period. Log your next period start and it will realign.' }) : null);
  }

  /* ------------------------------------------------------------ WEEK */
  function statusOf(v, target, soft) {
    if (v == null) return 'empty';
    if (v >= target) return 'good';
    if (v >= target - soft) return 'ok';
    return 'low';
  }
  function abbr(name) {
    if (!name) return '';
    if (name === 'Rest') return '\u00b7';
    const w = name.trim().split(/\s+/);
    return w.length > 1 ? w.map((x) => x[0]).join('').toUpperCase().slice(0, 3) : name.slice(0, 2);
  }

  function viewWeek() {
    const s = T.state.settings, today = T.today();
    const start = T.weekStart(T.weekOf), end = T.addDays(start, 6), days = T.range(start, end);
    const prevDays = T.range(T.addDays(start, -7), T.addDays(start, -1));
    const D = (iso) => T.day(iso);
    const col = (arr, key) => arr.map((i) => D(i)[key]);
    const counted = days.filter((i) => i <= today);
    const root = h('div', { class: 'view' });

    const label = T.fmt(start, { day: 'numeric', month: 'short' }) + ' to ' + T.fmt(end, { day: 'numeric', month: 'short', year: 'numeric' });
    root.append(h('header', { class: 'top plain' },
      h('div', { class: 'datebar' },
        h('button', { type: 'button', class: 'nav', 'aria-label': 'Previous week', onclick: () => { T.weekOf = T.addDays(start, -7); render(true); } }, icon('M15 5l-7 7 7 7')),
        h('div', { class: 'datetitle' }, h('h1', { text: 'Week' }), h('p', { text: label })),
        h('button', { type: 'button', class: 'nav', 'aria-label': 'Next week', disabled: end >= today, onclick: () => { T.weekOf = T.addDays(start, 7); render(true); } }, icon('M9 5l7 7-7 7'))),
      end >= today ? null : h('div', { class: 'datetools' }, h('button', { type: 'button', class: 'link', text: 'This week', onclick: () => { T.weekOf = today; render(true); } }))));

    const wAvg = T.avg(col(days, 'weight')), pAvg = T.avg(col(prevDays, 'weight'));
    const sessions = days.filter((i) => D(i).workout && D(i).workout !== 'Rest').length;
    const onTrack = days.filter((i) => D(i).eating === 'on').length;
    const stat = (l, v, sub) => h('div', { class: 'stat' }, h('span', { class: 'sl', text: l }), h('strong', { text: v == null || v === '' ? '\u2013' : v }), sub ? h('span', { class: 'ss', text: sub }) : null);
    const delta = wAvg != null && pAvg != null ? (wAvg - pAvg >= 0 ? '+' : '') + T.n2(wAvg - pAvg) + ' kg vs last week' : '';
    root.append(h('section', { class: 'sec' }, h('div', { class: 'stats' },
      stat('Avg weight', wAvg == null ? null : T.n1(wAvg) + ' kg', delta),
      stat('Sessions', String(sessions), 'workouts logged'),
      stat('On-track days', onTrack + ' of 7', ''),
      stat('Avg steps', T.avg(col(days, 'steps')) == null ? null : T.n0(T.avg(col(days, 'steps'))), 'target ' + T.n0(s.stepTarget)),
      stat('Avg sleep', T.avg(col(days, 'sleep')) == null ? null : T.n1(T.avg(col(days, 'sleep'))) + ' h', 'target ' + T.n1(s.sleepTarget) + ' h'),
      stat('Avg energy', T.avg(col(days, 'energy')) == null ? null : T.n1(T.avg(col(days, 'energy'))) + ' of 5', ''),
      stat('Avg protein', T.avg(col(days, 'protein')) == null ? null : T.n0(T.avg(col(days, 'protein'))) + ' g', 'target ' + s.proteinTarget + ' g'),
      stat('Avg fibre', T.avg(col(days, 'fibre')) == null ? null : T.n0(T.avg(col(days, 'fibre'))) + ' g', 'target ' + s.fibreTarget + ' g'))));

    // grid
    const grid = h('div', { class: 'wgrid', role: 'group', 'aria-label': 'Week at a glance' });
    const cell = (txt, cls, title) => h('div', { class: 'wc ' + (cls || ''), title: title || null, text: txt });
    const head = [h('div', { class: 'wl' })];
    days.forEach((i) => {
      const ci = T.cycleInfo(i);
      head.push(h('button', { type: 'button', class: 'wh' + (i === today ? ' now' : ''), 'aria-label': T.fmt(i, { weekday: 'long', day: 'numeric', month: 'long' }),
        onclick: () => { T.selected = i; go('today'); } },
        h('span', { text: T.fmt(i, { weekday: 'narrow' }) }), h('b', { text: String(T.parse(i).getDate()) }),
        h('i', { class: 'dot' + (ci ? ' ph-' + ci.phase : ''), title: ci ? T.PHASES[ci.phase].name : '' })));
    });
    grid.append(...head);
    const addRow = (name, fn) => {
      grid.append(h('div', { class: 'wl', text: name }));
      days.forEach((i) => grid.append(fn(i)));
    };
    const empty = () => cell('', 'empty');
    addRow('Sleep', (i) => { const v = D(i).sleep; return v == null ? empty() : cell(T.n1(v), statusOf(v, s.sleepTarget, 1), v + ' hours'); });
    addRow('Energy', (i) => { const v = D(i).energy; return v == null ? empty() : cell(String(v), v >= 4 ? 'good' : v === 3 ? 'ok' : 'low', 'Energy ' + v + ' of 5'); });
    addRow('Weight', (i) => { const v = D(i).weight; return v == null ? empty() : cell(T.n1(v), '', v + ' kg'); });
    addRow('Steps', (i) => { const v = D(i).steps; return v == null ? empty() : cell(T.n1(v / 1000) + 'k', statusOf(v, s.stepTarget, 2000), T.n0(v) + ' steps'); });
    addRow('Workout', (i) => { const v = D(i).workout; return !v ? empty() : cell(abbr(v), v === 'Rest' ? 'rest' : 'train', v); });
    addRow('Eating', (i) => { const v = D(i).eating; return !v ? empty() : cell(v === 'on' ? '\u2713' : v === 'ok' ? '~' : '\u2715', v === 'on' ? 'good' : v === 'ok' ? 'ok' : 'low', v === 'on' ? 'On track' : v === 'ok' ? 'Okay' : 'Off track'); });
    addRow('Protein', (i) => { const v = D(i).protein; const t = T.proteinTarget(i).value; return v == null ? empty() : cell(T.n0(v), statusOf(v, t, t * 0.15), v + ' g (target ' + t + ')'); });
    addRow('Fibre', (i) => { const v = D(i).fibre; return v == null ? empty() : cell(T.n0(v), statusOf(v, s.fibreTarget, s.fibreTarget * 0.15), v + ' g'); });
    T.activeSupps().forEach((sp) => addRow(sp.name, (i) => ((D(i).supps || {})[sp.id] ? cell('\u2713', 'good', sp.name + ' taken') : empty())));
    T.activeHabits().forEach((hb) => addRow(hb.name, (i) => {
      const v = (D(i).habits || {})[hb.id];
      if (!v) return empty();
      return typeof v === 'number' ? cell(T.n0(v), 'good', v + ' ' + (hb.unit || '')) : cell('\u2713', 'good', hb.name);
    }));
    root.append(h('section', { class: 'sec grid-sec' }, h('h2', { text: 'At a glance' }), grid,
      h('p', { class: 'hint', text: 'Dots under each date show the cycle phase. Tap a date to open that day.' })));

    // supplements and habits count
    const items = [...T.activeSupps().map((x) => ({ name: x.name, n: counted.filter((i) => (D(i).supps || {})[x.id]).length })),
      ...T.activeHabits().map((x) => ({ name: x.name, n: counted.filter((i) => (D(i).habits || {})[x.id]).length }))];
    if (items.length) {
      root.append(section('Consistency',
        h('div', { class: 'bars' }, items.map((it) => h('div', { class: 'bar-row' },
          h('span', { class: 'bn', text: it.name }),
          h('span', { class: 'bt' }, h('i', { class: 'neutral', style: 'width:' + (counted.length ? (it.n / counted.length) * 100 : 0) + '%' })),
          h('span', { class: 'bv', text: it.n + ' of ' + counted.length }))))));
    }
    return root;
  }

  /* ------------------------------------------------------------ TRENDS */
  function viewTrends() {
    const s = T.state.settings, today = T.today(), root = h('div', { class: 'view' });
    const logged = Object.keys(T.state.days).sort();
    const weeks = T.trendWeeks;
    const start = weeks === 0 ? (logged[0] || today) : T.addDays(today, -7 * weeks + 1);
    const days = T.range(start, today);
    const weekly = days.length > 90;

    root.append(h('header', { class: 'top plain' }, h('div', { class: 'datebar solo' }, h('div', { class: 'datetitle' }, h('h1', { text: 'Trends' }), h('p', { text: logged.length ? logged.length + ' days logged' : 'Nothing logged yet' })))));

    const chips = h('div', { class: 'chips range', role: 'group', 'aria-label': 'Date range' },
      [[4, '4 weeks'], [8, '8 weeks'], [12, '12 weeks'], [0, 'All']].map(([w, l]) =>
        h('button', { type: 'button', class: 'chip', 'aria-pressed': String(weeks === w), text: l, onclick: () => { T.trendWeeks = w; render(true); } })));
    root.append(h('section', { class: 'sec' }, chips, weekly ? h('p', { class: 'hint', text: 'Long range: bars show weekly averages.' }) : null));

    // build points, daily or weekly average
    const pointsFor = (key, fmtV, unit) => {
      if (!weekly) {
        return days.map((i) => {
          const v = T.day(i)[key];
          return { x: i, y: v == null ? null : v, xl: T.fmt(i, { day: 'numeric', month: 'short' }), label: T.fmt(i, { weekday: 'short', day: 'numeric', month: 'short' }), valueText: v == null ? '' : fmtV(v),
            tip: T.fmt(i, { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + (v == null ? 'no data' : fmtV(v) + (unit ? ' ' + unit : '')) };
        });
      }
      const buckets = new Map();
      days.forEach((i) => { const w = T.weekStart(i); if (!buckets.has(w)) buckets.set(w, []); buckets.get(w).push(T.day(i)[key]); });
      return [...buckets.entries()].map(([w, arr]) => {
        const v = T.avg(arr);
        return { x: w, y: v, xl: T.fmt(w, { day: 'numeric', month: 'short' }), label: 'Week of ' + T.fmt(w, { day: 'numeric', month: 'short' }), valueText: v == null ? '' : fmtV(v),
          tip: 'Week of ' + T.fmt(w, { day: 'numeric', month: 'short' }) + ': ' + (v == null ? 'no data' : 'avg ' + fmtV(v) + (unit ? ' ' + unit : '')) };
      });
    };

    // weight
    const weightPts = pointsFor('weight', T.n2, 'kg');
    const wBlock = h('section', { class: 'sec' }, h('h2', { text: 'Weight' }));
    wBlock.append(T.lineChart({ title: 'Weight', sub: 'kg', unit: 'kg', points: weightPts, fmtTick: T.n1, empty: 'Log your weight on the Today tab to see it here.' }));
    root.append(wBlock);


    root.append(h('section', { class: 'sec' }, h('h2', { text: 'Sleep and energy' }),
      T.barChart({ title: 'Sleep', sub: 'hours' + (weekly ? ', weekly average' : ''), unit: 'h', points: pointsFor('sleep', T.n1), target: s.sleepTarget, targetLabel: 'target ' + s.sleepTarget + ' h', fmtTick: T.n1 }),
      T.lineChart({ title: 'Energy', sub: '1 to 5' + (weekly ? ', weekly average' : ''), unit: '/5', points: pointsFor('energy', T.n1), min: 1, max: 5, fmtTick: (v) => T.n1(v) })));

    root.append(h('section', { class: 'sec' }, h('h2', { text: 'Movement' }),
      T.barChart({ title: 'Steps', sub: weekly ? 'weekly average' : 'per day', unit: 'steps', points: pointsFor('steps', T.n0), target: s.stepTarget, targetLabel: 'target ' + T.n0(s.stepTarget), fmtTick: (v) => (v >= 1000 ? T.n1(v / 1000) + 'k' : T.n0(v)) })));

    root.append(h('section', { class: 'sec' }, h('h2', { text: 'Protein and fibre' }),
      T.barChart({ title: 'Protein', sub: 'grams' + (weekly ? ', weekly average' : ''), unit: 'g', points: pointsFor('protein', T.n0), target: s.proteinTarget, targetLabel: 'target ' + s.proteinTarget + ' g' }),
      T.barChart({ title: 'Fibre', sub: 'grams' + (weekly ? ', weekly average' : ''), unit: 'g', points: pointsFor('fibre', T.n0), target: s.fibreTarget, targetLabel: 'target ' + s.fibreTarget + ' g' })));

    // by phase (all logged history, so patterns can build up over several cycles)
    const hasCycle = T.state.periodStarts.length > 0 && s.showCycle;
    if (hasCycle) {
      const byPhase = { menstrual: [], follicular: [], ovulation: [], luteal: [] };
      logged.forEach((i) => { const ci = T.cycleInfo(i); if (ci) byPhase[ci.phase].push(T.day(i)); });
      const total = PH_ORDER.reduce((n, k) => n + byPhase[k].length, 0);
      const rows = (key) => PH_ORDER.map((k) => { const vals = T.nums(byPhase[k].map((d) => d[key])); return { key: k, value: T.avg(vals), n: vals.length }; });
      root.append(section('By cycle phase',
        h('p', { class: 'hint', text: 'Uses everything you have logged (' + total + ' days with a phase). Phases are estimated from your period dates, so treat small gaps as noise. Sims suggests about three cycles before reading a pattern.' }),
        T.phaseBars({ title: 'Energy (1 to 5)', rows: rows('energy'), fmt: T.n1 }),
        T.phaseBars({ title: 'Sleep (hours)', rows: rows('sleep'), fmt: T.n1 }),
        T.phaseBars({ title: 'Steps', rows: rows('steps'), fmt: T.n0 }),
        T.phaseBars({ title: 'Protein (g)', rows: rows('protein'), fmt: T.n0 })));
    }

    // consistency over last 28 days with streaks
    const items = [...T.activeSupps().map((x) => ({ name: x.name, get: (d) => (d.supps || {})[x.id] })), ...T.activeHabits().map((x) => ({ name: x.name, get: (d) => (d.habits || {})[x.id] }))];
    if (items.length) {
      const last28 = T.range(T.addDays(today, -27), today);
      root.append(section('Habits, last 28 days', h('div', { class: 'bars' }, items.map((it) => {
        const n = last28.filter((i) => it.get(T.day(i))).length;
        let streak = 0, cur = today;
        if (!it.get(T.day(cur))) cur = T.addDays(cur, -1);
        while (it.get(T.day(cur))) { streak++; cur = T.addDays(cur, -1); }
        return h('div', { class: 'bar-row' },
          h('span', { class: 'bn', text: it.name }),
          h('span', { class: 'bt' }, h('i', { class: 'neutral', style: 'width:' + (n / 28) * 100 + '%' })),
          h('span', { class: 'bv', text: n + ' of 28' + (streak > 1 ? ', ' + streak + ' day streak' : '') }));
      }))));
    }
    return root;
  }

  /* ------------------------------------------------------------ GUIDE */
  function viewGuide() {
    const root = h('div', { class: 'view' }), s = T.state.settings;
    const ci = T.cycleInfo(T.today());
    root.append(h('header', { class: 'top' }, h('div', { class: 'datebar solo' }, h('div', { class: 'datetitle' }, h('h1', { text: 'Guide' }), h('p', { text: 'Training and fuelling around your cycle' })))));

    const phaseBody = (k) => {
      const P = T.PHASES[k];
      return h('div', { class: 'gbody' },
        h('h4', { text: 'Training' }), h('p', { text: P.train }),
        h('h4', { text: 'Fuel' }), h('p', { text: P.fuel }),
        h('h4', { text: 'Sleep and recovery' }), h('p', { text: P.sleep }),
        k === 'luteal' ? h('p', { class: 'note', text: T.LATE_LUTEAL }) : null);
    };

    if (ci) {
      const P = T.PHASES[ci.phase];
      root.append(h('section', { class: 'sec' },
        h('div', { class: 'cycle-main' }, h('span', { class: 'phase-pill ph-' + ci.phase, text: P.name }), h('span', { class: 'cd', text: P.level + ', day ' + ci.cd + ' of ' + ci.len }), ci.projected ? h('span', { class: 'tag', text: 'estimated' }) : null),
        phaseBody(ci.phase)));
    } else if (s.showCycle) {
      root.append(section('Your phase',
        h('p', { text: 'Add the first day of your last period to see which phase you are in.' }),
        h('button', { type: 'button', class: 'btn small', text: 'Add period start', onclick: () => dateDlg('First day of your last period', 'Phases are estimated from this date and your cycle settings.', T.today(), addPeriodStart) })));
    }

    root.append(section('Use it as a prompt, not a rule', h('p', { text: T.READINESS })));

    root.append(section('All four phases', ...PH_ORDER.map((k) => h('details', { class: 'acc' },
      h('summary', null, h('span', { class: 'phase-pill ph-' + k, text: T.PHASES[k].name }), h('span', { class: 'lvl', text: T.PHASES[k].level })),
      phaseBody(k)))));

    const L = s.lutealLen, len = s.cycleLen, ov = Math.max(len - L, s.periodLen + 3);
    root.append(section('Your phase dates',
      h('p', { text: 'With a ' + len + '-day cycle, a ' + s.periodLen + '-day period and a ' + L + '-day luteal phase: menstrual days 1 to ' + s.periodLen + ', follicular ' + (s.periodLen + 1) + ' to ' + (ov - 2) + ', ovulation ' + (ov - 1) + ' to ' + (ov + 1) + ', luteal ' + (ov + 2) + ' to ' + len + '.' }),
      h('p', { class: 'hint', text: 'Ovulation timing varies a lot, especially in longer cycles. You can change these lengths in Settings, and each logged period start resets the count.' })));

    root.append(section('Fuelling around training',
      h('div', { class: 'ftable' }, T.FUEL_ROWS.map(([when, what]) => h('div', { class: 'frow' }, h('strong', { text: when }), h('p', { text: what })))),
      h('p', { class: 'hint', text: 'From the ROAR supplemental resources, summarised. Low or no fat in the window around a session helps food leave the stomach faster. Higher fat is fine at other times.' })));

    root.append(section('Where this comes from',
      h('p', { text: 'Summarised in plain words from public interviews and articles by Dr Stacy Sims and from the ROAR supplemental resources pack. It is not quoted from the book, and it is general information, not medical advice. If your cycle is irregular, absent or painful, talk to a doctor.' }),
      h('ul', { class: 'src' }, T.SOURCES.map(([t, u]) => h('li', null, u ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: t }) : h('span', { text: t }))))));
    return root;
  }

  /* ------------------------------------------------------------ SETTINGS */
  function setNum(key, label, o) {
    o = o || {};
    const s = T.state.settings;
    const input = h('input', { type: 'number', inputmode: 'decimal', id: 's-' + key, step: o.step || 'any', min: o.min != null ? o.min : 0, value: s[key] == null ? '' : s[key] });
    input.addEventListener('change', () => {
      const v = input.value === '' ? null : Number(input.value);
      if (v !== null && !Number.isFinite(v)) return;
      s[key] = v == null && o.required ? T.defaults().settings[key] : v;
      T.save(); if (o.after) o.after();
    });
    return h('div', { class: 'row' }, h('label', { for: 's-' + key, text: label }), h('div', { class: 'field-wrap' }, input, o.unit ? h('span', { class: 'unit', text: o.unit }) : null), o.hint ? h('p', { class: 'hint', text: o.hint }) : null);
  }
  function setToggle(key, label, hint) {
    const s = T.state.settings;
    const row = h('div', { class: 'row stack' }, tick(label, !!s[key], (on) => { s[key] = on; T.save(); }), hint ? h('p', { class: 'hint', text: hint }) : null);
    return row;
  }

  function viewSettings() {
    const s = T.state.settings, root = h('div', { class: 'view' });
    root.append(h('header', { class: 'top' }, h('div', { class: 'datebar solo' }, h('div', { class: 'datetitle' }, h('h1', { text: 'Settings' }), h('p', { text: 'Targets, cycle, your lists and your data' })))));

    root.append(section('Targets',
      setNum('stepTarget', 'Daily steps', { step: 100, required: true }),
      setNum('sleepTarget', 'Sleep', { unit: 'h', step: 0.25, required: true }),
      setNum('bodyWeight', 'Body weight', { unit: 'kg', step: 0.1, hint: 'Only used to calculate protein and fibre targets below.' }),
      setNum('proteinTarget', 'Protein', { unit: 'g', step: 1, required: true }),
      setNum('fibreTarget', 'Fibre', { unit: 'g', step: 1, required: true }),
      h('div', { class: 'row stack' }, h('button', { type: 'button', class: 'btn small', text: 'Calculate from body weight', onclick: () => {
        if (!s.bodyWeight) { dialog('Add your body weight', h('p', { text: 'Enter your body weight above first.' }), [{ label: 'OK', kind: 'primary' }]); return; }
        s.proteinTarget = Math.round(s.bodyWeight * 2.3); s.fibreTarget = Math.round(s.bodyWeight * 0.4); T.save(); render(true);
      } }), h('p', { class: 'hint', text: 'Uses 2.3 g of protein and 0.4 g of fibre per kg, the mid-points of the ranges in your nutrition sheet.' })),
      setToggle('lutealProtein', 'Raise the protein target about 12% in the luteal phase', 'Sims cites roughly 12 percent higher protein needs in the luteal phase. Turn this off to keep one fixed target.')));

    const summary = h('p', { class: 'hint' });
    const upd = () => {
      const len = s.cycleLen, ov = Math.max(len - s.lutealLen, s.periodLen + 3);
      summary.textContent = 'Menstrual 1 to ' + s.periodLen + ', follicular ' + (s.periodLen + 1) + ' to ' + (ov - 2) + ', ovulation ' + (ov - 1) + ' to ' + (ov + 1) + ', luteal ' + (ov + 2) + ' to ' + len + '.';
    };
    const starts = h('div', { class: 'plist' });
    const drawStarts = () => {
      starts.replaceChildren(...(T.state.periodStarts.length ? [...T.state.periodStarts].reverse().map((p) => h('div', { class: 'prow' },
        h('span', { text: T.fmt(p, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) }),
        h('button', { type: 'button', class: 'link danger', text: 'Remove', 'aria-label': 'Remove period start ' + p, onclick: () => { T.state.periodStarts = T.state.periodStarts.filter((x) => x !== p); T.save(); drawStarts(); upd(); } }))) : [h('p', { class: 'hint', text: 'No period dates yet.' })]));
    };
    drawStarts();
    const addInput = h('input', { type: 'date', 'aria-label': 'Period start date', max: T.addDays(T.today(), 1), value: T.today() });
    upd();
    root.append(section('Cycle',
      setToggle('showCycle', 'Show cycle phases and guidance'),
      setNum('cycleLen', 'Usual cycle length', { unit: 'days', step: 1, min: 20, required: true, after: upd }),
      setNum('periodLen', 'Period length', { unit: 'days', step: 1, min: 1, required: true, after: upd }),
      setNum('lutealLen', 'Luteal phase length', { unit: 'days', step: 1, min: 8, required: true, after: upd, hint: 'Days from ovulation to your next period. Usually 11 to 17. Ovulation is placed this far before the end of your cycle.' }),
      setNum('photoDay', 'Progress photo cycle day', { step: 1, min: 1, required: true, hint: 'The cycle day the Today tab prompts you to take a progress photo.' }),
      summary,
      h('div', { class: 'row stack' }, h('span', { class: 'lbl', text: 'Period start dates' }), starts,
        h('div', { class: 'addrow' }, addInput, h('button', { type: 'button', class: 'btn small', text: 'Add', onclick: () => {
          if (!addInput.value) return;
          const set = new Set(T.state.periodStarts); set.add(addInput.value);
          T.state.periodStarts = [...set].sort(); T.save(); drawStarts(); upd();
        } })),
        h('p', { class: 'hint', text: 'Log each real period start. Phases then follow your actual cycle lengths instead of the usual length.' }))));

    const lists = h('section', { class: 'sec', id: 'lists' }, h('h2', { text: 'Your lists' }),
      listEditor('workouts', 'Workout types', 'e.g. Pilates'),
      listEditor('supplements', 'Supplements', 'e.g. Magnesium'),
      listEditor('habits', 'Habits', 'e.g. Meditation'));
    root.append(lists);

    root.append(section('Your data',
      h('p', { class: 'hint', text: 'Everything is stored in this browser on this device. Nothing is sent anywhere. Clearing site data erases it, so save backups.' }),
      h('p', { class: 'hint', text: s.lastBackup ? 'Last backup: ' + T.fmt(s.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' }) : 'You have not backed up yet.' }),
      h('div', { class: 'btnrow' },
        h('button', { type: 'button', class: 'btn primary', text: 'Save backup (JSON)', onclick: exportJSON }),
        h('button', { type: 'button', class: 'btn', text: 'Export spreadsheet (CSV)', onclick: exportCSV }),
        h('button', { type: 'button', class: 'btn', text: 'Import backup', onclick: () => $('#import-file').click() }),
        h('button', { type: 'button', class: 'btn danger', text: 'Erase everything', onclick: () => confirmDlg('Erase all data?', 'This deletes every log, list and setting on this device. Save a backup first if you might want it back.', 'Erase everything', () => { T.state = T.defaults(); T.save(); T.selected = T.today(); render(); }, true) })),
      h('input', { type: 'file', id: 'import-file', accept: 'application/json,.json', hidden: true, onchange: importFile })));

    if (T.anchor) { const a = T.anchor; T.anchor = null; setTimeout(() => { const el = document.getElementById(a); if (el) el.scrollIntoView(); }, 0); }
    return root;
  }

  function listEditor(kind, title, placeholder) {
    const wrap = h('div', { class: 'list-ed' });
    const L = () => T.state.lists[kind];
    const draw = () => {
      wrap.replaceChildren(h('h3', { text: title }));
      const active = kind === 'workouts' ? L() : L().filter((x) => !x.archived);
      active.forEach((it, idx) => {
        const name = kind === 'workouts' ? it : it.name;
        const input = h('input', { type: 'text', value: name, 'aria-label': title + ' name', maxlength: 40 });
        input.addEventListener('change', () => {
          const v = input.value.trim();
          if (!v || (kind === 'workouts' && L().some((w, j) => j !== idx && w === v))) { input.value = name; return; }
          if (kind === 'workouts') {
            Object.values(T.state.days).forEach((d) => { if (d.workout === name) d.workout = v; });
            L()[idx] = v;
          } else it.name = v;
          T.save(); draw();
        });
        const row = h('div', { class: 'lrow' }, input);
        if (kind === 'habits') {
          const type = h('select', { 'aria-label': 'Habit type' }, h('option', { value: 'tick', text: 'Tick' }), h('option', { value: 'number', text: 'Number' }));
          type.value = it.type;
          type.addEventListener('change', () => { it.type = type.value; T.save(); draw(); });
          row.append(type);
          if (it.type === 'number') {
            const unit = h('input', { type: 'text', value: it.unit || '', placeholder: 'unit', 'aria-label': 'Unit', maxlength: 10, class: 'unit-in' });
            unit.addEventListener('change', () => { it.unit = unit.value.trim(); T.save(); });
            row.append(unit);
          }
        }
        row.append(h('button', { type: 'button', class: 'link danger', text: kind === 'workouts' ? 'Delete' : 'Archive', 'aria-label': (kind === 'workouts' ? 'Delete ' : 'Archive ') + name,
          onclick: () => { if (kind === 'workouts') L().splice(idx, 1); else it.archived = true; T.save(); draw(); } }));
        wrap.append(row);
      });
      const add = h('input', { type: 'text', placeholder, 'aria-label': 'New ' + title.toLowerCase(), maxlength: 40 });
      const doAdd = () => {
        const v = add.value.trim(); if (!v) return;
        if (kind === 'workouts') { if (!L().includes(v)) L().push(v); }
        else L().push(kind === 'habits' ? { id: T.uid(), name: v, type: 'tick', unit: '' } : { id: T.uid(), name: v });
        T.save(); draw();
        const again = wrap.querySelector('.addrow input'); if (again) again.focus();
      };
      add.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doAdd(); } });
      wrap.append(h('div', { class: 'addrow' }, add, h('button', { type: 'button', class: 'btn small', text: 'Add', onclick: doAdd })));
      if (kind !== 'workouts') {
        const arch = L().filter((x) => x.archived);
        if (arch.length) wrap.append(h('details', { class: 'acc small' }, h('summary', { text: 'Archived (' + arch.length + ')' }),
          arch.map((it) => h('div', { class: 'lrow' }, h('span', { class: 'aname', text: it.name }),
            h('button', { type: 'button', class: 'link', text: 'Restore', onclick: () => { delete it.archived; T.save(); draw(); } }),
            h('button', { type: 'button', class: 'link danger', text: 'Delete for good', onclick: () => confirmDlg('Delete ' + it.name + '?', 'Its history is removed from every day. This cannot be undone.', 'Delete', () => {
              T.state.lists[kind] = L().filter((x) => x !== it);
              Object.values(T.state.days).forEach((d) => { const bag = d[kind === 'habits' ? 'habits' : 'supps']; if (bag) delete bag[it.id]; });
              T.save(); draw();
            }, true) })))));
      }
    };
    draw();
    return wrap;
  }

  /* ------------------------------------------------------------ export / import */
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function exportJSON() {
    const out = Object.assign({ app: 'daily-tracker', exported: T.today() }, T.state);
    out.settings = Object.assign({}, T.state.settings, { lastBackup: T.today() });
    download('daily-tracker-backup-' + T.today() + '.json', JSON.stringify(out, null, 1), 'application/json');
    T.state.settings.lastBackup = T.today(); T.save();
    if (T.view === 'settings') render(true); else drawBanner();
  }
  function exportCSV() {
    const habits = T.state.lists.habits, supps = T.state.lists.supplements;
    const head = ['date', 'cycle_day', 'phase', 'weight_kg', 'progress_photo', 'sleep_h', 'sleep_quality', 'energy', 'steps', 'workout', 'eating', 'protein_g', 'fibre_g',
      ...supps.map((x) => 'supp: ' + x.name), ...habits.map((x) => 'habit: ' + x.name), 'note'];
    const q = (v) => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = Object.keys(T.state.days).sort().map((i) => {
      const d = T.state.days[i], ci = T.cycleInfo(i);
      return [i, ci ? ci.cd : '', ci ? ci.phase : '', d.weight, d.photo ? 1 : '', d.sleep, d.sleepQ, d.energy, d.steps, d.workout, d.eating, d.protein, d.fibre,
        ...supps.map((x) => ((d.supps || {})[x.id] ? 1 : '')), ...habits.map((x) => { const v = (d.habits || {})[x.id]; return v === true ? 1 : v || ''; }), d.note].map(q).join(',');
    });
    download('daily-tracker-' + T.today() + '.csv', [head.map(q).join(','), ...rows].join('\n'), 'text/csv');
  }
  function importFile(e) {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onerror = () => dialog('Could not read the file', h('p', { text: 'The file could not be opened.' }), [{ label: 'OK', kind: 'primary' }]);
    r.onload = () => {
      let obj;
      try { obj = JSON.parse(r.result); } catch (err) { obj = null; }
      if (!obj || typeof obj !== 'object' || !obj.days || typeof obj.days !== 'object') {
        dialog('Not a tracker backup', h('p', { text: 'This file is not a Daily Tracker backup. Choose a .json file saved from this app.' }), [{ label: 'OK', kind: 'primary' }]);
        return;
      }
      const keys = Object.keys(obj.days).sort();
      const txt = keys.length + ' days' + (keys.length ? ' (' + T.fmt(keys[0], { day: 'numeric', month: 'short', year: 'numeric' }) + ' to ' + T.fmt(keys[keys.length - 1], { day: 'numeric', month: 'short', year: 'numeric' }) + ')' : '') + ' found.';
      dialog('Import backup', h('div', null, h('p', { text: txt }), h('p', { class: 'hint', text: 'Merge keeps what you have and adds or updates days from the file. Replace swaps everything for the file.' })), [
        { label: 'Cancel', kind: 'ghost' },
        { label: 'Replace all', kind: 'danger', fn: () => { T.state = T.migrate(obj); T.save(); render(); } },
        { label: 'Merge', kind: 'primary', fn: () => { mergeIn(obj); T.save(); render(); } }]);
    };
    r.readAsText(f);
  }
  function mergeIn(obj) {
    const inc = T.migrate(obj), st = T.state;
    Object.entries(inc.days).forEach(([k, v]) => { st.days[k] = Object.assign({}, st.days[k] || {}, v); });
    st.periodStarts = [...new Set([...st.periodStarts, ...inc.periodStarts])].sort();
    Object.keys(obj.settings || {}).forEach((k) => { if (k !== 'lastBackup' && k in st.settings) st.settings[k] = obj.settings[k]; });
    inc.lists.workouts.forEach((w) => { if (!st.lists.workouts.includes(w)) st.lists.workouts.push(w); });
    ['supplements', 'habits'].forEach((kind) => inc.lists[kind].forEach((x) => { if (!st.lists[kind].some((y) => y.id === x.id)) st.lists[kind].push(x); }));
    // any workout names used in imported days should be selectable
    Object.values(inc.days).forEach((d) => { if (d.workout && !st.lists.workouts.includes(d.workout)) st.lists.workouts.push(d.workout); });
  }

  /* ------------------------------------------------------------ boot */
  T.load();
  render();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }
  window.addEventListener('pageshow', () => { if (T.selected > T.today()) T.selected = T.today(); });
})();
