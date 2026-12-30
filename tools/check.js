// Node check for Jumbie Road's rules (no browser): loads data.js + rules.js like the page does (shared globals), tests
// the rules, then plays a simple bot through many seeded runs to check the balance. Run: node tools/check.js [runs]
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'rules.js', 'lore.js', 'icons.js', 'art.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });

let fails = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); if (!ok) fails++; };
const fightWith = (keys, deck = HEROES.moko.deck, hero = 'moko') => {
  const run = newRun('test', { hero });
  run.deck = deck.map(id => ({ id, up: false }));
  run.charms = [];
  run.fight = { kind: 'fight', enemies: keys, n: 0 };
  return startFight(run);
};
const hand = (C, ids) => { C.draw.push(...C.hand); C.hand = ids.map((id, uid) => ({ uid: 500 + uid, id, up: false })); };

// --- Seeds: the same seed is the same run ---
{
  const a = newRun('SEED1'), b = newRun('SEED1'), c = newRun('SEED2');
  check('same seed, same map', JSON.stringify(a.map) === JSON.stringify(b.map));
  check('another seed, another map', JSON.stringify(a.map) !== JSON.stringify(c.map));
  enterNode(a, choices(a)[0].id); enterNode(b, choices(b)[0].id);
  const fa = startFight(a), fb = startFight(b);
  check('same seed, same first fight and hand', JSON.stringify([fa.enemies, fa.hand]) === JSON.stringify([fb.enemies, fb.hand]));
  const saved = JSON.parse(JSON.stringify(a)), fs2 = startFight(saved);
  check('a saved run restarts its fight the same way', JSON.stringify([fa.enemies.map(e => e.hp), fa.hand]) === JSON.stringify([fs2.enemies.map(e => e.hp), fs2.hand]));
}

// --- Every card and power has an icon (a missing one crashed the fight screen) ---
{
  const missing = [...Object.entries(CARDS), ...Object.entries(POWERS), ...Object.entries(CHARMS), ...Object.entries(TEAS)].filter(([, d]) => !ICON[d.icon] && !PIC[d.icon]).map(([k]) => k);
  const unpowered = Object.values(CARDS).flatMap(d => d.ops ?? []).filter(o => o.power && !POWERS[o.power[0]]).map(o => o.power[0]);
  check('every card, power, charm and bush tea has an icon', !missing.length, missing.join(' '));
  check('every power card has a power entry', !unpowered.length, unpowered.join(' '));
}

// --- Maps ---
{
  let bad = [];
  for (let s = 0; s < 300; s++) {
    const R = ACTS[s % 3].floors, m = genMap(rng('map' + s), R), N = m.nodes, boss = N[N.length - 1];
    const reach = new Set(N.filter(n => n.row === 0).map(n => n.id));
    for (const n of [...N].sort((a, b) => a.row - b.row)) if (reach.has(n.id)) n.next.forEach(id => reach.add(id));
    const edges = N.flatMap(n => n.next.map(id => [n, N[id]]));
    const crossing = edges.some(([a, b]) => edges.some(([c, d]) => a.row === c.row && a.row < R - 1 && a.col === d.col && b.col === c.col && a.col !== b.col));
    const parentSame = N.some(n => ['elite', 'rest', 'shop'].includes(n.type) && n.next.some(id => N[id].type === n.type));
    const why = [
      reach.size !== N.length && 'unreachable rooms',
      !boss || boss.type !== 'boss' && 'no boss',
      N.some(n => n.row === R - 1 && (n.type !== 'rest' || !n.next.includes(boss.id))) && 'last row',
      N.some(n => n.row === 0 && n.type !== 'fight') && 'first row',
      N.some(n => (n.type === 'elite' || n.type === 'rest') && n.row < 4 && n.row !== R - 1) && 'early elite/rest',
      crossing && 'paths cross',
      parentSame && 'two specials in a row',
      N.filter(n => n.row === 0).length < 2 && 'one start',
      !N.some(n => n.type === 'shop') && 'no shop',
      !N.some(n => n.type === 'elite') && 'no elite',
    ].filter(Boolean);
    if (why.length) bad.push(`${s}: ${why.join(', ')}`);
  }
  check('300 maps: reachable, no crossings, rooms where they belong', !bad.length, bad.slice(0, 3).join(' | '));
}

// --- Bags ---
{
  const b = bag(['a', 'b', 'c', 'd']), r = rng('bag'), got = [];
  for (let i = 0; i < 8; i++) got.push(fromBag(b, r));
  check('a marble bag hands out everything before repeating', new Set(got.slice(0, 4)).size === 4 && new Set(got.slice(4)).size === 4);
}

// --- Damage, Guard, statuses ---
{
  const C = fightWith(['bacoo']), e = C.enemies[0], P = C.p;
  check('plain damage', dmgCalc(P, e, 6) === 6);
  e.st.salted = 1; check('Salted takes 50% more', dmgCalc(P, e, 6) === 9);
  P.st.shaken = 1; check('Shaken deals 25% less', dmgCalc(P, e, 8) === 9, dmgCalc(P, e, 8)); // 8 × .75 × 1.5
  P.st.shaken = 0; P.st.might = 2; e.st.salted = 0; check('Might adds to each hit', dmgCalc(P, e, 6) === 8);
  const s = fightWith(['soucouyant']).enemies[0]; s.st.salted = 1;
  check('salt burns the Soucouyant double', dmgCalc(fightWith(['douen']).p, s, 6) === 12);
  const G = fightWith(['bacoo']); G.p.guard = 5; hurt(G, G.p, 8);
  check('Guard soaks damage first', G.p.hp === HEROES.moko.hp - 3 && G.p.guard === 0);
  G.p.guard = 9; enemyTurn(G); check('your Guard is gone at the start of your turn', G.p.guard === 0);
}

// --- Cards ---
{
  const C = fightWith(['bacoo']), e = C.enemies[0], hp0 = e.hp;
  hand(C, ['drumroll', 'quickFeet', 'stomp']);
  C.p.beats = 3;
  playCard(C, 0); playCard(C, 0, 0);
  const mid = e.hp;
  playCard(C, C.hand.findIndex(c => c.id === 'stomp'), 0);
  check('Rhythm: Stomp as the 3rd card deals 12 + 6', mid - e.hp === 18 && hp0 - mid === 3, `${hp0}->${mid}->${e.hp}`);
  check('cards cost Beats', C.p.beats === 1);
  C.p.beats = 0; hand(C, ['kick']); check("can't play without Beats", !canPlay(C, 0));
  const texts = Object.keys(CARDS).flatMap(id => [cardText({ id, up: false }), cardText({ id, up: true })]);
  check('every card reads properly', texts.every(t => t && !/undefined|NaN/.test(t)), texts.find(t => !t || /undefined|NaN/.test(t)));
  const same = Object.keys(CARDS).filter(id => CARDS[id].up && cardText({ id, up: false }) === cardText({ id, up: true }) && cardDef({ id, up: true }).cost === CARDS[id].cost && cardDef({ id, up: true }).hpCost === CARDS[id].hpCost);
  check('every upgrade changes something', !same.length, same.join(', '));
  check('cards that aim say so', needsTarget({ id: 'kick' }) && !needsTarget({ id: 'sway' }) && !needsTarget({ id: 'ribbons' }));
  const F = fightWith(['douen', 'douen']); hand(F, ['ribbons']); F.p.beats = 1; playCard(F, 0);
  check('ALL-enemy damage hits each one', F.enemies.every(x => x.maxHp - x.hp === 4 + 0) || F.enemies.every(x => x.maxHp - x.hp === 6), F.enemies.map(x => x.maxHp - x.hp).join(','));
  const B = fightWith(['bacoo']); hand(B, ['torch']); B.p.beats = 1; playCard(B, 0, 0); const b0 = B.enemies[0].hp; enemyTurn(B);
  check('Burn ticks at the start of the enemy turn and goes down', B.enemies[0].hp === b0 - 3 && B.enemies[0].st.burn === 2);
}

// --- Enemies ---
{
  const C = fightWith(['diablesse']);
  check('La Diablesse opens with Beckon', C.enemies[0].intent === 'beckon');
  const before = C.draw.length + C.hand.length; enemyTurn(C);
  const lured = [...C.draw, ...C.hand].filter(c => c.id === 'lured').length;
  check('Beckon adds 2 Lured cards', lured === 2 && C.draw.length + C.hand.length > before - 5);
  const li = C.hand.findIndex(c => c.id === 'lured');
  if (li >= 0) { check("Lured can't be played", !canPlay(C, li)); enemyTurn(C); check('Lured fades at the end of the turn', C.faded.some(c => c.id === 'lured')); }
  const S = fightWith(['soucouyant']), s = S.enemies[0];
  hurt(S, s, s.hp - Math.floor(s.maxHp / 2));
  check('the Soucouyant sheds her skin at half health', s.phase === 2 && s.art === 'fireball' && s.intent === 'fireball', `${s.phase} ${s.hp}/${s.maxHp}`);
  const W = fightWith(['douen']); let triple = false;
  for (let t = 0; t < 40; t++) { const h = W.enemies[0].hist; if (h.length >= 3 && h.slice(-3).every(m => m === h[h.length - 1])) triple = true; W.p.hp = 999; enemyTurn(W); }
  check('a weighted enemy never repeats a move three times', !triple);
  const all = Object.keys(ENEMIES).every(k => { const d = ENEMIES[k]; return [d, d.phase2].filter(Boolean).every(p => [p.first, ...(p.cycle ?? []), ...Object.keys(p.weights ?? {}), ...Object.values(p.moves).map(m => m.ifSalted)].filter(Boolean).every(m => p.moves[m])); });
  check('every enemy move exists', all);
}

// --- The Soucouyant's skin ---
{
  const S = fightWith(['soucouyant']), s = S.enemies[0];
  hurt(S, s, s.hp - Math.floor(s.maxHp / 2));
  const skin = S.enemies[1];
  check('she leaves her skin on the road as a second target', skin?.key === 'skin' && !skin.dead && skin.intent === 'creep');
  s.hp -= 20; const h0 = s.hp; S.p.hp = 999; S.phase = 'enemy'; enemyAct(S, skin);
  check('her skin creeps back and heals her', s.hp === h0 + 6, `${h0} -> ${s.hp}`);
  skin.st.salted = 1; const h1 = s.hp; enemyAct(S, skin);
  check('a Salted skin shrivels instead: no heal, and she burns', s.hp === h1 && s.st.burn === 3 && moveOf(skin).name === 'Shrivel');
  s.intent = 'suck'; const h2 = s.hp; enemyAct(S, s);
  check("she can't heal while her skin is Salted", s.hp === h2 && !intentOf(S, s).heal);
  skin.st.salted = 0; hurt(S, skin, 99);
  check('tearing up her skin sets her on fire, and she still has to be beaten', skin.dead && s.st.burn === 3 + 10 && !S.over);
  hurt(S, s, 9999);
  check('beating her wins the fight', S.over === 'win');
  const T = fightWith(['soucouyant']), t = T.enemies[0];
  hurt(T, t, t.hp - Math.floor(t.maxHp / 2)); hurt(T, t, 9999);
  check('her skin goes with her if you beat her first', T.over === 'win' && T.enemies.every(e => e.dead));
}

