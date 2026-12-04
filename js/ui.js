// Jumbie Road UI: screens, input, sound, effects, saves and accounts. The rules live in rules.js; this file draws the
// run (plain HTML from game data) and animates what the rules log. Plain script, loaded last.

// Settings, best score and the run are saved in this browser. Private windows can block storage, so every access is guarded.
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  del(key) { try { localStorage.removeItem(key); } catch {} },
};
const settings = { sound: true, vibrate: true, fast: false, ...store.get('jr-settings', {}) };
const saveSettings = () => store.set('jr-settings', settings);
let best = store.get('jr-best', 0);
const seenHints = new Set(store.get('jr-hints', []));

// ---------- Sound: tiny synth notes, no audio files. Phones only allow sound after a tap, so it starts on the first one. ----------
let audio;
function unlockAudio() { try { audio ??= new AudioContext(); audio.resume(); } catch {} }
addEventListener('pointerup', unlockAudio);
addEventListener('keydown', unlockAudio);
function beep(freq, ms = 60, vol = 0.05, type = 'triangle', slide = 0) {
  if (!audio || !settings.sound) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + ms / 1000);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(t + ms / 1000);
  } catch {}
}
function boom(ms = 300, vol = 0.1) {
  if (!audio || !settings.sound) return;
  try {
    const len = Math.floor(audio.sampleRate * ms / 1000), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = audio.createBufferSource(), g = audio.createGain(), lp = audio.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(lp).connect(g).connect(audio.destination);
    src.start();
  } catch {}
}
const jingle = (notes, gap = 90) => notes.forEach((f, i) => setTimeout(() => beep(f, 140, 0.05, 'sine'), i * gap));
const buzz = ms => { if (settings.vibrate) try { navigator.vibrate?.(ms); } catch {} };
// Each card you play in a turn rings the next steelpan note up the scale, so a long turn sounds like a run on the pan.
const PAN = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const sfx = {
  pan: n => { const f = PAN[Math.min(n, PAN.length - 1)]; beep(f, 340, 0.05, 'sine'); beep(f * 2.01, 150, 0.018, 'sine'); },
  hit: big => { boom(big ? 220 : 110, big ? 0.16 : 0.1); beep(big ? 110 : 170, 90, 0.05, 'square', 0.5); },
  hurt: () => { boom(240, 0.18); beep(95, 170, 0.07, 'sawtooth', 0.55); },
  block: () => beep(900, 70, 0.03, 'square', 0.7),
  status: () => beep(330, 130, 0.03, 'triangle', 0.7),
  die: () => { beep(320, 420, 0.05, 'sawtooth', 0.25); boom(320, 0.08); },
  rhythm: () => jingle([784, 988, 1175], 45),
  win: () => jingle([523, 659, 784, 1047], 110),
  lose: () => jingle([392, 330, 262, 196], 190),
  coin: () => jingle([988, 1319], 60),
  click: () => beep(660, 40, 0.025),
};

// ---------- State ----------
const $ = id => document.getElementById(id);
// 'menu' | 'run' (on the road: map, fight or a room) | 'paused' | 'sheet' (looking at a deck) | 'over'. Only 'run' takes game input.
const app = { state: 'menu' };
let run = null;     // the saved run (rules.js), plain JSON
let C = null;       // the fight in progress, rebuilt from the run when you come back
let seen = 0;       // how much of C.log has been animated
let busy = false;   // an animation or the jumbies' turn is playing: ignore game input
let sel = null;     // the lifted card in your hand
let aim = 0;        // the jumbie that Enter plays on (keyboard)
const ui = { info: null, hint: null, result: null, pick: null, pickSel: null, kb: false, board: '', lastDaily: false, lossText: '' };
const T = ms => ms * (settings.fast ? 0.5 : 1) * (window.jrSpeed ?? 1); // jrSpeed: the playtest runs animations fast
const wait = ms => new Promise(res => setTimeout(res, T(ms)));
// Waits, then holds while the game is paused or a deck is open. False if this fight has ended or been left meanwhile.
async function beat(ms, myC) {
  await wait(ms);
  while (C === myC && app.state !== 'run') await new Promise(res => setTimeout(res, 100));
  return C === myC;
}

const saveRun = () => { if (run) store.set('jr-run', run); };
const savedRun = () => { const r = store.get('jr-run', null); return r?.v === 1 ? r : null; };
const today = () => new Date().toISOString().slice(0, 10); // the daily road changes at midnight UTC, the same moment for everyone
const dailySeed = () => 'DAY' + today().slice(2).replaceAll('-', '');
const boardOf = r => (r.daily ? `daily-20${r.seed.slice(3, 5)}-${r.seed.slice(5, 7)}-${r.seed.slice(7, 9)}` : '');

// ---------- Screens ----------
const nav = []; // menu screens to go Back to
function showScreen(id, push = false) {
  const cur = [...document.querySelectorAll('.screen')].find(s => !s.hidden)?.id;
  if (push && cur && !$('ui').hidden) nav.push(cur);
  if (!push) nav.length = 0;
  $('ui').hidden = !id;
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id) $(id).querySelector('.primary, button')?.focus({ preventScroll: true });
  $('game').hidden = !run || app.state === 'menu';
}
function back() { const to = nav.pop() ?? (app.state === 'paused' ? 'pause' : app.state === 'over' ? 'over' : 'main'); showScreen(to, false); nav.length = 0; }
function updateMain() {
  const saved = savedRun();
  $('contBtn').hidden = !saved;
  $('newBtn').className = saved ? '' : 'primary';
  $('newBtn').textContent = 'New run';
  $('mainBest').textContent = best ? `Best score: ${best.toLocaleString()}` : '';
  $('dailyBtn').textContent = saved?.daily && saved.seed === dailySeed() ? "Daily road (continue above)" : "Daily road: today's map for everyone";
}
function toMenu() {
  C = null; // a fight you leave starts again from its first turn
  run = null;
  busy = false;
  app.state = 'menu';
  updateMain();
  showScreen('main');
}
function pauseGame() {
  if (app.state !== 'run') return;
  app.state = 'paused';
  showScreen('pause');
}
function resume() {
  app.state = 'run';
  showScreen(null);
  document.activeElement?.blur();
}
let toastTimer;
function toast(html) {
  $('toast').innerHTML = html; // game data only
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2600);
}
function hint(key, text) {
  if (seenHints.has(key)) return;
  seenHints.add(key);
  store.set('jr-hints', [...seenHints]);
  ui.hint = text;
}

