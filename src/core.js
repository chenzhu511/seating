// Seating rotation core. Pure functions, no DOM. Shared by the page, the build script and the tests.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rnd) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function perms(n) {
  const out = [];
  const rec = (cur, rest) => {
    if (!rest.length) { out.push(cur); return; }
    for (let i = 0; i < rest.length; i++) rec(cur.concat(rest[i]), rest.slice(0, i).concat(rest.slice(i + 1)));
  };
  rec([], Array.from({ length: n }, (_, i) => i));
  return out;
}
const PERMS = { 3: perms(3), 4: perms(4) };

// Table sizes for N players with S seats. uneven: 'small' = some tables of S-1 so nobody waits, 'sitout' = full tables, extras wait.
function tableSizes(N, S, uneven) {
  const rem = N % S;
  if (rem === 0) return { sizes: Array(N / S).fill(S), byes: 0, usedSmall: false };
  if (uneven === 'small' && S >= 3) {
    const b = (S - rem) % S;               // tables with S-1 seats
    const a = (N - b * (S - 1)) / S;        // full tables
    if (a >= 0 && Number.isInteger(a)) return { sizes: Array(a).fill(S).concat(Array(b).fill(S - 1)), byes: 0, usedSmall: true };
  }
  const T = Math.max(1, Math.floor(N / S));
  return { sizes: Array(T).fill(S), byes: N - T * S, usedSmall: false };
}

function computeStats(N, rounds) {
  const meet = Array.from({ length: N }, () => new Int16Array(N));
  const bye = new Int16Array(N);
  for (const rd of rounds) {
    for (const tb of rd.tables) for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) { meet[tb[i]][tb[j]]++; meet[tb[j]][tb[i]]++; }
    for (const p of rd.byes) bye[p]++;
  }
  let maxMeet = 0, repeatPairs = 0, metPairs = 0, minBye = Infinity, maxBye = 0;
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) { const m = meet[i][j]; if (m > 0) metPairs++; if (m > 1) repeatPairs++; if (m > maxMeet) maxMeet = m; }
    if (bye[i] < minBye) minBye = bye[i]; if (bye[i] > maxBye) maxBye = bye[i];
  }
  return { maxMeet, repeatPairs, metPairs, totalPairs: (N * (N - 1)) / 2, minBye, maxBye };
}

// Classic American tournament movement: East stays, South down one table, North up one, West up two.
function movementSchedule(N, R, rnd) {
  const T = N / 4;
  const order = shuffle(Array.from({ length: N }, (_, i) => i), rnd);
  const start = [];
  for (let t = 0; t < T; t++) start.push(order.slice(t * 4, t * 4 + 4)); // [E,S,W,N]
  const mod = (x) => ((x % T) + T) % T;
  const rounds = [];
  for (let r = 0; r < R; r++) {
    const tables = [];
    for (let u = 0; u < T; u++) tables.push([start[u][0], start[mod(u + r)][1], start[mod(u - 2 * r)][2], start[mod(u - r)][3]]);
    rounds.push({ tables, byes: [] });
  }
  return rounds;
}