// --- Chapters: one run walks Chapter 1, then Chapter 2 from midnight ---
{
  const run = newRun('CH');
  check('a run starts on Chapter 1 with one of its bosses, on the seeds it always had', run.act === 1 && ACTS[0].bosses.includes(run.boss) && actSeed(run) === 'CH/n1');
  const ev1 = [...run.bags.events.all];
  run.hp = 5; const map1 = JSON.stringify(run.map);
  nextAct(run);
  check('after Chapter 1: Chapter 2, a new map, its own boss, and a full heal', run.act === 2 && ACTS[1].bosses.includes(run.boss) && JSON.stringify(run.map) !== map1 && run.hp === run.maxHp && !lastAct(run));
  const ev2 = run.bags.events.all;
  check('each chapter has its own folk tales (Anansi turns up in both)', ev2.includes('guava') && !ev2.includes('wake') && !ev1.includes('guava') && ev1.includes('anansi') && ev2.includes('anansi'), ev2.join(','));
  enterNode(run, choices(run)[0].id);
  check("Chapter 2's first fights come from its own jumbies", run.fight.enemies.every(k => ACTS[1].early.flat().includes(k)), run.fight.enemies.join('+'));
  nextNight(run);
  check('the next night starts again from Chapter 1', run.night === 2 && run.act === 1 && ACTS[0].bosses.includes(run.boss));
  const seen = new Set(), seen2 = new Set();
  for (let s = 0; s < 40; s++) { const r = newRun('B' + s); seen.add(r.boss); nextAct(r); seen2.add(r.boss); }
  check('runs meet every boss in each chapter', seen.size === ACTS[0].bosses.length && seen2.size === ACTS[1].bosses.length, [...seen, ...seen2].join(','));
  check('the same seed meets the same bosses', newRun('SAME').boss === newRun('SAME').boss);
  const b = newRun('BOSS'); b.boss = 'lusca'; b.act = 2; prepareFight(b, 'boss');
  check('a boss brings its minions to the fight', b.fight.enemies.join() === 'lusca,tentacle,tentacle');
  check('Chapter 2 rooms have their own names', ACTS[1].rest.name !== ACTS[0].rest.name && ACTS[1].shop.name !== ACTS[0].shop.name);
}

// --- Chapter 1's other boss, and Chapter 2's jumbies and bosses ---
{
  const H = fightWith(['horse']), h = H.enemies[0];
  hurt(H, h, h.hp - Math.floor(h.maxHp / 2));
  check('at half health the Whooping Boy falls off the Three-Foot Horse and fights on foot', h.art === 'horse2' && H.enemies[1]?.key === 'boy' && !H.over);
  hurt(H, h, 9999);
  check('beating the horse wins, and the boy goes with it', H.over === 'win' && H.enemies.every(e => e.dead));

  const M = fightWith(['massa']), m = M.enemies[0];
  M.p.hp = 999; M.p.maxHp = 999;
  m.intent = 'capsize'; enemyTurn(M);
  check('Capsize: if it gets through your Guard, your next hand is 2 cards short', M.hand.length === 3, M.hand.length);
  enemyTurn(M); m.intent = 'capsize'; M.phase = 'player'; M.p.guard = 99; enemyTurn(M);
  check('block all of Capsize and your hand is full', M.hand.length === 5, M.hand.length);
  hurt(M, m, m.hp - Math.floor(m.maxHp / 2));
  check('at half health Massacooraman comes up angry and capsizes every other turn', m.phase === 2 && m.intent === 'capsize');

  const L = fightWith(['lusca', 'tentacle', 'tentacle']), hand1 = L.enemies[1];
  L.p.hp = 999;
  const cards = L.draw.length + L.hand.length + L.discard.length;
  check('the Lusca brings two hands, and each opens by grabbing', L.enemies.length === 3 && hand1.intent === 'grab');
  enemyTurn(L);
  const held = hand1.held?.[0];
  check('a hand holds the card it grabbed', !!held && L.draw.length + L.hand.length + L.discard.length === cards - 2, held?.id);
  const n = L.hand.length; hurt(L, hand1, 999);
  check('cut the hand and the card comes back to your hand', L.hand.length === n + 1 && L.hand.includes(held) && !hand1.held.length);
  const lu = L.enemies[0]; lu.guard = 0; hurt(L, lu, lu.hp - Math.floor(lu.maxHp / 2));
  check('at half health the Lusca grows another hand', L.enemies.length === 4 && L.enemies[3].key === 'tentacle');

  const F = fightWith(['fairMaid']);
  const before = F.draw.length; enemyTurn(F);
  check("the Fair Maid's song pulls 2 cards into the river for the fight", F.faded.length >= 2 && F.faded.filter(c => c.id !== 'lured').length === 2, F.faded.map(c => c.id).join(','));

  const S = fightWith(['saapin', 'cobra']), [sa, co] = S.enemies;
  hurt(S, co, 999);
  check('kill the cobra and the Saapin is Shaken 3', co.dead && sa.st.shaken === 3 && !S.over);
  hurt(S, sa, 999); check('beating the Saapin wins', S.over === 'win');

  const T = fightWith(['bolom', 'caller']), [bo, ca] = T.enemies;
  hand(T, ['sway', 'kick']); T.p.beats = 3; playCard(T, 0);
  check('play a Skill first and Ti Bolom turns on the other jumbies, then runs off', bo.dead && ca.maxHp - ca.hp === 10, `${ca.maxHp - ca.hp}`);
  const U = fightWith(['bolom', 'caller']); hand(U, ['kick', 'sway']); U.p.beats = 3; playCard(U, 0, 1); playCard(U, 0);
  check('an attack first and it stays a jumbie', !U.enemies[0].dead);
  const A = fightWith(['bolom']); hand(A, ['sway']); A.p.beats = 3; playCard(A, 0);
  check('alone, Ti Bolom running off wins the fight', A.over === 'win');

  const D = fightWith(['caller']); D.p.hp = 999; D.enemies[0].intent = 'call'; enemyTurn(D);
  check("a calling douen adds a Called card you can't play", [...D.draw, ...D.hand].some(c => c.id === 'called') && CARDS.called.unplayable);
}

// --- The Midnight Robber ---
{
  const R = HEROES.robber, run = newRun('rob', { hero: 'robber' });
  check('the Robber starts with his own deck, charm and HP', run.deck.length === 10 && run.charms[0] === 'hat' && run.hp === R.hp && run.deck.every(c => CARDS[c.id]));
  const offered = ['common', 'uncommon', 'rare'].flatMap(r => run.bags[r].all);
  check("the Robber is offered his cards and shared ones, never the Moko Jumbie's", offered.every(id => mine(CARDS[id], 'robber')) && offered.includes('cashIn') && !offered.includes('stomp'));
  const mok = newRun('mok');
  check("the Moko Jumbie never sees the Robber's cards or charms", ['common', 'uncommon', 'rare'].every(r => mok.bags[r].all.every(id => CARDS[id].hero !== 'robber')) && mok.bags.charms.all.every(k => CHARMS[k].hero !== 'robber'));
  check("the Robber doesn't meet himself on the road", !newRun('r2', { hero: 'robber' }).bags.events.all.includes('robber') && mok.bags.events.all.includes('robber'));
  const C = fightWith(['bacoo'], R.deck, 'robber'); C.run.charms = ['hat'];
  const D = startFight(Object.assign(C.run, { fight: { kind: 'fight', enemies: ['bacoo'], n: 0 } })), e = D.enemies[0], P = D.p;
  check("the Robber's Hat: every fight starts with Boast 2", P.st.boast === 2);
  hand(D, ['bigTalk', 'capGun', 'capGun']); P.beats = 3;
  playCard(D, 0);
  check('Big Talk: Boast +3', P.st.boast === 5);
  P.st.boast = 4; const hp0 = e.hp; playCard(D, 0, 0);
  check('below 5 Boast an attack hits normally', hp0 - e.hp === 6 && P.st.boast === 4);
  P.st.boast = 5; const hp1 = e.hp; playCard(D, 0, 0);
  check('at 5 Boast the next attack pays out: double damage, every jumbie Shaken, Boast spent', hp1 - e.hp === 12 && e.st.shaken === 1 && P.st.boast === 0, `${hp1 - e.hp} ${e.st.shaken} ${P.st.boast}`);
  P.st.boast = 5; hand(D, ['whistle']); P.beats = 1; playCard(D, 0, 0);
  check("a paying attack keeps its own Boast", P.st.boast === 1);
  P.st.boast = 4; hand(D, ['cashIn']); P.beats = 1;
  check('Cash In reads its damage from your Boast', cardText(D.hand[0], D).startsWith('Deal 12') && cardText(D.hand[0]).startsWith('Deal 3 per Boast'));
  P.st.boast = 5; check('an attack that will pay out shows double damage', cardText(D.hand[0], D).startsWith('Deal 30'));
  const K = fightWith(['douen'], R.deck, 'robber'), k = K.enemies[0]; hand(K, ['capGun']); K.p.beats = 1; k.hp = 3; playCard(K, 0, 0);
  const rw = fightWon(K);
  check('a killing blow robs 5 gold, paid with the fight gold', K.over === 'win' && K.loot === 5 && rw.gold >= TUNE.gold.fight[0] + 5);
  const texts = Object.keys(CHARMS).map(k => CHARMS[k].text);
  check('every charm says what it does', texts.every(Boolean));
}

