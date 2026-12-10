module.exports = function ({ core, view, BASE, plural, esc, slug, PRESETS }) {
  const date = '2026-12-09';
  const link = (p, r) => '<a href="' + BASE + 'charts/' + slug(p, r) + '/">' + p + ' players, ' + r + ' rounds</a>';

  // Data for the movement guide: how many rounds the East-stays movement runs before any pair repeats.
  const mvRows = [];
  for (let T = 2; T <= 12; T++) {
    let clean = 0; const reps = [];
    for (let R = 1; R <= 6; R++) {
      const s = core.generateSchedule({ players: T * 4, seats: 4, rounds: R, seed: 1, method: 'movement' });
      if (s.stats.repeatPairs === 0 && clean === R - 1) clean = R;
      reps.push(s.stats.repeatPairs);
    }
    mvRows.push('<tr><td>' + T + '</td><td>' + (T * 4) + '</td><td>' + clean + '</td><td>' + reps[3] + '</td><td>' + reps[5] + '</td></tr>');
  }
  // Data for the uneven guide.
  const unRows = [];
  for (let N = 5; N <= 23; N++) {
    if (N % 4 === 0) continue;
    const a = core.tableSizes(N, 4, 'small'), b = core.tableSizes(N, 4, 'sitout');
    const full = a.sizes.filter((x) => x === 4).length, small = a.sizes.length - full;
    const opt1 = a.usedSmall ? (full ? plural(full, 'table', 'tables') + ' of four, ' : '') + plural(small, 'table', 'tables') + ' of three' : 'not possible';
    unRows.push('<tr><td>' + N + '</td><td>' + opt1 + '</td><td>' + plural(b.sizes.length, 'table', 'tables') + ' of four, ' + b.byes + ' waiting</td></tr>');
  }

  const g1 = {
    path: 'guides/how-to-rotate-players-between-mahjong-tables/', date,
    title: 'How to rotate players between mahjong tables',
    desc: 'Four ways to move players between tables at a mahjong or mah jongg get-together, what each is good for, and where each goes wrong.',
    body:
      '<p>Once a group grows past one table, someone has to decide who plays with whom. The official rules of most styles describe a single table, so every club ends up with its own habit. These are the four methods groups use most, with what each is good at.</p>' +
      '<h2>1. A printed chart that mixes everyone</h2><p>Work out the whole event in advance: for every round, who sits at which table. Done well, people play with as many different players as the numbers allow, and nobody has to remember a rule. It suits social afternoons and clubs where the point is to meet everyone.</p><p>The hard part is building the chart by hand. With 16 players there is a chart for four rounds where nobody plays with the same person twice, but finding it with pencil and paper takes a while. The <a href="' + BASE + '">rotation generator</a> does that step. Ready-made examples: ' + link(12, 3) + ', ' + link(16, 4) + ', ' + link(20, 5) + '.</p>' +
      '<h2>2. The tournament movement: East stays</h2><p>Common at American mah jongg tournaments. Whoever starts as East stays at that table all day. After each round South moves down one table, North moves up one, West moves up two. Players need no chart once they know their starting seat.</p><p>It works well at some table counts and badly at others. With five or seven tables it runs a four-round day with no repeat pairings. With four or six tables, pairs start meeting again in the third round. The full table is in <a href="' + BASE + 'guides/east-stays-tournament-movement/">the guide to the East-stays movement</a>.</p>' +
      '<h2>3. East moves on after each game</h2><p>Popular in drop-in play. When a game ends, East gets up and goes to the next table, or swaps with someone who is waiting. It needs no planning and copes with people arriving late.</p><p>Its weakness is timing. Tables finish at different moments, so someone is always standing around, and over an afternoon some people still end up together again and again.</p>' +
      '<h2>4. Draw numbers</h2><p>After each round everyone draws a numbered chip or slip that names a table and seat. It is quick and feels fair. Because it is random, it does not prevent repeats: with three tables, drawing your previous table-mates again is likely.</p>' +
      '<h2>Which to use</h2><ul><li>Two or three tables, social play: a mixing chart. Print the player cards so each person carries their own list.</li><li>A tournament with five, seven, ten or eleven tables: the East-stays movement is simple and stays clean for a four or five round day.</li><li>Eight or twelve tables: the movement is clean for four rounds, then pairs repeat.</li><li>Four, six or nine tables: the movement repeats by the third or fourth round. Use a mixing chart, or accept some repeats.</li><li>Drop-in play where people come and go: let East move on, and keep a chart for the days when everyone arrives on time.</li></ul>',
  };
  const g2 = {
    path: 'guides/mahjong-group-not-a-multiple-of-four/', date,
    title: 'What to do when your mahjong group is not a multiple of four',
    desc: 'Ten, eleven or thirteen players? The two ways to set up tables, with a table showing the split for every group size from 5 to 23.',
    body:
      '<p>Ten people turn up and mahjong seats four. There are two honest answers, and groups disagree about which is better.</p>' +
      '<h2>Option 1: some tables of three</h2><p>Nobody waits. American mah jongg and several other styles play well with three, and many social groups prefer a short-handed table to sitting out a whole round. Every group size from 6 upward can be split into tables of four and three, except that 5 cannot.</p>' +
      '<h2>Option 2: full tables, take turns sitting out</h2><p>Every game is a proper four-player game. The cost is that between one and three people wait each round. If you do this, rotate it: nobody should sit out twice before everyone has sat out once. Rounds of about an hour make for a long wait, so this suits shorter rounds.</p>' +
      '<h2>The split for each group size</h2><div class="scroll"><table><thead><tr><th>Players</th><th>Tables of three, nobody waits</th><th>Full tables, some wait</th></tr></thead><tbody>' + unRows.join('') + '</tbody></table></div>' +
      '<h2>A third habit: the fifth player</h2><p>Some American groups seat five at a table. Four play and the fifth sits out the hand, often placing a bet on who will win, then rotates in. It keeps friends together, but each person plays only four hands in five.</p>' +
      '<h2>Whichever you choose, mix the tables</h2><p>With uneven numbers it matters more, because the same people should not get the three-player table every time. The <a href="' + BASE + '">rotation generator</a> handles both options and moves the short table around. Examples: ' + link(10, 3) + ', ' + link(11, 3) + ', ' + link(13, 4) + ', ' + link(14, 4) + '.</p>',
  };
  const g3 = {
    path: 'guides/east-stays-tournament-movement/', date,
    title: 'The East-stays tournament movement: when it works and when it repeats pairings',
    desc: 'East stays, South down one, North up one, West up two. A table of how many rounds this mah jongg movement runs before players meet again, for 2 to 12 tables.',
    body:
      '<p>The movement is easy to announce. East keeps the same table for the whole event. After every round South moves down one table, North moves up one table and West moves up two. Past the last table you wrap around to the first.</p>' +
      '<h2>Why directors like it</h2><ul><li>Players only need to know their starting table and seat.</li><li>Each table keeps one person, East, who can look after the set and the score sheet.</li><li>It can be checked at a glance: if you know where you started, you know where you should be.</li></ul>' +
      '<h2>Where it repeats</h2><p>Three players arrive at each table from different directions and at different speeds. Whether two of them land together again depends on the number of tables. We ran the movement for every table count from 2 to 12 and counted the pairs who play together more than once.</p>' +
      '<div class="scroll"><table><thead><tr><th>Tables</th><th>Players</th><th>Rounds with no repeats (up to 6 tested)</th><th>Repeat pairs after 4 rounds</th><th>Repeat pairs after 6 rounds</th></tr></thead><tbody>' + mvRows.join('') + '</tbody></table></div>' +
      '<p>The pattern has three parts. The movement can never stay clean for more rounds than there are tables, because by then everyone is back where they started. When the number of tables is even, South and North close on each other two tables a round and meet again after half as many rounds as there are tables. When the number of tables divides by three, South and West meet again after a third as many rounds. So 5, 7 and 11 tables give a clean day, 8 and 12 tables are clean for four rounds, 10 tables for five, 9 tables for three, and 4 or 6 tables for only two.</p>' +
      '<h2>What to do at an awkward table count</h2><ul><li>Use a mixing chart for the day instead. For 16 players over four rounds there is a chart with no repeats at all: ' + link(16, 4) + '.</li><li>Keep the movement but shorten the event to the number of clean rounds in the table.</li><li>Keep the movement and tell players in advance that some will meet twice.</li></ul><p>The <a href="' + BASE + '">rotation generator</a> shows both methods for your numbers and says how many repeats each one causes.</p>',
  };
  // Data for the round robin guide: the most rounds our generator seats with no repeat pairing.
  const rrRows = [];
  for (const N of [16, 20, 24, 28, 32, 36, 40, 48, 56, 64]) {
    let best = 1;
    for (let R = 2; R <= Math.min(10, Math.floor((N - 1) / 3)); R++) {
      let ok = false;
      for (let seed = 1; seed <= 4 && !ok; seed++) ok = core.generateSchedule({ players: N, seats: 4, rounds: R, seed: N * 1000 + R + seed - 1 }).stats.repeatPairs === 0;
      if (!ok) break; best = R;
    }
    rrRows.push('<tr><td>' + N + '</td><td>' + (N / 4) + '</td><td>' + Math.floor((N - 1) / 3) + '</td><td>' + best + (best === 10 ? ' or more' : '') + '</td></tr>');
  }
  const g4 = {
    path: 'guides/mahjong-round-robin-seating/', date,
    title: 'Mahjong round robin seating: how many rounds before players meet twice',
    desc: 'For riichi, MCR and club tournaments: the limit on rounds with no repeat opponents, and how many clean rounds a quick generator finds for 16 to 64 players.',
    body:
      '<p>Tournament organisers often ask for a round robin where everyone plays everyone. In a four-player game that is rarely possible in a single day. What you can ask for is a partial round robin: every player plays every round, and nobody faces the same opponent twice. Mathematicians call it the social golfer problem.</p>' +
      '<h2>The hard limit</h2><p>Each round you meet three new people. With N players there are N minus 1 others, so no schedule can run more than (N minus 1) divided by 3 rounds without a repeat, rounded down. For 16 players that limit is 5 rounds. For 24 players it is 7.</p><p>Reaching the limit is another matter. For 16 players a perfect 5 round schedule exists and has been known for a long time. For many other sizes the best possible number of rounds is lower than the limit, or is still not known.</p>' +
      '<h2>What a quick generator finds</h2><p>We ran our own generator, which takes a second or two in a web browser, for common tournament sizes. The last column is the most rounds it seated with no repeat pairing. It stopped looking at 10 rounds.</p>' +
      '<div class="scroll"><table><thead><tr><th>Players</th><th>Tables</th><th>Limit from the arithmetic</th><th>Clean rounds the generator finds</th></tr></thead><tbody>' + rrRows.join('') + '</tbody></table></div>' +
      '<p>These are not records. Purpose-built solvers and published designs do better at some sizes, and are the right tool for a championship. For a club event of four or five rounds, a quick generator is enough at every size in the table. For a longer event with fewer than 40 players, expect a few repeat pairings or look for a published design.</p>' +
      '<h2>Two more things worth balancing</h2><ul><li>Starting seats. In riichi and MCR the East seat matters, so a fair schedule spreads East, South, West and North across each player\'s day. The generator does this after it has fixed who sits together.</li><li>Tables. If one table is by the door or has the worst set, try not to send the same person there every round.</li></ul>' +
      '<h2>When the numbers will not divide by four</h2><p>Most rule sets want full tables, so organisers keep substitutes on standby. For social play, tables of three are the simpler answer. See <a href="' + BASE + 'guides/mahjong-group-not-a-multiple-of-four/">what to do when the group is not a multiple of four</a>.</p><p>Ready-made charts: ' + link(16, 5) + ', ' + link(24, 5) + ', ' + link(32, 8) + ', ' + link(40, 8) + '.</p>',
  };
  const list = [g1, g2, g3, g4];
  const index = {
    path: 'guides/', date, title: 'Guides to running mahjong tables', desc: 'Short guides for people who organise mahjong and mah jongg groups: rotating players, uneven numbers, and the tournament movement.',
    body: '<ul>' + list.map((g) => '<li><a href="' + BASE + g.path + '">' + esc(g.title) + '</a><br>' + esc(g.desc) + '</li>').join('') + '</ul>',
  };
  return [index, g1, g2, g3, g4];
};
