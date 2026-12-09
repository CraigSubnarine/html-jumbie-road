// Node check for Jumbie Road's rules (no browser): loads data.js + rules.js like the page does (shared globals), tests
// the rules, then plays a simple bot through many seeded runs to check the balance. Run: node tools/check.js [runs]
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'rules.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });

let fails = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); if (!ok) fails++; };
const fightWith = (keys, deck = HERO.deck) => {
  const run = newRun('test');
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

// --- Maps ---
{
  let bad = [];
  for (let s = 0; s < 300; s++) {
    const m = genMap(rng('map' + s)), N = m.nodes, R = ACT.floors, boss = N[N.length - 1];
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
  check('Guard soaks damage first', G.p.hp === HERO.hp - 3 && G.p.guard === 0);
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
  const same = Object.keys(CARDS).filter(id => CARDS[id].up && cardText({ id, up: false }) === cardText({ id, up: true }) && cardDef({ id, up: true }).cost === CARDS[id].cost);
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
  const all = Object.keys(ENEMIES).every(k => { const d = ENEMIES[k]; return [d, d.phase2].filter(Boolean).every(p => [p.first, ...(p.cycle ?? []), ...Object.keys(p.weights ?? {})].filter(Boolean).every(m => p.moves[m])); });
  check('every enemy move exists', all);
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
  const said = Object.values(STORY).flatMap(sc => [...sc.lines, ...(sc.again ?? [])]).concat(Object.values(EVENTS).filter(e => e.talk).map(e => e.talk));
  const badLine = said.find(([who, line]) => !PEOPLE[who] || !line || line.length > 150);
  check('every story line has a speaker and fits the talk box (150 characters)', !badLine, badLine?.join(': '));
  const noPage = [...Object.keys(ENEMIES), ...Object.values(EVENTS).flatMap(e => e.pages ?? [])].filter(k => !FOLKLORE[k]);
  check('every jumbie and every folk tale has a Folklore Book page', !noPage.length, noPage.join(', '));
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

// --- Balance: a simple bot plays whole runs ---
function botTurn(C) {
  for (let k = 0; k < 20 && !C.over && C.phase === 'player'; k++) {
    const incoming = alive(C).reduce((a, e) => { const i = intentOf(C, e); return a + (i?.dmg ? i.dmg * i.hits : 0); }, 0);
    const target = alive(C).reduce((a, e) => (e.hp + e.guard < a.hp + a.guard ? e : a));
    let best = -1, bs = 0;
    C.hand.forEach((c, i) => {
      if (!canPlay(C, i)) return;
      const d = cardDef(c);
      let s = 0;
      for (const o of [...d.ops, ...(C.played >= 2 && d.rhythm ? d.rhythm : [])]) {
        const many = o.all ? alive(C).length : 1;
        if (o.dmg != null) s += Math.min(dmgCalc(C.p, target, o.dmg) * (o.hits ?? 1), o.all ? 99 : target.hp + target.guard) * many;
        if (o.dmgGuard) s += C.p.guard;
        if (o.guard) s += Math.min(o.guard, Math.max(0, incoming - C.p.guard)) * 1.3;
        if (o.salted) s += 3 * o.salted * many;
        if (o.shaken) s += 3 * o.shaken * many;
        if (o.burn) s += 1.5 * o.burn * many;
        if (o.draw) s += 3 * o.draw;
        if (o.beats) s += 5 * o.beats;
        if (o.heal) s += Math.min(o.heal, C.p.maxHp - C.p.hp);
        if (o.might) s += 4;
        if (o.power) s += C.turn <= 2 ? 14 : 6;
      }
      s /= Math.max(d.cost, 0.6);
      if (s > bs) { bs = s; best = i; }
    });
    if (best < 0) break;
    playCard(C, best, target.i);
  }
  enemyTurn(C);
}
const RANK = { rare: 3, uncommon: 2, common: 1 };
function botRun(seed) {
  const run = newRun(seed), hpLost = { fight: [], elite: [], boss: [] };
  for (let step = 0; step < 100; step++) {
    const pref = n => ({ chest: 0, boss: 0, rest: run.hp < run.maxHp * 0.6 ? 0 : 4, elite: run.hp > run.maxHp * 0.7 ? 1 : 6, fight: 2, event: 2, shop: run.gold >= 120 ? 1 : 5 }[n.type]);
    const n = choices(run).reduce((a, b) => (pref(b) < pref(a) ? b : a));
    const type = enterNode(run, n.id);
    if (type === 'fight' || type === 'elite' || type === 'boss') {
      const C = startFight(run), hp0 = run.hp;
      for (let t = 0; t < 60 && !C.over; t++) botTurn(C);
      if (C.over !== 'win') return { won: false, floor: run.floor, by: run.fight.enemies.join('+'), hpLost };
      hpLost[type].push(hp0 - C.p.hp);
      const rw = fightWon(C);
      takeCard(run, [...rw.cards].sort((a, b) => RANK[CARDS[b].rarity] - RANK[CARDS[a].rarity])[0]);
      if (type === 'boss') return { won: true, floor: run.floor, hp: run.hp, hpLost, score: run.score };
    } else if (type === 'rest') {
      if (run.hp < run.maxHp * 0.7) rest(run); else { const i = run.deck.findIndex(c => canUpgrade(c) && c.id !== 'kick' && c.id !== 'sway'); upgradeCard(run, i >= 0 ? i : run.deck.findIndex(canUpgrade)); }
    } else if (type === 'shop') {
      buyRemove(run, run.deck.findIndex(c => c.id === 'kick'));
      const i = run.shop.cards.findIndex(c => CARDS[c.id].rarity !== 'common' && c.price <= run.gold);
      if (i >= 0) buyCard(run, i);
    } else if (type === 'event') {
      const res = chooseEvent(run, 0);
      if (res?.pending === 'remove') removeCard(run, run.deck.findIndex(c => c.id === 'kick'));
      if (res?.pending === 'pickRare') takeCard(run, run.pickRare[0]);
    }
  }
  return { won: false, floor: run.floor, by: 'lost on the map' };
}
{
  const N = Number(process.argv[2]) || 400, results = [];
  for (let s = 0; s < N; s++) results.push(botRun('BOT' + s));
  const wins = results.filter(r => r.won), rate = wins.length / N;
  const deaths = {};
  for (const r of results) if (!r.won) deaths[r.by] = (deaths[r.by] ?? 0) + 1;
  const avg = a => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-');
  const lost = k => avg(results.flatMap(r => r.hpLost?.[k] ?? []));
  console.log(`\nBot over ${N} runs: beat the Soucouyant ${(rate * 100).toFixed(0)}%. HP lost per fight ${lost('fight')}, per elite ${lost('elite')}, boss ${lost('boss')}.`);
  console.log('Deaths by fight:', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('Deaths by floor:', Object.entries(results.filter(r => !r.won).reduce((a, r) => ({ ...a, [r.floor]: (a[r.floor] ?? 0) + 1 }), {})).map(([k, v]) => `${k}:${v}`).join(' '));
  // A plain greedy bot is a weak player. It should beat the act sometimes, not always: a human who plans does better.
  check('balance: the greedy bot wins between 25% and 65% of runs', rate >= 0.25 && rate <= 0.65, `${(rate * 100).toFixed(0)}%`);
}

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
