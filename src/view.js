// Pure HTML-string renderers, shared by the page and the build script.
const WINDS = ['E', 'S', 'W', 'N'];
const WIND_NAMES = ['East', 'South', 'West', 'North'];
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

function describe(s) {
  const st = s.stats;
  const full = s.sizes.filter((x) => x === s.seats).length, small = s.sizes.length - full;
  const chips = [];
  if (small) chips.push(plural(full, 'table', 'tables') + ' of ' + s.seats + ', ' + plural(small, 'table', 'tables') + ' of ' + (s.seats - 1));
  else chips.push(plural(s.tables, 'table', 'tables'));
  chips.push(plural(s.roundsCount, 'round', 'rounds'));
  chips.push(s.byesPerRound ? s.byesPerRound + ' sit out each round' : 'nobody sits out');
  let verdict, warn = false;
  if (s.tables === 1) verdict = 'With one table, everyone at it plays together every round.';
  else if (st.repeatPairs === 0) verdict = 'Nobody plays with the same person twice.';
  else { warn = true; verdict = plural(st.repeatPairs, 'pair plays', 'pairs play') + ' together more than once, and no pair more than ' + st.maxMeet + ' times.'; }
  return { chips, verdict, warn };
}

function renderByRound(s, nameOf, match) {
  const useWinds = s.seats === 4;
  let html = '';
  s.rounds.forEach((rd, r) => {
    html += '<div class="round"><h3>Round ' + (r + 1) + '</h3><div class="tables">';
    rd.tables.forEach((tb, t) => {
      html += '<div class="tbl"><h4>Table ' + (t + 1) + '</h4><ul>';
      tb.forEach((p, pos) => {
        html += '<li' + (match && match(p) ? ' class="hit"' : '') + '>' + (useWinds ? '<span class="wind" title="' + WIND_NAMES[pos] + '">' + WINDS[pos] + '</span>' : '') + '<span>' + esc(nameOf(p)) + '</span></li>';
      });
      html += '</ul></div>';
    });
    html += '</div>';
    if (rd.byes.length) html += '<p class="byes">Sitting out: ' + rd.byes.map((p) => esc(nameOf(p))).join(', ') + '</p>';
    html += '</div>';
  });
  return html;
}

function whereTable(s, long) {
  const useWinds = s.seats === 4;
  const where = Array.from({ length: s.players }, () => []);
  s.rounds.forEach((rd, r) => {
    rd.tables.forEach((tb, t) => tb.forEach((p, pos) => { where[p][r] = 'Table ' + (t + 1) + (useWinds ? (long ? ', ' + WIND_NAMES[pos] : ' · ' + WINDS[pos]) : ''); }));
    rd.byes.forEach((p) => { where[p][r] = 'sits out'; });
  });
  return where;
}

function renderByPlayer(s, nameOf, match, q) {
  const where = whereTable(s, false);
  let html = '<div class="scroller"><table class="pv"><thead><tr><th>Player</th>' + s.rounds.map((_, r) => '<th>Round ' + (r + 1) + '</th>').join('') + '</tr></thead><tbody>';
  for (let p = 0; p < s.players; p++) {
    const hide = q && match && !match(p);
    html += '<tr' + (hide ? ' class="hide"' : '') + '><td><strong>' + esc(nameOf(p)) + '</strong></td>' + where[p].map((w) => '<td>' + esc(w) + '</td>').join('') + '</tr>';
  }
  return html + '</tbody></table></div>';
}

function renderCards(s, nameOf, match, q) {
  const where = whereTable(s, true);
  let html = '<p class="hint no-print">One card per player. Print this view and cut the cards apart, or have players look themselves up on their phone.</p><div class="cards">';
  for (let p = 0; p < s.players; p++) {
    if (q && match && !match(p)) continue;
    html += '<div class="card"><div class="cname">' + esc(nameOf(p)) + '</div><ul>' + where[p].map((w, r) => '<li><span class="rn">Round ' + (r + 1) + '</span> ' + esc(w) + '</li>').join('') + '</ul></div>';
  }
  return html + '</div>';
}

if (typeof module !== 'undefined') module.exports = { describe, renderByRound, renderByPlayer, renderCards, esc, plural };