// --- The Jab Jab ---
{
  const J = HEROES.jab, run = newRun('jab', { hero: 'jab' });
  check('the Jab Jab starts with his own deck, the Tarred Whip and 80 HP', run.deck.length === 10 && run.charms[0] === 'tarWhip' && run.hp === 80 && run.deck.every(c => CARDS[c.id]));
  const offered = ['common', 'uncommon', 'rare'].flatMap(r => run.bags[r].all);
  check("the Jab Jab is offered his cards and shared ones, never the others'", offered.every(id => mine(CARDS[id], 'jab')) && offered.includes('bullwhip') && !offered.includes('stomp') && !offered.includes('cashIn'));
  check("the Jab Jab doesn't meet himself at the bridge, the others do", !run.bags.events.all.includes('jab') && newRun('m').bags.events.all.includes('jab'));
  check('he unlocks when a Chapter 2 boss is beaten', [J.unlock].flat().every(k => k.endsWith('Beaten') && ACTS[1].bosses.includes(k.replace('Beaten', ''))));

  const W = fightWith(['lagahoo'], J.deck, 'jab'), w = W.enemies[0], P = W.p;
  w.hp = w.maxHp = 500; w.st.salted = 0; hand(W, ['crack', 'crack', 'crack']); P.beats = 3;
  const dealt = () => { const h = w.hp; playCard(W, 0, 0); return h - w.hp; };
  check('a whip shows how many times it will hit', cardText(W.hand[0], W) === 'Deal 3' + String.fromCharCode(10) + 'Whip');
  const d1 = dealt();
  check('crack: the second whip in a turn shows two hits', cardText(W.hand[0], W).startsWith('Deal 3 ' + String.fromCharCode(215) + '2'));
  const d2 = dealt(), d3 = dealt();
  check('crack: each whip hits once more for every whip before it (3, then 3x2, then 3x3)', d1 === 3 && d2 === 6 && d3 === 9, `${d1} ${d2} ${d3}`);
  enemyTurn(W);
  check('the cracks start again each turn', W.cracks === 0);

  const D = fightWith(['douen'], J.deck, 'jab'), e = D.enemies[0];
  e.hp = e.maxHp = 500; hand(D, ['payDevil', 'payDevil']); D.p.beats = 0; D.p.guard = 20; const hp0 = D.p.hp;
  playCard(D, 0, 0);
  check('Pay the Devil costs HP, not Beats, and Guard does not soak it', D.p.hp === hp0 - 3 && D.p.guard === 20 && e.maxHp - e.hp === 9);
  D.p.hp = 3;
  check("you can't pay your last HP", !canPlay(D, 0));
  D.p.hp = 4;
  check('...but with HP to spare you can', canPlay(D, 0));

  const T = fightWith(['douen'], J.deck, 'jab'), t = T.enemies[0]; T.run.charms = ['tarWhip'];
  t.hp = t.maxHp = 500; hand(T, ['payDevil', 'payDevil']); T.p.hp = 60;
  playCard(T, 0, 0); const first = 500 - t.hp; playCard(T, 0, 0);
  check("the Tarred Whip: your first attack of the fight hits twice, the next one doesn't", first === 18 && 500 - t.hp === 27, `${first} ${500 - t.hp}`);
  const K = fightWith(['calf'], J.deck, 'jab'), k = K.enemies[0]; K.run.charms = ['tarWhip'];
  k.hp = k.maxHp = 500; k.st.salted = 0; K.attacked = true; hand(K, ['payDevil']);
  playCard(K, 0, 0);
  check('the Tarred Whip: a Rolling Calf takes triple damage', 500 - k.hp === 27, `${500 - k.hp}`);

  const O = fightWith(['oleHigue'], J.deck, 'jab'), oh = O.enemies[0];
  check('a jumbie about to guard shows it', intentOf(O, oh).guard > 0);
  hand(O, ['tarBall']); O.p.beats = 1; O.p.hp = 999; playCard(O, 0, 0);
  check('Tar Ball: Tarred 2, and the bubble stops showing Guard', oh.st.tar === 2 && !intentOf(O, oh).guard);
  enemyTurn(O);
  check("a Tarred jumbie can't gain Guard, and Tar drops by 1 a turn", oh.guard === 0 && oh.st.tar === 1);
  const U = fightWith(['oleHigue'], J.deck, 'jab'); U.p.hp = 999; enemyTurn(U);
  check('without Tar it guards as usual', U.enemies[0].guard === 12);

  const H = fightWith(['douen'], J.deck, 'jab'), hd = H.enemies[0]; H.run.charms = ['helmet', 'pitchTar', 'molassesTin'];
  hd.hp = hd.maxHp = 500; hand(H, ['payDevil', 'bloodMoney', 'crack']); H.p.beats = 1; H.p.hp = 50;
  playCard(H, 0, 0); playCard(H, 0, 0);
  check('the Horned Helmet: paying HP gives Might 1, once a turn', H.p.st.might === 1);
  playCard(H, 0, 0);
  check('Pitch Lake Tar: a whip Tars what it hits', hd.st.tar === 1);
  const hp1 = H.p.hp; hurt(H, hd, 9999);
  check('the Molasses Tin: a Tarred jumbie dies and you heal 3', H.p.hp === hp1 + 3);

  const B = fightWith(['lagahoo'], J.deck, 'jab'), b = B.enemies[0]; b.hp = b.maxHp = 500;
  hand(B, ['bargain', 'longWhip', 'crack']); B.p.beats = 4; B.p.hp = 50;
  playCard(B, 0); playCard(B, 0); const hb = b.hp; b.st.salted = 0; playCard(B, 0, 0);
  check('The Long Whip: every whip hits once more', hb - b.hp === 6, `${hb - b.hp}`);
  B.p.hp = 999; enemyTurn(B); const hpB = B.p.hp;
  check("Devil's Bargain: each turn Beats +1, paid with 2 HP", B.p.beats === 4, `${B.p.beats}`);
  const M = fightWith(['douen'], J.deck, 'jab'); M.p.hp = 2; M.p.guard = 999; M.p.powers.bargain = 1; enemyTurn(M);
  check("Devil's Bargain never takes your last HP", M.p.hp === 1 && !M.over);
}

// --- The Stickfighter ---
{
  const S = HEROES.stick, run = newRun('stick', { hero: 'stick' });
  check('the Stickfighter starts with her own deck, her Bois and 66 HP', run.deck.length === 10 && run.charms[0] === 'bois' && run.hp === 66 && run.deck.every(c => CARDS[c.id]));
  const offered = ['common', 'uncommon', 'rare'].flatMap(r => run.bags[r].all);
  check("the Stickfighter is offered her cards and shared ones, never the others'", offered.every(id => mine(CARDS[id], 'stick')) && offered.includes('turnBack') && offered.includes('kalindaStick') && !offered.includes('bullwhip'));
  check("she doesn't meet herself in the gayelle, the others do", !run.bags.events.all.includes('stick') && newRun('m').bags.events.all.includes('stick'));
  check('she unlocks when a Chapter 3 boss is beaten', [S.unlock].flat().every(k => k.endsWith('Beaten') && ACTS[2].bosses.includes(k.replace('Beaten', ''))));

  const R = fightWith(['lagahoo'], S.deck, 'stick'), lg = R.enemies[0];
  lg.hp = lg.maxHp = 500; R.p.hp = R.p.maxHp = 999; lg.intent = 'lash';
  hand(R, ['parry']); playCard(R, 0);
  check('Parry: Guard 4 and Ready 2', R.p.guard === 4 && R.p.st.ready === 2 && counterDmg(R, lg) === 2);
  enemyTurn(R);
  check('Ready: the jumbie that attacks her gets hit back (2), and Ready is gone next turn', lg.hp === 498 && R.p.st.ready === 0, `${lg.hp}`);
  check('the Chant grows by 1 each turn', R.p.st.chant === 1);
  lg.intent = 'lash'; hand(R, ['comeNah']); playCard(R, 0); enemyTurn(R);
  check('a counter deals Ready plus Chant (4 + 1)', lg.hp === 493, `${lg.hp}`);
  lg.intent = 'shift'; hand(R, ['comeNah']); playCard(R, 0); enemyTurn(R);
  check("a jumbie that doesn't attack doesn't get hit back", lg.hp === 493 && R.p.st.chant === 3, `${lg.hp}`);

  const D = fightWith(['bird'], S.deck, 'stick'), b = D.enemies[0];
  b.hp = b.maxHp = 500; hand(D, ['duckStrike', 'duckStrike', 'chantCry']); D.p.beats = 3;
  check('a Read card shows its bonus', cardText(D.hand[0], D) === 'Deal 5\nRead: Deal 5');
  b.intent = 'omen'; playCard(D, 0, 0); const calm = 500 - b.hp;
  b.intent = 'peck'; playCard(D, 0, 0); const read = 500 - b.hp - calm;
  check('Read: Duck and Hit deals 5, or 10 when the jumbie is about to attack', calm === 5 && read === 10, `${calm} ${read}`);
  D.p.st.chant = 4; const hc = b.hp; playCard(D, 0, 0);
  check("Chantwell's Cry: 3 per Chant", hc - b.hp === 12, `${hc - b.hp}`);

  const K = fightWith(['lagahoo'], S.deck, 'stick'), kl = K.enemies[0]; K.run.charms = ['bois', 'kalindaDrum', 'gayelleRing'];
  kl.hp = kl.maxHp = 500; K.p.hp = K.p.maxHp = 999; kl.intent = 'lash'; K.p.st.ready = 2; K.p.guard = 0;
  K.p.powers.queen = 1; K.p.powers.moruga = 1;
  endTurn(K); enemyAct(K, kl);
  check('the Kalinda Drum (+3), Queen of the Gayelle (hits twice), the Gayelle Ring (Guard 2) and Moruga Drums (Chant +1)', kl.hp === 490 && K.p.guard === 2 && K.p.st.chant === 1, `${kl.hp} ${K.p.guard} ${K.p.st.chant}`);
  endEnemyTurn(K);
  check('her Bois: Ready 2 every turn', K.p.st.ready === 2);
  const vr = newRun('v', { hero: 'stick' }); vr.charms = ['chantVerse']; vr.fight = { kind: 'fight', enemies: ['douen'], n: 0 };
  check("the Chantwell's Verse: Chant starts at 1", startFight(vr).p.st.chant === 1);
  const L = fightWith(['douen'], S.deck, 'stick'); L.p.powers.lavway = 1; L.p.hp = 999; enemyTurn(L);
  check('Lavway: the Chant grows by 2 a turn', L.p.st.chant === 2);

  const W = fightWith(['douen'], S.deck, 'stick'), dw = W.enemies[0]; dw.hp = 3; dw.intent = 'scratch'; W.p.st.ready = 5; W.p.hp = 999;
  enemyTurn(W);
  check('a counter can win the fight', W.over === 'win');
  const F = fightWith(['soucouyant'], S.deck, 'stick'), sc = F.enemies[0]; sc.hp = 86; sc.intent = 'claw'; F.p.st.ready = 5; F.p.hp = 999;
  enemyTurn(F);
  check('a counter that makes the Soucouyant shed her skin keeps her first fireball move', sc.phase === 2 && sc.intent === 'fireball', `${sc.phase} ${sc.intent}`);
}

