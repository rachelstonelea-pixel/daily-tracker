'use strict';
window.T = window.T || {};

(function () {
  const KEY = 'daily-tracker-v1';

  /* ---------- tiny DOM helper (user text only ever goes in as text) ---------- */
  T.h = function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled') el[k] = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    const add = (kid) => {
      if (kid == null || kid === false) return;
      if (Array.isArray(kid)) kid.forEach(add);
      else if (kid instanceof Node) el.appendChild(kid);
      else el.appendChild(document.createTextNode(String(kid)));
    };
    kids.forEach(add);
    return el;
  };
  T.$ = (s, el = document) => el.querySelector(s);

  /* ---------- dates (local, as YYYY-MM-DD strings) ---------- */
  T.iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  T.parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  T.addDays = (s, n) => { const d = T.parse(s); d.setDate(d.getDate() + n); return T.iso(d); };
  T.diffDays = (a, b) => {
    const A = T.parse(a), B = T.parse(b);
    return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 864e5);
  };
  T.today = () => T.iso(new Date());
  T.weekStart = (s) => T.addDays(s, -((T.parse(s).getDay() + 6) % 7));
  T.fmt = (s, o) => T.parse(s).toLocaleDateString('en-GB', o);
  T.range = (a, b) => { const out = []; for (let d = a; d <= b; d = T.addDays(d, 1)) out.push(d); return out; };
  T.uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

  /* ---------- maths ---------- */
  T.nums = (arr) => arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
  T.avg = (arr) => { const a = T.nums(arr); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
  T.n0 = (v) => (v == null ? '' : Math.round(v).toLocaleString('en-GB'));
  T.n1 = (v) => (v == null ? '' : (Math.round(v * 10) / 10).toLocaleString('en-GB'));
  T.n2 = (v) => (v == null ? '' : (Math.round(v * 100) / 100).toLocaleString('en-GB'));

  /* ---------- state ---------- */
  T.defaults = () => ({
    version: 1,
    settings: {
      stepTarget: 10000, sleepTarget: 8, proteinTarget: 120, fibreTarget: 30, bodyWeight: null,
      lutealProtein: true,
      showCycle: true, cycleLen: 31, periodLen: 5, lutealLen: 14, photoDay: 13,
      lastBackup: null
    },
    periodStarts: [],
    lists: {
      workouts: ['Upper Body', 'Lower Body', 'Full Body', 'Hyrox', 'Hybrid', 'Home', 'Rest'],
      supplements: [{ id: 'creatine', name: 'Creatine' }, { id: 'collagen', name: 'Collagen' }],
      habits: [
        { id: 'writing', name: 'Writing', type: 'tick', unit: '' },
        { id: 'reading', name: 'Reading', type: 'tick', unit: '' },
        { id: 'skills', name: 'Skills', type: 'tick', unit: '' }
      ]
    },
    days: {}
  });

  T.migrate = (raw) => {
    const d = T.defaults();
    const s = Object.assign({}, d.settings, raw.settings || {});
    if (raw.settings && raw.settings.photoDay == null) { const o = raw.settings.measureDay != null ? raw.settings.measureDay : raw.settings.weighInDay; if (o != null) s.photoDay = o; }
    delete s.weighInDay; delete s.measureDay;
    const lists = {
      workouts: Array.isArray(raw.lists && raw.lists.workouts) ? raw.lists.workouts : d.lists.workouts,
      supplements: Array.isArray(raw.lists && raw.lists.supplements) ? raw.lists.supplements : d.lists.supplements,
      habits: Array.isArray(raw.lists && raw.lists.habits) ? raw.lists.habits : d.lists.habits
    };
    return {
      version: 1, settings: s, lists,
      periodStarts: Array.isArray(raw.periodStarts) ? [...new Set(raw.periodStarts)].sort() : [],
      days: raw.days && typeof raw.days === 'object' ? raw.days : {}
    };
  };

  T.storageOK = true;
  T.load = () => {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { T.storageOK = false; }
    if (raw) {
      try { T.state = T.migrate(JSON.parse(raw)); return; }
      catch (e) { try { localStorage.setItem(KEY + '-corrupt', raw); } catch (e2) { /* ignore */ } }
    }
    T.state = T.defaults();
  };
  T.save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(T.state)); T.storageOK = true; }
    catch (e) { T.storageOK = false; if (T.onStorageError) T.onStorageError(); }
  };

  T.day = (iso) => T.state.days[iso] || {};
  T.setDay = (iso, patch) => {
    const cur = Object.assign({}, T.state.days[iso] || {});
    for (const [k, v] of Object.entries(patch)) {
      const empty = v === '' || v == null || v === false || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
      if (empty) delete cur[k]; else cur[k] = v;
    }
    if (Object.keys(cur).length) T.state.days[iso] = cur; else delete T.state.days[iso];
    T.save();
  };

  T.activeSupps = () => T.state.lists.supplements.filter((x) => !x.archived);
  T.activeHabits = () => T.state.lists.habits.filter((x) => !x.archived);

  /* ---------- cycle ---------- */
  // Returns null when there is nothing to show. Phase lengths come from settings:
  // ovulation day = cycle length minus luteal length, with a 3-day window around it.
  T.cycleInfo = (iso) => {
    const s = T.state.settings;
    const starts = T.state.periodStarts;
    if (!s.showCycle || !starts.length) return null;
    let start = null;
    for (const p of starts) { if (p <= iso) start = p; else break; }
    if (!start) return null;
    const idx = starts.indexOf(start);
    const isLast = idx === starts.length - 1;
    const len = isLast ? s.cycleLen : T.diffDays(start, starts[idx + 1]);
    let d = T.diffDays(start, iso);
    let projected = false;
    if (isLast && d >= len) { d = d % len; projected = true; }
    const cd = d + 1;
    const ov = Math.max(len - s.lutealLen, s.periodLen + 3);
    let phase;
    if (cd <= s.periodLen) phase = 'menstrual';
    else if (cd < ov - 1) phase = 'follicular';
    else if (cd <= ov + 1) phase = 'ovulation';
    else phase = 'luteal';
    return { cd, len, ov, phase, projected, lateLuteal: phase === 'luteal' && cd > len - 5 };
  };

  T.proteinTarget = (iso) => {
    const s = T.state.settings;
    const ci = T.cycleInfo(iso);
    if (s.lutealProtein && ci && ci.phase === 'luteal') return { value: Math.round(s.proteinTarget * 1.12), adjusted: true };
    return { value: s.proteinTarget, adjusted: false };
  };

  /* ---------- tooltip ---------- */
  let ttTimer = null;
  T.tipShow = (evt, text) => {
    const tt = document.getElementById('tt');
    tt.textContent = text; tt.hidden = false;
    const pad = 10, w = tt.offsetWidth, h = tt.offsetHeight;
    let x = evt.clientX - w / 2, y = evt.clientY - h - 14;
    x = Math.max(pad, Math.min(window.innerWidth - w - pad, x));
    if (y < pad) y = evt.clientY + 18;
    tt.style.left = x + 'px'; tt.style.top = y + 'px';
    clearTimeout(ttTimer);
    if (evt.pointerType === 'touch') ttTimer = setTimeout(T.tipHide, 2200);
  };
  T.tipHide = () => { const tt = document.getElementById('tt'); if (tt) tt.hidden = true; };
})();