// ---------- Starting and ending runs ----------
let confirmNew = 0;
function newGame(daily) {
  const saved = savedRun();
  if (saved && Date.now() - confirmNew > 3000 && !(daily && saved.daily && saved.seed === dailySeed())) {
    confirmNew = Date.now(); // starting over throws the saved run away: ask with a second tap
    const b = daily ? $('dailyBtn') : $('newBtn');
    b.textContent = 'Tap again to give up your saved run';
    setTimeout(updateMain, 3000);
    return;
  }
  if (daily && saved?.daily && saved.seed === dailySeed()) return continueGame();
  confirmNew = 0;
  run = newRun(daily ? dailySeed() : Math.random().toString(36).slice(2, 10).toUpperCase(), { daily });
  run.path = [];
  ui.lastDaily = daily;
  enterRun();
}
function continueGame() {
  run = savedRun();
  if (!run) return updateMain();
  ui.lastDaily = run.daily;
  enterRun();
}
function enterRun() {
  C = null;
  Object.assign(ui, { info: null, hint: null, result: null, pick: null, pickSel: null });
  sel = null;
  busy = false;
  app.state = 'run';
  showScreen(null);
  render();
}
function gameOver(won) {
  store.del('jr-run');
  const score = run.score, mode = boardOf(run), isBest = score > best;
  if (isBest) { best = score; store.set('jr-best', best); }
  app.state = 'over';
  $('overTitle').textContent = won ? 'HOME SAFE' : 'THE ROAD ENDS';
  $('overWho').textContent = won ? `You walked ${run.night} night${run.night > 1 ? 's' : ''} and made it home at dawn.` : ui.lossText;
  $('overScore').textContent = `Score ${score.toLocaleString()}`;
  $('overBest').textContent = isBest ? 'New best!' : `Best: ${best.toLocaleString()}`;
  $('overRank').textContent = '';
  showScreen('over');
  if (account.user) postRun(score, mode, run.seed);
}

// ---------- Drawing ----------
const ROOM = { fight: 'Jumbies', elite: 'Strong jumbie', event: 'Folk tale', rest: "Tantie's Porch", shop: 'The Parlour', chest: 'Treasure', boss: 'The Soucouyant' };
const TYPE = { attack: 'Attack', skill: 'Skill', power: 'Power', curse: 'Curse' };
const STS = [['salted', 'salt'], ['shaken', 'debuff'], ['burn', 'fire'], ['might', 'buff']];
const ST_INFO = { salted: KEYWORDS.Salted, shaken: KEYWORDS.Shaken, burn: KEYWORDS.Burn, might: KEYWORDS.Might };

function cardHtml(c, o = {}) {
  const d = cardDef(c), rarity = CARDS[c.id].rarity;
  return `<button class="card ${d.type} ${rarity} ${c.up ? 'up' : ''} ${o.off ? 'off' : ''} ${o.sel ? 'sel' : ''} ${o.cls ?? ''}" ${o.attr ?? ''} aria-label="${d.name}">`
    + `${d.cost != null ? `<span class="cost">${d.cost}</span>` : ''}<span class="gem"></span><span class="nm">${d.name}</span>`
    + `<span class="ic">${ICON[d.icon] ?? ''}</span><span class="tx">${cardText(c, o.C)}</span></button>`;
}
const kwHtml = text => Object.keys(KEYWORDS).filter(k => new RegExp(`\\b${k}\\b`).test(text)).map(k => `<span class="kw"><b>${k}:</b> ${KEYWORDS[k]}</span>`).join('');

function render() {
  if (!run) return;
  if (!C && run.fight) return beginFight();
  const v = view();
  renderHud();
  $('stage').className = 'v-' + v;
  $('stage').innerHTML = VIEWS[v](); // built from game data only (never player input)
  if (v === 'fight') { fitField(); fitHand(); }
  if (v === 'map') drawMap();
  else $('stage').querySelector('.scroll')?.scrollTo(0, 0);
  if (v !== 'fight') saveRun(); // the run saves at every step outside a fight
}
function view() {
  if (C) return 'fight';
  if (run.reward || run.pickRare && !ui.result) return 'reward';
  if (ui.result) return 'result';
  if (ui.pick || run.pendingRemove) return 'pick';
  if (run.event) return 'event';
  if (run.room === 'shop') return 'shop';
  if (run.room === 'rest') return 'rest';
  if (run.chest) return 'chest';
  if (run.dawn) return 'dawn';
  return 'map';
}
function renderHud() {
  const hp = C ? C.p.hp : run.hp, max = C ? C.p.maxHp : run.maxHp;
  $('hpStat').innerHTML = `${ICON.heart}<span>${hp}/${max}</span>`;
  $('goldStat').innerHTML = `${ICON.gold}<span>${run.gold}</span>`;
  $('where').innerHTML = `<b>Night ${run.night}${run.daily ? ' · Daily' : ''}</b><br>${run.floor ? `Floor ${run.floor}/${ACT.floors + 1}` : 'Dusk'} · ${run.score.toLocaleString()} pts`;
  $('deckBtn').innerHTML = `${ICON.deck}<span>${run.deck.length}</span>`;
  $('pauseBtn').innerHTML = ICON.pause;
  $('charms').innerHTML = run.charms.map(k => `<button class="charm" data-charm="${k}" aria-label="${CHARMS[k].name}">${ICON[CHARMS[k].icon]}</button>`).join('');
}

