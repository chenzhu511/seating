// Builds the static site into the output folder given as argv[2].
const fs = require('fs');
const path = require('path');
const core = require('./core.js');
const view = require('./view.js');
const OUT = process.argv[2];
const ORIGIN = process.argv[3] || 'https://chenzhu511.github.io';
const BASE = process.argv[4] || '/seating/';
const SITE = ORIGIN + BASE;
const UMAMI_ID = process.env.UMAMI_ID || '';
const GA_ID = process.env.GA_ID === 'off' ? '' : (process.env.GA_ID || 'G-K65ZWZBZMP');
// Google Analytics: analytics only, no advertising signals, no cookies for visitors in Europe, and the address sent never includes names.
const EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];
const GA_SNIPPET = GA_ID ? '<script async src="https://www.googletagmanager.com/gtag/js?id=' + GA_ID + '"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"granted"});gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",region:' + JSON.stringify(EU) + '});gtag("js",new Date());gtag("config","' + GA_ID + '",{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname});</script>' : '';
const ANALYTICS = GA_SNIPPET || (UMAMI_ID ? '<script defer src="https://cloud.umami.is/script.js" data-website-id="' + UMAMI_ID + '" data-exclude-search="true" data-exclude-hash="true" data-do-not-track="true"></script>' : '');
const COUNTING = !!(GA_ID || UMAMI_ID);
const PRIVACY_LINE = GA_ID ? 'Your player list never leaves your browser. <a href="' + BASE + 'privacy/">Privacy</a>.' : UMAMI_ID ? 'Your player list never leaves your browser. The site counts visits and which chart sizes get made, without cookies.' : 'It does not store your player list.';
const { esc, plural } = view;