// --- Events, shop, rest ---
{
  let ok = true;
  for (const key of Object.keys(EVENTS)) EVENTS[key].options.forEach((o, i) => {
    const run = newRun('ev'); run.hp = 3; run.gold = 100; run.event = key;
    const res = chooseEvent(run, i);
    if (!res || run.hp < 1 || run.gold < 0) ok = false;
    if (res?.pending === 'pickRare' && run.pickRare.some(id => CARDS[id].rarity !== 'rare')) ok = false;
  });
  check('every event option works and never kills you', ok);
  // The story: every speaker exists and every line fits the phone's talk box; every jumbie and folk tale has its page.
  const said = Object.values(STORY).flatMap(sc => Object.values(sc).flat()).concat(Object.values(EVENTS).filter(e => e.talk).map(e => e.talk));
  const badLine = said.find(([who, line]) => (!PEOPLE[who] && who !== 'you') || !line || line.length > 150);
  check('every story line has a speaker and fits the talk box (150 characters)', !badLine, badLine?.join(': '));
  const noPage = [...Object.keys(ENEMIES).filter(k => !ENEMIES[k].minion).map(k => ENEMIES[k].page ?? k), ...Object.keys(HEROES), ...Object.values(EVENTS).flatMap(e => e.pages ?? [])].filter(k => !FOLKLORE[k] || !PEOPLE[k] && HEROES[k]);
  check('every hero, jumbie and folk tale has a Folklore Book page (and every hero can talk)', !noPage.length, noPage.join(', '));
  const mute = [...Object.keys(CHARMS).filter(k => !CHARM_LORE[k]), ...Object.keys(TEAS).filter(k => !TEA_LORE[k]), ...Object.keys(CARDS).filter(k => !CARD_LORE[k])], lost = [...Object.keys(CHARM_LORE).filter(k => !CHARMS[k]), ...Object.keys(TEA_LORE).filter(k => !TEAS[k]), ...Object.keys(CARD_LORE).filter(k => !CARDS[k])];
  check('every charm, bush tea and card has its story in the Folklore Book', !mute.length && !lost.length, [...mute, ...lost].join(', '));
  check('every hero unlocks from a real scene', Object.values(HEROES).every(h => !h.unlock || [h.unlock].flat().every(k => STORY[k])));
  check('every boss in every chapter exists', ACTS.every(A => A.bosses.every(k => ENEMIES[k]?.boss) && [...A.early, ...A.normal, ...A.elites].flat().every(k => ENEMIES[k])));
  const arts = [...Object.values(ENEMIES).flatMap(d => [d.art, d.phase2?.art]), ...Object.values(EVENTS).map(e => e.art), ...Object.values(FOLKLORE).map(f => f.art), ...Object.values(HEROES).map(h => h.art)].filter(Boolean);
  check('every picture exists', arts.every(k => ART[k]), arts.filter(k => !ART[k]).join(', '));
  const big = Object.keys(ENEMIES).filter(k => ENEMIES[k].boss || ENEMIES[k].elite);
  check('every boss and elite has a first-meeting scene and a line for later meetings', big.every(k => STORY[k] && ENEMIES[k].taunts?.[0]), big.join(', '));
  check('every boss has a scene for when it is beaten', big.filter(k => ENEMIES[k].boss).every(k => STORY[`${k}Beaten`]));
  const run = newRun('shop'); run.floor = 5; makeShop(run); run.gold = 999;
  const n = run.deck.length;
  check('the shop sells 5 cards and up to 2 charms', run.shop.cards.length === 5 && run.shop.charms.length >= 1);
  check('buying a card adds it and costs gold', buyCard(run, 0) && run.deck.length === n + 1 && run.gold < 999 && !buyCard(run, 0));
  const g = run.gold; buyRemove(run, 0);
  check('removing a card costs 75, then 100', g - run.gold === 75 && run.removeCost === 100 && !buyRemove(run, 0));
  run.hp = 10; rest(run); check('resting heals 30% of max HP', run.hp === 10 + 21);
}

// --- Rewards ---
{
  const run = newRun('rw'), offers = [];
  for (let i = 0; i < 300; i++) offers.push(cardOffer(run, 'fight'));
  const rares = offers.flat().filter(id => CARDS[id].rarity === 'rare').length / 900;
  check('offers never repeat a card', offers.every(o => new Set(o).size === 3));
  check('rares show up now and then (3% plus the creeping bonus)', rares > 0.03 && rares < 0.15, rares.toFixed(3));
}

// --- Chapter 3: the Great House ---
{
  const run = newRun('CH3'); nextAct(run); run.hp = 3; nextAct(run);
  check('after Chapter 2: Chapter 3, the Great House, its own boss, a full heal, and the last chapter', run.act === 3 && ACTS[2].bosses.includes(run.boss) && lastAct(run) && run.hp === run.maxHp && actOf(run).name === 'The Great House');
  check("Chapter 3 has its own folk tales (and Anansi)", run.bags.events.all.includes('pierrot') && run.bags.events.all.includes('anansi') && !run.bags.events.all.includes('guava'), run.bags.events.all.join(','));
  enterNode(run, choices(run)[0].id);
  check("Chapter 3's first fights come from its own jumbies", run.fight.enemies.every(k => ACTS[2].early.flat().includes(k)), run.fight.enemies.join('+'));
  const seen3 = new Set();
  for (let s = 0; s < 40; s++) { const r = newRun('C' + s); nextAct(r); nextAct(r); seen3.add(r.boss); }
  check('runs meet both Chapter 3 bosses', seen3.size === ACTS[2].bosses.length, [...seen3].join(','));

  const I = fightWith(['imp', 'imp']), [i1, i2] = I.enemies;
  I.run.gold = 50; I.p.hp = 999;
  enemyTurn(I);
  check('imps snatch your gold', I.lost === 24 && i1.stolen === 12, `${I.lost}`);
  hurt(I, i1, 999);
  check('kill an imp and the gold it took comes back', I.lost === 12 && !i1.stolen);
  enemyTurn(I); enemyTurn(I); enemyTurn(I); // the other one: jab, snatch, run off
  check('an imp that runs off keeps its gold, and with no jumbie left the fight is over', i2.fled && I.over === 'win' && I.lost === 24, `${I.lost} ${I.over}`);
  const g0 = I.run.gold, rw = fightWon(I);
  check('the gold it ran off with comes off the reward', rw.lost === 24 && rw.gold < 0 && I.run.gold === g0 + rw.gold, `${rw.gold}`);
  const P = fightWith(['imp']); P.run.gold = 5; enemyTurn(P);
  check("an imp can't take more gold than you have", P.lost === 5);

  const G = fightWith(['graveDuppy']), gd = G.enemies[0];
  hurt(G, gd, 999);
  check('a graveyard duppy gets up once more, at half health', !gd.dead && gd.hp === Math.round(gd.maxHp / 2) && !G.over);
  hurt(G, gd, 999);
  check('the second time it stays down', gd.dead && G.over === 'win');
  const G2 = fightWith(['graveDuppy']), gs = G2.enemies[0];
  gs.st.salted = 1; hurt(G2, gs, 999);
  check('Salted when it falls, it stays down the first time', gs.dead && G2.over === 'win');

  const O = fightWith(['oleHigue']), oh = O.enemies[0];
  check('Ole Higue puts 2 handfuls of rice in your draw pile', [...O.draw, ...O.hand].filter(c => c.id === 'rice').length === 2);
  hand(O, ['rice']); O.p.beats = 3; oh.intent = 'blaze';
  const hp0 = O.p.hp; playCard(O, 0);
  check('throw rice: she gets Might 2 and counts instead of her next move', oh.st.might === 2 && intentOf(O, oh).count && O.faded.some(c => c.id === 'rice'));
  enemyTurn(O);
  check('so her Blaze Down never lands, and next turn she is back', O.p.hp === hp0 && !oh.counting && moveOf(oh).name !== 'Counting the rice', `${hp0} -> ${O.p.hp}`);

  const D = fightWith(['dragon', 'chainImp', 'chainImp']), [dr, c1] = D.enemies;
  hurt(D, c1, 999);
  check('kill an imp holding the chain and the Dragon lunges harder (Might 3)', dr.st.might === 3 && !D.over);
  hurt(D, dr, 999);
  check('beating the Dragon wins, and the other imp lets go', D.over === 'win' && D.enemies.every(e => e.dead));

  const B = fightWith(['bookman']), bk = B.enemies[0];
  B.p.hp = 999;
  enemyTurn(B);
  const w = B.written[0];
  check('the Bookman writes one of your cards in the Book', B.written.length === 1 && !!CARDS[w], w);
  hand(B, [w]); B.p.beats = 3;
  check('no copy of a written card can be played', !canPlay(B, 0));
  hurt(B, bk, 10);
  check('10 damage in a turn is not enough to tear the page out', B.written.length === 1);
  hurt(B, bk, 6);
  check('15 in one turn tears the page out, and the card can be played again', !B.written.length && canPlay(B, 0));
  hurt(B, bk, 20); enemyTurn(B);
  check('damage dealt with nothing written does not carry over to later pages', B.pageDmg === 0);

  const U = fightWith(['dutchman']), du = U.enemies[0];
  U.run.gold = 30; U.p.hp = 999;
  enemyTurn(U);
  check('the Dutchman takes your gold into his ledger as Guard', U.lost === 20 && du.guard === 26, `${U.lost} ${du.guard}`);
  enemyTurn(U); enemyTurn(U);
  const J = U.hand.filter(c => c.jinx);
  check('Bad Luck: 2 cards in your next hand cost 1 more', J.length === 2 && cardDef(J[0]).cost === cardDef({ ...J[0], jinx: 0 }).cost + 1);
  endTurn(U);
  check('Bad Luck lasts only that turn', J.every(c => !c.jinx));
  hurt(U, du, 9999);
  check('beat him and every coin he took comes back', U.over === 'win' && U.lost === 0);
}

