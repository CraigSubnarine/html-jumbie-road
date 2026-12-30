// Headless playtest for Jumbie Road: drives the real page in Chromium with real taps (phone) and keys (desktop), plays
// a whole run to dawn, checks layout, saves, menus and accounts, saves screenshots to playtest-output/ and exits 1 on
// any failure or page error. Run from this game's folder: node tools/playtest.js  (needs playwright or playwright-core)
const path = require('path');
const fs = require('fs');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const { serve } = require('./server');

let url;
const out = path.resolve(__dirname, '..', 'playtest-output');
fs.mkdirSync(out, { recursive: true });
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures.push(name);
};
const PHONE = { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

// story: play the story scenes as a first-time player; otherwise they count as already seen (dawn's short line still
// plays), except the Soucouyant's defeat, so the Midnight Robber stays locked and New run goes straight to the map.
async function open(browser, options, story = false) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript(story => { // animations 20× faster
    window.jrSpeed = 0.05;
    if (!story && !localStorage.getItem('jr-told')) localStorage.setItem('jr-told', '["intro","soucouyant","dawn","lagahoo","diablesse","robberIntro"]');
  }, story);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location()?.url ?? ''}`.trim()); });
  await page.goto(url);
  await page.waitForFunction(() => !!window.jr, null, { timeout: 20000 });
  const tap = sel => (options.hasTouch ? page.locator(sel).first().tap({ timeout: 8000 }) : page.locator(sel).first().click({ timeout: 8000 }));
  const shot = file => page.screenshot({ path: path.join(out, file) }).catch(e => check(`screenshot ${file}`, false, e.message.split('\n')[0]));
  const view = () => page.evaluate(() => (jr.state === 'run' ? document.getElementById('stage').className.slice(2) : jr.state));
  // Idle: the jumbies are done and the new hand has finished flying in.
  const idle = () => page.waitForFunction(() => (!jr.busy || jr.state === 'talk') && !document.getAnimations().some(a => a.playState === 'running' && a.effect?.target?.closest?.('#hand')), null, { timeout: 15000 });
  return { ctx, page, errors, tap, shot, view, idle };
}
const visible = (page, id) => page.evaluate(i => !document.getElementById(i).hidden && !document.getElementById('ui').hidden, id);

// One step of a simple player, through the real buttons. Picks rooms it hasn't seen yet so a run visits them all.
async function act(T, seenViews, opts = {}) {
  const { page, tap, view, idle } = T;
  await idle();
  const v = await view();
  seenViews.add(v);
  if (v === 'talk') return tap('#talk'); // finishes the line, or moves on
  if (v === 'map') {
    const pick = await page.evaluate(seen => { // head for the nearest kind of room not seen yet
      const N = jr.run.map.nodes, wanted = n => ['shop', 'rest', 'event', 'chest'].includes(n.type) && !seen.includes(n.type);
      const dist = (id, d = 0) => (wanted(N[id]) ? d : N[id].next.length ? Math.min(...N[id].next.map(x => dist(x, d + 1))) : 99);
      const best = choices(jr.run).reduce((a, b) => (dist(b.id) < dist(a.id) ? b : a));
      return `.node.can[data-node="${best.id}"]`;
    }, [...seenViews]);
    await tap(pick);
  } else if (v === 'fight') {
    const f = await page.evaluate(god => {
      const C = jr.C;
      if (!C || C.over || C.phase !== 'player') return { wait: true };
      if (god) C.p.hp = Math.max(C.p.hp, 45); // this run is about the screens, not survival
      const i = C.hand.findIndex((c, k) => canPlay(C, k));
      if (i < 0) return { end: true };
      const t = needsTarget(C.hand[i]) && alive(C).length > 1 ? alive(C).reduce((a, e) => (e.hp < a.hp ? e : a)).i : null;
      return { i, t };
    }, !!opts.god);
    if (f.wait) return page.waitForTimeout(40);
    if (f.end) return tap('#endTurn');
    await tap(`#hand [data-hand="${f.i}"]`);
    await tap(f.t != null ? `#u-${f.t}` : `#hand [data-hand="${f.i}"]`);
  } else if (v === 'reward') await tap(await page.$('[data-action=lookTake]') ? '[data-action=lookTake]' : '[data-take]');
  else if (v === 'result') await tap('[data-action=resultOk]');
  else if (v === 'pick') { await tap('[data-pick]'); await tap('[data-action=pickOk]'); }
  else if (v === 'event') await tap('.opt:not([disabled])');
  else if (v === 'shop') {
    const i = await page.evaluate(() => jr.run.shop.cards.findIndex(w => !w.sold && w.price <= jr.run.gold));
    if (await page.$('[data-action=lookTake]')) { await tap('[data-action=lookTake]'); seenViews.add('bought'); }
    else await tap(i >= 0 && !seenViews.has('bought') ? `[data-buy="${i}"]` : '[data-action=leave]');
  } else if (v === 'rest') await tap('[data-action=rest]');
  else if (v === 'chest') await tap('[data-action=chestOk]');
  else if (v === 'midnight') await tap('[data-action=nextAct]');
  else if (v === 'offer') await tap('[data-offer="0"]'); // takes the first Devil's bargain
}