const coreSrc = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8').replace(/if \(typeof module[^\n]*\n?/, '');
const viewSrc = fs.readFileSync(path.join(__dirname, 'view.js'), 'utf8').replace(/if \(typeof module[^\n]*\n?/, '');
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const nameOf = (i) => 'Player ' + (i + 1);
const seedFor = (p, r) => (p * 1000 + r) >>> 0;

const PRESETS = [[8,3],[9,3],[10,3],[11,3],[12,3],[12,4],[13,4],[14,4],[15,4],[16,4],[16,5],[17,4],[18,4],[19,4],[20,4],[20,5],[24,4],[24,5],[24,6],[28,5],[28,6],[32,4],[32,6],[32,8],[36,6],[40,6],[40,8],[48,6],[64,8]];
const slug = (p, r) => p + '-players-' + r + '-rounds';
const sizeWords = (s) => {
  const full = s.sizes.filter((x) => x === 4).length, small = s.sizes.length - full;
  return small ? plural(full, 'table', 'tables') + ' of four and ' + plural(small, 'table', 'tables') + ' of three' : plural(s.tables, 'table', 'tables');
};
const presetLinks = PRESETS.map(([p, r]) => '<a class="preset" href="' + BASE + 'charts/' + slug(p, r) + '/">' + p + ' players · ' + r + ' rounds</a>').join('');

const FAQ = [
  ['What does the chart try to do?', 'Seat everyone each round so that people play with as many different players as possible. For many sizes there is a chart where nobody plays with the same person twice. For others that cannot be done, for example when there are more rounds than there are new people to meet, and the chart keeps repeats to the lowest number it can find.'],
  ['What if our group is not a multiple of four?', 'You choose. The chart can set up some tables of three so that nobody waits, which suits American mah jongg and most social play. Or it can keep every table full and take turns sitting out, so nobody sits out twice before everyone has sat out once.'],
  ['What is the tournament movement?', 'A common way to run American mah jongg tournaments. Whoever starts as East stays at the same table all day. After each round South moves down one table, North moves up one and West moves up two. Players can follow it without a chart, but at some table counts it puts the same people together again. The page tells you how many repeats it causes for your numbers.'],
  ['What are E, S, W and N?', 'Starting seats: East, South, West and North. When you mix everyone, the chart also spreads the seats around so the same person is not East every round.'],
  ['Does it work for other games?', 'Yes. Change the seats per table for bridge, euchre, canasta, bunco, board game nights or any mixer where people move between tables.'],
  ['Is my list of names stored anywhere?', 'No. The names stay in your browser and are never sent to a server. If you copy a link to share a chart, the names travel inside that link, in the part after the # sign, which browsers do not send to websites.' + (GA_ID ? ' The site does use Google Analytics to count visits and which chart sizes get made. Names are never part of that.' : UMAMI_ID ? ' The site does count visits and which chart sizes get made, without cookies and without names.' : '')],
];
const faqHtml = '<h2>Questions</h2><dl>' + FAQ.map(([q, a]) => '<dt>' + esc(q) + '</dt><dd>' + esc(a) + '</dd>').join('') + '</dl>';

function page(o) {
  const s = core.generateSchedule({ players: o.init.p, seats: 4, rounds: o.init.r, seed: o.init.seed, uneven: 'small', method: 'mix' });
  const d = view.describe(s);
  const summary = '<div class="chips">' + d.chips.map((c) => '<span class="chip">' + esc(c) + '</span>').join('') + '</div><p class="' + (d.warn ? 'note' : '') + '">' + esc(d.verdict) + '</p>';
  return tpl
    .replace('/*CORE*/', () => coreSrc + '\n' + viewSrc)
    .split('{{TITLE}}').join(esc(o.title)).split('{{DESC}}').join(esc(o.desc)).split('{{CANON}}').join(o.canon)
    .replace('{{JSONLD}}', () => JSON.stringify(o.jsonld))
    .replace('{{ANALYTICS}}', () => ANALYTICS).replace('{{PRIVACY_LINE}}', PRIVACY_LINE)
    .replace('{{H1}}', esc(o.h1)).replace('{{LEDE}}', esc(o.lede))
    .replace('{{STATIC_SUMMARY}}', () => summary).replace('{{STATIC_OUT}}', () => view.renderByRound(s, nameOf, null))
    .replace('{{EXTRA}}', () => o.extra || '').replace('{{PRESET_LINKS}}', () => presetLinks).replace('{{FAQ}}', () => o.faq || '')
    .replace('{{INIT}}', JSON.stringify(o.init)).replace('{{TOOL_URL}}', SITE)
    .split('{{BASE}}').join(BASE);
}
function write(rel, content) { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); }
const urls = [];