// --- Charms written as data, pairs and Devil's bargains ---
{
  const KEYS = new Set([...TRIGGERS, 'name', 'icon', 'text', 'catchText', 'hero', 'every', 'once', 'won', 'gain', 'goldX', 'shopOff', 'cards', 'restAdd', 'noRest',
    'teaRoom', 'rare', 'drawAdd', 'guardAdd', 'burnUp', 'shakenUp', 'foes', 'me', 'blind', 'catch', 'bargain', 'gift', 'spoilt', 'where', 'of']);
  const OPS = new Set(['dmg', 'hits', 'all', 'random', 'guard', 'heal', 'draw', 'beats', 'might', 'boast', 'ready', 'chant', 'salted', 'shaken', 'burn', 'tar', 'lose']);
  const fxs = [...Object.entries(CHARMS).flatMap(([k, c]) => [[k, c], ...(c.catch ? [[`${k} catch`, c.catch]] : [])]), ...CHARM_PAIRS.map(p => [p.name, p])];
  const bad = fxs.flatMap(([k, f]) => [...Object.keys(f).filter(x => !KEYS.has(x)), ...TRIGGERS.flatMap(w => (f[w] ?? []).flatMap(o => Object.keys(o).filter(x => !OPS.has(x))))].map(x => `${k}.${x}`));
  const names = Object.values(CHARMS).map(c => c.name);
  check('at least 100 charms', names.length >= 100, String(names.length));
  check('every charm is made only of keys the rules know', !bad.length, bad.join(' '));
  check('every charm has words, and every catch too', Object.values(CHARMS).every(c => c.text && (!c.catch || c.catchText)));
  check('no two charms share a name', new Set(names).size === names.length);
  check('a shuffle charm never draws (it would draw while drawing)', fxs.every(([, f]) => !(f.shuffle ?? []).some(o => o.draw)));
  check('every pair is two real charms that one hero can own', CHARM_PAIRS.every(p => p.of.length === 2 && p.of.every(k => CHARMS[k]) && Object.keys(HEROES).some(h => p.of.every(k => mine(CHARMS[k], h)))));
  check('every Devil\'s bargain has a catch, and none is a plain find', Object.values(CHARMS).every(c => !c.bargain || c.catch)
    && Object.keys(HEROES).every(h => !newRun('FX', { hero: h }).bags.charms.all.some(k => CHARMS[k].bargain)));

  const withCharms = (keys, charms, hero = 'moko') => { const r = newRun('FX', { hero }); r.charms = []; for (const k of charms) gainCharm(r, k); r.fight = { kind: 'fight', enemies: keys, n: 0 }; return startFight(r); };
  const A = withCharms(['bacoo'], ['pepperpot', 'cocoaPod']);
  check('fight start and every 2nd turn: Pepperpot (Guard 3, Burn 2) and the Cocoa Pod (not on turn 1)', A.enemies[0].st.burn === 2 && A.p.guard === 3, `${A.enemies[0].st.burn} ${A.p.guard}`);
  const W = withCharms(['bacoo'], ['whistle']), h1 = W.hand.length; W.p.hp = 999; enemyTurn(W);
  check('every 2nd turn: the Band Whistle draws on turn 2, not turn 1', h1 === 5 && W.hand.length === 6, `${h1} ${W.hand.length}`);
  const M = withCharms(['bacoo'], ['marbles']); M.p.beats = 9; hand(M, ['kick', 'kick', 'kick']);
  playCard(M, 0, 0); const n1 = M.hand.length; playCard(M, 0, 0);
  check('first Attack each turn: Marbles draws once, not twice', n1 === 3 && M.hand.length === 2, `${n1} ${M.hand.length}`);
  const K = withCharms(['douen', 'douen'], ['corbeau']); K.p.hp = 30; hurt(K, K.enemies[0], 999);
  check('a jumbie dies: the Corbeau Feather heals 3', K.p.hp === 33, String(K.p.hp));
  const R = withCharms(['devil', 'root', 'root', 'root'], ['corbeau']); R.p.hp = 30; hurt(R, R.enemies[1], 999);
  check("but not for the Devil's roots, which grow back", R.p.hp === 30, String(R.p.hp));
  const T = withCharms(['douen'], ['silkThorn']); T.p.hp = 999; T.enemies[0].intent = 'scratch'; const dh = T.enemies[0].hp; enemyTurn(T);
  check('a jumbie hurts you: the Silk Cotton Thorn hits it back for 3', T.enemies[0].hp === dh - 3, `${dh} -> ${T.enemies[0].hp}`);
  const S2 = withCharms(['bacoo'], ['doubles', 'pepperSeeds']);
  check('a pair: Doubles + Pepper Seeds make Slight Pepper (Burn 2 to all, +1 from the seeds)', pairsOf(S2.run).map(p => p.name).join() === 'Slight Pepper' && S2.enemies[0].st.burn === 3, String(S2.enemies[0].st.burn));
  const G = newRun('FX'); G.charms = []; const hp0 = G.maxHp, deck0 = G.deck.length;
  gainCharm(G, 'goldJar'); gainCharm(G, 'bookQuill'); gainCharm(G, 'devilDrum'); gainCharm(G, 'marketBasket');
  check("bargains' catches: the Gold Jar costs 6 max HP, the Quill adds a Bad Luck, the Devil's Drum stops rests healing",
    G.maxHp === hp0 - 6 && G.deck.length === deck0 + 1 && G.deck.some(c => c.id === 'badLuck') && restHeal(G) === 0, `${G.maxHp} ${G.deck.length} ${restHeal(G)}`);
  check('the Market Basket offers 4 cards', cardOffer(G, 'fight').length === 4);
  const D = withCharms(['bacoo'], ['devilDrum', 'bookQuill', 'douenHat']);
  check("in a fight: the Devil's Drum gives a Beat, the Quill a card, the Douen's Hat Might 2 and hides intents", D.p.beats === 4 && D.hand.length === 6 && D.p.st.might === 2 && fxHas(D.run, 'blind'), `${D.p.beats} ${D.hand.length} ${D.p.st.might}`);
  const F = withCharms(['bacoo'], ['fireSkin', 'horseShoe']);
  check("Soucouyant's Fire: Burn 6 on them, Burn 2 on you (it ticks at once); the Horseshoe: 2 Beats and 2 cards for 2 HP", F.enemies[0].st.burn === 6 && F.p.st.burn === 1 && F.p.beats === 5 && F.hand.length === 7 && F.p.hp === F.p.maxHp - 2 - 2, `${F.enemies[0].st.burn} ${F.p.st.burn} ${F.p.beats} ${F.hand.length} ${F.p.hp}`);
  const c0 = newRun('FX'); c0.charms = []; const rest0 = restHeal(c0); gainCharm(c0, 'cocoaTea'); const h0 = newRun('FX', { hero: 'jab' }); const jmax = h0.maxHp; gainCharm(h0, 'helmet');
  check('the two strongest old charms now have a catch: Cocoa Tea (rests heal 10 less), Horned Helmet (max HP −8)', restHeal(c0) === rest0 - 10 && h0.maxHp === jmax - 8, `${rest0} ${restHeal(c0)} ${h0.maxHp}`);

  const win = (keys, kind) => { const C = withCharms(keys, []); C.kind = kind; for (const e of C.enemies) hurt(C, e, 9999); return [C.run, fightWon(C)]; };
  const [b1] = win(['soucouyant'], 'boss');
  check("every boss offers 3 different Devil's bargains", b1.offer?.keys.length === 3 && new Set(b1.offer.keys).size === 3 && b1.offer.keys.every(k => CHARMS[k].bargain) && !b1.offer.alt, JSON.stringify(b1.offer));
  const took = takeOffer(b1, 1);
  check('take one and it is yours, and the offer is gone', hasCharm(b1, took) && !b1.offer);
  const [b2] = win(['devil', 'root', 'root', 'root'], 'boss');
  check('but the Devil makes no offer once he is beaten', !b2.offer);
  const keep = TUNE.bargain.elite; TUNE.bargain.elite = 1;
  const [e1, er] = win(['lagahoo'], 'elite'); TUNE.bargain.elite = keep;
  check('a strong jumbie can offer one bargain against its plain charm', e1.offer?.keys.length === 1 && e1.offer.alt && !CHARMS[e1.offer.alt].bargain && !er.charm, JSON.stringify(e1.offer));
  const alt = e1.offer.alt; takeOffer(e1, -1);
  check('turn it down and you get the plain charm', hasCharm(e1, alt) && !e1.offer);
  const keepS = TUNE.bargain.shop; TUNE.bargain.shop = 1;
  const s1 = newRun('FXSHOP'); s1.charms = []; makeShop(s1); const s2 = newRun('FXSHOP'); s2.charms = []; gainCharm(s2, 'huckster'); makeShop(s2); TUNE.bargain.shop = keepS;
  const deal = s1.shop.charms.find(c => CHARMS[c.key].bargain);
  check('some shops sell a bargain, dear', deal && deal.price >= TUNE.price.charm[0] * TUNE.bargain.price, JSON.stringify(deal));
  check("the Huckster's Scale makes everything 25% cheaper", s2.shop.cards.every((c, i) => c.price === Math.round(s1.shop.cards[i].price * 0.75)), `${s1.shop.cards[0].price} ${s2.shop.cards[0].price}`);
}

// --- The Spoilt Mas: old mas the Devil has written into his Book ---
{
  const gifted = (keys, charms) => { const r = newRun('GF'); r.charms = charms; r.fight = { kind: 'fight', enemies: keys, n: 0 }; return startFight(r); };
  const free = (keys, charms = []) => { const C = fightWith(keys); C.kind = 'elite'; C.run.charms = charms; for (const e of C.enemies) hurt(C, e, 9999); return fightWon(C); };
  const s1 = free(['fancySailor']), s2 = free(['blueDevil']), s3 = free(['fancySailor'], ['powderTin']);
  check('beat the Fancy Sailor and he is free: his Powder Tin', s1.charm === 'powderTin' && s1.freed === 'fancySailor', `${s1.charm} ${s1.freed}`);
  check('beat the Blue Devil and he is free: his fire', s2.charm === 'devilFire' && s2.freed === 'blueDevil', `${s2.charm} ${s2.freed}`);
  check('free one again and its charm is not given twice', s3.charm !== 'powderTin' && !s3.freed, `${s3.charm} ${s3.freed}`);
  check('their charms are never in chests or shops', Object.keys(HEROES).every(h => !newRun('SPOILT', { hero: h }).bags.charms.all.some(k => CHARMS[k].spoilt)));
  const P = gifted(['douen', 'douen'], ['powderTin']);
  check('Powder Tin: every jumbie starts Shaken 2', P.enemies.every(e => e.st.shaken === 2));
  const F = gifted(['bacoo'], ['devilFire']), bc = F.enemies[0];
  const burn1 = bc.st.burn; F.p.hp = 999; enemyTurn(F);
  check("Blue Devil's Fire: Burn 1 to every jumbie each turn", burn1 === 1 && bc.st.burn === 1 && bc.hp < bc.maxHp, `${burn1} ${bc.st.burn}`);
  const B = fightWith(['blueDevil']), bd = B.enemies[0];
  B.run.gold = 40; B.p.hp = 999;
  enemyTurn(B);
  check('Pay the Devil: he takes 15 gold as Guard', B.lost === 15 && bd.guard === 21, `${B.lost} ${bd.guard}`);
  hurt(B, bd, 9999);
  check('beat the Blue Devil and the gold comes back', B.over === 'win' && B.lost === 0);
  const pools = (act, night) => { const r = newRun('SPOILTN'); Object.assign(r, { act, night }); startAct(r); return [...r.bags.elite.all, ...r.bags.normal.all].join(' '); };
  check('night 1: the Fancy Sailor walks Chapter 1, the Blue Devil Chapter 2, neither Chapter 3', pools(1, 1).includes('fancySailor') && pools(2, 1).includes('blueDevil') && !/Sailor|blue/.test(pools(3, 1)));
  check('later nights: both, big and small, walk Chapter 3 too', ['fancySailor', 'blueDevil', 'badSailor', 'blueImp'].every(k => pools(3, 2).includes(k)));
  check("but not Chapter 4's road", !/Sailor|blue/.test(pools(4, 2)));
}