const VIEWS = {
  map: () => `<div class="view"><div class="maphead"><h2>${ACT.name}</h2>
      <p>${run.pos == null ? 'Night falls. Pick where to start, at the bottom.' : 'Pick your next step.'}</p>
      <div class="legend">${['fight', 'elite', 'event', 'rest', 'shop', 'chest'].map(k => `<span class="${k}">${ICON[k]}${ROOM[k]}</span>`).join('')}</div></div>
    <div id="mapScroll"><div id="mapInner"></div></div></div>`,

  fight: () => {
    const c = sel != null ? C.hand[sel] : null, aiming = c && needsTarget(c) && canPlay(C, sel);
    const many = alive(C).length > 1;
    return `<div id="field">${unitHtml(C.p)}<div class="foes">${C.enemies.map(e => unitHtml(e, aiming, ui.kb && aiming && many && e.i === aim)).join('')}</div></div>
      <div id="info">${infoHtml()}</div>
      <div id="bottom"><div id="ctl">
        <div id="beats" class="${C.p.beats ? '' : 'empty'}" aria-label="${C.p.beats} Beats left">${C.p.beats}</div>
        <div id="rhythm" class="${C.played >= 2 ? 'live' : ''}" aria-label="Cards played this turn: ${C.played}">${[1, 2, 3].map(k => `<i class="${C.played >= k ? 'on' : ''}"></i>`).join('')}</div>
        <button class="pile" id="drawPile" data-pile="draw">Draw ${C.draw.length}</button>
        <button class="pile" data-pile="discard">Used ${C.discard.length}</button>
        <button id="endTurn" class="primary" data-action="end" ${C.phase !== 'player' ? 'disabled' : ''}>End turn</button>
      </div>
      <div id="hand">${C.hand.map((h, i) => cardHtml(h, { attr: `data-hand="${i}"`, off: !canPlay(C, i), sel: i === sel, C })).join('')}</div></div>`;
  },

  reward: () => {
    const rw = run.reward, ids = rw ? rw.cards : run.pickRare;
    const charm = rw?.charm && CHARMS[rw.charm];
    return `<div class="view scroll">
      <h2>${!rw ? 'Old knowledge' : rw.kind === 'boss' ? 'The Soucouyant falls!' : 'Victory!'}</h2>
      ${rw ? `<p class="gain">${ICON.gold} +${rw.gold} gold</p>` : '<p>The roots whisper. Learn one of these:</p>'}
      ${charm ? `<p class="gain">${ICON[charm.icon]} ${charm.name}: ${charm.text}</p>` : ''}
      ${rw ? '<p>Add a card to your deck:</p>' : ''}
      <div class="cards">${ids.map(id => cardHtml({ id, up: false }, { attr: `data-take="${id}"`, cls: 'big' })).join('')}</div>
      <button data-action="skip">Skip</button></div>`;
  },

  result: () => `<div class="view scroll"><h2>${ui.result.title}</h2>${ui.result.lines.map(l => `<p class="gain">${l}</p>`).join('')}
    <button class="primary" data-action="resultOk">Continue</button></div>`,

  pick: () => {
    const mode = ui.pick ?? 'eventRemove', s = ui.pickSel;
    const P = {
      upgrade: ['Practise', 'Pick a card to upgrade.', 'Upgrade it', 'Back'],
      shopRemove: ['Remove a card', `Pick a card to remove for ${run.removeCost} gold.`, 'Remove it', 'Back'],
      eventRemove: ['Anansi takes a card', 'Pick a card to trade away.', 'Trade it', 'Keep them all'],
    }[mode];
    const list = run.deck.map((c, i) => [c, i]).filter(([c]) => mode !== 'upgrade' || canUpgrade(c));
    const preview = s == null ? '' : `<div class="preview">${cardHtml(run.deck[s], { cls: 'big' })}${mode === 'upgrade' ? `<span class="arrow">&rarr;</span>${cardHtml({ ...run.deck[s], up: true }, { cls: 'big' })}` : ''}</div>
      <button class="primary" data-action="pickOk">${P[2]}</button>`;
    return `<div class="view scroll"><h2>${P[0]}</h2><p>${P[1]}</p>${preview}
      <div class="cards">${list.map(([c, i]) => cardHtml(c, { attr: `data-pick="${i}"`, sel: i === s })).join('')}</div>
      <button data-action="pickCancel">${P[3]}</button></div>`;
  },

  event: () => {
    const ev = EVENTS[run.event];
    return `<div class="view scroll"><div class="pic">${ART[ev.art]}</div><h2>${ev.title}</h2><p>${ev.text}</p>
      <div class="stack">${ev.options.map((o, i) => `<button class="opt" data-opt="${i}" ${o.need?.gold && run.gold < o.need.gold ? 'disabled' : ''}><b>${o.label}</b><span>${o.note}</span></button>`).join('')}</div></div>`;
  },

  shop: () => {
    const s = run.shop;
    return `<div class="view scroll"><h2>The Parlour</h2><p>Miss Ivy sells a little of everything from her front room. Tap something to buy it.</p>
      <div class="cards">${s.cards.map((w, i) => `<div class="ware ${w.sold ? 'sold' : ''}">${cardHtml({ id: w.id, up: false }, { attr: `data-buy="${i}" ${w.sold ? 'disabled' : ''}`, cls: 'big' })}
        <span class="price ${run.gold < w.price ? 'poor' : ''}">${w.sold ? 'Sold' : `${ICON.gold}${w.price}`}</span></div>`).join('')}</div>
      <div class="stack">${s.charms.map((w, i) => { const ch = CHARMS[w.key]; return `<button class="charmware ${w.sold ? 'sold' : ''}" data-buycharm="${i}" ${w.sold ? 'disabled' : ''}>${ICON[ch.icon]}<div><b>${ch.name}</b><span>${ch.text}</span></div><span class="price ${run.gold < w.price ? 'poor' : ''}">${w.sold ? 'Sold' : ICON.gold + w.price}</span></button>`; }).join('')}
        <button data-action="shopRemove" ${s.removed ? 'disabled' : ''}>${s.removed ? 'Card removed' : `Remove a card · ${run.removeCost} gold`}</button>
        <button class="primary" data-action="leave">Leave</button></div></div>`;
  },

  rest: () => `<div class="view scroll"><div class="pic" style="color:#7af2a0;width:90px;height:90px">${ICON.rest}</div><h2>Tantie's Porch</h2>
    <p>The porch light is on and there's bush tea on the stove. Tantie says you can stay till you're ready.</p>
    <div class="stack"><button class="opt" data-action="rest"><b>Rest</b><span>Heal ${Math.min(restHeal(run), run.maxHp - run.hp)} HP</span></button>
      <button class="opt" data-action="practise" ${run.deck.some(canUpgrade) ? '' : 'disabled'}><b>Practise</b><span>Upgrade a card</span></button></div></div>`,

  chest: () => {
    const ch = CHARMS[run.chest];
    return `<div class="view scroll"><div class="pic" style="color:var(--gold);width:90px;height:90px">${ICON.chest}</div><h2>Treasure</h2>
      <p>Someone buried a box by the roadside.</p>
      ${ch ? `<p class="gain">${ICON[ch.icon]} ${ch.name}</p><p>${ch.text}</p>` : `<p class="gain">${ICON.gold} +50 gold</p>`}
      <button class="primary" data-action="chestOk">Continue</button></div>`;
  },

  dawn: () => `<div class="view scroll"><div class="pic">${ART.hero}</div><h2>J'ouvert morning!</h2>
    <p>The sun comes up over the village and the jumbies flee. You made it through night ${run.night}.</p>
    <p class="gain">Score ${run.score.toLocaleString()}</p>
    <div class="stack"><button class="opt primary" data-action="nextNight"><b>Walk another night</b><span style="color:#5a3a10">Full heal. Jumbies are 20% stronger, and every point is worth more.</span></button>
      <button class="opt" data-action="home"><b>Go home</b><span>End the run here and post your score</span></button></div></div>`,
};

