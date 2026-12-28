/* Try a year: the same deed words read against every year on the dial. Uses the engine's own rules. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.SeloYears = factory(root.Selo);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  var FROM = 1900, TO = 2010, MAX = 4000;
  // The visitor picks the year, so the sample leaves its own date line out.
  var DATE_LINE = 'Aos catorze dias do mês de Março de mil novecentos e sessenta, na cidade';
  var SWAPS = [
    { id: 'place', label: 'Panaji', to: 'Pangim', from: 'Panaji', put: 'Pangim' },
    { id: 'money', label: 'rupias', to: 'escudos', from: 'quinhentas rupias (Rs. 4.500)', put: 'quinhentos escudos (4.500$00)' },
    { id: 'forms', label: 'Forms I and XIV', to: 'no form', from: ' nos Formulários I e XIV', put: ' da matriz' }
  ];
  function sample(deed) { return deed.original.replace(DATE_LINE, 'Na cidade'); }
  function swap(text, on) {
    return SWAPS.reduce(function (t, s) { return on[s.id] ? t.replace(s.from, s.put) : t; }, text);
  }
  // Each year stands for its 1 July.
  function at(text, year) {
    return S.anachronisms({ date: year + '-07-01', original: text, translation: '' });
  }
  var RANK = { low: 1, medium: 2, high: 3 };
  function strip(text) {
    var out = [];
    for (var y = FROM; y <= TO; y++) {
      var f = at(text, y);
      out.push({ year: y, count: f.length, worst: f.reduce(function (w, x) { return RANK[x.severity] > (RANK[w] || 0) ? x.severity : w; }, '') });
    }
    return out;
  }
  // Runs of years in which no dated rule objects.
  function quiet(cells) {
    var runs = [], open = null;
    cells.forEach(function (c) {
      if (c.count) { open = null; return; }
      if (!open) runs.push(open = [c.year, c.year]);
      open[1] = c.year;
    });
    return runs;
  }
  function quietLine(cells) {
    var runs = quiet(cells);
    if (!runs.length) return 'Some rule objects to these words in every year from ' + FROM + ' to ' + TO + '.';
    if (runs.length === 1 && runs[0][0] === FROM && runs[0][1] === TO) return 'No dated rule objects to these words in any year from ' + FROM + ' to ' + TO + '.';
    return 'No dated rule objects to these words in ' + runs.map(function (r) { return r[0] === r[1] ? String(r[0]) : r[0] + ' to ' + r[1]; }).join(', ') + '.';
  }
  return { FROM: FROM, TO: TO, MAX: MAX, SWAPS: SWAPS, sample: sample, swap: swap, at: at, strip: strip, quiet: quiet, quietLine: quietLine };
});