// --- The three gifts and Chapter 4: the silk cotton tree ---
{
  const gifted = run => { for (const k of GIFTS) gainCharm(run, k); return run; };
  check('the gifts are never in a chest, a shop or an elite drop', GIFTS.every(k => CHARMS[k].gift && !newRun('G').bags.charms.all.includes(k)));
  const run = newRun('CH4'); nextAct(run); nextAct(run);
  check('without the three gifts, Chapter 3 is the last chapter', run.act === 3 && lastAct(run));
  gifted(run);
  check('with all three, Chapter 3 is not the last', !lastAct(run));
  nextAct(run);
  const N = run.map.nodes;
  check("Chapter 4 is the silk cotton tree: one straight road (rum and rice, the Phantome, the band, the Devil)", run.act === 4 && lastAct(run) && run.boss === 'devil'
    && N.map(n => n.type).join() === 'event,elite,rest,boss' && N.every((n, k) => String(n.next) === String(k < 3 ? [k + 1] : [])), N.map(n => n.type).join());
  check("Chapter 4's only folk tale is rum and rice at the roots", String(run.bags.events.all) === 'rumRice', String(run.bags.events.all));
  check('the band gathers: resting in Chapter 4 heals to full', restHeal(run) === run.maxHp);
  run.gold = 100; enterNode(run, 0);
  chooseEvent(run, 0);
  check('rum and rice: 40 gold, and the Devil\'s roots fight at half HP', run.gold === 60 && run.weakRoots);
  enterNode(run, 1);
  check("Chapter 4's elite is the Phantome guarding the Lagahoo", String(run.fight.enemies) === 'phantome,wolf');
  run.fight = null; run.pos = 2; enterNode(run, 3);
  check('the Devil comes with three roots', String(run.fight.enemies) === 'devil,root,root,root');
  const D = startFight(run);
  check('with rum and rice poured, each root has half its HP', D.enemies.slice(1).every(r => r.maxHp === Math.ceil(Math.round(16 * D.enemies[1].scale) / 2) && r.hp === r.maxHp));
  nextNight(run);
  check('a new night forgets the rum, but keeps the gifts', !run.weakRoots && run.act === 1 && hasGifts(run));

  // Papa Bois' Leaf: Chapter 2's treasure, if you calm the sick hog instead of opening the box.
  const toChest = r => { const ch = r.map.nodes.find(n => n.type === 'chest'); r.pos = r.map.nodes.find(n => n.next.includes(ch.id)).id; return enterNode(r, ch.id); };
  const r2 = newRun('LEAF'); toChest(r2);
  check("Chapter 1's treasure is a plain treasure", r2.chest && !r2.event);
  nextAct(r2); r2.chest = null; toChest(r2);
  check("Chapter 2's treasure: Papa Bois' sick hog lies by it", r2.event === 'hog' && !r2.chest);
  const had = r2.charms.length; chooseEvent(r2, 0);
  check("calm the hog: Papa Bois' Leaf instead of the treasure", hasCharm(r2, 'leafGift') && r2.charms.length === had + 1, r2.charms.join());
  const r3 = newRun('LEAF2'); nextAct(r3); toChest(r3); chooseEvent(r3, 1);
  check('open the box: a charm, no Leaf', !hasCharm(r3, 'leafGift') && r3.charms.length === 2);
  const r4 = gifted(newRun('LEAF3')); nextAct(r4); toChest(r4);
  check('with the Leaf already, the treasure is plain again', r4.chest && !r4.event);

  // Mama D'Glo's Comb: Chapter 2's first elite is the Fair Maid; beat her, then give the comb back or sell it.
  const r5 = newRun('COMB'); nextAct(r5);
  prepareFight(r5, 'elite'); const first = String(r5.fight.enemies); prepareFight(r5, 'elite');
  check("Chapter 2's first elite is always the Fair Maid (then the Saapin or the Blue Devil)", first === 'fairMaid' && ['saapin,cobra', 'blueDevil'].includes(String(r5.fight.enemies)), `${first} / ${r5.fight.enemies}`);
  const M = fightWith(['fairMaid']); M.run.gold = 0;
  fightWon(M);
  check("beat the Fair Maid: her comb, to give back or sell", M.run.event === 'goldComb');
  chooseEvent(M.run, 1);
  check('sell it: +150 gold, no gift', M.run.gold >= 150 && !hasCharm(M.run, 'comb'));
  const M2 = fightWith(['fairMaid']); fightWon(M2); chooseEvent(M2.run, 0);
  check("give it back: Mama D'Glo's Comb", hasCharm(M2.run, 'comb'));
  const M3 = fightWith(['fairMaid']); M3.run.charms = ['comb']; fightWon(M3);
  check('with the comb already, no second offer', !M3.run.event);

  // Sara's Salt: a Chapter 3 rest stop, instead of resting.
  const r6 = newRun('SARA'); r6.hp = 10;
  check("Sara's grave isn't in Chapters 1 and 2", !graveHere(r6) && !visitGrave(r6));
  nextAct(r6); nextAct(r6); r6.hp = 10;
  check("visit Sara's grave at a Chapter 3 rest stop: Sara's Salt, and no rest", graveHere(r6) && visitGrave(r6) && hasCharm(r6, 'saraSalt') && r6.hp === 10);
  check('only once', !graveHere(r6) && !visitGrave(r6));

  // What the gifts do in a fight.
  const fightGifted = (keys, charms) => { const r = newRun('GF'); r.charms = charms; r.fight = { kind: 'fight', enemies: keys, n: 0 }; return startFight(r); };
  const S = fightGifted(['bacoo'], ['saraSalt']), S0 = fightGifted(['bacoo'], []);
  S.enemies[0].st.salted = 1; S0.enemies[0].st.salted = 1;
  check("Sara's Salt: Salted jumbies take 75% more (10 -> 17, not 15)", dmgCalc(S.p, S.enemies[0], 10) === 17 && dmgCalc(S0.p, S0.enemies[0], 10) === 15);
  const sou = fightGifted(['soucouyant'], ['saraSalt']); sou.enemies[0].st.salted = 1;
  check('the Soucouyant still takes double', dmgCalc(sou.p, sou.enemies[0], 10) === 20);
  const K = fightGifted(['bacoo'], ['comb']);
  K.discard.push(...K.draw.splice(0), ...K.hand.splice(0)); drawCards(K, 1);
  check("Mama D'Glo's Comb: draw 1 more when your deck is shuffled", K.hand.length === 2);
  const L = fightGifted(['bacoo'], ['leafGift']); L.run.hp = L.p.hp = 30; L.enemies[0].hp = 0; afterHp(L, L.enemies[0]); fightWon(L);
  check("Papa Bois' Leaf: heal 4 after each fight", L.run.hp === 34);

  // The Devil: roots that call in debts (Might) and grow back, and the J'ouvert clock.
  const V = fightWith(['devil', 'root', 'root', 'root']), dv = V.enemies[0], roots = V.enemies.slice(1);
  V.p.hp = 999;
  check('the roots open by calling in debts', roots.every(r => r.intent === 'debt'));
  hurt(V, roots[0], 99);
  enemyTurn(V);
  check('each standing root calls a debt: the Devil gets Might 2 (one root was cut)', dv.st.might === 2 && V.log.filter(l => l.t === 'debt').every(l => ENEMIES.root.debtors.includes(l.who)), String(dv.st.might));
  dv.intent = 'regrow'; V.log = [];
  enemyTurn(V);
  check('the Devil grows the cut root back, full HP, and it waits a turn', !roots[0].dead && roots[0].hp === 16 && V.log.some(l => l.t === 'regrow') && !V.log.some(l => l.t === 'act' && l.e === roots[0].i) && roots[0].intent === 'debt');
  hurt(V, dv, 400);
  check('beat the Devil and his roots die with him', V.over === 'win' && roots.every(r => r.dead));

  // A boss's minions stand in front of it and take every aimed card while they stand.
  const G = fightWith(['devil', 'root', 'root', 'root']), gd = G.enemies[0];
  hand(G, ['kick', 'kick']); G.p.beats = 3; const gh = gd.hp;
  playCard(G, 0, 0);
  check("a card aimed at the Devil hits a root in front of him instead", gd.hp === gh && G.enemies.some(r => r.key === 'root' && r.hp < r.maxHp) && !targets(G).includes(gd));
  for (const r of G.enemies.slice(1)) hurt(G, r, 99);
  playCard(G, 0, 0);
  check('with every root cut, cards reach the Devil', gd.hp < gh && targets(G).includes(gd));
  const Sk = fightWith(['soucouyant']); hurt(Sk, Sk.enemies[0], 90);
  check("the Soucouyant's skin lies on the road: it doesn't guard her", Sk.enemies.some(e => e.key === 'skin' && !e.dead) && targets(Sk).includes(Sk.enemies[0]));
  const Ec = fightWith(['saapin', 'cobra']);
  check("an elite's helper doesn't guard it (the Saapin's cobra)", targets(Ec).length === 2);
  const J = fightWith(['devil', 'root', 'root', 'root']);
  check("the Devil's fight has the J'ouvert clock (turn 7)", J.clock === 7 && !jouvert(J));
  J.turn = 6; J.log = []; startTurn(J);
  check("turn 7: J'ouvert! 1 more Beat", jouvert(J) && J.p.beats === heroOf(J.run).beats + 1 && J.log.some(l => l.t === 'jouvert'));
  const rid = Object.keys(CARDS).find(k => CARDS[k].rhythm && CARDS[k].cost <= 1 && mine(CARDS[k], 'moko'));
  hand(J, [rid]); J.log = []; playCard(J, 0, 1);
  check("after J'ouvert even your first card counts as Rhythm", J.log.some(l => l.t === 'rhythm'), rid);
  check('no clock in other fights', !fightWith(['bookman']).clock);

  // The Phantome shields the Lagahoo until you break his leg.
  const P = fightWith(['phantome', 'wolf']), [ph, wolf] = P.enemies;
  P.p.hp = 999;
  enemyTurn(P);
  check('the Phantome stands over the Lagahoo: Guard 14 on him', wolf.guard === 14 && ph.guard === 10, `${wolf.guard} ${ph.guard}`);
  hurt(P, ph, ph.hp - Math.floor(ph.maxHp / 2) + ph.guard);
  check('break his leg (half HP): he kneels', ph.phase === 2);
  const n0 = P.log.length; enemyTurn(P); enemyTurn(P);
  check('kneeling, he shields no one', !P.log.slice(n0).some(l => l.t === 'shield'));
  const T = fightWith(['phantome', 'wolf']); T.p.hp = 999; T.enemies[1].st.tar = 2; enemyTurn(T);
  check("a Tarred Lagahoo can't be shielded", T.enemies[1].guard === 0);
  check('every Chapter 4 scene, page and speaker exists', ['fourOclock', 'sara', 'phantome', 'devil', 'devilBeaten', 'trueDawn'].every(k => STORY[k])
    && ['robber', 'jab', 'stick'].every(h => STORY.devil[h]) && FOLKLORE.sara && FOLKLORE.phantome && ['devil', 'root', 'phantome', 'sara'].every(k => ART[k]));
}