// Home
write('index.html', page({
  title: 'Mahjong & Mah Jongg Table Rotation Generator: free seating charts',
  desc: 'Free table rotation generator for mahjong and mah jongg groups, clubs and tournaments. Enter players and rounds, get a printable round robin seating chart with few repeat pairings, tables of three when needed, and player cards.',
  canon: SITE, h1: 'Mahjong table rotation generator',
  lede: 'Tell it how many players and how many rounds. It works out a round robin style rotation: who sits at which table each round, with repeat pairings as low as it can get them, for American mah jongg, riichi or any other style. Groups that are not a multiple of four are fine. Print the chart, or hand each player a card.',
  init: { p: 16, r: 4, seed: seedFor(16, 4) },
  extra: '<h2>Who this is for</h2><p>Mah jongg groups with two or three tables who want to mix so the same four do not always play together. Clubs running a social afternoon. Directors setting up a small tournament who need a rotation that is fair and easy to follow.</p><p>Three ways to hand it out: print the chart by round and post it on the wall, print the player cards and cut them apart, or copy the link and let people find their own name on their phone.</p>',
  faq: faqHtml,
  jsonld: [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Mahjong Table Rotation Generator', url: SITE, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Builds a seating rotation chart for mahjong clubs and small tournaments: who sits at which table each round, with few repeat pairings.' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
}));
urls.push('');

// Chart pages
for (const [p, r] of PRESETS) {
  const seed = seedFor(p, r);
  const s = core.generateSchedule({ players: p, seats: 4, rounds: r, seed, uneven: 'small', method: 'mix' });
  const d = view.describe(s);
  const tablesText = sizeWords(s);
  let extra = '<h2>About this chart</h2><p>' + p + ' players, ' + tablesText + ', ' + plural(r, 'round', 'rounds') + '. ' + esc(d.verdict) + '</p>';
  if (p % 4 === 0 && p / 4 >= 2) {
    const mv = core.generateSchedule({ players: p, seats: 4, rounds: r, seed, method: 'movement' });
    extra += '<p>For comparison, the usual tournament movement (East stays, South down one table, North up one, West up two) over the same ' + plural(r, 'round', 'rounds') + ' ' +
      (mv.stats.repeatPairs === 0 ? 'also avoids every repeat at this size, so either method works. Choose "Tournament movement" above to see it.' : 'puts ' + plural(mv.stats.repeatPairs, 'pair', 'pairs') + ' together more than once. This chart has ' + (s.stats.repeatPairs === 0 ? 'none' : s.stats.repeatPairs) + '.') + '</p>';
  } else if (p % 4 !== 0) {
    const so = core.generateSchedule({ players: p, seats: 4, rounds: r, seed, uneven: 'sitout', method: 'mix' });
    extra += '<p>' + p + ' is not a multiple of four, so this chart uses ' + tablesText + ' and nobody waits. If you would rather keep every table at four, choose "Keep full tables" above: ' + plural(so.byesPerRound, 'player sits', 'players sit') + ' out each round, taking turns.</p>';
  }
  extra += '<p>Change the numbers above to fit your event, or add your players\' names and the chart will use them.</p>';
  const title = p + ' player mah jongg rotation chart: ' + tablesText + ', ' + plural(r, 'round', 'rounds');
  const near = PRESETS.filter(([q, x]) => !(q === p && x === r) && Math.abs(q - p) <= 4).slice(0, 8);
  extra += '<h2>Nearby sizes</h2><p>' + near.map(([q, x]) => '<a href="' + BASE + 'charts/' + slug(q, x) + '/">' + q + ' players, ' + x + ' rounds</a>').join(' · ') + '</p><p>Not sure how to rotate? Read <a href="' + BASE + 'guides/how-to-rotate-players-between-mahjong-tables/">how to rotate players between mahjong tables</a>' + (p % 4 ? ' or <a href="' + BASE + 'guides/mahjong-group-not-a-multiple-of-four/">what to do when the group is not a multiple of four</a>' : '') + '.</p>';
  write('charts/' + slug(p, r) + '/index.html', page({
    title, desc: 'Printable table rotation for ' + p + ' mahjong or mah jongg players over ' + plural(r, 'round', 'rounds') + ' (' + tablesText + '). ' + d.verdict + ' Free, with player cards.',
    canon: SITE + 'charts/' + slug(p, r) + '/', h1: p + ' player mahjong rotation chart, ' + plural(r, 'round', 'rounds'),
    lede: 'A ready-to-print seating chart for ' + p + ' players at ' + tablesText + ' over ' + plural(r, 'round', 'rounds') + '. ' + d.verdict,
    init: { p, r, seed }, extra, faq: '',
    jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url: SITE + 'charts/' + slug(p, r) + '/', isPartOf: { '@type': 'WebSite', name: 'Mahjong Table Rotation', url: SITE } },
  }));
  urls.push('charts/' + slug(p, r) + '/');
}