async function phone(browser) {
  const T = await open(browser, PHONE, true), { page, tap, shot, view, idle, errors } = T;
  const fitsWidth = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  check('phone: opens on its own main menu', await visible(page, 'main'));
  check('phone: the main menu has Back to Arcade (../)', await page.evaluate(() => document.querySelector('#main a').getAttribute('href') === '../'));
  check('phone: no sideways scrolling on the menu', await fitsWidth());
  await shot('phone-01-menu.png');

  await tap('#main [data-action=new]');
  const talk = () => page.evaluate(() => ({ state: jr.state, who: document.querySelector('#talkIn .nm')?.textContent, shown: document.querySelector('#talkIn .shown')?.textContent,
    rest: document.querySelector('#talkIn .rest')?.textContent, done: document.getElementById('talk').classList.contains('done') }));
  const t0 = await talk();
  check('phone: a first run opens with Anansi telling the story in the talk box', t0.state === 'talk' && t0.who === 'Anansi', JSON.stringify(t0));
  await tap('#talk');
  const t1 = await talk();
  check('phone: a tap shows the whole line, with the arrow to go on', t1.done && !t1.rest && /Anansi/.test(t1.shown), JSON.stringify(t1));
  await shot('phone-01b-story.png');
  await tap('#talk');
  check('phone: the next tap goes to the next line', (await talk()).shown !== t1.shown);
  await tap('#talkSkip');
  check('phone: Skip ends the story and opens the map', (await view()) === 'map');
  check('phone: Anansi and the Moko Jumbie are in the Folklore Book', await page.evaluate(() => JSON.parse(localStorage.getItem('jr-book')).join() === 'moko,anansi'));
  const starts = await page.locator('.node.can').count();
  const top = await page.evaluate(() => ({ boss: jr.run.boss, shown: document.querySelectorAll('.node.boss .bossart svg').length, says: document.querySelector('.maphead p')?.textContent }));
  check("phone: the map offers at least two ways to start, and shows this run's boss at the top", starts >= 2 && ['soucouyant', 'horse'].includes(top.boss) && top.shown === 1 && top.says.includes(top.boss === 'horse' ? 'Three-Foot Horse' : 'Soucouyant'), `${starts} starts, ${JSON.stringify(top)}`);
  check('phone: the map fits the width', await fitsWidth());
  await shot('phone-02-map.png');

  await tap('.node.can');
  check('phone: a starting room is a fight', (await view()) === 'fight');
  const info = await page.textContent('#toast');
  check('phone: the first fight teaches: drag a card onto a jumbie', /Drag a card/.test(info), info);
  check('phone: you are marked YOU, and each jumbie shows its name', await page.evaluate(() => document.querySelector('#u-p .intent').textContent === 'YOU'
    && jr.C.enemies.every(e => document.querySelector(`#u-${e.i} .who`).textContent === e.name)));
  await shot('phone-02b-fight.png');
  const lay = await page.evaluate(() => {
    const inside = r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
    const cards = [...document.querySelectorAll('#hand .card')].map(c => c.getBoundingClientRect());
    const arts = [...document.querySelectorAll('.unit:not(.dead) .art')].map(a => a.getBoundingClientRect());
    return { cards: cards.length, cardsIn: cards.every(inside), cardW: Math.round(cards[0].width), end: inside(document.getElementById('endTurn').getBoundingClientRect()),
      arts: arts.every(inside), field: Math.round(document.getElementById('field').getBoundingClientRect().height), wide: document.documentElement.scrollWidth <= innerWidth };
  });
  check('phone: the fight fits: 5 cards, End turn and every creature on screen', lay.cards === 5 && lay.cardsIn && lay.end && lay.arts && lay.wide, JSON.stringify(lay));
  check('phone: cards are big enough to tap (60px+) and the field has room', lay.cardW >= 60 && lay.field >= 220, JSON.stringify(lay));

  const first = await page.evaluate(() => jr.C.hand.findIndex((c, k) => canPlay(jr.C, k)));
  await tap(`#hand [data-hand="${first}"]`);
  const lifted = await page.evaluate(() => { const c = document.querySelector('#hand .card.sel'), t = document.getElementById('tip');
    return { sel: !!c, tip: !t.hidden && t.textContent, above: !t.hidden && t.getBoundingClientRect().bottom <= c.getBoundingClientRect().top }; });
  check('phone: tapping a card lifts it and explains it in a bubble above it', lifted.sel && /play|Beats/.test(lifted.tip) && lifted.above, JSON.stringify(lifted));
  await shot('phone-03-fight-card.png');
  const before = await page.evaluate(() => ({ beats: jr.C.p.beats, cost: cardDef(jr.C.hand[document.querySelector('#hand .card.sel').dataset.hand]).cost, foes: jr.C.enemies.map(e => e.hp + e.guard).join(), hand: jr.C.hand.length, many: alive(jr.C).length > 1, target: needsTarget(jr.C.hand[document.querySelector('#hand .card.sel').dataset.hand]) }));
  await tap(before.target && before.many ? '.unit.target' : '#hand .card.sel');
  await idle();
  const after = await page.evaluate(() => ({ beats: jr.C?.p.beats, hand: jr.C?.hand.length, pops: document.querySelectorAll('#fx .pop').length, foes: jr.C?.enemies.map(e => e.hp + e.guard).join() }));
  check('phone: playing it spends Beats and leaves the hand', after.beats === before.beats - before.cost && after.hand === before.hand - 1, `${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  check('phone: a played card shows its effect (numbers pop up)', after.pops > 0 || after.foes !== before.foes, JSON.stringify(after));

  await tap('#endTurn');
  await idle();
  const t2 = await page.evaluate(() => ({ turn: jr.C?.turn, acted: jr.C?.log.some(l => l.t === 'act'), hand: jr.C?.hand.length }));
  check('phone: End turn: the jumbies act, then your next turn deals a fresh hand', t2.turn === 2 && t2.acted && t2.hand >= 5, JSON.stringify(t2));

  // Drag with a real finger (CDP touch events): a card dragged back into the hand springs back; one dropped on a jumbie plays.
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  const drag = async (from, to, file) => {
    await touch('touchStart', from);
    for (let k = 1; k <= 8; k++) await touch('touchMove', { x: from.x + ((to.x - from.x) * k) / 8, y: from.y + ((to.y - from.y) * k) / 8 });
    if (file) await shot(file);
    await touch('touchEnd');
    await page.waitForTimeout(80);
    await idle();
  };
  const spot = () => page.evaluate(() => {
    const mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const C = jr.C, i = C.hand.findIndex((c, k) => canPlay(C, k)), t = needsTarget(C.hand[i]) ? alive(C).at(-1).i : null;
    return { i, card: mid(document.querySelector(`#hand [data-hand="${i}"]`)), to: mid(document.querySelector(t != null ? `#u-${t} .art` : '#field')), beats: C.p.beats, hand: C.hand.length };
  });
  const d0 = await spot();
  await drag(d0.card, { x: d0.card.x + 30, y: d0.card.y - 60 }); // lift it a little, let go over the hand
  const back = await page.evaluate(() => ({ beats: jr.C.p.beats, hand: jr.C.hand.length, ghosts: document.querySelectorAll('#fx .drag').length, hidden: [...document.querySelectorAll('#hand .card')].some(c => c.style.visibility === 'hidden') }));
  check('phone: a card dropped back on the hand springs back unplayed', back.beats === d0.beats && back.hand === d0.hand && !back.ghosts && !back.hidden, JSON.stringify(back));
  const d1 = await spot();
  await drag(d1.card, d1.to, 'phone-05-drag.png');
  const dropped = await page.evaluate(() => ({ beats: jr.C?.p.beats, hand: jr.C?.hand.length, ghosts: document.querySelectorAll('#fx .drag').length }));
  const sounds = await page.waitForFunction(() => ['hit', 'hitBig', 'hurt', 'block', 'lift', 'back', 'crickets'].every(k => SAMPLE[k]), null, { timeout: 5000 }).then(() => true, () => false);
  check('phone: the Kenney hit sounds and the night crickets load and decode', sounds);
  check('phone: dragging a card onto a jumbie plays it', dropped.beats < d1.beats && dropped.hand === d1.hand - 1 && !dropped.ghosts, `${JSON.stringify(d1)} -> ${JSON.stringify(dropped)}`);

  await tap('#pauseBtn');
  check('phone: the pause button opens the pause menu', await visible(page, 'pause'));
  await tap('#pause [data-action=resume]');
  await tap('#deckBtn');
  const deck = await page.evaluate(() => ({ shown: document.querySelectorAll('#deckCards .card').length, deck: jr.run.deck.length, open: !document.getElementById('deckScreen').hidden }));
  check('phone: the deck button shows your whole deck', deck.open && deck.shown === deck.deck, JSON.stringify(deck));
  await shot('phone-04-deck.png');
  await tap('#deckScreen [data-action=closeDeck]');
  check('phone: closing the deck goes back to the fight', (await view()) === 'fight');

  // Bush teas: green squares up top. Tap to read, tap again to use; the Bag of Rice is thrown at the jumbie you tap.
  await idle();
  await page.evaluate(() => { jr.C.teas = ['ginger', 'riceBag']; render(); });
  const slots = await page.evaluate(() => ({ teas: document.querySelectorAll('#teas button.tea').length, empty: document.querySelectorAll('#teas .tea.empty').length, w: document.querySelector('#teas .tea').getBoundingClientRect().width }));
  check('phone: your bush teas show as green squares up top', slots.teas === 2 && !slots.empty && slots.w >= 40, JSON.stringify(slots));
  check('phone: the top row still fits the width with teas in it', await fitsWidth());
  const b0 = await page.evaluate(() => jr.C.p.beats);
  await tap('[data-tea="0"]');
  const lift = await page.evaluate(() => ({ sel: !!document.querySelector('.tea.sel'), tip: document.getElementById('tip').hidden ? '' : document.getElementById('tip').textContent, beats: jr.C.p.beats }));
  check('phone: tapping a tea lifts it and says what it does, without using it', lift.sel && /Ginger Tea/.test(lift.tip) && /Tap it again/.test(lift.tip) && lift.beats === b0, JSON.stringify(lift));
  await shot('phone-05-tea.png');
  await tap('[data-tea="0"]');
  await idle();
  const drunk = await page.evaluate(() => ({ beats: jr.C.p.beats, teas: jr.C.teas.join(), squares: document.querySelectorAll('#teas button.tea').length, empty: document.querySelectorAll('#teas .tea.empty').length }));
  check('phone: tapping it again drinks it: Beats +2, and its square is empty', drunk.beats === b0 + 2 && drunk.teas === 'riceBag' && drunk.squares === 1 && drunk.empty === 1, JSON.stringify(drunk));
  await tap('[data-tea="0"]');
  const foe = await page.evaluate(() => targets(jr.C).at(-1).i), many = await page.evaluate(() => targets(jr.C).length > 1);
  check('phone: the Bag of Rice asks for a jumbie when there is more than one', !many || /Tap a jumbie/.test(await page.evaluate(() => document.getElementById('tip').textContent)));
  await tap(many ? `#u-${foe}` : '[data-tea="0"]');
  await idle();
  const counted = await page.evaluate(i => ({ counting: jr.C.enemies[i].counting, teas: jr.C.teas.length, intent: document.querySelector(`#u-${i} .intent`)?.textContent }), foe);
  check('phone: throwing it makes that jumbie count instead of its next move', counted.counting && !counted.teas, JSON.stringify(counted));
  // A curse card in hand (Higher Mas 6 starts every run with Bad Luck): tapping it once threw an error.
  const errsC = errors.length;
  await page.evaluate(() => { const C = jr.C; C.draw.push(...C.hand); C.hand = [{ uid: 950, id: 'badLuck', up: false }, ...C.draw.splice(0, 4)]; render(); });
  await tap('#hand [data-hand="0"]');
  const cu = await page.evaluate(() => ({ sel: !!document.querySelector('#hand .card.sel'), tip: document.getElementById('tip').textContent }));
  check("phone: a curse card in hand lifts and says it can't be played", cu.sel && /Can't be played/.test(cu.tip) && errors.length === errsC, JSON.stringify({ ...cu, errors: errors.slice(errsC) }));

  // A whole run to dawn: Chapter 1, midnight, Chapter 2, two o'clock, then Chapter 3, through every kind of room.
  const seenViews = new Set(), shots = new Set(['fight']), chapters = {}, arrivals = [];
  let offer = null;
  for (let n = 0; n < 9000 && (await view()) !== 'dawn'; n++) {
    await idle();
    const v = await view(), ch = await page.evaluate(() => jr.run?.act ?? 1);
    if (v === 'over') break;
    if (!shots.has(v) && v !== 'map') { shots.add(v); await shot(`phone-05-${v}.png`); }
    if (v === 'midnight' && !arrivals.includes(ch)) { arrivals.push(ch); arrivals.push(await page.evaluate(() => document.querySelector('#stage h2')?.textContent)); }
    if (v === 'map' && ch > 1 && !chapters[ch]) {
      chapters[ch] = await page.evaluate(() => ({ title: document.querySelector('.maphead h2')?.textContent, sky: document.getElementById('sky').className, rest: roomName('rest'), boss: jr.run.boss }));
      await shot(`phone-06b-map${ch}.png`);
    }
    if (v === 'offer' && !offer) offer = await page.evaluate(() => ({ deals: document.querySelectorAll('.charmware.deal').length, catches: document.querySelectorAll('.charmware.deal .catch').length, boss: !jr.run.offer.alt, way: document.querySelectorAll('[data-offer="-1"]').length }));
    const boss = v === 'fight' && (await page.evaluate(() => jr.C?.kind === 'boss' && `boss${jr.run.act}`));
    if (boss && !shots.has(boss)) { shots.add(boss); await idle(); await shot(`phone-06-${boss}.png`); }
    await act(T, seenViews, { god: true });
  }
  const end = await view();
  const [ch2, ch3] = [chapters[2], chapters[3]];
  check('phone: a whole run reaches dawn after all three chapters', end === 'dawn', `ended on ${end}`);
  check("phone: between the chapters, midnight and then two o'clock", arrivals.join() === "1,Midnight,2,Two o'clock", arrivals.join());
  check("phone: Chapter 2 has its own map, sky, rest stop and boss", ch2?.title === 'The High Woods and the River' && ch2.sky === 'act2' && ch2.rest === "Cousin Dolly's Hut" && ['massa', 'lusca'].includes(ch2.boss), JSON.stringify(ch2));
  check("phone: Chapter 3 is the Great House, with its own sky, rest stop and boss", ch3?.title === 'The Great House' && ch3.sky === 'act3' && ch3.rest === 'The Estate Kitchen' && ['bookman', 'dutchman'].includes(ch3.boss), JSON.stringify(ch3));
  const rooms = ['reward', 'event', 'shop', 'rest', 'chest', 'offer'].filter(r => !seenViews.has(r));
  check("phone: the run visited a reward, an event, the shop, a rest, the treasure and a Devil's bargain", !rooms.length, `missed ${rooms.join(', ')}`);
  check("phone: a bargain shows its catch, and there's a way to turn it down", offer && offer.deals >= 1 && offer.catches === offer.deals && offer.way === 1 && (!offer.boss || offer.deals === 3), JSON.stringify(offer));
  check('phone: beating all three bosses counts on the run (score and stats)', await page.evaluate(() => jr.run.stats.bosses === 3 && jr.run.score > 1200));
  check("phone: beating Chapter 1's boss unlocks the Midnight Robber", await page.evaluate(() => JSON.parse(localStorage.getItem('jr-told')).some(k => k === 'soucouyantBeaten' || k === 'horseBeaten')));
  const dawn = await page.evaluate(() => ({ soon: document.querySelector('.soon')?.textContent, gifts: document.querySelectorAll('.gifts li').length, ending: document.querySelector('#stage i')?.textContent === heroOf(jr.run).ending }));
  check("phone: dawn tells the hero's ending, and the three gifts that lead to Chapter 4", /Chapter 4/.test(dawn.soon) && dawn.gifts === 3 && dawn.ending, JSON.stringify(dawn));
  check('phone: the first win opens Higher Mas 1, and dawn says so', await page.evaluate(() => jr.run.masNew === 1 && /Higher Mas 1 is open/.test(document.getElementById('stage').textContent)));
  await shot('phone-07-dawn.png');
  await tap('[data-action=nextNight]');
  const n2 = await page.evaluate(() => ({ night: jr.run.night, act: jr.run.act, hp: jr.run.hp === jr.run.maxHp, where: document.getElementById('where').textContent }));
  check('phone: Walk another night: night 2 from Chapter 1, fully healed, a fresh map', n2.night === 2 && n2.act === 1 && n2.hp && n2.where.includes('Night 2 · Ch 1') && (await view()) === 'map', JSON.stringify(n2));

  // Saves: leave mid-fight, come back with Continue, and the same fight starts over from its first turn.
  await tap('.node.can');
  if ((await view()) !== 'fight') { for (let n = 0; n < 40 && (await view()) !== 'map'; n++) await act(T, seenViews); await tap('.node.fight.can, .node.elite.can, .node.can'); }
  await idle();
  const fightA = await page.evaluate(() => jr.C && { foes: jr.C.enemies.map(e => `${e.key}:${e.maxHp}`).join(), hand: jr.C.hand.map(c => c.id).join(), floor: jr.run.floor });
  if (fightA) {
    await tap(`#hand [data-hand="0"]`);
    await page.reload();
    await page.waitForFunction(() => !!window.jr);
    check('phone: after closing the page, the menu offers Continue', await page.isVisible('#contBtn'));
    await tap('#contBtn');
    await idle();
    const fightB = await page.evaluate(() => jr.C && { foes: jr.C.enemies.map(e => `${e.key}:${e.maxHp}`).join(), hand: jr.C.hand.map(c => c.id).join(), floor: jr.run.floor, fresh: jr.C.turn === 1 && jr.C.enemies.every(e => e.hp === e.maxHp || e.st.burn) });
    check('phone: Continue restarts the same fight from its first turn', JSON.stringify(fightA) === JSON.stringify({ foes: fightB?.foes, hand: fightB?.hand, floor: fightB?.floor }) && fightB.fresh, `${JSON.stringify(fightA)} vs ${JSON.stringify(fightB)}`);
  } else check('phone: found a fight to test saving', false);

  // Losing: let the jumbies win.
  for (let n = 0; n < 60 && (await view()) === 'fight'; n++) {
    await idle();
    await page.evaluate(() => { if (jr.C && jr.C.phase === 'player') { jr.C.p.hp = 1; jr.C.p.guard = 0; } });
    if ((await view()) === 'fight') await tap('#endTurn').catch(() => {});
  }
  await page.waitForFunction(() => jr.state === 'over', null, { timeout: 15000 }).catch(() => {});
  const over = await page.evaluate(() => ({ shown: !document.getElementById('over').hidden, title: document.getElementById('overTitle').textContent, who: document.getElementById('overWho').textContent, score: document.getElementById('overScore').textContent, saved: !!localStorage.getItem('jr-run') }));
  check('phone: losing shows The road ends, where you fell, how close it was, and the score', over.shown && over.title === 'THE ROAD ENDS' && /Night 2, chapter 1, floor \d+/.test(over.who) && /HP left/.test(over.who) && /Score \d/.test(over.score), JSON.stringify(over));
  check('phone: a lost run is no longer saved', !over.saved);
  await shot('phone-08-over.png');
  await tap('#over [data-action=again]');
  const picks = await page.evaluate(() => [...document.querySelectorAll('#heroes .heroPick:not(:disabled)')].map(b => b.dataset.hero).join());
  check('phone: Play again lets you choose your hero: all four, since the run beat every chapter', (await visible(page, 'heroes')) && picks === 'moko,robber,jab,stick', picks);
  const mp = await page.evaluate(() => ({ shown: !document.getElementById('masPick').hidden, level: document.querySelector('.masRow b')?.textContent }));
  check('phone: Choose your mas has the Higher Mas picker, on Plain mas', mp.shown && mp.level === 'Plain mas', JSON.stringify(mp));
  await tap('#masPick [data-mas="1"]');
  const mp1 = await page.evaluate(() => ({ level: document.querySelector('.masRow b')?.textContent, says: document.querySelector('#masPick small')?.textContent, more: document.querySelector('#masPick [data-mas="1"]').disabled }));
  check('phone: the arrow picks Higher Mas 1 and says what it adds (no higher one is open yet)', mp1.level === 'Higher Mas 1' && /20% more HP/.test(mp1.says) && mp1.more, JSON.stringify(mp1));
  check('phone: the hero screen still fits the width', await fitsWidth());
  await shot('phone-09-heroes.png');
  await tap('#heroes [data-hero=robber]');
  const rt = await page.evaluate(() => ({ state: jr.state, hero: jr.run?.hero, who: document.querySelector('#talkIn .nm')?.textContent, side: document.querySelector('#talkIn .talkbox')?.className }));
  check("phone: the Robber's first run opens with his own story", rt.state === 'talk' && rt.hero === 'robber' && rt.who === 'Anansi', JSON.stringify(rt));
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  check('phone: then the map, on night 1, with his deck', (await view()) === 'map' && (await page.evaluate(() => jr.run.night === 1 && jr.run.score === 0 && jr.run.deck[0].id === 'capGun' && jr.run.charms[0] === 'hat')));
  check('phone: the run is on Higher Mas 1, shown up top', await page.evaluate(() => jr.run.mas === 1 && document.getElementById('where').textContent.includes('Mas 1')));
  await page.evaluate(() => localStorage.setItem('jr-masPick', '0')); // the other heroes' checks run plain
  await tap('.node.can');
  await idle();
  const rf = await page.evaluate(() => ({ who: document.querySelector('#u-p .who')?.textContent, boast: document.querySelector('#u-p .st.boast')?.textContent, pips: document.getElementById('rhythm')?.hidden }));
  check("phone: the Robber fights as himself, starting with Boast 2 from his hat, and no Rhythm pips", rf.who === 'Midnight Robber' && rf.boast === '2' && rf.pips, JSON.stringify(rf));
  await shot('phone-09-robber.png');

  // His two power cards each put a chip under him (both once crashed the fight screen, freezing the game).
  const errs0 = errors.length;
  await page.evaluate(() => { const C = jr.C; C.draw.push(...C.hand); C.hand = [{ uid: 900, id: 'drumTalk', up: false }, { uid: 901, id: 'kingRoad', up: false }, C.draw.shift()]; C.p.beats = 9; render(); });
  for (let n = 0; n < 2; n++) { await tap('#hand [data-hand="0"]'); await tap('#hand [data-hand="0"]'); await idle(); }
  const pw = await page.evaluate(() => ({ chips: document.querySelectorAll('#u-p .st.pow').length, hand: jr.C.hand.map(c => c.id).join(), powers: Object.keys(jr.C.p.powers).join() }));
  await tap('#hand [data-hand="0"]');
  const powLifted = await page.evaluate(() => !!document.querySelector('#hand .card.sel'));
  check("phone: the Robber's powers show as chips and the fight carries on", pw.chips === 2 && pw.powers === 'drum,king' && powLifted && errors.length === errs0, JSON.stringify({ ...pw, lifted: powLifted, errors: errors.slice(errs0) }));
  await shot('phone-09-robber-powers.png');

  // The Jab Jab: whips crack harder each one in a turn, and Pay the Devil costs HP instead of Beats.
  await tap('#pauseBtn');
  await tap('#pause [data-action=menu]');
  await tap('#newBtn'); await tap('#newBtn'); // the second tap gives up the Robber's saved run
  await tap('#heroes [data-hero=jab]');
  const jt = await page.evaluate(() => ({ state: jr.state, hero: jr.run?.hero }));
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  check("phone: the Jab Jab's first run opens with his story, then the map with his deck and Tarred Whip", jt.state === 'talk' && jt.hero === 'jab' && (await view()) === 'map'
    && (await page.evaluate(() => jr.run.deck[0].id === 'crack' && jr.run.charms[0] === 'tarWhip' && jr.run.hp === 80)), JSON.stringify(jt));
  await tap('.node.can');
  await idle();
  const errs1 = errors.length;
  await page.evaluate(() => {
    const C = jr.C;
    C.draw.push(...C.hand);
    C.hand = ['crack', 'crack', 'crack', 'payDevil'].map((id, k) => ({ uid: 950 + k, id, up: false }));
    C.p.beats = 3;
    for (const e of C.enemies) e.hp = e.maxHp = 300;
    render();
  });
  const jf = await page.evaluate(() => ({ who: document.querySelector('#u-p .who')?.textContent, pips: document.getElementById('rhythm')?.hidden, badge: document.querySelector('#hand .card .cost.hp')?.textContent }));
  check('phone: the Jab Jab fights as himself, no Rhythm pips, and Pay the Devil shows its HP cost', jf.who === 'Jab Jab' && jf.pips && jf.badge === '3', JSON.stringify(jf));
  const playFirst = async () => { await tap('#hand [data-hand="0"]'); await tap((await page.evaluate(() => targets(jr.C).length > 1)) ? `#u-${await page.evaluate(() => targets(jr.C)[0].i)}` : '#hand [data-hand="0"]'); await idle(); };
  await playFirst(); await playFirst();
  const third = await page.evaluate(() => document.querySelector('#hand [data-hand="0"] .tx')?.textContent);
  await shot('phone-09-jab-crack.png');
  await playFirst();
  const hpBefore = await page.evaluate(() => jr.C.p.hp);
  await playFirst();
  const jp = await page.evaluate(() => ({ cracks: jr.C.cracks, beats: jr.C.p.beats, hp: jr.C.p.hp }));
  check('phone: the third whip in a turn hits three times, and Pay the Devil costs 3 HP and no Beats', /3.*3/.test(third ?? '') && jp.cracks === 3 && jp.beats === 0 && jp.hp === hpBefore - 3 && errors.length === errs1,
    JSON.stringify({ third, ...jp, hpBefore, errors: errors.slice(errs1) }));
  await shot('phone-09-jab.png');

  // The Stickfighter (unlocked by a Chapter 3 boss): Ready strikes back at a jumbie that attacks her, for Ready + Chant.
  await tap('#pauseBtn');
  await tap('#pause [data-action=menu]');
  await tap('#newBtn'); await tap('#newBtn'); // the second tap gives up the Jab Jab's saved run
  const picks4 = await page.evaluate(() => [...document.querySelectorAll('#heroes .heroPick:not(:disabled)')].map(b => b.dataset.hero).join());
  await tap('#heroes [data-hero=stick]');
  const st = await page.evaluate(() => ({ state: jr.state, hero: jr.run?.hero }));
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  check("phone: the Stickfighter's first run opens with her story, then the map with her deck and Bois", picks4 === 'moko,robber,jab,stick' && st.state === 'talk' && st.hero === 'stick'
    && (await view()) === 'map' && (await page.evaluate(() => jr.run.deck[0].id === 'boisStrike' && jr.run.charms[0] === 'bois')), JSON.stringify({ picks4, ...st }));
  await tap('.node.can');
  await idle();
  const errs2 = errors.length;
  await page.evaluate(() => {
    const C = jr.C;
    C.draw.push(...C.hand);
    C.hand = ['turnBack', 'boisStrike'].map((id, k) => ({ uid: 970 + k, id, up: false }));
    for (const e of C.enemies) { e.hp = e.maxHp = 300; e.intent = Object.keys(ENEMIES[e.key].moves).find(m => ENEMIES[e.key].moves[m].ops.some(o => o.dmg != null)); }
    render();
  });
  const sf = await page.evaluate(() => ({ who: document.querySelector('#u-p .who')?.textContent, ready: document.querySelector('#u-p .st.ready')?.textContent, ctr: document.querySelectorAll('.intent .ctr').length }));
  await tap('#hand [data-hand="0"]'); await tap('#hand [data-hand="0"]'); await idle();
  const hp0 = await page.evaluate(() => jr.C.enemies.map(e => e.hp).join());
  await tap('#endTurn');
  await idle();
  const sb = await page.evaluate(() => ({ hp: jr.C.enemies.map(e => e.hp).join(), chant: jr.C.p.st.chant, ready: jr.C.p.st.ready }));
  check('phone: the Stickfighter starts Ready 2 (her Bois), the bubbles show she strikes back, and each jumbie that attacks gets hit back',
    sf.who === 'Stickfighter' && sf.ready === '2' && sf.ctr > 0 && sb.hp !== hp0 && sb.chant === 1 && sb.ready === 2 && errors.length === errs2,
    JSON.stringify({ ...sf, hp0, ...sb, errors: errors.slice(errs2) }));
  await shot('phone-09-stick.png');

  // Chapter 4, the true ending: with the three gifts, Chapter 3's boss leads on to the silk cotton tree and the Devil.
  await tap('#pauseBtn');
  await tap('#pause [data-action=menu]');
  await tap('#newBtn'); await tap('#newBtn');
  await tap('#heroes [data-hero=moko]');
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  const errs3 = errors.length;
  await page.evaluate(() => { for (const k of GIFTS) gainCharm(jr.run, k); Object.assign(jr.run, { act: 3, midnight: true, gold: 100 }); render(); });
  const scene4 = await page.evaluate(() => jr.state === 'talk');
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  const mid4 = await page.evaluate(() => document.querySelector('#stage h2')?.textContent);
  await tap('[data-action=nextAct]');
  await idle();
  const map4 = await page.evaluate(() => ({ title: document.querySelector('.maphead h2')?.textContent, nodes: jr.run.map.nodes.map(n => n.type).join(), can: document.querySelectorAll('.node.can').length, where: document.getElementById('where').textContent }));
  check("phone: with the three gifts, Chapter 3's boss leads on to four o'clock and Chapter 4, one road to the silk cotton tree",
    scene4 && mid4 === "Four o'clock" && map4.title === 'The Silk Cotton Tree' && map4.nodes === 'event,elite,rest,boss' && map4.can === 1 && map4.where.includes('Ch 4'), JSON.stringify({ scene4, mid4, ...map4 }));
  await shot('phone-14-map4.png');
  await tap('.node.can');
  const rum = await page.evaluate(() => document.querySelector('#stage h2')?.textContent);
  await tap('[data-opt="0"]');
  await tap('[data-action=resultOk]');
  check("phone: rum and rice at the roots (40 gold) weakens the Devil's roots", rum === 'Rum and Rice' && (await page.evaluate(() => jr.run.weakRoots && jr.run.gold === 60)), rum);
  await page.evaluate(() => { jr.run.pos = 2; jr.run.path.push(1, 2); render(); }); // past the Phantome and the band
  await tap('.node.can');
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  await idle();
  await page.evaluate(() => { jr.C.p.hp = 999; render(); });
  const dv = await page.evaluate(() => ({ units: document.querySelectorAll('.foes .unit:not(.dead)').length, roots: jr.C.enemies.slice(1).map(e => e.hp).join(), half: Math.ceil(Math.round(16 * jr.C.enemies[1].scale) / 2), where: document.getElementById('where').textContent,
    order: [...document.querySelectorAll('.foes .unit')].map(u => u.id).join() }));
  check("phone: the Devil and his three roots (half HP after the rum) standing in front of him, and the J'ouvert clock counting down", dv.units === 4 && dv.roots === `${dv.half},${dv.half},${dv.half}` && dv.where.includes("J'ouvert in 6") && dv.order === 'u-1,u-2,u-3,u-0', JSON.stringify(dv));
  await shot('phone-15-devil.png');
  await tap('#endTurn');
  await idle();
  const might = await page.evaluate(() => jr.C.enemies[0].st.might);
  await page.evaluate(() => { jr.C.turn = 6; });
  await tap('#endTurn');
  await idle();
  const jv = await page.evaluate(() => ({ beats: jr.C.p.beats === heroOf(jr.run).beats + 1, where: document.getElementById('where').textContent }));
  check("phone: the roots call in debts (the Devil gets Might), and on turn 7 J'ouvert comes: 1 more Beat", might === 3 && jv.beats && jv.where.includes("J'ouvert!"), JSON.stringify({ might, ...jv }));
  await shot('phone-16-jouvert.png');
  await page.evaluate(() => { const C = jr.C; Object.assign(C.enemies[0], { hp: 1, guard: 0 }); C.draw.push(...C.hand); C.hand = [{ uid: 990, id: HEROES.moko.deck[0], up: false }]; render(); });
  await tap('#hand [data-hand="0"]'); await tap('#u-0');
  const walled = await page.evaluate(() => ({ toast: document.getElementById('toast').textContent, hand: jr.C.hand.length, hp: jr.C.enemies[0].hp }));
  check("phone: the roots stand in the way: a card aimed at the Devil doesn't go, and says to cut them first", walled.hand === 1 && walled.hp === 1 && walled.toast.includes('cut them down first'), JSON.stringify(walled));
  await page.evaluate(() => { for (const r of jr.C.enemies.slice(1)) Object.assign(r, { hp: 0, dead: true }); render(); });
  await tap('#u-0'); // the card is still lifted
  for (let n = 0; n < 40 && (await view()) !== 'dawn'; n++) {
    await idle();
    const v = await view();
    if (v === 'talk') await tap('#talk'); else if (v === 'reward') await tap('[data-action=skip]'); else await page.waitForTimeout(40);
  }
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  const td = await page.evaluate(() => ({ view: document.getElementById('stage').className, text: document.querySelector('#stage p')?.textContent, gifts: document.querySelectorAll('.gifts li').length,
    told: JSON.parse(localStorage.getItem('jr-told')).filter(k => ['devil', 'devilBeaten', 'trueDawn', 'fourOclock'].includes(k)).length }));
  check('phone: beat the Devil: the true ending (the tree freed, Gang Gang Sara flies home), with its scenes, and no errors',
    /dawn/.test(td.view) && /Gang Gang Sara/.test(td.text) && !td.gifts && td.told === 4 && errors.length === errs3, JSON.stringify({ ...td, errors: errors.slice(errs3) }));
  await shot('phone-17-true-dawn.png');

  // The Folklore Book, from the main menu.
  await tap('#pauseBtn');
  await tap('#pause [data-action=menu]');
  const bk = await page.evaluate(() => document.getElementById('bookBtn').textContent);
  const pages = await page.evaluate(() => [FOLKLORE, CHARMS, TEAS, CARDS].reduce((n, o) => n + Object.keys(o).length, 0));
  check('phone: the menu shows how much of the Folklore Book you found', bk.includes(`of ${pages} pages`) && Number(bk.match(/(\d+) of/)[1]) >= 25, bk);
  await tap('#bookBtn');
  await shot('phone-10-book.png');
  await tap('#book [data-page="douen"]'); // every run meets douens (the boss may be either one)
  const pg = await page.evaluate(() => document.querySelector('#book .page')?.textContent ?? '');
  check('phone: a Folklore Book page tells the story and credits the islands', /Douen/.test(pg) && /Trinidad/.test(pg) && /On the road/.test(pg), pg.slice(0, 80));
  check('phone: a jumbie page also tells its fight: moves, HP and how many you beat', /In a fight/.test(pg) && /Scratch/.test(pg) && /HP/.test(pg) && /You beat \d+/.test(pg), pg.slice(-160));
  await shot('phone-11-page.png');
  for (const [chapter, word] of [['folk', /On the road/], ['charms', /What it does/], ['teas', /In a fight/], ['cards', /Now/]]) {
    await tap('#book [data-page=""]');
    await tap(`#book [data-chapter=${chapter}]`);
    const open = await page.evaluate(() => { const b = document.querySelector('#book .pg:not(.locked)'); const n = document.querySelectorAll('#book .pg:not(.locked)').length; b?.click(); return n; });
    const text = await page.evaluate(() => document.querySelector('#book .page')?.textContent ?? '');
    check(`phone: the ${chapter} chapter opens a page about something you found`, open > 0 && word.test(text) && !/undefined|NaN/.test(text), `${open} found: ${text.slice(0, 90)}`);
    await shot(`phone-11-${chapter}.png`);
  }
  // Every page in the book draws, and none is wider than the phone.
  const badPages = await page.evaluate(() => {
    const was = JSON.stringify([ui.chapter, found]), had = [...book], bad = [];
    for (const [c, ch] of Object.entries(CHAPTERS)) for (const k of ch.keys) {
      if (ch.kind === 'lore') book.add(k); else found[ch.kind].push(k);
      openBook(c, k);
      if (!document.querySelector('#book .page') || /undefined|NaN|null/.test($('bookBody').textContent) || $('book').scrollWidth > $('book').clientWidth + 1) bad.push(`${c}:${k}`);
    }
    const [c, f] = JSON.parse(was); Object.assign(found, f); saveFound(); book.clear(); had.forEach(k => book.add(k)); openBook(c);
    return bad;
  });
  check('phone: every page of the whole book draws and fits', !badPages.length, badPages.join(', '));
  await tap('#book [data-action=back]');
  check('phone: Back from the book returns to the menu', await visible(page, 'main'));

  // Play a seed: typed in by hand (lower case, a space), it gives that seed's run and shows it in the pause menu.
  await tap('#main [data-action=seed]');
  await page.fill('#seedInput', 'k3j9 x2qa');
  await shot('phone-12-seed.png');
  await tap('#seedGo');
  if (await page.evaluate(() => /Tap again/.test(document.getElementById('seedGo').textContent))) await tap('#seedGo'); // a saved run is given up
  if (await visible(page, 'heroes')) await tap('#heroes [data-hero=moko]');
  for (let n = 0; n < 20 && (await page.evaluate(() => jr.state === 'talk')); n++) await tap('#talk');
  const sd = await page.evaluate(() => ({ seed: jr.run.seed, custom: jr.run.custom, same: JSON.stringify(jr.run.map) === JSON.stringify(newRun('K3J9X2QA').map) && jr.run.boss === newRun('K3J9X2QA').boss }));
  check("phone: Play a seed starts that seed's run (same map and boss), kept off the leaderboard", sd.seed === 'K3J9X2QA' && sd.custom && sd.same && (await view()) === 'map', JSON.stringify(sd));
  await tap('#pauseBtn');
  check('phone: the pause menu shows the seed', (await page.evaluate(() => document.getElementById('pauseSeed').textContent)) === 'K3J9X2QA');
  await shot('phone-13-pause-seed.png');
  await tap('#pause [data-action=resume]');
  check('phone: no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  await T.ctx.close();
}

// Desktop: the Daily road, played with the keyboard.
async function desktop(browser) {
  const T = await open(browser, { viewport: { width: 1280, height: 800 } }), { page, tap, shot, view, idle, errors } = T;
  await shot('desktop-01-menu.png');
  await tap('#main [data-action=daily]');
  const d = await page.evaluate(() => ({ seed: jr.run.seed, daily: jr.run.daily, where: document.getElementById('where').textContent }));
  check('desktop: the Daily road uses the date as its seed', /^DAY\d{6}$/.test(d.seed) && d.daily && d.where.includes('Daily'), JSON.stringify(d));
  await shot('desktop-02-map.png');
  await tap('.node.can');
  await idle();
  const k0 = await page.evaluate(() => ({ beats: jr.C.p.beats, i: jr.C.hand.findIndex((c, k) => canPlay(jr.C, k)) }));
  await page.keyboard.press(String(k0.i + 1));
  check('desktop: a number key lifts that card', await page.evaluate(i => document.querySelector('#hand .card.sel')?.dataset.hand === String(i), k0.i));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await idle();
  check('desktop: Enter plays it', await page.evaluate(b => jr.C.p.beats < b, k0.beats));
  await shot('desktop-03-fight.png');
  await page.keyboard.press('e');
  await idle();
  check('desktop: E ends the turn', await page.evaluate(() => jr.C.turn === 2));
  const lay = await page.evaluate(() => {
    const inside = r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
    return { cards: [...document.querySelectorAll('#hand .card')].every(c => inside(c.getBoundingClientRect())), end: inside(document.getElementById('endTurn').getBoundingClientRect()), cardW: Math.round(document.querySelector('#hand .card').getBoundingClientRect().width) };
  });
  check('desktop: big cards, all on screen', lay.cards && lay.end && lay.cardW >= 100, JSON.stringify(lay));
  await page.keyboard.press('Escape');
  check('desktop: Esc pauses', await visible(page, 'pause'));
  await page.keyboard.press('Escape');
  check('desktop: Esc again resumes', (await view()) === 'fight');
  const seenViews = new Set();
  for (let n = 0; n < 200; n++) { await idle(); if ((await view()) !== 'fight') break; await act(T, seenViews, { god: true }); }
  check('desktop: winning the fight offers a card', (await view()) === 'reward');
  await shot('desktop-04-reward.png');
  // A card on offer: tapping it shows what it does and what it upgrades into; only "Add to deck" takes it.
  const deckSize = () => page.evaluate(() => jr.run.deck.length), had = await deckSize();
  await tap('[data-take]');
  const look = await page.evaluate(() => ({ cards: document.querySelectorAll('.v-reward .look .card').length, up: !!document.querySelector('.look .card.up'), text: document.querySelector('.look')?.textContent ?? '' }));
  check('desktop: tapping an offered card shows it beside its upgrade and adds nothing', look.cards === 2 && look.up && /Add to deck/.test(look.text) && (await deckSize()) === had, JSON.stringify(look));
  await shot('desktop-04b-card.png');
  await page.keyboard.press('Escape');
  check('desktop: Esc goes back to the offered cards', (await view()) === 'reward' && !(await page.$('.look')) && (await deckSize()) === had);
  await tap('[data-take]'); await tap('[data-action=lookBack]');
  check('desktop: Back goes back to the offered cards', !(await page.$('.look')) && (await page.locator('[data-take]').count()) === 3);
  await tap('[data-take]'); await tap('[data-action=lookTake]');
  check('desktop: Add to deck adds the card', (await deckSize()) === had + 1 && (await view()) !== 'reward');
  await page.evaluate(() => { jr.run.room = 'shop'; jr.run.shop = { cards: [{ id: jr.run.deck.at(-1).id, price: 50, sold: false }], charms: [], removed: false }; jr.run.gold = 10; render(); });
  await tap('[data-buy="0"]');
  check('desktop: a shop card you cannot afford still shows its details, with Buy off', await page.evaluate(() => document.querySelector('[data-action=lookTake]')?.disabled === true && !!document.querySelector('.look .card.up')));
  await tap('[data-action=lookBack]');
  await page.evaluate(() => { jr.run.gold = 60; render(); });
  const inShop = await deckSize();
  await tap('[data-buy="0"]');
  const paid = await page.evaluate(() => jr.run.gold);
  await tap('[data-action=lookTake]');
  check('desktop: a shop card is bought only from its details', paid === 60 && (await deckSize()) === inShop + 1 && (await page.evaluate(() => jr.run.gold)) === 10);
  await tap('[data-action=leave]');
  // A Spoilt Mas: beat the Fancy Sailor and he is free, and gives you his Powder Tin.
  await idle();
  await page.evaluate(() => { jr.run.fight = { kind: 'elite', enemies: ['fancySailor'], n: 0 }; beginFight(); });
  for (let n = 0; n < 300; n++) { await idle(); if (!['fight', 'talk'].includes(await view())) break; await act(T, seenViews, { god: true }); } // his scene, then the fight
  const fr = await page.evaluate(() => ({ text: document.querySelector('.v-reward')?.textContent ?? '', has: jr.run.charms.includes('powderTin') }));
  check('desktop: beat the Fancy Sailor and he is free, with his Powder Tin', fr.has && /Fancy Sailor is free/.test(fr.text) && /Powder Tin/.test(fr.text), fr.text.replace(/\s+/g, ' ').slice(0, 140));
  await shot('desktop-05-freed.png');
  check('desktop: no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  await T.ctx.close();
}

// A phone held sideways: the fight still fits.
async function landscape(browser) {
  const T = await open(browser, { ...PHONE, viewport: { width: 812, height: 375 } }), { page, tap, shot, idle, errors } = T;
  check('landscape: the main menu fits (it scrolls if it has to)', await page.evaluate(() => document.getElementById('main').getBoundingClientRect().height <= innerHeight));
  await tap('#main [data-action=new]');
  await shot('landscape-01-map.png');
  await tap('.node.can');
  await idle();
  const lay = await page.evaluate(() => {
    const inside = r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
    return { cards: [...document.querySelectorAll('#hand .card')].every(c => inside(c.getBoundingClientRect())), end: inside(document.getElementById('endTurn').getBoundingClientRect()),
      arts: [...document.querySelectorAll('.unit:not(.dead) .art')].every(a => inside(a.getBoundingClientRect())), field: Math.round(document.getElementById('field').getBoundingClientRect().height) };
  });
  check('landscape: hand, End turn and every creature on screen', lay.cards && lay.end && lay.arts && lay.field >= 110, JSON.stringify(lay));
  await shot('landscape-02-fight.png');
  check('landscape: no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  await T.ctx.close();
}

// Sign-in and the leaderboard. A guest reads the real shared board; signed-in screens use a stand-in account.
async function accountChecks(browser) {
  const T = await open(browser, PHONE), { page, tap, shot, errors } = T;
  const shown = sel => page.evaluate(q => [...document.querySelectorAll(q)].filter(e => !e.hidden && e.offsetParent).length, sel);
  await tap('#main [data-action=settings]');
  check('account: a guest sees Sign in with Google in Settings (the gear on the main menu)', (await shown('#settings button.signin')) === 1 && (await shown('#settings .acct')) === 0);
  await shot('account-00-settings.png');
  await tap('#settings [data-action=back]');
  await tap('#main [data-action=board]');
  await page.waitForFunction(() => document.getElementById('boardYou').textContent !== 'Loading...', null, { timeout: 15000 });
  const guest = await page.evaluate(() => ({ you: document.getElementById('boardYou').textContent, join: !document.querySelector('#board .signin').hidden }));
  check('account: the leaderboard loads from the shared backend for a guest, with a sign-in button', !guest.you.startsWith("Couldn't") && guest.join, JSON.stringify(guest));
  await tap('#board [data-board=daily]');
  await page.waitForFunction(() => document.getElementById('boardYou').textContent !== 'Loading...', null, { timeout: 15000 });
  check("account: the Today's road tab loads", await page.evaluate(() => !document.getElementById('boardYou').textContent.startsWith("Couldn't") && document.querySelector('[data-board=daily]').classList.contains('on')));
  await tap('#board [data-action=back]');
  check('account: Back from the leaderboard returns to the main menu', await visible(page, 'main'));

  await page.evaluate(() => {
    window.__posted = [];
    Object.assign(account, {
      user: { id: 'me' }, name: 'Moko Fan',
      post: async (score, mode) => { __posted.push(`${mode}:${score}`); return true; },
      standing: async () => ({ rank: 3, of: 12, score: 420 }),
      top: async () => [{ name: '<img src=x onerror=alert(1)>', score: 900, me: false }, { name: 'Moko Fan', score: 420, me: true }],
      sync: async data => data,
    });
    updateAccount();
  });
  check('account: signed in, Settings says who you are and hides Sign in', await page.evaluate(() => document.querySelector('#settings .acctName').textContent === 'Moko Fan' && [...document.querySelectorAll('#settings .signin')].every(e => e.hidden)));
  await tap('#main [data-action=board]');
  await page.waitForFunction(() => document.querySelectorAll('#boardList li').length === 2, null, { timeout: 5000 });
  const board = await page.evaluate(() => ({ me: document.querySelector('#boardList li.me .n')?.textContent, injected: !!document.querySelector('#boardList img') }));
  check('account: the board highlights you, and names show as plain text', board.me === 'Moko Fan' && !board.injected, JSON.stringify(board));
  await shot('account-01-board.png');
  await tap('#board [data-action=back]');
  await page.evaluate(() => { store.set('jr-posted', 0); newGame(true); jr.run.score = 420; ui.lossText = 'Night 1, floor 4 of 13.'; gameOver(false); });
  await page.waitForFunction(() => document.getElementById('overRank').textContent.includes('#3'), null, { timeout: 5000 }).catch(() => {});
  const over = await page.evaluate(() => ({ rank: document.getElementById('overRank').textContent, posted: __posted }));
  check('account: a daily run posts to the best-run board and the daily board, and shows your rank', over.rank === "Today's road: #3 of 12 players" && over.posted.includes(':420') && over.posted.some(p => /^daily-\d{4}-\d\d-\d\d:420$/.test(p)), JSON.stringify(over));
  await shot('account-02-over.png');
  check('account: no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  await T.ctx.close();
}

(async () => {
  const server = await serve(path.resolve(__dirname, '..'));
  url = `${server.url}/index.html`;
  const browser = await chromium.launch();
  try {
    await phone(browser);
    await desktop(browser);
    await landscape(browser);
    await accountChecks(browser);
  } catch (e) {
    check('playtest ran to the end', false, e.message.split('\n')[0]);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
  process.exit(failures.length ? 1 : 0);
})();