// --- Content: every art, Folklore page and speaker that content names exists ---
{
  const arts = [...Object.values(ENEMIES).flatMap(d => [d.art, d.phase2?.art]), ...Object.values(EVENTS).map(e => e.art), ...Object.values(FOLKLORE).map(f => f.art)].filter(Boolean);
  const pages = [...Object.entries(ENEMIES).map(([k, d]) => d.page ?? k), ...Object.values(EVENTS).flatMap(e => e.pages ?? [])];
  const said = [...Object.values(STORY).flatMap(sc => Object.values(sc).flat()).map(l => l[0]), ...Object.values(EVENTS).map(e => e.talk?.[0]).filter(Boolean)];
  const fights = ACTS.flatMap(A => [...A.early, ...A.normal, ...A.elites, A.bosses]).flat();
  check('every jumbie, folk tale and Folklore page has its picture', arts.every(a => ART[a]), arts.filter(a => !ART[a]).join(' '));
  check('every jumbie and folk tale has its Folklore page', pages.every(k => FOLKLORE[k]), pages.filter(k => !FOLKLORE[k]).join(' '));
  check('everyone who talks has a name', said.every(k => k === 'you' || PEOPLE[k]), said.filter(k => k !== 'you' && !PEOPLE[k]).join(' '));
  check('every jumbie in a chapter exists', fights.every(k => ENEMIES[k]), fights.filter(k => !ENEMIES[k]).join(' '));
  check('every chapter after the first has its arrival screen and scene', ACTS.slice(1).every(A => A.arrive && STORY[A.scene] && A.start));
}

// --- Bush teas and bottles ---
{
  const tea = (keys, k) => { const C = fightWith(keys); C.teas = [k]; return C; };
  const A = tea(['douen'], 'feverGrass'); A.p.hp = 20;
  check('Fever Grass Tea: Heal 12, and it is gone once drunk', useTea(A, 0) && A.p.hp === 32 && !A.teas.length && A.log.some(l => l.t === 'heal' && l.n === 12));
  check('no tea, no drink', !useTea(A, 0));
  const B = tea(['douen'], 'shadoBeni'); Object.assign(B.p.st, { salted: 2, shaken: 1, burn: 3, might: 1 });
  useTea(B, 0);
  check('Shado Beni Tea clears your Salted, Shaken and Burn (not your Might)', !B.p.st.salted && !B.p.st.shaken && !B.p.st.burn && B.p.st.might === 1);
  const Ce = tea(['douen'], 'cerasee'); hand(Ce, ['badLuck', 'kick', 'called']);
  useTea(Ce, 0);
  check('Cerasee: the curse cards in your hand are gone for the fight', Ce.hand.length === 1 && Ce.faded.filter(c => CARDS[c.id].type === 'curse').length === 2);
  const Gi = tea(['douen'], 'ginger'), b0 = Gi.p.beats; useTea(Gi, 0);
  check('Ginger Tea: Beats +2, and it costs no Beats', Gi.p.beats === b0 + 2);
  const Pe = tea(['douen', 'douen'], 'pepper'); useTea(Pe, 0);
  check('Pepper Sauce: Burn 4 on every jumbie', Pe.enemies.every(e => e.st.burn === 4));
  const R = tea(['douen', 'douen'], 'riceBag'), [, d2] = R.enemies;
  useTea(R, 0, 1);
  check('Bag of Rice: the jumbie you throw it at counts instead of its next move, and gets no Might', d2.counting && intentOf(R, d2).count && !d2.st.might && !R.enemies[0].counting);
  const Rg = tea(['lusca', 'tentacle', 'tentacle'], 'riceBag'); useTea(Rg, 0, 0);
  check('a Bag of Rice thrown at a guarded boss lands on a minion in front', !Rg.enemies[0].counting && Rg.enemies.some(e => e.counting));
  const W = tea(['douen'], 'garlic'); useTea(W, 0);
  check('Garlic String: Guard 12', W.p.guard === 12);
  const E = tea(['douen'], 'ginger'); E.phase = 'enemy';
  check("teas are for your turn only", !useTea(E, 0) && E.teas.length === 1);

  const run = newRun('TEA');
  check('a new run starts with an empty bag', Array.isArray(run.teas) && !run.teas.length);
  check('you carry 2 bush teas', gainTea(run, 'ginger') && gainTea(run, 'pepper') && !gainTea(run, 'garlic') && run.teas.length === 2);
  gainCharm(run, 'iceBox');
  check('the Ice Box carries 1 more', gainTea(run, 'garlic') && !gainTea(run, 'seaMoss') && run.teas.length === 3);
  const old = newRun('OLD'); delete old.teas;
  check('a run saved before bush teas can still get one', gainTea(old, 'ginger') && old.teas.length === 1);

  // The fight uses its own copy; the run keeps what's left once you win.
  const r2 = newRun('TEA2'); r2.teas = ['ginger', 'pepper'];
  r2.fight = { kind: 'fight', enemies: ['douen'], n: 0 };
  const F2 = startFight(r2); useTea(F2, 0);
  check('drinking in a fight leaves the run alone until the fight is won', r2.teas.length === 2 && F2.teas.length === 1);
  F2.enemies[0].hp = 0; F2.enemies[0].dead = true; F2.over = 'win';
  const rw = fightWon(F2);
  check('after the fight the run keeps the teas you did not use', r2.teas[0] === 'pepper' && r2.teas.length === (rw.teaGot ? 2 : 1));
  let drops = 0, full = null;
  for (let s = 0; s < 200; s++) {
    const r3 = newRun('DROP' + s); r3.teas = ['ginger', 'pepper'];
    r3.fight = { kind: 'fight', enemies: ['douen'], n: 0 };
    const F3 = startFight(r3); F3.over = 'win';
    const w = fightWon(F3);
    if (w.tea) { drops++; full ??= r3; }
  }
  check('a bush tea drops after about 2 fights in 5', drops >= 60 && drops <= 100, `${drops}/200`);
  check('a tea that drops into a full bag waits on the reward screen', full && !full.reward.teaGot && full.teas.length === 2);
  const dropped = full.reward.tea;
  check('pour one out to take it', swapTea(full, 0) && full.teas[0] === dropped && full.reward.teaGot && !swapTea(full, 1));

  const s1 = newRun('SHOP'); s1.gold = 500; makeShop(s1);
  check('a shop sells 2 bush teas', s1.shop.teas.length === 2 && s1.shop.teas.every(t => TEAS[t.k] && t.price >= 45 && t.price <= 60));
  check('buy one', buyTea(s1, 0) && s1.teas.length === 1 && s1.gold === 500 - s1.shop.teas[0].price && !buyTea(s1, 0));
  s1.teas = ['ginger', 'ginger'];
  check("a full bag can't buy one", !buyTea(s1, 1) && !s1.shop.teas[1].sold);
  const s2 = newRun('SHOP'); s2.act = 2; makeShop(s2);
  check("Boysie's bush tea is cheap (half price)", s2.shop.teas.every(t => t.price <= 30));

  const ev = newRun('EV'); ev.event = 'crossroads';
  const res = chooseEvent(ev, 2);
  check('the Crossroads: keep a Bag of Rice', ev.teas[0] === 'riceBag' && res.lines[0] === 'Got Bag of Rice.');
  const ev2 = newRun('EV'); ev2.teas = ['ginger', 'ginger']; ev2.event = 'wake';
  check("a tale says so when your bag is full", chooseEvent(ev2, 1).lines[0].startsWith('Your bag is full') && ev2.teas.length === 2);
}

// --- Higher Mas ---
{
  const top = HIGHER_MAS.length, plain = newRun('MAS'), hard = newRun('MAS', { mas: top });
  check('a plain run has no Higher Mas', plain.mas === 0 && !masOn(plain).length);
  check('the Daily road is always plain', newRun('MAS', { daily: true, mas: 3 }).mas === 0);
  check(`Higher Mas ${top}: max HP 10% lower, and Bad Luck in the starting deck`, hard.maxHp === Math.round(HEROES.moko.hp * 0.9) && hard.hp === hard.maxHp
    && hard.deck.filter(c => c.id === 'badLuck').length === 1 && hard.deck.length === plain.deck.length + 1);
  const Cu = fightWith(['douen']); hand(Cu, ['badLuck', 'called', 'lured', 'riverCurse']);
  check("curse cards (no ops) can be lifted and read: none needs a target, none can be played", Cu.hand.every((c, i) => !needsTarget(c) && !canPlay(Cu, i)));
  check('Higher Mas 5 has no curse yet', !newRun('MAS', { mas: 5 }).deck.some(c => c.id === 'badLuck'));
  const fightAt = (mas, kind, keys) => { const r = newRun('MASF', { mas }); r.fight = { kind, enemies: keys, n: 0 }; return startFight(r); };
  const hp = (mas, kind, keys) => fightAt(mas, kind, keys).enemies[0].maxHp;
  check('Higher Mas 1: strong jumbies have 20% more HP (not everyday ones)', hp(1, 'elite', ['diablesse']) === Math.round(hp(0, 'elite', ['diablesse']) * 1.2) && hp(1, 'fight', ['douen']) === hp(0, 'fight', ['douen']),
    `${hp(0, 'elite', ['diablesse'])} -> ${hp(1, 'elite', ['diablesse'])}`);
  check('Higher Mas 3: bosses have 15% more HP', hp(3, 'boss', ['soucouyant']) === Math.round(hp(0, 'boss', ['soucouyant']) * 1.15));
  check('Higher Mas 5: everyday jumbies have 10% more HP', hp(5, 'fight', ['douen']) === Math.round(hp(0, 'fight', ['douen']) * 1.1));
  const hitOf = mas => { const C = fightAt(mas, 'fight', ['douen']), e = C.enemies[0]; e.intent = Object.keys(ENEMIES.douen.weights ?? {})[0] ?? e.intent; return intentOf(C, e).dmg; };
  const h6 = hitOf(6), h7 = hitOf(7);
  check('Higher Mas 7: jumbies hit 10% harder', h6 > 0 && h7 === Math.round(h6 * 1.1), `${h6} -> ${h7}`);
  const rest = mas => { const r = newRun('MASR', { mas }); r.maxHp = 100; return restHeal(r); };
  check('Higher Mas 2: rest heals 20% of max HP, not 30%', rest(0) === 30 && rest(1) === 30 && rest(2) === 20);
  const goldAt = mas => { const r = newRun('MASG', { mas }); r.fight = { kind: 'fight', enemies: ['douen'], n: 0 }; const C = startFight(r); C.over = 'win'; return fightWon(C).gold; };
  check('Higher Mas 4: fights pay 25% less gold', goldAt(4) === Math.round(goldAt(3) * 0.75), `${goldAt(3)} -> ${goldAt(4)}`);
  const sc = mas => { const r = newRun('MASS', { mas }); addScore(r, 100); return r.score; };
  check('each Higher Mas level is worth 10% more points', sc(0) === 100 && sc(3) === 130 && sc(top) === 180);
}