function unitHtml(u, aiming = false, aimed = false) {
  const p = u.isPlayer, d = !p && ENEMIES[u.key];
  const cls = ['unit', p ? 'hero' : '', d?.elite ? 'elite' : '', d?.boss ? 'boss' : '', u.dead ? 'dead' : '', aiming && !u.dead && !p ? 'target' : '', aimed ? 'aim' : ''].join(' ');
  const sts = STS.filter(([k]) => u.st[k] > 0).map(([k, icon]) => `<span class="st ${k}">${ICON[icon]}${u.st[k]}</span>`).join('')
    + (p ? Object.entries(u.powers).map(([k, n]) => `<span class="st pow">${ICON[CARDS[k === 'band' ? 'steelBand' : k].icon]}${n}</span>`).join('') : '');
  return `<button class="${cls}" id="u-${p ? 'p' : u.i}" data-unit="${p ? 'p' : u.i}" aria-label="${p ? HERO.name : u.name}">
    ${p ? '<div class="intent ghost"></div>' : intentHtml(u)}
    <div class="art">${ART[p ? 'hero' : u.art]}</div>
    <div class="hprow">${u.guard ? `<span class="grd">${ICON.guard}${u.guard}</span>` : ''}<div class="bar ${u.guard ? 'guarded' : ''}"><i style="width:${(100 * u.hp) / u.maxHp}%"></i><b>${u.hp}/${u.maxHp}</b></div></div>
    <div class="sts">${sts}</div></button>`;
}
function intentHtml(e) {
  const i = intentOf(C, e);
  if (!i) return '<div class="intent ghost"></div>';
  return `<div class="intent">${i.dmg != null ? `<span class="atk">${ICON.attack}${i.dmg}${i.hits > 1 ? `×${i.hits}` : ''}</span>` : ''}${i.guard ? `<span class="def">${ICON.guard}</span>` : ''}`
    + `${i.buff ? `<span class="buf">${ICON.buff}</span>` : ''}${i.heal ? `<span class="buf">${ICON.heal}</span>` : ''}${i.debuff ? `<span class="dbf">${ICON.debuff}</span>` : ''}</div>`;
}
// What a jumbie is about to do, in words (tap it to read this).
function intentWords(e) {
  const mv = phaseDef(e).moves[e.intent], i = intentOf(C, e), out = [];
  for (const o of mv.ops) {
    if (o.dmg != null) out.push(`hit you for ${i.dmg}${i.hits > 1 ? `, ${i.hits} times` : ''}`);
    if (o.guard) out.push(`gain ${o.guard} Guard`);
    if (o.might) out.push(`gain ${o.might} Might`);
    if (o.heal) out.push(`heal ${Math.round(o.heal * e.scale)} HP`);
    for (const k of ['salted', 'shaken', 'burn']) if (o[k]) out.push(`make you ${STATUS_NAME[k]} ${o[k]}`);
    if (o.addCard) out.push(`slip ${o.addCard[1]} ${CARDS[o.addCard[0]].name} cards into your deck`);
  }
  return `<b>${e.name}</b> will <b>${mv.name}</b>: ${out.join(', ')}.`;
}
const statusLines = u => STS.filter(([k]) => u.st[k] > 0).map(([k]) => `<span class="kw"><b>${STATUS_NAME[k] ?? 'Might'} ${u.st[k]}:</b> ${ST_INFO[k]}</span>`).join('');
function infoHtml() {
  if (C.over) return '';
  if (C.phase !== 'player') return '<b>The jumbies move...</b>';
  if (sel != null) {
    const c = C.hand[sel], d = cardDef(c), text = cardText(c, C);
    const why = d.unplayable ? "This card can't be played." : d.cost > C.p.beats ? 'Not enough Beats.'
      : needsTarget(c) && alive(C).length > 1 ? 'Tap a jumbie to play it on them.' : 'Tap it again to play it.';
    return `<b>${d.name}</b> · ${TYPE[d.type]} · ${text} <span class="why">${why}</span>${kwHtml(text)}`;
  }
  if (ui.info) return ui.info;
  if (ui.hint) return `<span class="hint">${ui.hint}</span>`;
  return `Turn ${C.turn}. Tap a card.`;
}
// Creatures grow to fill the field: as big as the width per jumbie and the field's height allow.
function fitField() {
  const f = $('field'), foes = f.querySelector('.foes'), scale = e => (ENEMIES[e.key].boss ? 1.5 : ENEMIES[e.key].elite ? 1.2 : 1);
  const s = Math.max(1.2, ...C.enemies.map(scale)), byW = foes.clientWidth / C.enemies.length / Math.max(...C.enemies.map(scale)) - 6;
  const byH = (f.clientHeight - 90) / (1.2 * s);
  f.style.setProperty('--art', `${Math.max(40, Math.min(byW, byH, 150))}px`);
}
// Cards in the hand overlap when there are too many to fit side by side.
function fitHand() {
  const h = $('hand'), n = C.hand.length;
  if (n < 2) return;
  const cw = h.firstElementChild.offsetWidth, room = h.clientWidth - 16;
  h.style.setProperty('--ov', `${Math.min(4, (room - n * cw) / (n - 1))}px`);
}

