'use strict';
window.T = window.T || {};

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const h = T.h;

  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(NS, tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    kids.forEach((k) => { if (k != null) el.append(k); });
    return el;
  }

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / p;
    const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return n * p;
  }

  function wrap(o, svg) {
    const rows = o.points.filter((p) => p.y != null);
    const table = h('table', { class: 'data-table' },
      h('thead', null, h('tr', null, h('th', { text: 'Date' }), h('th', { text: o.unit ? 'Value (' + o.unit + ')' : 'Value' }))),
      h('tbody', null, rows.map((p) => h('tr', null, h('td', { text: p.label }), h('td', { text: p.valueText })))));
    return h('figure', { class: 'chart' },
      h('figcaption', null, h('strong', { text: o.title }), o.sub ? h('span', { class: 'sub', text: o.sub }) : null),
      rows.length ? svg : h('p', { class: 'empty', text: o.empty || 'No data in this range yet.' }),
      rows.length ? h('details', { class: 'tview' }, h('summary', { text: 'View as table' }), table) : null);
  }

  function xLabels(svg, pts, step, ml, W, H, mb) {
    const n = pts.length;
    const idxs = n === 1 ? [0] : n < 6 ? [0, n - 1] : [0, Math.round((n - 1) / 2), n - 1];
    [...new Set(idxs)].forEach((i, k, arr) => {
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      const x = i === 0 ? ml + step * i : i === n - 1 ? ml + step * (i + 1) : ml + step * (i + 0.5);
      svg.append(s('text', { x, y: H - mb + 15, 'text-anchor': anchor, class: 'c-tick' }, pts[i].xl));
    });
  }

  function hover(svg, pts, i, x, step, y, hgt) {
    const r = s('rect', { x, y, width: step, height: hgt, fill: 'transparent', class: 'c-hit' });
    const show = (e) => T.tipShow(e, pts[i].tip);
    r.addEventListener('pointermove', show);
    r.addEventListener('pointerdown', show);
    r.addEventListener('pointerleave', T.tipHide);
    svg.append(r);
  }

  /* Bar chart on a calendar axis. Bars always start at zero. */
  T.barChart = function (o) {
    const W = 340, H = 156, ml = 38, mr = 8, mt = 10, mb = 24;
    const pts = o.points, n = pts.length;
    const vals = T.nums(pts.map((p) => p.y));
    const top = niceMax(Math.max(o.target || 0, ...vals, 1) * 1.05);
    const pw = W - ml - mr, ph = H - mt - mb, step = pw / n;
    const bw = Math.min(18, Math.max(1.5, step * 0.72));
    const yOf = (v) => mt + ph - (v / top) * ph;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg', role: 'img', 'aria-label': o.aria || o.title });
    [0, 0.5, 1].forEach((f) => {
      const v = top * f, y = yOf(v);
      svg.append(s('line', { x1: ml, x2: W - mr, y1: y, y2: y, class: f === 0 ? 'c-base' : 'c-grid' }));
      svg.append(s('text', { x: ml - 6, y: y + 3.5, 'text-anchor': 'end', class: 'c-tick' }, o.fmtTick ? o.fmtTick(v) : T.n0(v)));
    });
    pts.forEach((p, i) => {
      if (p.y == null) return;
      const x = ml + step * i + (step - bw) / 2, y = yOf(p.y);
      svg.append(s('rect', { x, y, width: bw, height: Math.max(1, mt + ph - y), rx: Math.min(3, bw / 2), class: 'c-bar' }));
    });
    if (o.target) {
      const y = yOf(o.target);
      svg.append(s('line', { x1: ml, x2: W - mr, y1: y, y2: y, class: 'c-target' }));
      svg.append(s('text', { x: W - mr, y: y - 4, 'text-anchor': 'end', class: 'c-label' }, o.targetLabel || 'target'));
    }
    xLabels(svg, pts, step, ml, W, H, mb);
    pts.forEach((p, i) => hover(svg, pts, i, ml + step * i, step, mt, ph));
    return wrap(o, svg);
  };

  /* Line chart on a calendar axis. Gaps stay gaps. Highlighted points get a ring. */
  T.lineChart = function (o) {
    const W = 340, H = 156, ml = 38, mr = 10, mt = 12, mb = 24;
    const pts = o.points, n = pts.length;
    const vals = T.nums(pts.map((p) => p.y));
    let lo = o.min != null ? o.min : Math.min(...vals), hi = o.max != null ? o.max : Math.max(...vals);
    if (!vals.length) { lo = 0; hi = 1; }
    if (o.min == null || o.max == null) { const pad = (hi - lo || 1) * 0.25; if (o.min == null) lo -= pad; if (o.max == null) hi += pad; }
    const pw = W - ml - mr, ph = H - mt - mb, step = pw / n;
    const xOf = (i) => ml + step * (i + 0.5);
    const yOf = (v) => mt + ph - ((v - lo) / (hi - lo)) * ph;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg', role: 'img', 'aria-label': o.aria || o.title });
    [0, 0.5, 1].forEach((f) => {
      const v = lo + (hi - lo) * f, y = yOf(v);
      svg.append(s('line', { x1: ml, x2: W - mr, y1: y, y2: y, class: f === 0 ? 'c-base' : 'c-grid' }));
      svg.append(s('text', { x: ml - 6, y: y + 3.5, 'text-anchor': 'end', class: 'c-tick' }, o.fmtTick ? o.fmtTick(v) : T.n1(v)));
    });
    const have = pts.map((p, i) => ({ p, i })).filter((q) => q.p.y != null);
    if (have.length > 1) {
      const d = have.map((q, k) => (k ? 'L' : 'M') + xOf(q.i).toFixed(1) + ' ' + yOf(q.p.y).toFixed(1)).join(' ');
      svg.append(s('path', { d, class: 'c-line', fill: 'none' }));
    }
    have.forEach((q) => {
      const hl = q.p.hl;
      svg.append(s('circle', { cx: xOf(q.i), cy: yOf(q.p.y), r: hl ? 6 : 4, class: hl ? 'c-dot c-dot-hl' : 'c-dot' }));
    });
    xLabels(svg, pts, step, ml, W, H, mb);
    pts.forEach((p, i) => { if (p.y != null) hover(svg, pts, i, ml + step * i, step, mt, ph); });
    return wrap(o, svg);
  };

  /* Four phase bars for one measure. Phase is named in text, so colour is never the only cue. */
  T.phaseBars = function (o) {
    const max = Math.max(...T.nums(o.rows.map((r) => r.value)), 0.0001);
    return h('div', { class: 'phase-block' },
      h('h4', { text: o.title }),
      o.rows.map((r) => h('div', { class: 'phase-row' },
        h('span', { class: 'pr-name', text: T.PHASES[r.key].name }),
        h('span', { class: 'pr-track' },
          r.value == null ? null : h('i', { class: 'pr-fill ph-' + r.key, style: 'width:' + Math.max(3, (r.value / max) * 100) + '%' })),
        h('span', { class: 'pr-val', text: r.value == null ? 'no data' : o.fmt(r.value) + '  (' + r.n + (r.n === 1 ? ' day)' : ' days)') }))));
  };
})();