// Guides
const guideCss = fs.readFileSync(path.join(__dirname, 'guide.css'), 'utf8');
function guidePage(g) {
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(g.title) + '</title><meta name="description" content="' + esc(g.desc) + '"><link rel="canonical" href="' + SITE + g.path + '"><meta property="og:title" content="' + esc(g.title) + '"><meta property="og:description" content="' + esc(g.desc) + '"><meta property="og:type" content="article"><script type="application/ld+json">' +
    JSON.stringify({ '@context': 'https://schema.org', '@type': g.path === 'guides/' ? 'CollectionPage' : 'Article', headline: g.title, description: g.desc, url: SITE + g.path, dateModified: g.date, datePublished: g.date }) +
    '</script>' + ANALYTICS + '<style>' + guideCss + '</style></head><body><main><div class="top"><a href="' + BASE + '">Mahjong Table Rotation</a><nav><a href="' + BASE + '#charts">Ready-made charts</a><a href="' + BASE + 'guides/">Guides</a></nav></div><article><h1>' + esc(g.h1 || g.title) + '</h1>' + g.body +
    '<p class="cta"><a class="btn" href="' + BASE + '">Make a rotation chart</a></p></article><footer>A free tool for mahjong and mah jongg groups. <a href="' + BASE + 'privacy/">Privacy</a>.</footer></main></body></html>';
}
const guides = require('./guides.js')({ core, view, BASE, plural, esc, slug, PRESETS });
for (const g of guides) { write(g.path + 'index.html', guidePage(g)); urls.push(g.path); }

// Privacy page
write('privacy/index.html', guidePage({ title: 'Privacy', desc: 'What this site collects and what it does not.', path: 'privacy/', date: guides[0].date, body:
  '<h2>Your player list</h2><p>The names you type stay in your browser. They are never sent to this site or to anyone else. If you copy a link to share a chart, the names travel inside that link, in the part after the # sign, which browsers do not send to websites.</p>' +
  '<h2>What the site counts</h2><p>The site uses Google Analytics to see how many people visit, which pages they open, roughly where visits come from, and which chart sizes get made (for example, 16 players and 4 rounds). It also counts clicks on Print, Copy link and the view buttons. This is used only to decide what to improve.</p>' +
  '<h2>What is switched off</h2><ul><li>Advertising features and ad personalisation are off.</li><li>For visitors in the European Economic Area, the United Kingdom and Switzerland, analytics cookies are off by default.</li><li>The page address sent to Google Analytics contains only the page path, never the settings or names in a shared link.</li></ul>' +
  '<h2>No accounts</h2><p>There is nothing to sign up for and no payment on this site.</p>' }));
urls.push('privacy/');

// Support files
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => '  <url><loc>' + SITE + u + '</loc></url>').join('\n') + '\n</urlset>\n');
write('robots.txt', 'User-agent: *\nAllow: /\nDisallow: ' + BASE + 'src/\n\nSitemap: ' + SITE + 'sitemap.xml\n');
write('.nojekyll', '');
write('404.html', guidePage({ title: 'Page not found', desc: 'That page does not exist.', path: '404.html', date: guides[0].date, body: '<p>That page does not exist. The rotation generator and the ready-made charts are on the home page.</p>' }));
write('llms.txt', '# Mahjong Table Rotation\n\n> A free web tool that builds seating rotation charts for mahjong and mah jongg groups, clubs and small tournaments. It runs in the browser, needs no account and stores nothing.\n\n## Tool\n- [Rotation generator](' + SITE + '): enter players and rounds; choose between mixing everyone or the East-stays tournament movement; tables of three or sit-outs for uneven groups; print by round, by player, or as player cards.\n\n## Guides\n' + guides.filter((g) => g.path !== 'guides/').map((g) => '- [' + g.title + '](' + SITE + g.path + '): ' + g.desc).join('\n') + '\n\n## Ready-made charts\n' + PRESETS.map(([p, r]) => '- [' + p + ' players, ' + r + ' rounds](' + SITE + 'charts/' + slug(p, r) + '/)').join('\n') + '\n');
write('README.md', '# Mahjong Table Rotation\n\nA free seating rotation generator for mahjong and mah jongg groups.\n\nLive site: ' + SITE + '\n\nThe pages in this repository are generated. Edit the source, not the output.\n');
console.log('built', urls.length, 'pages into', OUT);