// The map: rows from the bottom (dusk) to the Soucouyant at the top. Paths never cross.
function drawMap() {
  const box = $('mapInner'), W = Math.min($('mapScroll').clientWidth, 520), RH = 66, H = (ACT.floors + 1) * RH + 40;
  Object.assign(box.style, { width: `${W}px`, height: `${H}px` });
  const N = run.map.nodes, can = new Set(choices(run).map(n => n.id)), done = new Set(run.path);
  const walked = new Set(run.path.slice(1).map((id, k) => `${run.path[k]}>${id}`));
  const at = n => ({
    x: n.type === 'boss' ? W / 2 : 34 + ((n.col + 0.5) * (W - 68)) / TUNE.mapCols + (((n.id * 37) % 11) - 5) * 2,
    y: H - 34 - n.row * RH + (n.type === 'boss' ? 0 : (((n.id * 53) % 9) - 4) * 2),
  });
  const lines = N.flatMap(n => n.next.map(id => {
    const a = at(n), b = at(N[id]), w = walked.has(`${n.id}>${id}`);
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${w ? '#ffd84a' : '#6a5aa0'}" stroke-width="${w ? 4 : 2.5}" stroke-dasharray="${w ? '' : '2 7'}" stroke-linecap="round"/>`;
  })).join('');
  box.innerHTML = `<svg class="paths" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${lines}</svg>`
    + N.map(n => {
      const p = at(n);
      return `<button class="node ${n.type} ${done.has(n.id) ? 'done' : ''} ${n.id === run.pos ? 'here' : ''} ${can.has(n.id) ? 'can' : ''}" data-node="${n.id}"
        style="left:${p.x}px;top:${p.y}px" ${can.has(n.id) ? '' : 'disabled'} aria-label="${ROOM[n.type]}" title="${ROOM[n.type]}">${ICON[n.type]}</button>`;
    }).join('');
  const here = run.pos == null ? null : N[run.pos], ms = $('mapScroll');
  ms.scrollTop = (here ? at(here).y : H) - ms.clientHeight * 0.72;
}