// opts: {players, seats, rounds, seed, uneven:'small'|'sitout', method:'mix'|'movement'}
function generateSchedule(opts) {
  const N = Math.max(2, Math.min(400, Math.floor(opts.players)));
  const S = Math.min(8, Math.max(2, Math.floor(opts.seats || 4)));
  const R = Math.max(1, Math.min(30, Math.floor(opts.rounds)));
  const rnd = mulberry32(opts.seed >>> 0);
  const plan = tableSizes(N, S, opts.uneven || 'small');
  const sizes = plan.sizes, T = sizes.length, nByes = plan.byes;
  let method = opts.method === 'movement' ? 'movement' : 'mix';
  let fallback = false;
  if (method === 'movement' && !(S === 4 && N % 4 === 0 && T >= 2)) { method = 'mix'; fallback = true; }

  let rounds;
  if (method === 'movement') {
    rounds = movementSchedule(N, R, rnd);
  } else {
    const meet = Array.from({ length: N }, () => new Int16Array(N));
    const byeCount = new Int16Array(N);
    const seatCount = Array.from({ length: N }, () => new Int16Array(8));
    rounds = [];
    const pairCost = (a, b) => { const m = meet[a][b]; return m * m * m * 4 + m; };
    const tableCost = (tb) => { let c = 0; for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) c += pairCost(tb[i], tb[j]); return c; };
    const costAgainst = (p, tb, skip) => { let c = 0; for (let i = 0; i < tb.length; i++) if (i !== skip) c += pairCost(p, tb[i]); return c; };
    const seated = N - nByes;

    for (let r = 0; r < R; r++) {
      const order = shuffle(Array.from({ length: N }, (_, i) => i), rnd);
      order.sort((a, b) => byeCount[a] - byeCount[b]);
      const byes = order.slice(0, nByes).sort((a, b) => a - b);
      const active = order.slice(nByes);
      let best = null, bestCost = Infinity;
      const restarts = r === 0 ? 1 : (N <= 40 ? 60 : N <= 100 ? 25 : 10);
      for (let k = 0; k < restarts && bestCost > 0; k++) {
        const pool = shuffle(active.slice(), rnd);
        const tbs = []; let at = 0;
        for (let t = 0; t < T; t++) { tbs.push(pool.slice(at, at + sizes[t])); at += sizes[t]; }
        let cost = 0; for (const tb of tbs) cost += tableCost(tb);
        let stale = 0; const limit = 40 * seated;
        while (T >= 2 && cost > 0 && stale < limit) {
          const t1 = Math.floor(rnd() * T);
          let t2 = Math.floor(rnd() * (T - 1)); if (t2 >= t1) t2++;
          const i1 = Math.floor(rnd() * tbs[t1].length), i2 = Math.floor(rnd() * tbs[t2].length);
          const a = tbs[t1][i1], b = tbs[t2][i2];
          const before = costAgainst(a, tbs[t1], i1) + costAgainst(b, tbs[t2], i2);
          const after = costAgainst(b, tbs[t1], i1) + costAgainst(a, tbs[t2], i2);
          if (after < before || (after === before && rnd() < 0.3)) {
            tbs[t1][i1] = b; tbs[t2][i2] = a;
            if (after < before) { cost += after - before; stale = 0; } else stale++;
          } else stale++;
        }
        if (cost < bestCost) { bestCost = cost; best = tbs.map((tb) => tb.slice()); }
      }
      for (const tb of best) for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) { meet[tb[i]][tb[j]]++; meet[tb[j]][tb[i]]++; }
      for (const p of byes) byeCount[p]++;
      rounds.push({ tables: best, byes });
    }

    // Improve the whole schedule: swap two players at different tables in the same round
    // whenever that lowers repeat meetings overall.
    if (T >= 2 && R >= 2) {
      let repeats = 0;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (meet[i][j] > 1) repeats += meet[i][j] - 1;
      const iters = Math.min(400000, 6000 * seated);
      let temp = 0.6;
      for (let it = 0; it < iters && repeats > 0; it++) {
        if (it % 2000 === 0) temp *= 0.97;
        const rd = rounds[Math.floor(rnd() * R)].tables;
        const t1 = Math.floor(rnd() * T);
        let t2 = Math.floor(rnd() * (T - 1)); if (t2 >= t1) t2++;
        const A = rd[t1], B = rd[t2];
        const i1 = Math.floor(rnd() * A.length), i2 = Math.floor(rnd() * B.length);
        const a = A[i1], b = B[i2];
        let delta = 0, dRep = 0;
        for (let k = 0; k < A.length; k++) if (k !== i1) { const x = A[k]; const m1 = meet[a][x], m2 = meet[b][x]; delta += -(3 * m1 * m1 - 3 * m1 + 1) + (3 * m2 * m2 + 3 * m2 + 1); if (m1 > 1) dRep--; if (m2 >= 1) dRep++; }
        for (let k = 0; k < B.length; k++) if (k !== i2) { const y = B[k]; const m1 = meet[b][y], m2 = meet[a][y]; delta += -(3 * m1 * m1 - 3 * m1 + 1) + (3 * m2 * m2 + 3 * m2 + 1); if (m1 > 1) dRep--; if (m2 >= 1) dRep++; }
        if (delta < 0 || (delta === 0 && rnd() < 0.5) || (delta > 0 && rnd() < Math.exp(-delta / temp) * 0.2)) {
          for (let k = 0; k < A.length; k++) if (k !== i1) { const x = A[k]; meet[a][x]--; meet[x][a]--; meet[b][x]++; meet[x][b]++; }
          for (let k = 0; k < B.length; k++) if (k !== i2) { const y = B[k]; meet[b][y]--; meet[y][b]--; meet[a][y]++; meet[y][a]++; }
          A[i1] = b; B[i2] = a; repeats += dRep;
        }
      }
    }

    // Seat order inside each table: spread starting seats (winds) fairly over the event.
    for (let r = 0; r < R; r++) {
      const tbs = rounds[r].tables;
      for (let t = 0; t < T; t++) {
        const tb = tbs[t], P = PERMS[tb.length];
        if (P && S === 4) {
          let bp = null, bc = Infinity;
          for (const p of P) { let c = 0; for (let pos = 0; pos < tb.length; pos++) { const n = seatCount[tb[p[pos]]][pos]; c += n * n + n; } if (c < bc) { bc = c; bp = p; } }
          tbs[t] = bp.map((idx) => tb[idx]);
        }
        tbs[t].forEach((p, pos) => { seatCount[p][pos]++; });
      }
    }
  }

  return {
    players: N, seats: S, tables: T, sizes, roundsCount: R, byesPerRound: nByes, usedSmall: plan.usedSmall,
    method, fallback, rounds, stats: computeStats(N, rounds),
  };
}

if (typeof module !== 'undefined') module.exports = { generateSchedule, tableSizes };
