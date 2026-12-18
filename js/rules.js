// Jumbie Road rules: seeded randomness, the map, combat, rewards, shop, events and score. No DOM, so tools/check.js
// runs it in Node. Plain script (globals), loaded after data.js. The run is plain JSON (saved between map steps);
// a fight (C) is rebuilt from the run and its seed, so a fight you leave restarts the same way.

// ---------- Seeded randomness ----------
function hashStr(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
const rng = seed => ({ s: hashStr(String(seed)) }); // a plain object, so it saves with the run
function rand(r) { // mulberry32
  let t = (r.s = (r.s + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (r, a, b) => a + Math.floor(rand(r) * (b - a + 1));
const pick = (r, arr) => arr[Math.floor(rand(r) * arr.length)];
function shuffle(r, arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand(r) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
// A marble bag: draws without putting back and refills when empty, so bad streaks can't run on (playbook:
// "Randomness that feels fair"). `skip` passes over items that don't fit right now (already offered, already owned).
const bag = all => ({ all: [...all], left: [] });
function fromBag(b, r, skip = () => false) {
  if (!b.left.some(x => !skip(x))) b.left.push(...shuffle(r, [...b.all])); // ponytail: refill early when nothing left fits
  const i = b.left.findIndex(x => !skip(x));
  return b.left.splice(Math.max(i, 0), 1)[0];
}

// ---------- The run ----------
const heroOf = run => HEROES[run?.hero] ?? HEROES.moko; // runs saved before there were two heroes are the Moko Jumbie's
const mine = (x, hero) => !x.hero || x.hero === hero; // cards and charms for everyone, or for this hero
const pool = (rarity, hero = 'moko') => Object.keys(CARDS).filter(k => CARDS[k].rarity === rarity && mine(CARDS[k], hero));
const hasCharm = (run, k) => run.charms.includes(k);

// ---------- Charms written as data (most of them; the older ones are checked by name where they act) ----------
// A charm, a pair (CHARM_PAIRS, when you own both) or a bargain's `catch` can carry, as card ops aimed at a random jumbie
// unless `all` (`lose: n` costs you HP, never your last):
//   start, turn (`every`: only every nth turn), attack / skill / power (each one you play; `once`: the first each turn),
//   third (your 3rd card each turn), kill (a jumbie dies), hurt (a jumbie's hit costs you HP: aimed at it), shuffle,
//   and for one hero each: rhythm, payout, pay (HP), counter.
// After each fight won, `won`: { heal, gold, maxHp }. When you get it, `gain`: { maxHp, gold, curse: [card, n] }.
// Always on: goldX, shopOff, cards (more card choices), restAdd, noRest, teaRoom, rare, drawAdd (cards each turn),
// guardAdd (cards that give Guard), burnUp / shakenUp (statuses you give), foes / me ({ status: n } that every jumbie /
// you start each fight with; foes can also have guard), blind (no intent bubbles).
const TRIGGERS = ['start', 'turn', 'attack', 'skill', 'power', 'third', 'kill', 'hurt', 'shuffle', 'rhythm', 'payout', 'pay', 'counter'];
const pairsOf = run => CHARM_PAIRS.filter(p => p.of.every(k => hasCharm(run, k)));
const charmFx = run => [...run.charms.flatMap(k => [[k, CHARMS[k]], ...(CHARMS[k].catch ? [[k, CHARMS[k].catch]] : [])]), ...pairsOf(run).map(p => [p.name, p])];
const fxSum = (run, k) => charmFx(run).reduce((a, [, f]) => a + (f[k] ?? 0), 0);
const fxHas = (run, k) => charmFx(run).some(([, f]) => f[k]);
function fire(C, when, at = null) {
  for (const [k, f] of charmFx(C.run)) {
    if (!f[when] || C.over || (when === 'turn' && f.every && C.turn % f.every)) continue;
    if (f.once) { if (C.fired.includes(`${k}/${when}`)) continue; C.fired.push(`${k}/${when}`); }
    C.log.push({ t: 'charm', k });
    for (const o of f[when]) if (o.lose) loseHp(C, C.p, Math.min(o.lose, C.p.hp - 1), 'pay');
    playerOps(C, f[when].filter(o => !o.lose), at && !at.dead ? at : pick(C.r, targets(C)));
  }
}
const cardDef = c => {
  const d = CARDS[c.id], b = c.up && d.up ? { ...d, ...d.up, name: d.name + '+' } : d;
  return c.jinx ? { ...b, cost: b.cost + c.jinx } : b; // Bad Luck: costs 1 more this turn
};
const canUpgrade = c => !c.up && !!CARDS[c.id].up;
// The chapter you're on (1-based), and the boss waiting at the end of it (runs saved before the boss pool met the first one).
const actOf = run => ACTS[(run?.act ?? 1) - 1];
const bossOf = run => run.boss ?? actOf(run).bosses[0];
// The three gifts open Chapter 4. Without all three, the night ends after Chapter 3's boss.
const GIFTS = ['leafGift', 'comb', 'saraSalt'];
const hasGifts = run => GIFTS.every(k => hasCharm(run, k));
const lastAct = run => (run.act ?? 1) >= ACTS.length - (hasGifts(run) ? 0 : 1);
const actSeed = run => `${run.seed}/n${run.night}${(run.act ?? 1) > 1 ? `/a${run.act}` : ''}`; // Chapter 1 keeps the seeds it always had

const masOn = run => HIGHER_MAS.slice(0, run.mas ?? 0); // the Higher Mas twists in play
const masSum = (run, k) => masOn(run).reduce((a, m) => a + (m[k] ?? 0), 0);
function newRun(seed, { daily = false, hero = 'moko', mas = 0 } = {}) {
  const H = HEROES[hero];
  const run = {
    v: 1, seed: String(seed), daily, hero, mas: daily ? 0 : mas, night: 1, act: 1, hp: H.hp, maxHp: H.hp, gold: 75, score: 0,
    deck: H.deck.map(id => ({ id, up: false })), charms: [H.charm], teas: [],
    stats: { fights: 0, elites: 0, bosses: 0, perfect: 0 }, rareBonus: 0, removeCost: TUNE.price.remove, nextFight: null,
    r: { cards: rng(seed + '/cards'), charms: rng(seed + '/charms') },
    bags: { common: bag(pool('common', hero)), uncommon: bag(pool('uncommon', hero)), rare: bag(pool('rare', hero)),
      charms: bag(Object.keys(CHARMS).filter(k => k !== H.charm && mine(CHARMS[k], hero) && !CHARMS[k].gift && !CHARMS[k].spoilt && !CHARMS[k].bargain)),
      bargains: bag(Object.keys(CHARMS).filter(k => CHARMS[k].bargain && mine(CHARMS[k], hero))) },
  };
  run.hp = run.maxHp = Math.round(H.hp * (1 - masSum(run, 'hpCut')));
  for (const m of masOn(run)) if (m.curse) run.deck.push({ id: m.curse, up: false });
  startAct(run);
  return run;
}
// Each chapter is a fresh map with its own encounter and event bags, and one boss from its pool. Later nights are
// harder (enemy scale), and the Spoilt Mas walk every road but Chapter 4's.
function startAct(run) {
  const s = actSeed(run), A = actOf(run), act = run.act ?? 1;
  Object.assign(run.r, { map: rng(s + '/map'), enc: rng(s + '/enc'), events: rng(s + '/events'), misc: rng(s + '/misc') });
  const events = Object.keys(EVENTS).filter(k => EVENTS[k].npc !== (run.hero ?? 'moko') && (EVENTS[k].acts ?? [1]).includes(act));
  const more = (list, extra) => [...new Set([...list, ...(run.night > 1 && !A.road ? extra : [])].map(String))];
  const elites = more(A.elites, SPOILT_MAS.elites);
  Object.assign(run.bags, { early: bag(A.early.map(String)), normal: bag(more(A.normal, SPOILT_MAS.normal)), elite: bag(elites), events: bag(events) });
  if (act === 2 && !hasCharm(run, 'comb')) run.bags.elite.left = ['fairMaid', ...shuffle(run.r.enc, elites.filter(k => k !== 'fairMaid'))]; // her comb (a gift) is always in reach
  run.boss = pick(rng(s + '/boss'), A.bosses);
  run.map = A.road ? roadMap(A.road) : genMap(run.r.map, A.floors);
  Object.assign(run, { pos: null, floor: 0, fightsTonight: 0, lastEnc: null, fight: null, reward: null, shop: null, event: null, weakRoots: false });
}
function addScore(run, pts) { run.score += Math.round(pts * (1 + TUNE.score.nightMult * (run.night - 1)) * (1 + TUNE.score.masMult * (run.mas ?? 0))); }

// ---------- The map: rows of rooms joined by paths that never cross ----------
function genMap(r, R = ACTS[0].floors) {
  const COLS = TUNE.mapCols, nodes = [], edges = new Set();
  const nodeAt = (row, col) => nodes.find(n => n.row === row && n.col === col) ?? nodes[nodes.push({ id: nodes.length, row, col, type: null, next: [] }) - 1];
  let firstStart = -1;
  for (let p = 0; p < TUNE.mapPaths; p++) {
    let col = ri(r, 0, COLS - 1);
    if (p === 1 && col === firstStart) col = (col + ri(r, 1, COLS - 1)) % COLS; // at least two ways to start
    if (p === 0) firstStart = col;
    let prev = nodeAt(0, col);
    for (let row = 1; row < R; row++) {
      const steps = shuffle(r, [-1, 0, 1]).filter(dc => col + dc >= 0 && col + dc < COLS && !(dc && edges.has(`${row}:${col + dc}>${col}`)));
      col += steps[0] ?? 0;
      edges.add(`${row}:${prev.col}>${col}`);
      const n = nodeAt(row, col);
      if (!prev.next.includes(n.id)) prev.next.push(n.id);
      prev = n;
    }
  }
  const boss = { id: nodes.length, row: R, col: (COLS - 1) / 2, type: 'boss', next: [] };
  for (const n of nodes) if (n.row === R - 1) n.next = [boss.id];
  nodes.push(boss);
  // Room types, row by row. Elites and rests not too early; no two elites, rests or shops in a row.
  const parents = id => nodes.filter(n => n.next.includes(id));
  const mid = Math.floor(R / 2);
  for (const n of [...nodes].sort((a, b) => a.row - b.row)) {
    if (n.type) continue;
    if (n.row === 0) { n.type = 'fight'; continue; }
    if (n.row === mid) { n.type = 'chest'; continue; }
    if (n.row === R - 1) { n.type = 'rest'; continue; }
    for (let tries = 0; tries < 6 && !n.type; tries++) {
      let x = rand(r), t = 'fight';
      for (const [k, w] of Object.entries(TUNE.rooms)) { if (x < w) { t = k; break; } x -= w; }
      if ((t === 'elite' || t === 'rest') && n.row < 4) continue;
      if (t === 'rest' && n.row === R - 2) continue;
      if (t === 'shop' && n.row < 2) continue;
      if (t !== 'fight' && t !== 'event' && parents(n.id).some(p => p.type === t)) continue;
      n.type = t;
    }
    n.type ??= 'fight';
  }
  // Every night has at least one shop and one elite somewhere.
  for (const need of ['shop', 'elite']) {
    if (nodes.some(n => n.type === need)) continue;
    const spots = nodes.filter(n => n.type === 'fight' && n.row >= 4 && n.row <= R - 3 && !parents(n.id).some(p => p.type === need));
    if (spots.length) pick(r, spots).type = need;
  }
  return { nodes };
}
// Chapter 4's road: one room after another, no forks.
const roadMap = road => ({ nodes: [...road, 'boss'].map((type, row) => ({ id: row, row, col: (TUNE.mapCols - 1) / 2, type, next: row < road.length ? [row + 1] : [] })) });
const choices = run => (run.pos == null ? run.map.nodes.filter(n => n.row === 0) : run.map.nodes[run.pos].next.map(id => run.map.nodes[id]));
// Steps onto a room. Returns its type, or null if it isn't reachable from here.
function enterNode(run, id) {
  const n = run.map.nodes[id];
  if (!n || !choices(run).includes(n)) return null;
  run.pos = id;
  run.floor = n.row + 1;
  addScore(run, TUNE.score.floor);
  if (n.type === 'fight' || n.type === 'elite' || n.type === 'boss') prepareFight(run, n.type);
  else if (n.type === 'shop') makeShop(run);
  else if (n.type === 'event') run.event = fromBag(run.bags.events, run.r.events);
  else if (n.type === 'chest' && (run.act ?? 1) === 2 && !hasCharm(run, 'leafGift')) run.event = 'hog'; // Papa Bois' sick hog lies by it
  else if (n.type === 'chest') { run.chest = drawCharm(run); if (run.chest) gainCharm(run, run.chest); else run.gold += 50; }
  return n.type;
}

// ---------- Fights ----------
function prepareFight(run, kind) {
  let enemies;
  if (kind === 'boss') enemies = [bossOf(run), ...(ENEMIES[bossOf(run)].with ?? [])];
  else if (kind === 'elite') enemies = fromBag(run.bags.elite, run.r.enc).split(',');
  else {
    const b = run.fightsTonight < 3 ? run.bags.early : run.bags.normal;
    enemies = fromBag(b, run.r.enc, x => x === run.lastEnc).split(','); // never the same fight twice in a row
    run.lastEnc = String(enemies);
  }
  run.fight = { kind, enemies, n: run.fightsTonight++ };
}
const ST = () => ({ salted: 0, shaken: 0, burn: 0, might: 0, boast: 0, tar: 0, ready: 0, chant: 0 });
const alive = C => C.enemies.filter(e => !e.dead);
const bosses = C => alive(C).filter(e => !ENEMIES[e.key].minion); // the ones you have to beat
// A boss's minions stand in front of it and take the hits: while one stands, no card can be aimed at the boss
// (cards that hit every jumbie still reach it). The Soucouyant's skin lies on the road, so it doesn't count.
const guardsBoss = (C, e) => !!ENEMIES[e.key].minion && !ENEMIES[e.key].flat && C.enemies.some(b => ENEMIES[b.key].boss);
const guarded = (C, e) => !!ENEMIES[e.key].boss && alive(C).some(g => guardsBoss(C, g));
const targets = C => alive(C).filter(e => !guarded(C, e)); // the jumbies a card can be aimed at
const phaseDef = e => (e.phase === 2 ? ENEMIES[e.key].phase2 : ENEMIES[e.key]);
// The move it will make: its intent, or the `ifSalted` move while it's Salted (the Soucouyant's skin shrivels).
// While it counts rice, it skips the move.
const COUNTING = { name: 'Counting the rice', note: 'It has to count every grain, so it skips this move.', ops: [] };
const moveOf = e => { if (e.counting) return COUNTING; const d = phaseDef(e), mv = d.moves[e.intent]; return mv?.ifSalted && e.st.salted > 0 ? d.moves[mv.ifSalted] : mv; };
// A boss can't heal while her skin is Salted or torn up.
const canHeal = (C, e) => !ENEMIES[e.key].boss || !C.enemies.some(m => ENEMIES[m.key].minion && (m.dead || m.st.salted > 0));
// The Midnight Robber's Boast pays out on the next attack once it reaches 5 (less with his charm or power).
const payAt = C => (C.p.powers.king ? 3 : hasCharm(C.run, 'skullBrim') ? 4 : 5);
const paysOut = C => C.p.st.boast >= payAt(C);
// How many times a card's damage lands right now. The Jab Jab's whips hit once more for every whip already cracked this
// turn (and once more again per Long Whip), and his Tarred Whip doubles the first attack of each fight.
const hitsOf = (C, d, o) => ((o.hits ?? 1) + (d.whip ? C.cracks + (C.p.powers.lash ?? 0) : 0))
  * (d.type === 'attack' && !C.attacked && hasCharm(C.run, 'tarWhip') ? 2 : 1);
const tarred = e => e.st.tar > 0; // a Tarred jumbie can't gain Guard
// The Stickfighter: Ready strikes back at each jumbie that attacks you, for Ready + Chant (Chant grows every turn).
const counterBase = C => C.p.st.ready + C.p.st.chant + (hasCharm(C.run, 'kalindaDrum') ? 3 : 0);
const counterDmg = (C, e) => dmgCalc(C.p, e, counterBase(C));
function makeEnemy(C, key, i, scale) {
  const d = ENEMIES[key], hp = Math.round(ri(C.r, d.hp[0], d.hp[1]) * scale * (1 + masSum(C.run, C.kind + 'Hp')));
  return { i, key, name: d.name, art: d.art, hp, maxHp: hp, guard: 0, st: ST(), scale, hit: scale * (1 + masSum(C.run, 'hit')), saltX2: !!d.saltX2, phase: 1, step: 0, hist: [], intent: null, dead: false };
}

function startFight(run) {
  const f = run.fight, s = `${actSeed(run)}/f${f.n}`, r = rng(s);
  const scale = (1 + TUNE.nightScale * (run.night - 1)) * (TUNE.actScale[(run.act ?? 1) - 1] ?? 1);
  const C = {
    run, kind: f.kind, r, ai: rng(s + '/ai'), turn: 0, played: 0, phase: 'player', over: null, log: [], hpStart: run.hp, loot: 0, x2: false, clock: ENEMIES[f.enemies[0]].clock ?? 0,
    lost: 0, written: [], pageDmg: 0, // gold the jumbies hold, cards in the Bookman's Book, damage to him this turn
    cracks: 0, attacked: false, // whips cracked this turn, and whether you've attacked yet this fight (the Jab Jab)
    fired: [], // charms that fire once a turn and already did
    p: { isPlayer: true, hp: run.hp, maxHp: run.maxHp, guard: 0, beats: 0, st: ST(), powers: {}, saltX: hasCharm(run, 'saraSalt') ? 1.75 : 1.5 },
    enemies: [], hand: [], discard: [], faded: [], teas: [...(run.teas ?? [])],
  };
  C.enemies = f.enemies.map((key, i) => makeEnemy(C, key, i, scale));
  C.draw = shuffle(r, run.deck.map((c, uid) => ({ uid, id: c.id, up: c.up })));
  for (const e of C.enemies) {
    if (run.weakRoots && e.key === 'root') e.hp = e.maxHp = Math.ceil(e.maxHp / 2); // rum and rice at the roots
    if (hasCharm(run, 'beads')) addStatus(C, e, 'salted', 1);
    if (hasCharm(run, 'bullHorn')) e.st.shaken += 1;
    if (hasCharm(run, 'flambeau')) e.st.burn += 3;
    if (hasCharm(run, 'powderTin')) e.st.shaken += 2;
    for (const [, f] of charmFx(run)) for (const [k, n] of Object.entries(f.foes ?? {})) if (k === 'guard') e.guard += n; else e.st[k] += n;
    for (const [k, n] of Object.entries(run.nextFight ?? {})) e.st[k] += n;
    const gives = ENEMIES[e.key].gives;
    for (let n = 0; n < (gives?.[1] ?? 0); n++) C.draw.splice(ri(r, 0, C.draw.length), 0, { uid: 900 + 10 * e.i + n, id: gives[0], up: false });
    chooseIntent(C, e);
    if (ENEMIES[e.key].taunts) C.log.push({ t: 'taunt', e: e.i, text: ENEMIES[e.key].taunts[0] });
  }
  run.nextFight = null;
  for (const [, f] of charmFx(run)) for (const [k, n] of Object.entries(f.me ?? {})) C.p.st[k] += n;
  if (hasCharm(run, 'cutlass')) C.p.st.might += 1;
  if (hasCharm(run, 'hat')) addStatus(C, C.p, 'boast', 2);
  if (hasCharm(run, 'chantVerse')) C.p.st.chant += 1;
  startTurn(C);
  return C;
}

// The next move: `first`, then the `cycle` in order, or a weighted pick that never repeats a move three times running.
function chooseIntent(C, e) {
  const d = phaseDef(e);
  let mv;
  if (e.step === 0 && d.first) mv = d.first;
  else if (d.cycle) mv = d.cycle[(e.step - (d.first ? 1 : 0)) % d.cycle.length];
  else {
    const h = e.hist, banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
    const opts = Object.entries(d.weights).filter(([k]) => k !== banned), total = opts.reduce((a, [, w]) => a + w, 0);
    let x = rand(C.ai) * total;
    mv = opts.find(([, w]) => (x -= w) < 0)?.[0] ?? opts[0][0];
  }
  e.step++;
  e.intent = mv;
  e.hist.push(mv);
}
// What an enemy is about to do, with damage as it would land on you right now (for the intent bubble).
function intentOf(C, e) {
  if (e.dead || !e.intent) return null;
  const mv = moveOf(e), info = { name: mv.name, count: !!e.counting };
  for (const o of mv.ops) {
    if (o.dmg != null) { info.dmg = dmgCalc(e, C.p, Math.round(o.dmg * e.hit)); info.hits = o.hits ?? 1; }
    if (o.guard && !tarred(e)) info.guard = o.guard;
    if (o.might || o.debt || o.shield) info.buff = true;
    if ((o.heal && canHeal(C, e)) || o.mend || o.regrow) info.heal = true;
    if (o.burnBoss) info.burnBoss = true;
    if (o.salted || o.shaken || o.burn || o.addCard || o.grab || o.pull || o.capsize || o.jinx || o.write || o.steal || o.ledger) info.debuff = true;
  }
  return info;
}

const attacking = (C, e) => intentOf(C, e)?.dmg != null; // about to hit you (Read cards)
function dmgCalc(src, dst, base) {
  let d = base + (src.st.might || 0);
  if (src.st.shaken > 0) d *= 0.75;
  if (dst && dst.st.salted > 0) d *= dst.saltX2 ? 2 : src.saltX ?? 1.5; // Sara's Salt makes yours 1.75
  return Math.max(0, Math.floor(d));
}
const who = u => (u.isPlayer ? 'p' : u.i);
// Damage after Guard. Returns the HP actually lost.
function hurt(C, dst, amount) {
  const blocked = Math.min(dst.guard, amount), lost = amount - blocked;
  dst.guard -= blocked;
  dst.hp -= lost;
  C.log.push({ t: 'hit', to: who(dst), dmg: amount, blocked, lost });
  if (!dst.isPlayer && C.phase === 'player' && ENEMIES[dst.key].tear) tearPages(C, dst, amount);
  afterHp(C, dst);
  return lost;
}
// Deal the Bookman `tear` in one turn and the newest page of the Book comes out: its card can be played again.
function tearPages(C, e, n) {
  C.pageDmg += n;
  const at = ENEMIES[e.key].tear;
  while (C.written.length && C.pageDmg >= at) { C.pageDmg -= at; C.log.push({ t: 'tear', e: e.i, card: C.written.pop() }); }
}
function loseHp(C, u, n, why) {
  u.hp -= n;
  C.log.push({ t: 'hit', to: who(u), dmg: n, blocked: 0, lost: n, why });
  afterHp(C, u);
}
function afterHp(C, u) {
  if (u.hp > 0) {
    const p2 = !u.isPlayer && ENEMIES[u.key].phase2;
    if (p2 && u.phase === 1 && u.hp <= u.maxHp * p2.at) { // the Soucouyant sheds her skin
      Object.assign(u, { phase: 2, step: 0, guard: 0, name: p2.name, art: p2.art });
      chooseIntent(C, u);
      C.log.push({ t: 'phase', e: u.i, text: ENEMIES[u.key].taunts?.[1], banner: p2.banner });
      if (p2.spawn) { const m = makeEnemy(C, p2.spawn, C.enemies.length, u.scale); C.enemies.push(m); chooseIntent(C, m); }
    }
    return;
  }
  if (u.isPlayer) { u.hp = 0; C.over = 'lose'; return; }
  if (u.dead) { u.hp = 0; return; }
  const d = ENEMIES[u.key];
  if (d.rises && !u.risen && !(u.st.salted > 0)) { // a graveyard duppy gets up once more, unless it's Salted
    Object.assign(u, { risen: true, hp: Math.round(u.maxHp / 2) });
    C.log.push({ t: 'rise', e: u.i });
    return;
  }
  u.hp = 0;
  u.dead = true;
  u.intent = null;
  C.log.push({ t: 'die', e: u.i });
  for (const [k, n] of Object.entries(d.onDie ?? {})) for (const b of bosses(C)) addStatus(C, b, k, n);
  if (u.held?.length) { C.log.push({ t: 'release', e: u.i, n: u.held.length }); for (const c of u.held.splice(0)) (C.hand.length < 10 ? C.hand : C.discard).push(c); }
  if (u.stolen) { C.lost -= u.stolen; C.log.push({ t: 'rob', e: u.i, gold: u.stolen }); u.stolen = 0; } // its gold comes back
  if (hasCharm(C.run, 'coffinShoes')) addStatus(C, C.p, 'boast', 1);
  if (tarred(u) && hasCharm(C.run, 'molassesTin')) healMe(C, 3);
  checkWin(C);
  if (!d.regrows) fire(C, 'kill'); // the Devil's roots grow back, so cutting them feeds no charm
}
// The fight is won once every jumbie you have to beat is gone; its minions go with it.
function checkWin(C) {
  if (bosses(C).length) return;
  for (const m of alive(C)) { Object.assign(m, { hp: 0, dead: true, intent: null }); C.log.push({ t: 'die', e: m.i }); }
  C.over = 'win';
}
// Gold a jumbie takes from you (it holds it till it dies). Returns how much it got.
function takeGold(C, e, n) {
  const g = Math.min(n, Math.max(0, C.run.gold - C.lost));
  if (!g) return 0;
  C.lost += g;
  e.stolen = (e.stolen ?? 0) + g;
  C.log.push({ t: 'steal', e: e.i, gold: g });
  return g;
}
function addStatus(C, u, k, n) {
  if (k === 'salted' && !u.isPlayer && hasCharm(C.run, 'saltPouch')) n += 1;
  if (!u.isPlayer) n += fxSum(C.run, k + 'Up');
  u.st[k] += n;
  C.log.push({ t: 'status', to: who(u), k, n });
}
function tickBurn(C, u) {
  if (u.st.burn <= 0 || u.dead) return;
  loseHp(C, u, u.st.burn, 'burn');
  if (u.isPlayer || !C.p.powers.fireDance) u.st.burn--;
}
// Statuses count down at the end of the round they matter in: Shaken on you after your turn, Salted on you after the
// jumbies' turn (so the damage in an intent bubble is what lands), and both on jumbies after their turn.
const tickDown = (u, keys = ['salted', 'shaken', 'tar']) => { for (const k of keys) if (u.st[k] > 0) u.st[k]--; };

function drawCards(C, n) {
  for (let k = 0; k < n && C.hand.length < 10; k++) {
    if (!C.draw.length) {
      if (!C.discard.length) break;
      C.draw = shuffle(C.r, C.discard);
      C.discard = [];
      C.log.push({ t: 'shuffle' });
      if (hasCharm(C.run, 'comb')) n++; // Mama D'Glo's Comb
      fire(C, 'shuffle');
    }
    C.hand.push(C.draw.pop());
  }
}
function startTurn(C) {
  const P = C.p;
  C.turn++;
  C.phase = 'player';
  C.played = 0;
  P.guard = 0;
  tickBurn(C, P);
  if (C.over) return;
  P.beats = heroOf(C.run).beats + (C.turn === 1 && hasCharm(C.run, 'tamboo') ? 1 : 0);
  if (jouvert(C)) { P.beats += 1; if (C.turn === C.clock) C.log.push({ t: 'jouvert' }); } // the drums come up the road
  if (C.turn === 1 && hasCharm(C.run, 'blue')) P.guard += 8;
  if (P.powers.spirit) P.st.might += P.powers.spirit;
  if (P.powers.blessing) P.guard += P.powers.blessing;
  if (P.powers.drum) addStatus(C, P, 'boast', P.powers.drum);
  P.st.ready = hasCharm(C.run, 'bois') ? 2 : 0; // Ready lasts one jumbie turn, like Guard
  if (hasCharm(C.run, 'devilFire')) for (const e of alive(C)) addStatus(C, e, 'burn', 1);
  if (heroOf(C.run).chant && C.turn > 1) addStatus(C, P, 'chant', 1 + (P.powers.lavway ?? 0)); // the chantwell sings louder each turn
  C.cracks = 0;
  C.paid = false;
  if (P.powers.bargain) { P.beats += P.powers.bargain; payHp(C, Math.min(2 * P.powers.bargain, P.hp - 1)); } // never your last HP
  C.fired = [];
  drawCards(C, heroOf(C.run).draw - (P.short ?? 0) + fxSum(C.run, 'drawAdd'));
  P.short = 0;
  if (C.turn === 1) fire(C, 'start');
  fire(C, 'turn');
  C.pageDmg = 0;
  for (let k = 0; k < (P.jinx ?? 0); k++) {
    const can = C.hand.filter(c => cardDef(c).cost != null && !c.jinx && !cardDef(c).hpCost);
    if (can.length) pick(C.ai, can).jinx = 1;
  }
  P.jinx = 0;
}

// ---------- Cards ----------
const jouvert = C => C.clock > 0 && C.turn >= C.clock; // the Devil's fight: from then on every card counts as Rhythm
const allOps = d => [...(d.ops ?? []), ...(d.rhythm ?? []), ...(d.read ?? [])]; // curse cards have no ops
const aims = ops => ops.some(o => ((o.dmg != null || o.salted || o.shaken || o.burn || o.tar || o.count) && !o.all && !o.random) || o.dmgGuard || o.dmgBoast || o.dmgChant);
const needsTarget = c => aims(allOps(cardDef(c)));
function canPlay(C, i) {
  const c = C.hand[i];
  if (!c || C.over || C.phase !== 'player') return false;
  const d = cardDef(c);
  return !d.unplayable && d.cost <= C.p.beats && !(d.hpCost >= C.p.hp) && !C.written.includes(c.id); // never pay your last HP
}
function playCard(C, i, ti) {
  if (!canPlay(C, i)) return false;
  const c = C.hand[i], d = cardDef(c);
  let target = C.enemies[ti];
  if (!target || target.dead || guarded(C, target)) target = targets(C)[0]; // a minion in front takes it
  C.p.beats -= d.cost;
  if (d.hpCost) payHp(C, d.hpCost);
  delete c.jinx;
  C.hand.splice(i, 1);
  C.played++;
  C.log.push({ t: 'play', card: c, played: C.played, target: needsTarget(c) ? target.i : null });
  if (C.turn === 1 && C.played === 1 && d.type === 'skill') for (const e of alive(C)) if (ENEMIES[e.key].turncoat) turncoat(C, e);
  const reads = d.read && attacking(C, target); // checked before it lands: a Read bonus is for hitting it as it comes at you
  const pay = d.type === 'attack' && paysOut(C), spent = C.p.st.boast; // a payout spends the Boast you had, not what this card adds
  if (pay) C.log.push({ t: 'payout' });
  C.x2 = pay;
  playerOps(C, d.ops, target, d);
  if (d.rhythm && (C.played >= 3 || jouvert(C)) && !C.over) { C.log.push({ t: 'rhythm' }); playerOps(C, d.rhythm, target, d); fire(C, 'rhythm'); }
  if (reads && !C.over) { C.log.push({ t: 'read', e: target.i }); playerOps(C, d.read, target, d); }
  C.x2 = false;
  if (d.whip) { C.cracks++; C.log.push({ t: 'crack', n: C.cracks }); }
  if (d.type === 'attack') C.attacked = true;
  if (pay) {
    C.p.st.boast -= spent;
    for (const e of alive(C)) addStatus(C, e, 'shaken', 1);
    if (hasCharm(C.run, 'purse')) C.loot += 5;
    fire(C, 'payout');
  }
  fire(C, d.type);
  if (C.played === 3 && !C.over) {
    if (C.p.powers.section) C.p.guard += C.p.powers.section;
    if (hasCharm(C.run, 'steelpan')) drawCards(C, 1);
    fire(C, 'third');
  }
  if (C.p.powers.band && !C.over) hurt(C, pick(C.r, alive(C)), C.p.powers.band);
  (d.fade || d.type === 'power' ? C.faded : C.discard).push(c);
  return true;
}
// Ti Bolom serves whoever moves first: a Skill as your first card turns it on the other jumbies, then it runs off.
function turncoat(C, e) {
  C.log.push({ t: 'turn', e: e.i });
  for (const t of alive(C)) if (t !== e) hurt(C, t, Math.round(ENEMIES[e.key].turncoat * e.hit));
  if (!e.dead) { e.hp = 0; afterHp(C, e); }
}
// Ready: the jumbie that just attacked you takes Ready + Chant (Salted and Might count, like any hit).
function strikeBack(C, e) {
  const P = C.p, phase = e.phase;
  C.log.push({ t: 'counter', e: e.i });
  for (let h = 0; h <= (P.powers.queen ?? 0) && !e.dead && !C.over; h++) hurt(C, e, counterDmg(C, e));
  if (e.phase !== phase) e.keep = true; // it changed shape after its move: don't skip the new one
  if (hasCharm(C.run, 'gayelleRing')) P.guard += 2;
  if (P.powers.moruga && !C.over) addStatus(C, P, 'chant', P.powers.moruga);
  fire(C, 'counter', e);
}
// Pay the Devil: the Jab Jab's strongest cards cost HP (never blocked by Guard).
function payHp(C, n) {
  if (n <= 0) return;
  loseHp(C, C.p, n, 'pay');
  if (hasCharm(C.run, 'helmet') && !C.paid) addStatus(C, C.p, 'might', 1); // once a turn
  if (C.p.powers.molassie) addStatus(C, C.p, 'might', C.p.powers.molassie);
  C.paid = true;
  fire(C, 'pay');
}
function healMe(C, n) { n = Math.min(n, C.p.maxHp - C.p.hp); if (n > 0) { C.p.hp += n; C.log.push({ t: 'heal', e: 'p', n }); } }
function playerOps(C, ops, target, d = null) {
  const P = C.p;
  for (const o of ops) {
    if (C.over) return;
    if (o.dmg != null || o.dmgGuard || o.dmgBoast || o.dmgChant) {
      const base = o.dmgGuard ? P.guard : o.dmgBoast ? o.dmgBoast * P.st.boast : o.dmgChant ? o.dmgChant * P.st.chant : o.dmg, rob = heroOf(C.run).rob;
      for (let h = 0; h < (d ? hitsOf(C, d, o) : o.hits ?? 1) && !C.over; h++) {
        const ts = o.all ? alive(C) : o.random ? [pick(C.r, alive(C))] : [target.dead ? null : target];
        for (const t of ts) {
          if (!t || t.dead) continue;
          const calf = t.key === 'calf' && hasCharm(C.run, 'tarWhip') ? 3 : 1; // a tarred whip terrifies a Rolling Calf
          hurt(C, t, dmgCalc(P, t, base) * (C.x2 ? 2 : 1) * calf);
          if (t.dead && rob) { C.loot += rob; C.log.push({ t: 'rob', e: t.i, gold: rob }); } // the Robber's killing blows rob gold
        }
      }
      if (d?.whip && hasCharm(C.run, 'pitchTar')) for (const t of o.all ? alive(C) : [target]) if (!t.dead) addStatus(C, t, 'tar', 1);
    }
    if (o.guard) P.guard += o.guard + (d ? fxSum(C.run, 'guardAdd') : 0);
    if (o.heal) healMe(C, o.heal);
    if (o.cleanse) for (const k of ['salted', 'shaken', 'burn']) P.st[k] = 0;
    if (o.purge) { const cursed = C.hand.filter(c => cardDef(c).type === 'curse'); C.hand = C.hand.filter(c => !cursed.includes(c)); C.faded.push(...cursed); }
    if (o.draw) drawCards(C, o.draw);
    if (o.beats) P.beats += o.beats;
    if (o.might) P.st.might += o.might;
    if (o.boast) addStatus(C, P, 'boast', o.boast);
    if (o.ready) addStatus(C, P, 'ready', o.ready);
    if (o.chant) addStatus(C, P, 'chant', o.chant);
    for (const k of ['salted', 'shaken', 'burn', 'tar']) if (o[k]) for (const t of o.all ? alive(C) : [target]) if (!t.dead) addStatus(C, t, k, o[k]);
    if (o.power) P.powers[o.power[0]] = (P.powers[o.power[0]] ?? 0) + o.power[1];
    if (o.count && !target.dead) { target.counting = true; C.log.push({ t: 'count', e: target.i }); if (o.angers) addStatus(C, target, 'might', o.angers); }
  }
}
function heal(C, u, n) { n = Math.min(n, u.maxHp - u.hp); if (n > 0) { u.hp += n; C.log.push({ t: 'heal', e: u.i, n }); } }
function enemyOps(C, e, ops) {
  const P = C.p;
  let landed = 0;
  for (const o of ops) {
    if (C.over) return;
    if (o.dmg != null) {
      const before = landed;
      for (let h = 0; h < (o.hits ?? 1) && !C.over; h++) landed += hurt(C, P, dmgCalc(e, P, Math.round(o.dmg * e.hit)));
      if (landed > before) fire(C, 'hurt', e);
    }
    if (o.capsize && landed > 0) { P.short = (P.short ?? 0) + o.capsize; C.log.push({ t: 'capsize', n: o.capsize }); }
    for (let n = 0; n < (o.grab ?? o.pull ?? 0); n++) { // the next card you'd draw (or the last one you played)
      const c = (C.draw.length ? C.draw : C.discard).pop();
      if (!c) break;
      if (o.grab) (e.held ??= []).push(c); else C.faded.push(c);
      C.log.push({ t: o.grab ? 'grab' : 'pull', e: e.i, card: c.id });
    }
    if (o.guard && !tarred(e)) e.guard += o.guard;
    if (o.might) e.st.might += o.might;
    if (o.shield) for (const t of alive(C)) if (t !== e && !tarred(t)) { t.guard += o.shield; C.log.push({ t: 'shield', e: t.i, n: o.shield }); }
    if (o.debt) { C.log.push({ t: 'debt', e: e.i, who: pick(C.ai, ENEMIES[e.key].debtors) }); for (const b of bosses(C)) addStatus(C, b, 'might', o.debt); }
    if (o.regrow) for (const m of C.enemies) if (m.dead && m.key === o.regrow) { // cut roots grow back, and move from next turn
      Object.assign(m, { dead: false, hp: m.maxHp, guard: 0, st: ST(), step: 0, hist: [], intent: null });
      C.log.push({ t: 'regrow', e: m.i });
    }
    if (o.heal && canHeal(C, e)) heal(C, e, Math.round(o.heal * e.scale));
    if (o.mend) for (const b of bosses(C)) if (canHeal(C, b)) heal(C, b, Math.round(o.mend * e.scale));
    if (o.burnBoss) for (const b of bosses(C)) addStatus(C, b, 'burn', o.burnBoss);
    for (const k of ['salted', 'shaken', 'burn']) if (o[k]) addStatus(C, P, k, o[k]);
    if (o.addCard) for (let n = 0; n < o.addCard[1]; n++) C.draw.splice(ri(C.r, 0, C.draw.length), 0, { uid: 1000 + C.turn * 10 + n, id: o.addCard[0], up: false });
    if (o.steal) takeGold(C, e, o.steal);
    if (o.ledger) { const g = takeGold(C, e, o.ledger); if (!tarred(e)) e.guard += g; }
    if (o.jinx) { P.jinx = (P.jinx ?? 0) + o.jinx; C.log.push({ t: 'jinx', e: e.i, n: o.jinx }); }
    if (o.write) { // the Bookman writes one of your cards (all its copies) into the Book
      const ids = [...new Set([...C.draw, ...C.discard, ...C.hand].map(c => c.id))].filter(id => CARDS[id].cost != null && !CARDS[id].unplayable && !C.written.includes(id));
      if (ids.length) { const id = pick(C.ai, ids); C.written.push(id); C.log.push({ t: 'write', e: e.i, card: id }); }
    }
    if (o.flee) { // an imp runs off with whatever it stole
      Object.assign(e, { dead: true, fled: true, intent: null });
      C.log.push({ t: 'flee', e: e.i, gold: e.stolen ?? 0 });
      checkWin(C);
    }
  }
}

// ---------- Turns: you end yours, then each enemy acts in order (one call each, so the UI can animate them) ----------
function endTurn(C) {
  if (C.phase !== 'player' || C.over) return false;
  for (const c of C.hand) { (cardDef(c).fadeAtEnd ? C.faded : C.discard).push(c); delete c.jinx; }
  C.hand = [];
  tickDown(C.p, ['shaken']);
  C.phase = 'enemy';
  for (const e of alive(C)) { e.guard = 0; tickBurn(C, e); }
  return true;
}
function enemyAct(C, e) {
  if (e.dead || !e.intent || C.over || C.phase !== 'enemy') return; // no intent: it just grew back
  const mv = moveOf(e);
  C.log.push({ t: 'act', e: e.i, name: mv.name });
  enemyOps(C, e, mv.ops);
  e.counting = false;
  if (mv.ops.some(o => o.dmg != null) && C.p.st.ready > 0 && !e.dead && !C.over) strikeBack(C, e); // Ready: it attacked you, so it gets hit back
}
function endEnemyTurn(C) {
  if (C.over) return;
  tickDown(C.p, ['salted']);
  for (const e of alive(C)) { tickDown(e); if (e.keep) delete e.keep; else chooseIntent(C, e); } // `keep`: a counter just changed its phase, so its new move stands
  startTurn(C);
}
function enemyTurn(C) { // the whole enemy turn at once (bots and tests)
  if (!endTurn(C)) return;
  for (const e of C.enemies) enemyAct(C, e);
  endEnemyTurn(C);
}

// ---------- Bush teas and bottles ----------
const TEA_KEYS = Object.keys(TEAS);
const teaRoom = run => TUNE.tea.carry + (hasCharm(run, 'iceBox') ? 1 : 0) + fxSum(run, 'teaRoom');
const teaAims = k => aims(TEAS[k].ops); // the Bag of Rice: tap the jumbie it's for
function gainTea(run, k) {
  run.teas ??= []; // runs saved before bush teas
  if (run.teas.length >= teaRoom(run)) return false;
  run.teas.push(k);
  return true;
}
// Drink or throw one on your turn. It costs no Beats and isn't a card (no Rhythm, no Boast payout).
function useTea(C, i, ti) {
  const k = C.teas[i];
  if (!k || C.over || C.phase !== 'player') return false;
  let target = C.enemies[ti];
  if (!target || target.dead || guarded(C, target)) target = targets(C)[0]; // a minion in front takes it
  C.teas.splice(i, 1);
  C.log.push({ t: 'tea', k, target: teaAims(k) ? target.i : null });
  playerOps(C, TEAS[k].ops, target);
  return true;
}
// A tea that drops while your bag is full waits on the reward screen: pour one out to take it.
function swapTea(run, i) {
  const rw = run.reward;
  if (!rw?.tea || rw.teaGot || !run.teas?.[i]) return false;
  run.teas[i] = rw.tea;
  rw.teaGot = true;
  return true;
}

// ---------- After a fight ----------
function fightWon(C) {
  const run = C.run, kind = C.kind;
  run.hp = C.p.hp;
  run.teas = [...C.teas];
  run.stats[{ fight: 'fights', elite: 'elites', boss: 'bosses' }[kind]]++;
  addScore(run, TUNE.score[kind]);
  if (C.p.hp >= C.hpStart) { run.stats.perfect++; addScore(run, TUNE.score.perfect); }
  if (hasCharm(run, 'cocoaTea')) run.hp = Math.min(run.maxHp, run.hp + 5);
  if (hasCharm(run, 'leafGift')) run.hp = Math.min(run.maxHp, run.hp + 4);
  let bonus = 0;
  for (const [, f] of charmFx(run)) {
    const w = f.won ?? {};
    if (w.maxHp) { run.maxHp += w.maxHp; run.hp += w.maxHp; }
    if (w.heal) run.hp = Math.min(run.maxHp, run.hp + w.heal);
    bonus += w.gold ?? 0;
  }
  const g = TUNE.gold[kind], gold = Math.round((ri(run.r.misc, g[0], g[1]) + C.loot + bonus) * (1 + (hasCharm(run, 'mauby') ? 0.25 : 0) + fxSum(run, 'goldX')) * (1 - masSum(run, 'goldCut'))) - C.lost;
  run.gold = Math.max(0, run.gold + gold);
  // A Spoilt Mas you beat is free, and gives you its own charm (a random one if you have it already).
  const freed = kind === 'elite' ? Object.keys(CHARMS).find(k => C.enemies.some(e => e.key === CHARMS[k].spoilt) && !hasCharm(run, k)) : null;
  // Every boss offers three Devil's bargains; a strong jumbie sometimes offers one, against the charm it would drop.
  const deal = !freed && kind === 'elite' && rand(C.r) < TUNE.bargain.elite ? bargains(run, 1) : kind === 'boss' && C.enemies[0].key !== 'devil' ? bargains(run, 3) : []; // not from the Devil himself
  if (deal.length) run.offer = { keys: deal, alt: kind === 'elite' ? drawCharm(run) : null };
  const charm = freed ?? (kind === 'elite' && !deal.length ? drawCharm(run) : null);
  if (charm) gainCharm(run, charm);
  run.fight = null;
  const tea = rand(C.r) < TUNE.tea.drop ? pick(C.r, TEA_KEYS) : null; // the fight's own dice, so the rest of the run rolls as before
  run.reward = { kind, gold, lost: C.lost, charm, freed: freed && CHARMS[freed].spoilt, cards: cardOffer(run, kind), tea, teaGot: !!tea && gainTea(run, tea) };
  if (C.enemies.some(e => e.key === 'fairMaid') && !hasCharm(run, 'comb')) run.event = 'goldComb'; // her comb: a gift, or gold
  return run.reward;
}
function fightLost(C) { C.run.hp = 0; C.run.fight = null; }

// Rarity first, rarest first; the rare chance creeps up after each offer without one (playbook: "Rewards").
function cardOffer(run, kind, n = 3 + fxSum(run, 'cards')) {
  const t = TUNE.rarity[kind], ids = [];
  let gotRare = false;
  for (let k = 0; k < n; k++) {
    const rarity = rand(run.r.cards) < t.rare + run.rareBonus + (hasCharm(run, 'feather') ? 0.06 : 0) + fxSum(run, 'rare') ? 'rare' : rand(run.r.cards) < t.uncommon ? 'uncommon' : 'common';
    gotRare ||= rarity === 'rare';
    ids.push(fromBag(run.bags[rarity], run.r.cards, x => ids.includes(x)));
  }
  run.rareBonus = gotRare ? 0 : run.rareBonus + TUNE.rareStep;
  return ids;
}
function takeCard(run, id) {
  if (!run.reward?.cards.includes(id) && !run.pickRare?.includes(id)) return false;
  run.deck.push({ id, up: false });
  run.reward = null;
  run.pickRare = null;
  return true;
}
function skipCards(run) { run.reward = null; run.pickRare = null; }
const drawCharm = run => { const k = fromBag(run.bags.charms, run.r.charms, x => hasCharm(run, x)); return hasCharm(run, k) ? null : k; };
function gainCharm(run, k) {
  run.charms.push(k);
  if (k === 'calabash') { run.maxHp += 10; run.hp += 10; }
  for (const f of [CHARMS[k], CHARMS[k].catch]) {
    const g = f?.gain ?? {};
    if (g.maxHp) { run.maxHp += g.maxHp; run.hp = Math.max(1, Math.min(run.maxHp, run.hp + Math.max(0, g.maxHp))); }
    if (g.gold) run.gold += g.gold;
    for (let n = 0; n < (g.curse?.[1] ?? 0); n++) run.deck.push({ id: g.curse[0], up: false });
  }
}
// Devil's bargains (`bargain`): strong charms with a catch. Up to n you don't have, from their own bag.
function bargains(run, n) {
  run.bags.bargains ??= bag(Object.keys(CHARMS).filter(k => CHARMS[k].bargain && mine(CHARMS[k], run.hero))); // runs saved before them
  const keys = [];
  for (let k = 0; k < n; k++) {
    const x = fromBag(run.bags.bargains, run.r.charms, y => hasCharm(run, y) || keys.includes(y));
    if (x && !hasCharm(run, x) && !keys.includes(x)) keys.push(x);
  }
  return keys;
}
// Take bargain i, or (i < 0) the plain charm it was offered against, if any.
function takeOffer(run, i) {
  const o = run.offer;
  if (!o) return null;
  const k = i >= 0 ? o.keys[i] : o.alt;
  run.offer = null;
  if (k && !hasCharm(run, k)) gainCharm(run, k);
  return k ?? null;
}

// ---------- Rest, shop, events ----------
const restHeal = run => (fxHas(run, 'noRest') ? 0 : actOf(run).rest.full ? run.maxHp
  : Math.max(0, Math.round(run.maxHp * (TUNE.rest - masSum(run, 'restCut'))) + (hasCharm(run, 'coconut') ? 15 : 0) + fxSum(run, 'restAdd')));
function rest(run) { run.hp = Math.min(run.maxHp, run.hp + restHeal(run)); }
// Gang Gang Sara's grave, at a Chapter 3 rest stop instead of resting: Sara's Salt, the third gift.
const graveHere = run => (run.act ?? 1) === 3 && !hasCharm(run, 'saraSalt');
function visitGrave(run) { if (!graveHere(run)) return false; gainCharm(run, 'saraSalt'); return true; }
function upgradeCard(run, i) { const c = run.deck[i]; if (!c || !canUpgrade(c)) return false; c.up = true; return true; }
function removeCard(run, i) { if (!run.deck[i]) return false; run.deck.splice(i, 1); return true; }

function makeShop(run) {
  const r = rng(`${run.seed}/n${run.night}/shop${run.floor}`), cards = [];
  for (const rarity of ['common', 'common', 'uncommon', 'uncommon', 'rare']) {
    const id = fromBag(run.bags[rarity], r, x => cards.some(c => c.id === x));
    cards.push({ id, price: ri(r, ...TUNE.price[rarity]), sold: false });
  }
  const charms = [], off = 1 - fxSum(run, 'shopOff');
  for (let k = 0; k < 2; k++) {
    const key = fromBag(run.bags.charms, r, x => hasCharm(run, x) || charms.some(c => c.key === x));
    if (!hasCharm(run, key) && !charms.some(c => c.key === key)) charms.push({ key, price: ri(r, ...TUNE.price.charm), sold: false });
  }
  const deal = rand(r) < TUNE.bargain.shop ? bargains(run, 1)[0] : null; // sometimes a Devil's bargain, dear
  if (deal) charms.push({ key: deal, price: Math.round(ri(r, ...TUNE.price.charm) * TUNE.bargain.price), sold: false });
  for (const c of [...cards, ...charms]) c.price = Math.round(c.price * off);
  const teas = [0, 1].map(() => ({ k: pick(r, TEA_KEYS), price: Math.round(ri(r, ...TUNE.price.tea) * (actOf(run).shop.cheapTea ? 0.5 : 1)), sold: false }));
  run.shop = { cards, charms, teas, removed: false };
}
function buyCard(run, i) {
  const s = run.shop?.cards[i];
  if (!s || s.sold || run.gold < s.price) return false;
  run.gold -= s.price;
  s.sold = true;
  run.deck.push({ id: s.id, up: false });
  return true;
}
function buyCharm(run, i) {
  const s = run.shop?.charms[i];
  if (!s || s.sold || run.gold < s.price) return false;
  run.gold -= s.price;
  s.sold = true;
  gainCharm(run, s.key);
  return true;
}
function buyTea(run, i) {
  const s = run.shop?.teas?.[i];
  if (!s || s.sold || run.gold < s.price || !gainTea(run, s.k)) return false;
  run.gold -= s.price;
  s.sold = true;
  return true;
}
function buyRemove(run, i) {
  if (!run.shop || run.shop.removed || run.gold < run.removeCost || !removeCard(run, i)) return false;
  run.gold -= run.removeCost;
  run.removeCost += TUNE.price.removeStep;
  run.shop.removed = true;
  return true;
}

// An event choice. Returns { lines: [what happened], pending: 'remove' | 'pickRare' | null }.
function chooseEvent(run, idx) {
  const ev = EVENTS[run.event], opt = ev?.options[idx];
  if (!opt || (opt.need?.gold && run.gold < opt.need.gold)) return null;
  run.event = null;
  return eventOutcome(run, opt.out);
}
function eventOutcome(run, out) {
  const res = { lines: [], pending: null };
  if (out.gamble) {
    const won = rand(run.r.misc) < (out.odds?.[run.hero] ?? out.gamble[0]);
    res.lines.push(won ? 'Luck is with you!' : 'Not your night.');
    const sub = eventOutcome(run, out.gamble[won ? 1 : 2]);
    return { lines: [...res.lines, ...sub.lines], pending: sub.pending };
  }
  if (out.gold) { run.gold = Math.max(0, run.gold + out.gold); res.lines.push(`${out.gold > 0 ? '+' : ''}${out.gold} gold.`); }
  if (out.maxHp) { run.maxHp += out.maxHp; run.hp += out.maxHp; res.lines.push(`+${out.maxHp} max HP.`); }
  if (out.hp > 0) { const h = Math.min(out.hp, run.maxHp - run.hp); run.hp += h; res.lines.push(`Healed ${h} HP.`); }
  if (out.hp < 0) { run.hp = Math.max(1, run.hp + out.hp); res.lines.push(`Lost ${-out.hp} HP.`); } // an event never kills you
  if (out.charm) {
    const k = out.charm === 'random' ? drawCharm(run) : hasCharm(run, out.charm) ? null : out.charm;
    if (k) { gainCharm(run, k); res.lines.push(`Got ${CHARMS[k].name}.`); } else { run.gold += 50; res.lines.push('You already have it: +50 gold instead.'); }
  }
  if (out.upgrade) {
    const ups = run.deck.map((c, i) => i).filter(i => canUpgrade(run.deck[i]));
    if (ups.length) { const i = pick(run.r.misc, ups); run.deck[i].up = true; res.lines.push(`${CARDS[run.deck[i].id].name} was upgraded.`); }
  }
  if (out.tea) {
    const k = out.tea === 'random' ? pick(run.r.misc, TEA_KEYS) : out.tea;
    res.lines.push(gainTea(run, k) ? `Got ${TEAS[k].name}.` : `Your bag is full, so you leave the ${TEAS[k].name}.`);
  }
  if (out.addCard) { run.deck.push({ id: out.addCard, up: false }); res.lines.push(`${CARDS[out.addCard].name} joined your deck.`); }
  if (out.nextFight) { run.nextFight = { ...out.nextFight }; res.lines.push(out.nextFight.might ? 'The jumbies will be angry.' : 'The jumbies will be busy counting.'); }
  if (out.weakRoots) { run.weakRoots = true; res.lines.push("The roots shiver. The Devil's roots will fight at half HP."); }
  if (out.remove) res.pending = 'remove';
  if (out.rareCard) { run.pickRare = cardOffer(run, 'boss'); res.pending = 'pickRare'; }
  if (!res.lines.length && !res.pending) res.lines.push('You walk on.');
  return res;
}

// After a chapter's boss: on to the next chapter (midnight, two o'clock, and with the three gifts four o'clock) with a full heal. After the last one:
// dawn. Walk another night from Chapter 1 (harder, full heal, the score multiplier rises) or go home.
function nextAct(run) {
  run.act = (run.act ?? 1) + 1;
  run.hp = run.maxHp;
  startAct(run);
}
function nextNight(run) {
  run.night++;
  run.act = 1;
  run.hp = run.maxHp;
  startAct(run);
}

// ---------- Card text (built from the ops, so upgrades and Might always read right) ----------
// Short on purpose: a verb and a number, one effect per line (joined with \n), keywords as "Keyword N" so the UI can
// show them as coloured chips ("Deal 7", "Salted 2 to ALL", "Rhythm: Draw 1").
const STATUS_NAME = { salted: 'Salted', shaken: 'Shaken', burn: 'Burn', tar: 'Tarred' };
function opText(o, C, x = 1) {
  const n = v => (C ? dmgCalc(C.p, null, v) * x : v), to = o.all ? ' to ALL' : o.random ? ' to a random jumbie' : '';
  if (o.dmgGuard) return 'Deal damage equal to your Guard';
  if (o.dmgBoast) return C ? `Deal ${n(o.dmgBoast * C.p.st.boast)} (${o.dmgBoast} per Boast)` : `Deal ${o.dmgBoast} per Boast`;
  if (o.dmgChant) return C ? `Deal ${n(o.dmgChant * C.p.st.chant)} (${o.dmgChant} per Chant)` : `Deal ${o.dmgChant} per Chant`;
  if (o.boast) return `Boast +${o.boast}`;
  if (o.ready) return `Ready ${o.ready}`;
  if (o.chant) return `Chant +${o.chant}`;
  if (o.dmg != null) return `Deal ${n(o.dmg)}${o.hits > 1 ? ` ×${o.hits}` : ''}${to}`;
  if (o.guard) return `Guard ${o.guard}`;
  if (o.heal) return `Heal ${o.heal}`;
  if (o.draw) return `Draw ${o.draw}`;
  if (o.beats) return `Beats +${o.beats}`;
  if (o.might) return `Might +${o.might}`;
  if (o.power) return POWERS[o.power[0]].text(o.power[1]);
  for (const k of Object.keys(STATUS_NAME)) if (o[k]) return `${STATUS_NAME[k]} ${o[k]}${to}`;
  return '';
}
// Charm text, built from the data like card text: "Fight start: Guard 4", "Every 3rd turn: Heal 4", "Catch: ...".
const WHEN = { start: 'Fight start', turn: 'Each turn', attack: 'Each Attack you play', skill: 'Each Skill you play', power: 'Each Power you play',
  third: '3rd card each turn', kill: 'A jumbie dies', hurt: 'A jumbie hurts you', shuffle: 'Your deck is shuffled', rhythm: 'Rhythm',
  payout: 'Each payout', pay: 'Pay HP', counter: 'Each counter' };
const STAT = k => STATUS_NAME[k] ?? k[0].toUpperCase() + k.slice(1);
const ORD = n => `${n}${['', 'st', 'nd', 'rd'][n] ?? 'th'}`;
function fxText(f) {
  const lines = [], pm = n => (n > 0 ? `+${n}` : `−${-n}`);
  for (const w of TRIGGERS) {
    if (!f[w]) continue;
    let head = w === 'turn' && f.every ? `Every ${ORD(f.every)} turn` : WHEN[w];
    if (f.once) head = w === 'rhythm' ? 'Rhythm (once a turn)' : head.replace('Each ', 'First ').replace(' you play', ' each turn');
    lines.push(`${head}: ${f[w].map(o => (o.lose ? `Lose ${o.lose} HP` : opText(o) + (w === 'hurt' && !o.all ? ' to it' : ''))).join(', ')}`);
  }
  const won = f.won ?? {}, gain = f.gain ?? {};
  if (Object.keys(won).length) lines.push(`After each fight: ${[won.heal && `Heal ${won.heal}`, won.gold && `+${won.gold} gold`, won.maxHp && `Max HP +${won.maxHp}`].filter(Boolean).join(', ')}`);
  if (gain.maxHp) lines.push(`Max HP ${pm(gain.maxHp)}`);
  if (gain.curse) lines.push(`${gain.curse[1]} ${CARDS[gain.curse[0]].name} curse${gain.curse[1] > 1 ? 's join' : ' joins'} your deck`);
  if (f.goldX) lines.push(`${pm(Math.round(f.goldX * 100))}% gold`);
  if (f.shopOff) lines.push(`Shops are ${Math.round(f.shopOff * 100)}% cheaper`);
  if (f.cards) lines.push(`Card rewards offer ${3 + f.cards} cards`);
  if (f.restAdd) lines.push(`Rests heal ${Math.abs(f.restAdd)} ${f.restAdd > 0 ? 'more' : 'less'}`);
  if (f.noRest) lines.push('Rests heal nothing');
  if (f.teaRoom) lines.push(`Carry ${f.teaRoom} more bush tea`);
  if (f.rare) lines.push('Rare cards turn up more often');
  if (f.drawAdd) lines.push(`Draw ${Math.abs(f.drawAdd)} ${f.drawAdd > 0 ? 'more' : 'fewer'} card${Math.abs(f.drawAdd) > 1 ? 's' : ''} each turn`);
  if (f.guardAdd) lines.push(`Cards that give Guard give ${f.guardAdd} more`);
  for (const k of ['burn', 'shaken']) if (f[k + 'Up']) lines.push(`${STAT(k)} you give is ${f[k + 'Up']} higher`);
  for (const [k, n] of Object.entries(f.foes ?? {})) lines.push(`Jumbies start each fight with ${STAT(k)} ${n}`);
  for (const [k, n] of Object.entries(f.me ?? {})) lines.push(`You start each fight with ${STAT(k)} ${n}`);
  if (f.blind) lines.push("You can't see what the jumbies will do");
  return lines.join('. ');
}
for (const c of [...Object.values(CHARMS), ...CHARM_PAIRS]) { c.text ??= fxText(c); if (c.catch) c.catchText = fxText(c.catch); }

// In a fight, an attack that will pay out shows its doubled damage, and a whip shows how many times it will hit.
function cardText(c, C) {
  const d = cardDef(c);
  if (d.text) return d.text;
  const x = C && d.type === 'attack' && paysOut(C) ? 2 : 1, live = o => (C && o.dmg != null ? { ...o, hits: hitsOf(C, d, o) } : o);
  const lines = d.ops.map(o => opText(live(o), C, x));
  if (d.rhythm) lines.push(`Rhythm: ${d.rhythm.map(o => opText(live(o), C, x)).join(', ')}`);
  if (d.read) lines.push(`Read: ${d.read.map(o => opText(live(o), C, x)).join(', ')}`);
  if (d.whip) lines.push('Whip');
  if (d.fade) lines.push('Fade');
  return lines.join('\n');
}