// ---------- Effects ----------
const unitEl = k => $(`u-${k}`);
const center = el => { const r = (el.querySelector('.art') ?? el).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4, r }; };
function fxEl(cls, text, x, y, delay = 0) {
  const d = document.createElement('div');
  d.className = cls;
  d.textContent = text;
  Object.assign(d.style, { left: `${x}px`, top: `${y}px`, animationDelay: `${delay}ms` });
  $('fx').append(d);
  setTimeout(() => d.remove(), 3600 + delay);
  return d;
}
function pop(el, text, cls, k = 0) {
  if (!el) return;
  const c = center(el);
  fxEl(`pop ${cls}`, text, c.x + ((k % 3) - 1) * 14, c.y - k * 6, T(k * 110));
}
function restart(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function banner(text) { const f = $('field')?.getBoundingClientRect(); if (f) fxEl('banner', text, f.left + f.width / 2, f.top + f.height * 0.42); }
function speech(el, text) { if (!el || !text) return; const c = center(el); fxEl('speech', text, Math.min(Math.max(c.x, 125), innerWidth - 125), c.r.top - 4); }
function nudge() { $('stage').animate([{ transform: 'none' }, { transform: 'translate(-6px, 3px)' }, { transform: 'translate(5px, -2px)' }, { transform: 'none' }], { duration: 220 }); }
function ghostOut(el) {
  if (!el) return;
  const r = el.getBoundingClientRect(), g = el.cloneNode(true);
  g.classList.remove('dead', 'target', 'aim');
  g.classList.add('ghost');
  g.removeAttribute('id');
  Object.assign(g.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
  $('fx').append(g);
  g.animate([{ opacity: 1, filter: 'brightness(2)' }, { opacity: 0, transform: 'translateY(-24px) scale(.85)', filter: 'brightness(1)' }], { duration: T(650), easing: 'ease-in' }).onfinish = () => g.remove();
}
function flyCard(c, from, toEl) {
  if (!from || !toEl) return;
  const box = document.createElement('div');
  box.innerHTML = cardHtml(c, { C });
  const el = box.firstElementChild, to = center(toEl);
  el.classList.add('fly');
  Object.assign(el.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  $('fx').append(el);
  const dx = to.x - (from.left + from.width / 2), dy = to.y - (from.top + from.height / 2);
  el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(10deg)`, opacity: 0.15 }], { duration: T(190), easing: 'ease-in' }).onfinish = () => el.remove();
}
// Animates and sounds everything the rules logged since last time. The fight has just been drawn, so effects land on the new elements.
function flushLog() {
  const per = {};
  for (; seen < C.log.length; seen++) {
    const L = C.log[seen], key = L.t === 'hit' || L.t === 'status' ? L.to : L.e, el = key == null ? null : unitEl(key), k = (per[key] = (per[key] ?? -1) + 1);
    const later = fn => setTimeout(fn, T(k * 110));
    if (L.t === 'play') sfx.pan(L.played - 1);
    else if (L.t === 'rhythm') { banner('Rhythm!'); sfx.rhythm(); }
    else if (L.t === 'hit') {
      const mine = L.to === 'p', big = L.lost >= (mine ? 10 : 15);
      if (!L.lost) { pop(el, 'Blocked', 'blk', k); later(sfx.block); continue; }
      pop(el, mine ? `-${L.lost}` : String(L.lost), L.why === 'burn' ? 'dmg burn' : mine ? 'hurt' : big ? 'dmg big' : 'dmg', k);
      later(() => { restart(el, 'hit'); if (mine) { sfx.hurt(); buzz(big ? 60 : 30); } else sfx.hit(big); if (big) nudge(); });
    } else if (L.t === 'status') { pop(el, `${STATUS_NAME[L.k]} ${L.n}`, `st ${L.k}`, k); later(sfx.status); }
    else if (L.t === 'die') { later(() => { ghostOut(el); sfx.die(); }); }
    else if (L.t === 'act') restart(el, 'act');
    else if (L.t === 'phase') { banner('She sheds her skin!'); speech(el, L.text); boom(500, 0.2); buzz(80); nudge(); }
    else if (L.t === 'taunt') speech(el, L.text);
    else if (L.t === 'shuffle') pop($('drawPile'), 'Shuffled', 'st');
  }
}

// ---------- Fights ----------
function beginFight() {
  saveRun(); // saved before the fight starts, so coming back restarts it the same way
  C = startFight(run);
  seen = 0;
  sel = null;
  busy = false;
  ui.info = null;
  aim = alive(C)[0].i;
  hint('tap', 'Tap a card to read it. Tap it again, or tap a jumbie, to play it.');
  render();
  flushLog();
  if (C.kind !== 'fight') banner(C.kind === 'boss' ? 'The Soucouyant!' : ENEMIES[C.enemies[0].key].name);
}
function select(i) {
  if (busy || C.phase !== 'player' || C.over || i >= C.hand.length) return;
  if (sel === i) return playSelected(false);
  sel = i;
  ui.info = null;
  if (needsTarget(C.hand[i]) && (C.enemies[aim]?.dead ?? true)) aim = alive(C)[0].i;
  sfx.click();
  render();
}
// Plays the lifted card: on `ti`, or (keyboard/second tap) on the aimed jumbie when that's not ambiguous.
function playSelected(byKey, ti = null) {
  const c = C.hand[sel];
  if (!c) return;
  if (!canPlay(C, sel)) { buzz(30); restart($('info'), 'hit'); return; }
  if (ti == null && needsTarget(c)) {
    if (alive(C).length > 1 && !byKey) return; // two or more jumbies: tap the one you mean
    ti = byKey ? aim : alive(C)[0].i;
  }
  play(sel, ti);
}
async function play(i, ti) {
  const c = C.hand[i], cardEl = document.querySelector(`#hand [data-hand="${i}"]`), from = cardEl?.getBoundingClientRect(), myC = C;
  if (!playCard(C, i, ti)) return;
  busy = true;
  sel = null;
  ui.info = null;
  ui.hint = null;
  const L = C.log.findLast(l => l.t === 'play');
  const to = L.target != null ? unitEl(L.target) : allOps(cardDef(c)).some(o => o.all || o.random) ? $('field') : unitEl('p');
  if (cardEl) cardEl.style.visibility = 'hidden';
  flyCard(c, from, to);
  await wait(150);
  if (C !== myC) return;
  if (C.played === 1) hint('intent', 'The bubble over each jumbie shows what it will do on its turn. Block it with Guard, or knock it down first.');
  if (C.played === 2 && C.phase === 'player') hint('rhythm', "Your next card hits Rhythm! Any card's Rhythm bonus fires when it's your 3rd card (or later) this turn.");
  if (!C.over && C.p.beats === 0 && !C.hand.some((h, k) => canPlay(C, k))) hint('end', 'Out of Beats. Tap End turn.');
  render();
  restart(unitEl('p'), 'act');
  flushLog();
  if (C.over) return fightOver(myC);
  busy = false;
}
// Your turn ends; then each jumbie acts in turn, a beat apart, so you can see who did what.
async function endPlayerTurn() {
  if (busy || !C || C.phase !== 'player' || C.over) return;
  const myC = C;
  busy = true;
  sel = null;
  ui.info = null;
  ui.hint = null;
  endTurn(C);
  render();
  flushLog();
  if (C.over) return fightOver(myC);
  for (const e of C.enemies) {
    if (e.dead) continue;
    if (!(await beat(430, myC))) return;
    enemyAct(C, e);
    render();
    flushLog();
    if (C.over) return fightOver(myC);
  }
  if (!(await beat(420, myC))) return;
  endEnemyTurn(C);
  render();
  flushLog();
  if (C.over) return fightOver(myC);
  busy = false;
}
async function fightOver(myC) {
  busy = true;
  if (!(await beat(myC.over === 'win' ? 750 : 1100, myC))) return;
  $('fx').replaceChildren(); // no damage numbers drifting over the next screen
  if (myC.over === 'win') {
    const boss = myC.kind === 'boss';
    fightWon(myC);
    C = null;
    if (boss) run.dawn = true;
    sfx.win();
    if (run.reward.gold) setTimeout(sfx.coin, 450);
    busy = false;
    render();
  } else {
    const left = alive(myC), hp = left.reduce((a, e) => a + e.hp, 0), max = left.reduce((a, e) => a + e.maxHp, 0);
    const names = [...new Set(left.map(e => e.name))].join(' and ');
    ui.lossText = `Night ${run.night}, floor ${run.floor} of ${ACT.floors + 1}. ${names} had ${hp} HP left${hp <= max * 0.25 ? '. So close!' : '.'}`;
    fightLost(myC);
    C = null;
    busy = false;
    sfx.lose();
    gameOver(false);
  }
}

// ---------- The map and rooms ----------
function goNode(id) {
  const type = enterNode(run, id);
  if (!type) return;
  run.path.push(id);
  sfx.click();
  if (type === 'shop' || type === 'rest') run.room = type;
  if (type === 'chest') { run.chest ??= 'gold'; sfx.coin(); }
  render();
}
function takeReward(id) {
  const fromEvent = !run.reward;
  if (!takeCard(run, id)) return;
  sfx.pan(4);
  toast(`<b>${CARDS[id].name}</b> joined your deck.`);
  if (fromEvent) ui.result = null;
  render();
}
function pickOk() {
  const i = ui.pickSel, mode = ui.pick ?? 'eventRemove', name = cardDef(run.deck[i]).name;
  if (mode === 'upgrade' && upgradeCard(run, i)) { run.room = null; toast(`<b>${name}</b> is now <b>${name}+</b>.`); jingle([659, 880, 1175], 70); }
  else if (mode === 'shopRemove') { if (!buyRemove(run, i)) return; toast(`<b>${name}</b> is gone from your deck.`); sfx.coin(); }
  else if (mode === 'eventRemove' && removeCard(run, i)) { run.pendingRemove = false; toast(`Anansi takes <b>${name}</b>, grinning.`); }
  ui.pick = ui.pickSel = null;
  render();
}
function pickCancel() {
  if (!ui.pick) run.pendingRemove = false;
  ui.pick = ui.pickSel = null;
  render();
}
function chooseOption(i) {
  const title = EVENTS[run.event].title, res = chooseEvent(run, i);
  if (!res) return;
  if (res.pending === 'remove') run.pendingRemove = true;
  ui.result = res.lines.length ? { title, lines: res.lines } : null;
  sfx.click();
  render();
}
function buy(kind, i) {
  const w = run.shop[kind][i];
  if (!w || w.sold) return;
  if (run.gold < w.price) { buzz(30); return toast("You don't have enough gold."); }
  if (kind === 'cards' ? buyCard(run, i) : buyCharm(run, i)) {
    sfx.coin();
    toast(`Bought <b>${kind === 'cards' ? CARDS[w.id].name : CHARMS[w.key].name}</b>.`);
    render();
  }
}
function openDeck(which) {
  const list = which === 'deck' ? run.deck : which === 'draw' ? [...C.draw].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name)) : C.discard;
  $('deckTitle').textContent = which === 'deck' ? `YOUR DECK (${list.length})` : which === 'draw' ? `DRAW PILE (${list.length})` : `USED (${list.length})`;
  $('deckNote').textContent = which === 'draw' ? 'Shown in name order, not the order you draw them.' : list.length ? '' : 'Nothing here yet.';
  $('deckCards').innerHTML = list.map(c => cardHtml(c, { cls: 'big', attr: 'tabindex="-1"' })).join('');
  app.state = app.state === 'run' ? 'sheet' : app.state;
  showScreen('deckScreen', true);
}
function closeDeck() {
  if (app.state === 'sheet') { app.state = 'run'; showScreen(null); } else back();
}

// ---------- Account and leaderboard (js/arcade.js: Google sign-in through the Arcade's shared Supabase) ----------
const account = createArcade('html-jumbie-road', updateAccount);
let syncedFor = null;
updateAccount();
function updateAccount() {
  const inn = !!account.user;
  for (const el of document.querySelectorAll('.signin')) el.hidden = inn || !account.online;
  for (const el of document.querySelectorAll('.acct')) el.hidden = !inn;
  for (const el of document.querySelectorAll('.acctName')) el.textContent = account.name ?? ''; // player input: text only
  if (inn && syncedFor !== account.user.id) { syncedFor = account.user.id; syncSave(); }
}
// Merges this device's best with the cloud save, and posts the best if this device hasn't yet (you played as a guest first).
async function syncSave() {
  const merged = await account.sync({ best }, (here, cloud) => ({ best: Math.max(here.best ?? 0, cloud.best ?? 0) }));
  best = merged.best ?? best;
  store.set('jr-best', best);
  if (best > store.get('jr-posted', 0)) { store.set('jr-posted', best); account.post(best); }
  if (app.state === 'menu') updateMain();
}
async function signIn() {
  const msg = document.querySelector('.acctMsg');
  msg.hidden = true;
  if (!(await account.signIn())) { msg.textContent = "Can't reach sign-in right now. Check your connection."; msg.hidden = false; }
}
async function openBoard(mode = ui.board) {
  ui.board = mode;
  if ($('board').hidden) showScreen('board', true);
  for (const b of document.querySelectorAll('[data-board]')) b.classList.toggle('on', b.dataset.board === mode);
  const board = mode === 'daily' ? `daily-${today()}` : '';
  $('boardList').replaceChildren();
  $('boardYou').textContent = 'Loading...';
  const [rows, me] = await Promise.all([account.top(board), account.standing(board)]);
  if ($('board').hidden || ui.board !== mode) return;
  if (!rows) { $('boardYou').textContent = "Couldn't load the leaderboard. Check your connection."; return; }
  $('boardList').replaceChildren(...rows.map((r, i) => {
    const li = document.createElement('li');
    if (r.me) li.className = 'me';
    for (const [cls, text] of [['r', i + 1], ['n', r.name], ['s', r.score.toLocaleString()]]) {
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = text; // names are player input: never innerHTML
      li.append(span);
    }
    return li;
  }));
  $('boardYou').textContent = !rows.length ? (mode === 'daily' ? "No one has walked today's road yet." : 'No scores yet. Be the first!')
    : me && !rows.some(r => r.me) ? `You: #${me.rank} of ${me.of} · ${me.score.toLocaleString()}` : '';
}
function openName() {
  showScreen('nameScreen', true);
  $('nameInput').value = account.name ?? '';
  $('nameErr').textContent = '';
  $('nameInput').focus({ preventScroll: true });
}
async function saveName() {
  const err = await account.rename($('nameInput').value);
  if (err) $('nameErr').textContent = err;
  else back();
}
$('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });
// After a run: post the score (a daily run counts for both boards), then show where you stand.
async function postRun(score, mode, seed) {
  $('overRank').textContent = 'Posting your score...';
  if (score > store.get('jr-posted', 0)) store.set('jr-posted', score);
  const posted = await account.post(score, '', seed);
  if (mode) await account.post(score, mode, seed);
  syncSave();
  const me = posted ? await account.standing(mode) : null;
  if (app.state !== 'over') return;
  $('overRank').textContent = me ? `${mode ? "Today's road" : 'Leaderboard'}: #${me.rank} of ${me.of} players`
    : posted ? '' : "Offline: your score will post next time you're connected.";
}

// ---------- Input ----------
$('ui').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.board != null) return openBoard(b.dataset.board);
  const a = b.dataset.action;
  if (a === 'new') newGame(false);
  else if (a === 'daily') newGame(true);
  else if (a === 'continue') continueGame();
  else if (a === 'again') { run = null; newGame(ui.lastDaily); }
  else if (a === 'resume') resume();
  else if (a === 'menu') toMenu();
  else if (a === 'settings') showScreen('settings', true);
  else if (a === 'howto') showScreen('howto', true);
  else if (a === 'board') openBoard();
  else if (a === 'closeDeck') closeDeck();
  else if (a === 'signin') signIn();
  else if (a === 'signout') account.signOut();
  else if (a === 'rename') openName();
  else if (a === 'saveName') saveName();
  else if (a === 'back') back();
});
$('game').addEventListener('click', e => {
  if (app.state !== 'run') return;
  const b = e.target.closest('button');
  if (!b) {
    if (C && e.target.closest('#field') && sel != null) { // tapping the open field plays a card that needs no target
      if (!needsTarget(C.hand[sel])) return playSelected(false);
      sel = null;
      render();
    }
    return;
  }
  const d = b.dataset, a = d.action;
  if (a === 'pause') return pauseGame();
  if (a === 'deck') return openDeck('deck');
  if (d.charm) { const ch = CHARMS[d.charm]; return toast(`<b>${ch.name}</b>: ${ch.text}`); }
  if (C) {
    if (d.hand != null) return select(Number(d.hand));
    if (d.unit != null) return tapUnit(d.unit);
    if (d.pile) return openDeck(d.pile);
    if (a === 'end') return endPlayerTurn();
    return;
  }
  if (d.node) return goNode(Number(d.node));
  if (d.take) return takeReward(d.take);
  if (d.opt) return chooseOption(Number(d.opt));
  if (d.buy) return buy('cards', Number(d.buy));
  if (d.buycharm) return buy('charms', Number(d.buycharm));
  if (d.pick) { ui.pickSel = Number(d.pick); sfx.click(); return render(); }
  if (a === 'skip') { skipCards(run); ui.result = null; return render(); }
  if (a === 'resultOk') { ui.result = null; return render(); }
  if (a === 'pickOk') return pickOk();
  if (a === 'pickCancel') return pickCancel();
  if (a === 'rest') { const h = Math.min(restHeal(run), run.maxHp - run.hp); rest(run); run.room = null; toast(`You rest and heal ${h} HP.`); jingle([523, 659, 784], 120); return render(); }
  if (a === 'practise') { ui.pick = 'upgrade'; return render(); }
  if (a === 'shopRemove') { if (run.gold < run.removeCost) { buzz(30); return toast("You don't have enough gold."); } ui.pick = 'shopRemove'; return render(); }
  if (a === 'leave') { run.room = null; run.shop = null; return render(); }
  if (a === 'chestOk') { run.chest = null; return render(); }
  if (a === 'nextNight') { nextNight(run); Object.assign(run, { dawn: false, path: [], room: null }); jingle([523, 659, 784, 1047, 1319], 90); return render(); }
  if (a === 'home') return gameOver(true);
});
function tapUnit(key) {
  if (busy) return;
  const u = key === 'p' ? C.p : C.enemies[Number(key)];
  if (sel != null && !busy && C.phase === 'player' && canPlay(C, sel)) {
    if (!u.isPlayer && !u.dead) return playSelected(false, needsTarget(C.hand[sel]) ? u.i : null);
    if (!needsTarget(C.hand[sel])) return playSelected(false);
  }
  sel = null;
  ui.info = u.isPlayer ? `<b>${HERO.name}</b>: ${u.hp}/${u.maxHp} HP${u.guard ? `, ${u.guard} Guard` : ''}.${statusLines(u)}`
    + Object.entries(u.powers).map(([k, n]) => `<span class="kw"><b>${POWERS[k].name}:</b> ${POWERS[k].text(n)}</span>`).join('')
    : u.dead ? '' : `${intentWords(u)}${statusLines(u)}`;
  render();
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') {
    if (app.state === 'run') { e.preventDefault(); return pauseGame(); }
    if (k === 'escape' && app.state === 'paused' && !$('pause').hidden) return resume();
    if (k === 'escape' && app.state === 'sheet') return closeDeck();
    return;
  }
  if (app.state !== 'run' || !C || e.target.tagName === 'INPUT') return;
  ui.kb = true;
  if (/^[0-9]$/.test(k)) { select((Number(k) + 9) % 10); return; }
  if (k === 'e') return endPlayerTurn();
  if (k === 'enter' && sel != null) { e.preventDefault(); return playSelected(true); }
  if ((k === 'arrowleft' || k === 'arrowright') && alive(C).length > 1) {
    const ids = alive(C).map(x => x.i), j = ids.indexOf(aim);
    aim = ids[(j + (k === 'arrowright' ? 1 : ids.length - 1)) % ids.length] ?? ids[0];
    e.preventDefault();
    render();
  }
});
addEventListener('pointerdown', () => { ui.kb = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
// Only a change in width redraws (phones resize the height whenever the address bar slides, which would jump the map).
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; if (app.state === 'run' && run && !busy) render(); });
for (const id of ['sound', 'vibrate', 'fast']) {
  $(id).checked = settings[id];
  $(id).addEventListener('change', e => { settings[id] = e.target.checked; saveSettings(); });
}

$('logo').innerHTML = ART.hero;
updateMain();
showScreen('main');
// For the playtest (tools/playtest.js): read-only peeks at the state.
window.jr = { get run() { return run; }, get C() { return C; }, get busy() { return busy; }, get state() { return app.state; } };