// --- Balance: a simple bot plays whole runs ---
// Bush teas: heal when low, clear statuses or curses when they're there, and everything else at the start of a big fight.
function botTeas(C) {
  const big = C.kind !== 'fight', low = C.p.hp < C.p.maxHp * 0.4;
  for (let i = C.teas.length - 1; i >= 0 && !C.over; i--) {
    const k = C.teas[i];
    const use = k === 'feverGrass' ? C.p.maxHp - C.p.hp >= 12 && (low || big) : k === 'shadoBeni' ? C.p.st.salted + C.p.st.shaken + C.p.st.burn >= 3
      : k === 'cerasee' ? C.hand.some(c => cardDef(c).type === 'curse') : big || low;
    const hit = e => intentOf(C, e)?.dmg ?? 0, hardest = targets(C).reduce((a, e) => (hit(e) > hit(a) ? e : a));
    if (use) useTea(C, i, hardest.i);
  }
}
function botTurn(C) {
  botTeas(C);
  for (let k = 0; k < 20 && !C.over && C.phase === 'player'; k++) {
    const incoming = fxHas(C.run, 'blind') ? 8 * alive(C).length // under the Douen's Hat it can't see them either
      : alive(C).reduce((a, e) => { const i = intentOf(C, e); return a + (i?.dmg ? i.dmg * i.hits : 0); }, 0);
    const target = targets(C).reduce((a, e) => (e.hp + e.guard < a.hp + a.guard ? e : a));
    let best = -1, bs = 0;
    C.hand.forEach((c, i) => {
      if (!canPlay(C, i)) return;
      const d = cardDef(c);
      let s = 0;
      for (const o of [...d.ops, ...(C.played >= 2 && d.rhythm ? d.rhythm : []), ...(d.read && attacking(C, target) ? d.read : [])]) {
        const many = o.all ? alive(C).length : 1;
        if (o.dmg != null) s += Math.min(dmgCalc(C.p, target, o.dmg) * hitsOf(C, d, o), o.all ? 99 : target.hp + target.guard) * many;
        if (o.tar) s += o.tar + 6 * (o.all ? alive(C) : [target]).filter(e => intentOf(C, e)?.guard).length; // worth it before a jumbie guards
        if (o.dmgGuard) s += C.p.guard;
        if (o.guard) s += Math.min(o.guard, Math.max(0, incoming - C.p.guard)) * 1.3;
        if (o.salted) s += 3 * o.salted * many;
        if (o.shaken) s += 3 * o.shaken * many;
        if (o.burn) s += 1.5 * o.burn * many;
        if (o.draw) s += 3 * o.draw;
        if (o.beats) s += 5 * o.beats;
        if (o.heal) s += Math.min(o.heal, C.p.maxHp - C.p.hp);
        if (o.might) s += 4;
        if (o.boast) s += 3 * o.boast;
        if (o.dmgBoast) s += o.dmgBoast * C.p.st.boast;
        if (o.dmgChant) s += dmgCalc(C.p, target, o.dmgChant * C.p.st.chant);
        if (o.ready) s += o.ready * alive(C).filter(e => attacking(C, e)).length; // each attacker gets hit back
        if (o.chant) s += 3 * o.chant;
        if (o.power) s += C.turn <= 2 ? 14 : 6;
      }
      if (d.type === 'attack' && paysOut(C)) s *= 1.8;
      s = s / Math.max(d.cost, 0.6) - (d.hpCost ?? 0) * (C.p.hp < C.p.maxHp * 0.4 ? 4 : 1.5); // HP is dear when it's low
      if (s > bs) { bs = s; best = i; }
    });
    if (best < 0) break;
    playCard(C, best, target.i);
  }
  enemyTurn(C);
}
const RANK = { rare: 3, uncommon: 2, common: 1 };
function botRun(seed, hero = 'moko', mas = 0) {
  const run = newRun(seed, { hero, mas }), hpLost = { fight: [], elite: [], boss: [] }, basic = HEROES[hero].deck[0];
  let cleared = 0; // chapters finished
  const faced = []; // [boss, beaten]
  for (let step = 0; step < 200; step++) {
    const pref = n => ({ chest: 0, boss: 0, rest: run.hp < run.maxHp * 0.6 ? 0 : 4, elite: run.hp > run.maxHp * 0.7 ? 1 : 6, fight: 2, event: 2, shop: run.gold >= 120 ? 1 : 5 }[n.type]);
    const n = choices(run).reduce((a, b) => (pref(b) < pref(a) ? b : a));
    const type = enterNode(run, n.id);
    if (type === 'fight' || type === 'elite' || type === 'boss') {
      const C = startFight(run), hp0 = run.hp;
      for (let t = 0; t < 60 && !C.over; t++) botTurn(C);
      if (type === 'boss') faced.push([run.boss, C.over === 'win']);
      if (C.over !== 'win') return { won: false, cleared, faced, act: run.act, floor: run.floor, by: run.fight.enemies.join('+'), hpLost };
      hpLost[type].push(hp0 - C.p.hp);
      const rw = fightWon(C);
      if (run.offer) takeOffer(run, 0); // it always takes the first bargain
      takeCard(run, [...rw.cards].sort((a, b) => RANK[CARDS[b].rarity] - RANK[CARDS[a].rarity])[0]);
      if (type === 'boss' && ++cleared && lastAct(run)) return { won: true, cleared, faced, act: run.act, hp: run.hp, hpLost, score: run.score };
      if (type === 'boss') nextAct(run);
    } else if (type === 'rest') {
      if (graveHere(run) && run.hp >= run.maxHp * 0.5) visitGrave(run); // it goes after the three gifts
      else if (run.hp < run.maxHp * 0.7) rest(run); else { const i = run.deck.findIndex(c => canUpgrade(c) && CARDS[c.id].rarity !== 'starter'); upgradeCard(run, i >= 0 ? i : run.deck.findIndex(canUpgrade)); }
    } else if (type === 'shop') {
      buyRemove(run, run.deck.findIndex(c => c.id === basic));
      const i = run.shop.cards.findIndex(c => CARDS[c.id].rarity !== 'common' && c.price <= run.gold);
      if (i >= 0) buyCard(run, i);
      buyTea(run, 0); buyTea(run, 1);
    } else if (type === 'event') {
      const res = chooseEvent(run, 0) ?? chooseEvent(run, 1);
      if (res?.pending === 'remove') removeCard(run, run.deck.findIndex(c => c.id === basic));
      if (res?.pending === 'pickRare') takeCard(run, run.pickRare[0]);
    }
    if (run.event) chooseEvent(run, 0); // the gift: calm Papa Bois' hog, give the Fair Maid's comb back
  }
  return { won: false, cleared, floor: run.floor, by: 'lost on the map' };
}
// A typed seed replays the whole run: the same choices give the same result, through every chapter.
for (const hero of Object.keys(HEROES)) for (const seed of ['K3J9X2QA', 'BOT7'])
  check(`whole run replays from seed ${seed} (${hero})`, JSON.stringify(botRun(seed, hero)) === JSON.stringify(botRun(seed, hero)));

for (const hero of Object.keys(HEROES)) {
  const N = Number(process.argv[2]) || 400, results = [];
  for (let s = 0; s < N; s++) results.push(botRun('BOT' + s, hero));
  const reached = n => results.filter(r => r.cleared >= n).length / N, [rate1, rate2, rate] = [1, 2, 3].map(reached);
  const deaths = {};
  for (const r of results) if (!r.won) deaths[r.by] = (deaths[r.by] ?? 0) + 1;
  const avg = a => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-');
  const lost = k => avg(results.flatMap(r => r.hpLost?.[k] ?? []));
  const pc = x => `${(x * 100).toFixed(0)}%`;
  console.log(`\n${HEROES[hero].name} bot over ${N} runs: finished Chapter 1 ${pc(rate1)}, Chapter 2 ${pc(rate2)} (${pc(rate2 / rate1)} of those who got there), Chapter 3 ${pc(rate)} (${pc(rate / rate2)}). HP lost per fight ${lost('fight')}, per elite ${lost('elite')}, boss ${lost('boss')}.`);
  const bossLine = Object.entries(results.flatMap(r => r.faced ?? []).reduce((a, [k, w]) => ({ ...a, [k]: [(a[k]?.[0] ?? 0) + w, (a[k]?.[1] ?? 0) + 1] }), {}));
  console.log('Bosses beaten:', bossLine.map(([k, [w, n]]) => `${k} ${w}/${n} (${Math.round((100 * w) / n)}%)`).join(', '));
  console.log('Deaths by fight:', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('Deaths by floor:', Object.entries(results.filter(r => !r.won).reduce((a, r) => ({ ...a, [`${r.act}-${r.floor}`]: (a[`${r.act}-${r.floor}`] ?? 0) + 1 }), {})).map(([k, v]) => `${k}:${v}`).join(' '));
  // A plain greedy bot is a weak player. It should finish each chapter sometimes, not always: a human who plans does better.
  check(`balance: the greedy ${HEROES[hero].name} bot finishes Chapter 1 in 25% to 65% of runs`, rate1 >= 0.25 && rate1 <= 0.65, `${(rate1 * 100).toFixed(0)}%`);
  check(`balance: and Chapter 2 in 40% to 80% of the runs that get there`, rate2 / rate1 >= 0.4 && rate2 / rate1 <= 0.8, pc(rate2 / rate1));
  check(`balance: and Chapter 3 in 40% to 80% of the runs that get there`, rate / rate2 >= 0.4 && rate / rate2 <= 0.8, pc(rate / rate2));
  // Chapter 4: the bot goes after the three gifts. The Devil should be the hardest fight of the night.
  const got4 = results.filter(r => r.act === 4).length, won4 = results.filter(r => r.cleared >= 4).length;
  console.log(`Chapter 4: ${got4} runs carried the three gifts there (${pc(got4 / Math.max(1, reached(3) * N))} of Chapter 3 wins), ${won4} beat the Devil (${pc(won4 / Math.max(1, got4))}).`);
  // Only about 20 runs in 400 get there, so the band is wider than the others (it catches a Devil nobody beats, or everybody).
  if (got4 >= 15) check('balance: and Chapter 4 in 25% to 75% of the runs that get there', won4 / got4 >= 0.25 && won4 / got4 <= 0.75, pc(won4 / got4));
}

// Higher Mas: each level should be a step harder, and the top one still beatable. The Moko Jumbie bot on 1 run in 4.
{
  const N = Math.floor((Number(process.argv[2]) || 400) / 4);
  if (N >= 20) {
    const rates = HIGHER_MAS.map((_, k) => k).concat(HIGHER_MAS.length).map(mas => {
      let won = 0;
      for (let s = 0; s < N; s++) won += botRun('BOT' + s, 'moko', mas).cleared >= 1;
      return won / N;
    });
    console.log(`\nHigher Mas, Moko Jumbie bot finishing Chapter 1 (${N} runs each): ${rates.map((x, k) => `${k}: ${(x * 100).toFixed(0)}%`).join(', ')}`);
    check('balance: the top Higher Mas is much harder than plain, but still beatable', rates.at(-1) >= 0.05 && rates.at(-1) <= rates[0] - 0.15, `${(rates[0] * 100).toFixed(0)}% -> ${(rates.at(-1) * 100).toFixed(0)}%`);
  }
}

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
