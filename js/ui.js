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
const told = new Set(store.get('jr-told', [])); // story scenes already played
const book = new Set(store.get('jr-book', []).map(k => (k === 'hero' ? 'moko' : k))); // Folklore Book pages found (the Moko Jumbie's page was 'hero')
const heroesOpen = () => Object.keys(HEROES).filter(k => !HEROES[k].unlock || [HEROES[k].unlock].flat().some(u => told.has(u)));

// ---------- Sound: Kenney samples for hits (assets/sound), synth notes for the rest. Phones only allow sound after a tap, so it starts on the first one. ----------
let audio;
const SAMPLE = {};
function unlockAudio() {
  try {
    if (!audio) {
      audio = new AudioContext();
      // ponytail: a sample that fails to load or decode (old iPhones and .ogg) just leaves the synth sound in its place.
      for (const f of ['hit.ogg', 'hitBig.ogg', 'hurt.ogg', 'block.ogg', 'lift.ogg', 'back.ogg', 'crickets.mp3'])
        fetch(`assets/sound/${f}`).then(r => r.arrayBuffer()).then(b => audio.decodeAudioData(b)).then(buf => { SAMPLE[f.split('.')[0]] = buf; ambience(); }).catch(() => {});
    }
    audio.resume();
  } catch {}
}
// Plays a loaded sample; false when it can't, so the caller falls back to a synth sound.
function sample(k, vol = 0.5, loop = false) {
  if (!SAMPLE[k] || !audio || !settings.sound) return false;
  try {
    const s = audio.createBufferSource(), g = audio.createGain();
    s.buffer = SAMPLE[k];
    s.loop = loop;
    g.gain.value = vol;
    s.connect(g).connect(audio.destination);
    s.start();
    return s;
  } catch { return false; }
}
// Crickets under the whole run; quiet on menus, while paused and with sound off.
let amb = null;
function ambience() {
  const on = settings.sound && run && (app.state === 'run' || app.state === 'sheet') && !document.hidden;
  if (!on) { try { amb?.stop(); } catch {} amb = null; }
  else amb ||= sample('crickets', 0.18, true) || null;
}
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
  hit: big => sample(big ? 'hitBig' : 'hit', big ? 0.7 : 0.55) || (boom(big ? 220 : 110, big ? 0.16 : 0.1), beep(big ? 110 : 170, 90, 0.05, 'square', 0.5)),
  hurt: () => sample('hurt', 0.7) || (boom(240, 0.18), beep(95, 170, 0.07, 'sawtooth', 0.55)),
  block: () => sample('block', 0.4) || beep(900, 70, 0.03, 'square', 0.7),
  lift: () => sample('lift', 0.35) || beep(660, 40, 0.025),
  back: () => sample('back', 0.35) || beep(440, 60, 0.025),
  status: () => beep(330, 130, 0.03, 'triangle', 0.7),
  die: () => { beep(320, 420, 0.05, 'sawtooth', 0.25); boom(320, 0.08); },
  rhythm: () => jingle([784, 988, 1175], 45),
  win: () => jingle([523, 659, 784, 1047], 110),
  lose: () => jingle([392, 330, 262, 196], 190),
  coin: () => jingle([988, 1319], 60),
  click: () => beep(660, 40, 0.025),
  talk: () => beep(380 + Math.random() * 160, 28, 0.02),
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
const ui = { tea: null, info: null, newPages: [], result: null, pick: null, pickSel: null, kb: false, board: '', lastDaily: false, lossText: '', look: null };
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
  ambience();
}
function back() {
  if (ui.readFrom) { ui.readFrom = false; resume(); return fightTip(); }
  const to = nav.pop() ?? (app.state === 'paused' ? 'pause' : app.state === 'over' ? 'over' : 'main'); showScreen(to, false); nav.length = 0;
  if (to === 'main') updateMain();
}
const BOOK_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12C19 7 11 6 5 8v29c6-2 14-1 19 4 5-5 13-6 19-4V8c-6-2-14-1-19 4Z" fill="#fff3e0" stroke="#2a1020" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v29M11 16c3 0 6 1 8 2M11 23c3 0 6 1 8 2M37 16c-3 0-6 1-8 2M37 23c-3 0-6 1-8 2" fill="none" stroke="#a0500a" stroke-width="2.6" stroke-linecap="round"/></svg>';
function updateMain() {
  const saved = savedRun();
  $('sky').className = '';
  $('contBtn').hidden = !saved;
  $('newBtn').className = saved ? '' : 'primary';
  $('newBtn').textContent = 'New run';
  $('seedGo').textContent = 'Play this seed';
  $('mainBest').textContent = best ? `Best score: ${best.toLocaleString()}` : '';
  const pages = bookCount();
  $('bookBtn').innerHTML = `${BOOK_ICON}<span>Folklore Book<small>${pages.got} of ${pages.all} pages found</small></span>${pages.fresh ? `<i class="new">${pages.fresh} new</i>` : ''}`;
  $('dailyBtn').textContent = 'Daily road'; // tapping it continues today's saved daily run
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
  $('pauseSeed').textContent = run.seed;
  showScreen('pause');
}
function resume() {
  app.state = 'run';
  showScreen(null);
  document.activeElement?.blur();
}
let toastTimer, tipTimer;
function toast(html, ms = 2600) {
  $('toast').innerHTML = html; // game data only
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, ms);
}
// First-time lessons pop up once, then never again.
function hint(key, text) {
  if (seenHints.has(key)) return;
  seenHints.add(key);
  store.set('jr-hints', [...seenHints]);
  toast(`<span class="hint">${text}</span>`, 4500);
}
// Tap-to-read bubble: over a jumbie (its next move), over the lifted card (its keywords), under a charm.
// Taps go through it (pointer-events: none), so it never blocks aiming.
function placeTip(html, el, below = false) {
  const t = $('tip');
  clearTimeout(tipTimer);
  t.hidden = !html || !el;
  if (t.hidden) return;
  t.innerHTML = html; // game data only
  t.classList.toggle('below', below);
  const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, mid = r.left + r.width / 2;
  const x = Math.min(Math.max(mid - w / 2, 6), innerWidth - w - 6);
  Object.assign(t.style, { left: `${x}px`, top: `${below ? r.bottom + 10 : Math.max(4, r.top - 10 - h)}px` });
  t.style.setProperty('--ax', `${mid - x}px`);
}
function fightTip() {
  if (!C || C.over || C.phase !== 'player' || drag?.ghost) return placeTip(null);
  if (ui.tea != null && C.teas[ui.tea]) return placeTip(teaTip(C.teas[ui.tea], true), document.querySelector(`[data-tea="${ui.tea}"]`), true);
  if (sel != null) return placeTip(cardTip(), document.querySelector('#hand .card.sel'));
  placeTip(ui.info?.html, ui.info && document.querySelector(`#u-${ui.info.at} .intent`));
}

// ---------- Starting and ending runs ----------
let confirmNew = 0;
function newGame(daily, seed) {
  const saved = savedRun();
  if (saved && Date.now() - confirmNew > 3000 && !(daily && saved.daily && saved.seed === dailySeed())) {
    confirmNew = Date.now(); // starting over throws the saved run away: ask with a second tap
    const b = seed ? $('seedGo') : daily ? $('dailyBtn') : $('newBtn');
    b.textContent = 'Tap again to give up your saved run';
    setTimeout(updateMain, 3000);
    return;
  }
  if (daily && saved?.daily && saved.seed === dailySeed()) return continueGame();
  confirmNew = 0;
  ui.lastDaily = daily;
  ui.seed = seed; // a typed seed, used by the next startRun only
  if (heroesOpen().length > 1) return openHeroes();
  startRun('moko');
}
// Higher Mas: winning a run (dawn) at the highest open level opens the next. Anyone who has seen dawn has level 1.
const masOpen = () => Math.min(HIGHER_MAS.length, Math.max(store.get('jr-mas', 0), told.has('dawn') || told.has('trueDawn') ? 1 : 0));
const masPicked = () => Math.min(store.get('jr-masPick', 0), masOpen());
function unlockMas() {
  const n = masOpen();
  if ((run.mas ?? 0) < n || n >= HIGHER_MAS.length) return 0;
  store.set('jr-mas', n + 1);
  return n + 1;
}
function drawMas() {
  const n = masPicked(), open = masOpen(), m = $('masPick');
  m.hidden = !open || ui.lastDaily; // the Daily road is always plain
  m.innerHTML = `<div class="masRow"><button data-mas="-1" aria-label="Easier" ${n ? '' : 'disabled'}>&lsaquo;</button><b>${n ? `Higher Mas ${n}` : 'Plain mas'}</b>`
    + `<button data-mas="1" aria-label="Harder" ${n < open ? '' : 'disabled'}>&rsaquo;</button></div>`
    + `<small>${n ? `${HIGHER_MAS[n - 1].text}${n > 1 ? ', plus every level below' : ''}. Points +${n * 10}%.` : 'The road as it is.'}`
    + `${open < HIGHER_MAS.length ? ` Win a run at Higher Mas ${open} to open Higher Mas ${open + 1}.` : ''}</small>`;
}
// Choose your mas: every hero, locked ones greyed out with how to unlock them.
function openHeroes() {
  drawMas();
  $('heroList').innerHTML = Object.entries(HEROES).map(([k, h]) => {
    const open = heroesOpen().includes(k);
    return `<button class="heroPick" data-hero="${k}" ${open ? '' : 'disabled'}><span class="pic">${ART[h.art]}</span><span class="about">`
      + `<b>${h.name}</b><small>${h.role} · ${h.hp} HP · ${CHARMS[h.charm].name}</small><span>${open ? chips(h.blurb) : h.locked}</span></span></button>`;
  }).join('');
  showScreen('heroes', true);
}
function startRun(hero) {
  const daily = ui.lastDaily;
  run = newRun(daily ? dailySeed() : ui.seed ?? Math.random().toString(36).slice(2, 10).toUpperCase(), { daily, hero, mas: masPicked() });
  if (ui.seed) run.custom = true; // a typed seed could be practised, so it stays off the leaderboard
  ui.seed = null;
  run.path = [];
  enterRun();
  meet(hero);
  if (hero === 'moko' && !told.has('intro')) meet('anansi');
  story(hero === 'moko' ? 'intro' : `${hero}Intro`, actCard);
}
function continueGame() {
  run = savedRun();
  if (!run) return updateMain();
  ui.lastDaily = run.daily;
  enterRun();
}
function enterRun() {
  C = null;
  Object.assign(ui, { info: null, result: null, pick: null, pickSel: null, look: null });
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
  $('overWho').textContent = won ? `${heroOf(run).ending} You walked ${run.night} night${run.night > 1 ? 's' : ''}.` : ui.lossText;
  $('overScore').textContent = `Score ${score.toLocaleString()}${run.mas ? ` · Higher Mas ${run.mas}` : ''}`;
  $('overBest').textContent = isBest ? 'New best!' : `Best: ${best.toLocaleString()}`;
  $('overRank').textContent = run.custom ? "Seeded runs don't go on the leaderboard." : '';
  $('overSeed').textContent = run.seed;
  showScreen('over');
  if (account.user && !run.custom) postRun(score, mode, run.seed);
}

// ---------- Drawing ----------
const ROOM = { fight: 'Jumbies', elite: 'Strong jumbie', event: 'Folk tale', chest: 'Treasure' };
const roomName = k => (k === 'boss' ? `The ${ENEMIES[bossOf(run)].name}` : actOf(run)[k]?.name ?? ROOM[k]); // rest and shop change with the chapter
const stName = k => STATUS_NAME[k] ?? k[0].toUpperCase() + k.slice(1); // Salted, Shaken, Burn, Tarred, Might, Boast, Ready, Chant
const STS = [['salted', 'salt'], ['shaken', 'debuff'], ['burn', 'fire'], ['tar', 'tar'], ['might', 'buff'], ['boast', 'shout'], ['ready', 'ready'], ['chant', 'chant']];
const pic = k => PIC[k] ?? ICON[k] ?? ''; // the big game-icons.net picture (js/icons.js), else our line icon
// A charm's text, its catch (Devil's bargains) in red, and each charm it pairs with (gold once you have both).
function charmLine(k) {
  const ch = CHARMS[k];
  return chips(ch.text) + (ch.catchText ? `<span class="catch">Catch: ${chips(ch.catchText)}</span>` : '')
    + CHARM_PAIRS.filter(p => p.of.includes(k)).map(p => {
      const other = p.of.find(x => x !== k), on = hasCharm(run, other);
      return `<span class="charmpair ${on ? 'on' : ''}">${on ? '★ ' : ''}Pairs with ${on && !hasCharm(run, k) ? 'your ' : ''}${CHARMS[other].name}: <b>${p.name}</b>, ${chips(p.text)}</span>`;
    }).join('');
}
const charmButton = (k, attr) => `<button class="charmware ${CHARMS[k].bargain ? 'deal' : ''}" ${attr}>${pic(CHARMS[k].icon)}<div><b>${CHARMS[k].name}</b><span>${charmLine(k)}</span></div></button>`;

function cardHtml(c, o = {}) {
  const d = cardDef(c), rarity = CARDS[c.id].rarity;
  return `<button class="card ${d.type} ${rarity} ${c.up ? 'up' : ''} ${o.off ? 'off' : ''} ${o.sel ? 'sel' : ''} ${o.cls ?? ''}" ${o.attr ?? ''} aria-label="${d.name}">`
    + `${d.hpCost ? `<span class="cost hp" title="Costs ${d.hpCost} HP">${d.hpCost}</span>` : d.cost != null ? `<span class="cost">${d.cost}</span>` : ''}<span class="gem"></span><span class="nm">${d.name}</span>`
    + `<span class="ic">${pic(d.icon)}</span><span class="tx"><span>${cardText(c, o.C).split('\n').map(chips).join('<br>')}</span></span></button>`;
}
// A card on offer (after a fight, from a folk tale or in the shop), tapped: what it does, what it upgrades into and
// what its keywords mean. Nothing is added until you say so. ui.look = { id, buy: the shop slot, or null }.
function lookHtml() {
  const { id, buy } = ui.look, w = buy == null ? null : run.shop.cards[buy];
  const now = { id, up: false }, up = canUpgrade(now) ? { id, up: true } : null, d = cardDef(now);
  const both = [now, up].filter(Boolean);
  const pay = both.some(c => cardDef(c).hpCost) ? '<span class="kw">Pay the Devil: costs HP instead of Beats. You can never pay your last HP.</span>' : '';
  const have = run.deck.filter(c => c.id === id).length;
  const big = (c, label) => `<figure>${cardHtml(c, { cls: 'big', attr: 'tabindex="-1"' })}<figcaption>${label}</figcaption></figure>`;
  return `<div class="view scroll look"><h2>${d.name}</h2>
    <p>${d.type[0].toUpperCase() + d.type.slice(1)} · ${CARDS[id].rarity}${have ? ` · ${have} in your deck` : ''}</p>
    <div class="preview">${big(now, 'You get')}${up ? `<span class="arrow">&rarr;</span>${big(up, 'Upgraded')}` : ''}</div>
    <p>${up ? 'Upgrade it later by practising at a rest stop.' : 'This card has no upgrade.'}</p>
    <div class="lookKeys">${pay}${kwHtml(both.map(c => cardText(c)).join(' '))}</div>
    <div class="stack">${w ? `<button class="primary" data-action="lookTake" ${run.gold < w.price ? 'disabled' : ''}>${run.gold < w.price ? 'Not enough gold' : 'Buy'} · ${w.price} gold</button>`
    : '<button class="primary" data-action="lookTake">Add to deck</button>'}
    <button data-action="lookBack">Back</button></div></div>`;
}
function lookAt(id, buy = null) { ui.look = { id, buy }; sfx.lift(); render(); }
function takeLooked() {
  const { id, buy: slot } = ui.look;
  ui.look = null;
  if (slot != null) buy('cards', slot); else takeReward(id);
}
const closeLook = () => { ui.look = null; sfx.click(); render(); };

// Keywords show as chips that look like the badges on the fighters, so "Salted 2" on a card matches what the jumbie wears.
const CHIP_ICON = { Guard: 'guard', Salted: 'salt', Shaken: 'debuff', Burn: 'fire', Tarred: 'tar', Might: 'buff', Rhythm: 'note', Beats: 'beats', Boast: 'shout', Whip: 'whip', Ready: 'ready', Chant: 'chant', Read: 'eye' };
const chips = text => text.replace(/\b(Guard|Salted|Shaken|Burn|Tarred|Might|Rhythm|Fade|Beats|Boast|Whip|Ready|Chant|Read)\b( \+?\d+)?/g,
  (m, k, n = '') => `<span class="chip k-${k.toLowerCase()}">${ICON[CHIP_ICON[k]] ?? ''}${k}${n}</span>`).replace(/\bALL\b/g, '<b>ALL</b>');
const kwHtml = text => Object.keys(KEYWORDS).filter(k => new RegExp(`\\b${k}\\b`).test(text)).map(k => `<span class="kw">${chips(k)} ${KEYWORDS[k]}</span>`).join('');

function render() {
  if (!run) return;
  if (!C && run.fight) return beginFight();
  const v = view();
  renderHud();
  noteItems();
  $('stage').className = 'v-' + v;
  $('sky').className = `act${run.act ?? 1}`;
  $('stage').innerHTML = VIEWS[v](); // built from game data only (never player input)
  if (v === 'fight') { fitField(); fitHand(); fightTip(); } else placeTip(null);
  if (v === 'dawn' && !run.toldDawn) { run.toldDawn = true; story((run.act ?? 1) > 3 ? 'trueDawn' : 'dawn'); } // the true ending after Chapter 4
  if (v === 'midnight' && !run.toldMidnight) { run.toldMidnight = true; story(ACTS[run.act ?? 1].scene); } // the next chapter's own scene
  if (v === 'map') drawMap();
  else $('stage').querySelector('.scroll')?.scrollTo(0, 0);
  if (v !== 'fight') saveRun(); // the run saves at every step outside a fight
}
function view() {
  if (C) return 'fight';
  if (run.offer) return 'offer';
  if (run.reward || run.pickRare && !ui.result) return 'reward';
  if (ui.result) return 'result';
  if (ui.pick || run.pendingRemove) return 'pick';
  if (run.event) return 'event';
  if (run.room === 'shop') return 'shop';
  if (run.room === 'rest') return 'rest';
  if (run.chest) return 'chest';
  if (run.midnight) return 'midnight';
  if (run.dawn) return 'dawn';
  return 'map';
}
function renderHud() {
  const hp = C ? C.p.hp : run.hp, max = C ? C.p.maxHp : run.maxHp;
  $('hpStat').innerHTML = `${ICON.heart}<span>${hp}/${max}</span>`;
  $('goldStat').innerHTML = `${ICON.gold}<span>${run.gold - (C?.lost ?? 0)}</span>`; // gold the jumbies hold is gone till you take it back
  const A = actOf(run);
  $('where').innerHTML = `<b>Night ${run.night} · Ch ${run.act ?? 1}${run.mas ? ` · Mas ${run.mas}` : ''}${run.daily ? ' · Daily' : ''}</b><br>${C?.clock ? (jouvert(C) ? "J'ouvert!" : `J'ouvert in ${C.clock - C.turn}`) : run.floor ? `Floor ${run.floor}/${A.floors + 1}` : A.time} · ${run.score.toLocaleString()} pts`;
  $('deckBtn').innerHTML = `${ICON.deck}<span>${run.deck.length}</span>`;
  $('pauseBtn').innerHTML = ICON.pause;
  const teas = C ? C.teas : run.teas ?? [];
  $('teas').innerHTML = teas.map((k, i) => `<button class="tea ${C && ui.tea === i ? 'sel' : ''}" data-tea="${i}" aria-label="${TEAS[k].name}">${pic(TEAS[k].icon)}</button>`).join('')
    + '<i class="tea empty"></i>'.repeat(Math.max(0, teaRoom(run) - teas.length));
  const paired = new Set(pairsOf(run).flatMap(p => p.of));
  $('charms').innerHTML = run.charms.map(k => `<button class="charm ${paired.has(k) ? 'paired' : ''}" data-charm="${k}" aria-label="${CHARMS[k].name}">${pic(CHARMS[k].icon)}</button>`).join('');
  const fresh = pairsOf(run).filter(p => !(run.pairsSeen ??= []).includes(p.name)); // a pair just made says so, once
  if (fresh.length) { run.pairsSeen.push(...fresh.map(p => p.name)); toast(fresh.map(p => `<b>Pair! ${p.name}</b><br>${chips(p.text)}`).join('<br>'), 4000); sfx.rhythm(); }
  ambience();
}

const VIEWS = {
  map: () => `<div class="view"><div class="maphead"><h2>${actOf(run).name}</h2><details class="maphelp"><summary aria-label="How the map works">${ICON.info}</summary><div class="helpbox">
      <p>${run.pos == null ? `${actOf(run).start} ${actOf(run).road ? 'One road, straight up.' : 'Pick where to start, at the bottom.'}` : 'Pick your next step.'} <b>${roomName('boss')}</b> waits at the top.</p>
      <div class="legend">${['fight', 'elite', 'event', 'rest', 'shop', 'chest'].filter(k => run.map.nodes.some(n => n.type === k)).map(k => `<span class="${k}">${ICON[k]}${roomName(k)}</span>`).join('')}</div></div></details></div>
    <div id="mapScroll"><div id="mapInner"></div></div></div>`,

  fight: () => {
    const c = sel != null ? C.hand[sel] : null, t = ui.tea != null && C.teas[ui.tea];
    const aiming = (c && needsTarget(c) && canPlay(C, sel)) || (t && teaAims(t) && C.phase === 'player');
    const many = targets(C).length > 1, front = e => guardsBoss(C, e); // a boss's minions stand in front of it
    return `<div id="field">${unitHtml(C.p)}<div class="foes">${[...C.enemies].sort((a, b) => front(b) - front(a)).map(e => unitHtml(e, aiming, ui.kb && aiming && many && e.i === aim)).join('')}</div></div>
      <div id="bottom"><div id="ctl">
        <div id="beats" class="${C.p.beats ? '' : 'empty'}" aria-label="${C.p.beats} Beats left">${C.p.beats}<div id="rhythm" class="${C.played >= 2 ? 'live' : ''}" ${heroOf(run).rhythm ? '' : 'hidden'} aria-label="Cards played this turn: ${C.played}">${[1, 2, 3].map(k => `<i class="${C.played >= k ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="pile draw ${C.draw.length ? '' : 'empty'}" id="drawPile" data-pile="draw" aria-label="Draw pile: ${C.draw.length} cards"><i></i><b>${C.draw.length}</b></button>
        <button class="pile used ${C.discard.length ? '' : 'empty'}" data-pile="discard" aria-label="Discard pile: ${C.discard.length} cards"><i></i><b>${C.discard.length}</b></button>
        <button id="endTurn" class="primary" data-action="end" ${C.phase !== 'player' ? 'disabled' : ''}>${C.phase === 'player' ? 'End turn' : 'Jumbies…'}</button>
      </div>
      <div id="hand">${C.hand.map((h, i) => cardHtml(h, { attr: `data-hand="${i}"`, off: !canPlay(C, i), sel: i === sel, C,
        cls: [paysOut(C) && cardDef(h).type === 'attack' ? 'pay' : '', C.written.includes(h.id) ? 'written' : '', h.jinx ? 'jinx' : ''].join(' ') })).join('')}</div></div>`;
  },

  offer: () => {
    const o = run.offer, boss = !o.alt;
    return `<div class="view scroll"><h2>${boss ? "The Devil's Bargain" : 'Something smells of brimstone'}</h2>
      <p>${boss ? 'A voice laughs from somewhere far up the road: "Take one, nuh. Everything have a price." Each is strong, with a catch.' : 'Beside the plain charm the jumbie dropped lies a Devil\'s bargain: strong, with a catch. Take one of them.'}</p>
      <div class="stack">${o.keys.map((k, i) => charmButton(k, `data-offer="${i}"`)).join('')}${o.alt ? charmButton(o.alt, 'data-offer="-1"') : ''}
      ${boss ? '<button data-offer="-1">No deal</button>' : ''}</div></div>`;
  },

  reward: () => {
    if (ui.look) return lookHtml();
    const rw = run.reward, ids = rw ? rw.cards : run.pickRare;
    const charm = rw?.charm && CHARMS[rw.charm];
    return `<div class="view scroll">
      <h2>${!rw ? 'Old knowledge' : rw.kind === 'boss' ? `The ${ENEMIES[bossOf(run)].name} falls!` : 'Victory!'}</h2>
      ${rw ? `<p class="gain">${ICON.gold} ${rw.gold < 0 ? '' : '+'}${rw.gold} gold</p>${rw.lost ? `<p>The imps got away with ${rw.lost} of your gold.</p>` : ''}` : '<p>The roots whisper. Learn one of these:</p>'}
      ${rw?.freed ? `<p>The Devil's ink runs out of his eyes. The ${ENEMIES[rw.freed].name} is free, and gives you this:</p>` : ''}
      ${charm ? `<p class="gain">${pic(charm.icon)} ${charm.name}: ${charmLine(rw.charm)}</p>` : ''}
      ${rw?.tea ? teaReward(rw) : ''}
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
    return `<div class="view scroll"><h2>${ev.title}</h2>${ev.talk ? talkHtml(...ev.talk) : `<div class="pic">${ART[ev.art]}</div>`}<p>${ev.text}</p>
      <div class="stack">${ev.options.map((o, i) => `<button class="opt" data-opt="${i}" ${o.need?.gold && run.gold < o.need.gold ? 'disabled' : ''}><b>${o.label}</b><span>${o.note}</span></button>`).join('')}</div></div>`;
  },

  shop: () => {
    if (ui.look) return lookHtml();
    const s = run.shop;
    return `<div class="view scroll"><h2>${actOf(run).shop.name}</h2><p>${actOf(run).shop.text}</p>
      <div class="cards">${s.cards.map((w, i) => `<div class="ware ${w.sold ? 'sold' : ''}">${cardHtml({ id: w.id, up: false }, { attr: `data-buy="${i}" ${w.sold ? 'disabled' : ''}`, cls: 'big' })}
        <span class="price ${run.gold < w.price ? 'poor' : ''}">${w.sold ? 'Sold' : `${ICON.gold}${w.price}`}</span></div>`).join('')}</div>
      <div class="stack">${s.charms.map((w, i) => { const ch = CHARMS[w.key]; return `<button class="charmware ${ch.bargain ? 'deal' : ''} ${w.sold ? 'sold' : ''}" data-buycharm="${i}" ${w.sold ? 'disabled' : ''}>${pic(ch.icon)}<div><b>${ch.bargain ? "Devil's bargain: " : ''}${ch.name}</b><span>${charmLine(w.key)}</span></div><span class="price ${run.gold < w.price ? 'poor' : ''}">${w.sold ? 'Sold' : ICON.gold + w.price}</span></button>`; }).join('')}
        ${(s.teas ?? []).map((w, i) => { const t = TEAS[w.k]; return `<button class="charmware teaware ${w.sold ? 'sold' : ''}" data-buytea="${i}" ${w.sold ? 'disabled' : ''}>${pic(t.icon)}<div><b>${t.name}</b><span>${chips(t.text)}</span></div><span class="price ${run.gold < w.price ? 'poor' : ''}">${w.sold ? 'Sold' : ICON.gold + w.price}</span></button>`; }).join('')}
        <button data-action="shopRemove" ${s.removed ? 'disabled' : ''}>${s.removed ? 'Card removed' : `Remove a card · ${run.removeCost} gold`}</button>
        <button class="primary" data-action="leave">Leave</button></div></div>`;
  },

  rest: () => `<div class="view scroll"><div class="pic" style="color:#7af2a0;width:90px;height:90px">${ICON.rest}</div><h2>${actOf(run).rest.name}</h2>
    <p>${actOf(run).rest.text}</p>
    <div class="stack"><button class="opt" data-action="rest"><b>Rest</b><span>Heal ${Math.min(restHeal(run), run.maxHp - run.hp)} HP</span></button>
      <button class="opt" data-action="practise" ${run.deck.some(canUpgrade) ? '' : 'disabled'}><b>Practise</b><span>Upgrade a card</span></button>
      ${graveHere(run) ? '<button class="opt" data-action="grave"><b>Visit Sara\'s grave</b><span>No rest. Get Sara\'s Salt, one of the three gifts</span></button>' : ''}</div></div>`,

  chest: () => {
    const ch = CHARMS[run.chest];
    return `<div class="view scroll"><div class="pic" style="color:var(--gold);width:90px;height:90px">${ICON.chest}</div><h2>Treasure</h2>
      <p>Someone buried a box by the roadside.</p>
      ${ch ? `<p class="gain">${pic(ch.icon)} ${ch.name}</p><p>${chips(ch.text)}</p>` : `<p class="gain">${ICON.gold} +50 gold</p>`}
      <button class="primary" data-action="chestOk">Continue</button></div>`;
  },

  // Between chapters (the view is still called midnight): the next one starts later in the night, with a full heal.
  midnight: () => `<div class="view scroll"><div class="pic">${ART[heroOf(run).art]}</div><h2>${ACTS[run.act ?? 1].arrive.title}</h2>
    <p>${ACTS[run.act ?? 1].arrive.text} ${actOf(run).name} is behind you. Next: <b>${ACTS[run.act ?? 1].name}</b>.</p>
    <p class="gain">${ICON.heart} Full heal</p>
    <div class="stack"><button class="opt primary" data-action="nextAct"><b>Walk on</b><span style="color:#5a3a10">Chapter ${(run.act ?? 1) + 1}. The jumbies here are stronger.</span></button></div></div>`,

  // After the last chapter. Chapter 4 (the three gifts) is the true ending; after Chapter 3, how to get there.
  dawn: () => { const won = (run.act ?? 1) > 3; return `<div class="view scroll"><div class="pic">${ART[heroOf(run).art]}</div><h2>J'ouvert morning!</h2>
    <p>${won ? "The silk cotton tree is free and its spirits are home. Gang Gang Sara flies east with the sunrise, and the J'ouvert band comes down the road in mud and oil."
      : 'The Book is shut, the sun comes up and the jumbies flee back into the bush.'} You made it through night ${run.night}.</p>
    <p><i>${heroOf(run).ending}</i></p>
    <p class="gain">Score ${run.score.toLocaleString()}</p>
    ${run.masNew ? `<p class="gain">Higher Mas ${run.masNew} is open! Pick it on Choose your mas: ${HIGHER_MAS[run.masNew - 1].text.toLowerCase()}.</p>` : ''}
    <div class="stack"><button class="opt primary" data-action="nextNight"><b>Walk another night</b><span style="color:#5a3a10">Full heal. Jumbies are 20% stronger, and every point is worth more.</span></button>
      <button class="opt" data-action="home"><b>Go home</b><span>End the run here and post your score</span></button></div>
    ${won ? '' : `<p class="soon">The Devil is still in the silk cotton tree. Carry all three gifts past the Great House to reach him in <b>Chapter 4</b>:</p>
      <ul class="gifts">${GIFTS.map(k => `<li class="${hasCharm(run, k) ? 'got' : ''}">${hasCharm(run, k) ? '&#10003;' : '&middot;'} <b>${CHARMS[k].name}</b>: ${CHARMS[k].where}</li>`).join('')}</ul>`}</div>`; },
};

// A bush tea after a fight: in your bag, or (bag full) pour one out to take it.
function teaReward(rw) {
  const t = TEAS[rw.tea], what = `${pic(t.icon)} ${t.name}: ${chips(t.text)}`;
  return `<p class="gain">${what}</p>${rw.teaGot ? '' : `<p>Your bag is full. Pour one out to take it?</p>
    <div class="stack">${run.teas.map((k, i) => `<button data-swap="${i}">Pour out ${TEAS[k].name}</button>`).join('')}</div>`}`;
}
function unitHtml(u, aiming = false, aimed = false) {
  const p = u.isPlayer, d = !p && ENEMIES[u.key];
  const cls = ['unit', p ? 'hero' : '', d?.elite ? 'elite' : '', d?.boss ? 'boss' : '', d?.flat ? 'flat' : '', u.dead ? 'dead' : '', aiming && !u.dead && !p ? (guarded(C, u) ? 'walled' : 'target') : '', aimed ? 'aim' : ''].join(' ');
  const sts = STS.filter(([k]) => u.st[k] > 0).map(([k, icon]) => `<span class="st ${k}">${ICON[icon]}${u.st[k]}</span>`).join('')
    + (p ? Object.entries(u.powers).map(([k, n]) => `<span class="st pow">${ICON[POWERS[k].icon] ?? PIC[POWERS[k].icon]}${n}</span>`).join('')
      : (u.held?.length ? `<span class="st held">${ICON.deck}${u.held.length}</span>` : '') // a grabbing hand shows how many of your cards it holds
        + (u.stolen ? `<span class="st gold">${ICON.gold}${u.stolen}</span>` : '') // the gold it took from you
        + (ENEMIES[u.key].tear && C.written.length ? `<span class="st held">${pic('scroll')}${C.written.length}</span>` : '')); // pages in the Book
  const H = heroOf(run);
  return `<button class="${cls} ${p && paysOut(C) ? 'pay' : ''}" id="u-${p ? 'p' : u.i}" data-unit="${p ? 'p' : u.i}" aria-label="${p ? H.name : u.name}">
    ${p ? '<div class="intent you">YOU</div>' : intentHtml(u)}
    <div class="art">${ART[p ? H.art : u.art]}</div>
    <div class="who">${p ? H.name : u.name}</div>
    <div class="hprow">${u.guard ? `<span class="grd">${ICON.guard}${u.guard}</span>` : ''}<div class="bar ${u.guard ? 'guarded' : ''}"><i style="width:${(100 * u.hp) / u.maxHp}%"></i><b>${u.hp}/${u.maxHp}</b></div></div>
    <div class="sts">${sts}</div></button>`;
}
function intentHtml(e) {
  const i = intentOf(C, e);
  if (!i) return '<div class="intent ghost"></div>';
  if (fxHas(run, 'blind')) return '<div class="intent"><span class="dbf">?</span></div>'; // Douen's Hat
  return `<div class="intent">${i.dmg != null ? `<span class="atk">${ICON.attack}${i.dmg}${i.hits > 1 ? `×${i.hits}` : ''}</span>` : ''}${i.guard ? `<span class="def">${ICON.guard}</span>` : ''}`
    + `${i.buff ? `<span class="buf">${ICON.buff}</span>` : ''}${i.heal ? `<span class="buf">${ICON.heal}</span>` : ''}${i.debuff ? `<span class="dbf">${ICON.debuff}</span>` : ''}`
    + `${i.burnBoss ? `<span class="atk">${ICON.fire}</span>` : ''}${i.count ? `<span class="def">${pic('rice')}</span>` : ''}`
    + `${i.dmg != null && C.p.st.ready > 0 ? `<span class="ctr" title="You strike back">${ICON.ready}${counterDmg(C, e)}</span>` : ''}</div>`;
}
// What a jumbie is about to do, in words (tap it to read this).
function intentWords(e) {
  const mv = moveOf(e), i = intentOf(C, e), out = [];
  for (const o of mv.ops) {
    if (o.dmg != null) out.push(`Hits you for ${i.dmg}${i.hits > 1 ? ` ×${i.hits}` : ''}`);
    if (o.guard) out.push(tarred(e) ? "Can't gain Guard: it's Tarred" : `Guard ${o.guard}`);
    if (o.might) out.push(`Might +${o.might}`);
    if (o.heal) out.push(canHeal(C, e) ? `Heal ${Math.round(o.heal * e.scale)}` : "Can't heal: her skin is salted or torn");
    if (o.mend) out.push(`Heals her ${Math.round(o.mend * e.scale)}`);
    if (o.burnBoss) out.push(`She gets Burn ${o.burnBoss}`);
    for (const k of ['salted', 'shaken', 'burn']) if (o[k]) out.push(`You get ${STATUS_NAME[k]} ${o[k]}`);
    if (o.addCard) out.push(`Adds ${o.addCard[1]} ${CARDS[o.addCard[0]].name} to your deck`);
    if (o.grab) out.push(`Grabs ${o.grab} of your cards`);
    if (o.pull) out.push(`Pulls ${o.pull} of your cards into the river`);
    if (o.capsize) out.push(`If it hits you, you draw ${o.capsize} fewer next turn`);
    if (o.steal) out.push(`Snatches up to ${o.steal} of your gold`);
    if (o.ledger) out.push(`Takes up to ${o.ledger} of your gold${tarred(e) ? " (Tarred: it can't turn it into Guard)" : ' as Guard'}`);
    if (o.jinx) out.push(`Bad Luck on ${o.jinx} card${o.jinx > 1 ? 's' : ''} in your next hand`);
    if (o.write) out.push("Writes one of your cards in the Book: it can't be played");
    if (o.flee) out.push(e.stolen ? `Runs off with ${e.stolen} gold` : 'Runs off');
    if (o.shield) out.push(`Gives the others Guard ${o.shield}`);
    if (o.debt) out.push(`A jumbie pays its debt: the Devil gets Might +${o.debt}`);
    if (o.regrow) out.push('Cut roots grow back');
  }
  if (i.dmg != null && C.p.st.ready > 0) out.push(`You strike back for ${counterDmg(C, e)} (Ready)`);
  const note = mv.note ?? ENEMIES[e.key].note;
  if (note) out.push(note);
  return out.join(' · ');
}
// A fighter's bubble: name and what it has on it now, its next move (jumbies) or powers (you), then what each keyword means.
function unitTip(u) {
  const p = u.isPlayer, has = [u.guard ? `Guard ${u.guard}` : '', ...STS.filter(([k]) => u.st[k] > 0).map(([k]) => `${stName(k)} ${u.st[k]}`)].filter(Boolean).join(' ');
  const next = p ? '' : intentWords(u);
  return `<b>${p ? heroOf(run).name : u.name}</b>${p ? ` · ${u.hp}/${u.maxHp} HP` : ''} ${chips(has)}`
    + (p && paysOut(C) ? '<br><b>Ready to pay out:</b> your next attack deals double.' : '')
    + (p && u.st.ready > 0 ? `<br>Each jumbie that attacks you gets hit back for <b>${counterBase(C)}</b>.` : '')
    + (p ? Object.entries(u.powers).map(([k, n]) => `<br><b>${POWERS[k].name}:</b> ${chips(POWERS[k].text(n))}`).join('')
      : (fxHas(run, 'blind') ? "<br>Your Douen's Hat hides what it will do." : `<br>Next: <b>${moveOf(u).name}</b> · ${chips(next)}`) + `${u.held?.length ? `<br>Holding: <b>${u.held.map(c => CARDS[c.id].name).join(', ')}</b>` : ''}`
        + (u.stolen ? `<br>Holding <b>${u.stolen} of your gold</b>.` : '')
        + (ENEMIES[u.key].tear && C.written.length ? `<br>In the Book: <b>${C.written.map(id => CARDS[id].name).join(', ')}</b>. ${Math.max(0, ENEMIES[u.key].tear - C.pageDmg)} more damage this turn tears a page out.` : ''))
    + kwHtml(`${has} ${next}`)
    + (p ? '' : `<button class="readon" data-read="jumbies:${pageOf(u.key)}">Read its page</button>`);
}
function teaTip(k, now) {
  const t = TEAS[k], how = !now ? 'Use it in a fight, on your turn.' : teaAims(k) && targets(C).length > 1 ? 'Tap a jumbie to throw it at.' : `Tap it again to ${t.use} it.`;
  return `<b>${t.name}</b><br>${chips(t.text)}<span class="why">${how}</span><i>${t.lore}</i>`;
}
const teaHint = () => hint('tea', 'A bush tea! It sits in the green squares up top. In a fight, tap it, then tap it again to use it.');
function cardTip() {
  const c = C.hand[sel], d = cardDef(c);
  const why = d.unplayable ? "Can't be played." : C.written.includes(c.id) ? 'Written in the Book: tear the page out first.' : d.cost > C.p.beats ? `Not enough Beats.${c.jinx ? ' Bad Luck: it costs 1 more this turn.' : ''}`
    : d.hpCost >= C.p.hp ? 'Not enough HP.' : needsTarget(c) && alive(C).length > 1 ? 'Tap a jumbie to play it.' : 'Tap again to play it.';
  const pay = d.hpCost ? `<span class="why">Pay the Devil: costs ${d.hpCost} HP instead of Beats. You can never pay your last HP.</span>` : '';
  return `<span class="why">${why}</span>${pay}${kwHtml(cardText(c, C))}`;
}
// Creatures grow to fill the field: as big as the field's width (you at 1.2× plus every jumbie) and height allow.
function fitField() {
  const f = $('field'), scale = e => (ENEMIES[e.key].boss ? 1.5 : ENEMIES[e.key].elite ? 1.2 : 1);
  const s = Math.max(1.2, ...C.enemies.map(scale));
  const byW = (f.clientWidth - 12 - 8 * (C.enemies.length + 1)) / (1.2 + C.enemies.reduce((a, e) => a + scale(e), 0));
  const byH = (f.clientHeight - 92 - (f.querySelector('.who')?.offsetHeight ?? 0)) / (1.2 * s); // room for the bubble, bar and statuses (and names, when shown)
  f.style.setProperty('--art', `${Math.max(40, Math.min(byW, byH, 230))}px`);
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
  const box = $('mapInner'), W = Math.min($('mapScroll').clientWidth, 520), RH = 66, H = (actOf(run).floors + 1) * RH + 40;
  Object.assign(box.style, { width: `${W}px`, height: `${H}px` });
  const N = run.map.nodes, can = new Set(choices(run).map(n => n.id)), done = new Set(run.path);
  const walked = new Set(run.path.slice(1).map((id, k) => `${run.path[k]}>${id}`));
  const at = n => ({
    x: n.type === 'boss' ? W / 2 : 34 + ((n.col + 0.5) * (W - 68)) / TUNE.mapCols + (((n.id * 37) % 11) - 5) * 2,
    y: H - 34 - n.row * RH + (n.type === 'boss' ? 0 : (((n.id * 53) % 9) - 4) * 2),
  });
  const lines = N.flatMap(n => n.next.map(id => {
    const a = at(n), b = at(N[id]), w = walked.has(`${n.id}>${id}`);
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${w ? '#ffd84a' : '#a49ae6'}" stroke-width="${w ? 4 : 2.5}" stroke-dasharray="${w ? '' : '2 7'}" stroke-linecap="round"/>`;
  })).join('');
  box.innerHTML = `<svg class="paths" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${lines}</svg>`
    + N.map(n => {
      const p = at(n);
      return `<button class="node ${n.type} ${done.has(n.id) ? 'done' : ''} ${n.id === run.pos ? 'here' : ''} ${can.has(n.id) ? 'can' : ''}" data-node="${n.id}"
        style="left:${p.x}px;top:${p.y}px" ${can.has(n.id) ? '' : 'disabled'} aria-label="${roomName(n.type)}" title="${roomName(n.type)}">${n.type === 'boss' ? `<span class="bossart">${ART[ENEMIES[bossOf(run)].art]}</span>` : ICON[n.type]}</button>`;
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
// A tinted Kenney particle (assets/fx) flashing over a fighter.
function burst(el, img, color, size = 100, k = 0) {
  if (!el) return;
  const c = center(el), d = fxEl('burst', '', c.x, c.y + 10, T(k * 110));
  Object.assign(d.style, { width: `${size}px`, height: `${size}px`, animationDuration: `${T(500)}ms` });
  d.style.setProperty('--m', `url(assets/fx/${img}.png)`);
  d.style.setProperty('--c', color);
}
function restart(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// Banners fly above the fighters' heads, so they never hide an intent bubble or the YOU tag.
function banner(text) {
  const f = $('field')?.getBoundingClientRect();
  if (!f) return;
  const top = Math.min(...[...$('field').querySelectorAll('.unit:not(.dead)')].map(u => u.getBoundingClientRect().top));
  fxEl('banner', text, f.left + f.width / 2, Math.max(f.top + 24, Math.min(f.top + f.height * 0.42, top - 34)));
}
// Speech sits above the whole jumbie, intent bubble included; with no room above (phones held sideways), just under
// the intent bubble instead. `delay` lets a banner finish first.
function speech(el, text, delay = 0) {
  if (!el || !text) return;
  const c = center(el), top = el.getBoundingClientRect().top;
  const d = fxEl('speech', text, Math.min(Math.max(c.x, 125), innerWidth - 125), top - 6, delay);
  if (top - 6 - d.offsetHeight < 4) d.style.top = `${(el.querySelector('.intent')?.getBoundingClientRect().bottom ?? top) + 6 + d.offsetHeight}px`;
}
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
    else if (L.t === 'payout') { banner('Pay out!'); sfx.rhythm(); buzz(40); }
    else if (L.t === 'counter') { pop(el, 'Strike back!', 'st ready', k); later(() => { sfx.rhythm(); buzz(20); }); hint('counter', 'Strike back! While you have Ready, each jumbie that attacks you gets hit back for Ready plus your Chant.'); }
    else if (L.t === 'read') { banner('Read it!'); sfx.rhythm(); }
    else if (L.t === 'crack') { if (L.n >= 2) banner(L.n >= 3 ? 'CRACK! CRACK! CRACK!' : 'Crack! Crack!'); sfx.rhythm(); buzz(15); }
    else if (L.t === 'rob') { pop(el, `+${L.gold} gold`, 'st gold', k + 1); later(sfx.coin); }
    else if (L.t === 'heal') pop(el, `+${L.n}`, 'heal', k);
    else if (L.t === 'tea') { banner(TEAS[L.k].name); jingle([523, 784, 1047], 70); buzz(20); }
    else if (L.t === 'hit') {
      const mine = L.to === 'p', big = L.lost >= (mine ? 10 : 15);
      if (!L.lost) { pop(el, 'Blocked', 'blk', k); burst(el, 'circle3', '#8ac0ff', 110, k); later(sfx.block); continue; }
      pop(el, mine ? `-${L.lost}` : String(L.lost), L.why === 'burn' ? 'dmg burn' : mine ? 'hurt' : big ? 'dmg big' : 'dmg', k);
      if (L.why === 'burn') burst(el, 'muzzle2', '#ff9a3a', 110, k);
      else burst(el, mine ? 'scratch1' : big ? 'star6' : 'slash3', mine ? '#ff4a5a' : big ? '#ffe066' : '#fff6d0', big ? 170 : 120, k);
      later(() => { restart(el, 'hit'); if (mine) { sfx.hurt(); buzz(big ? 60 : 30); } else sfx.hit(big); if (big) nudge(); });
    } else if (L.t === 'status') {
      pop(el, `${stName(L.k)} ${L.n}`, `st ${L.k}`, k);
      burst(el, 'magic4', { salted: '#ffffff', shaken: '#9ad0ff', burn: '#ff9a3a', ready: '#ffd23a', chant: '#ffb0e0' }[L.k] ?? '#ff8080', 110, k);
      later(sfx.status);
    }
    else if (L.t === 'die') { later(() => { ghostOut(el); burst(el, 'smoke4', '#b8a8d8', 180); sfx.die(); }); }
    else if (L.t === 'act') restart(el, 'act');
    else if (L.t === 'phase') { banner(L.banner ?? 'She sheds her skin!'); speech(el, L.text, 900); boom(500, 0.2); buzz(80); nudge(); }
    else if (L.t === 'taunt') speech(el, L.text, C.kind === 'fight' ? 0 : 900); // elites and the boss get a 1s banner first
    else if (L.t === 'shuffle') pop($('drawPile'), 'Shuffled', 'st');
    else if (L.t === 'grab') { pop(el, `Grabbed ${CARDS[L.card].name}!`, 'st', k); later(sfx.status); }
    else if (L.t === 'pull') { pop(el, `${CARDS[L.card].name} into the river!`, 'st', k); later(sfx.status); }
    else if (L.t === 'release') pop(el, L.n > 1 ? `${L.n} cards back!` : 'Card back!', 'heal', k + 1);
    else if (L.t === 'capsize') { banner('Capsized!'); pop(unitEl('p'), `${L.n} fewer cards next turn`, 'st', 1); later(() => { nudge(); buzz(60); }); }
    else if (L.t === 'turn') { banner('Ti Bolom turns on them!'); sfx.rhythm(); }
    else if (L.t === 'steal') { pop(el, `Snatched ${L.gold} gold!`, 'st gold', k); later(sfx.status); }
    else if (L.t === 'flee') { pop(el, L.gold ? `Ran off with ${L.gold} gold!` : 'Ran off!', 'st gold', k); later(() => ghostOut(el)); }
    else if (L.t === 'rise') { banner('It gets up again!'); later(() => { restart(el, 'hit'); sfx.status(); }); }
    else if (L.t === 'count') { pop(el, 'Counting the rice...', 'st', k); }
    else if (L.t === 'jinx') pop(unitEl('p'), 'Bad Luck!', 'st', k + 1);
    else if (L.t === 'write') { banner(`Written: ${CARDS[L.card].name}`); later(sfx.status); }
    else if (L.t === 'tear') { banner(`Page torn out: ${CARDS[L.card].name}!`); later(sfx.coin); buzz(40); }
    else if (L.t === 'jouvert') { banner("J'ouvert! Here come the drums!"); sfx.rhythm(); buzz(60); hint('jouvert', "J'ouvert! From now on you get 1 more Beat each turn, and every card counts as Rhythm."); }
    else if (L.t === 'debt') { pop(el, `${L.who} pays up!`, 'st gold', k); later(sfx.coin); }
    else if (L.t === 'regrow') { pop(el, 'Grows back!', 'heal', k); later(sfx.status); }
    else if (L.t === 'shield') pop(el, `Guard +${L.n}`, 'blk', k);
    else if (L.t === 'charm') restart(document.querySelector(`#charms [data-charm="${L.k}"]`), 'fire');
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
  ui.tea = null;
  aim = targets(C)[0].i;
  for (const e of C.enemies) meet(pageOf(e.key));
  noteFoes(C, false);
  const lead = C.kind !== 'fight' && C.enemies[0].key, scene = lead && STORY[lead] && !told.has(lead);
  if (scene) C.log = C.log.filter(l => l.t !== 'taunt'); // the scene says it instead
  else hint('drag', 'Drag a card onto a jumbie to play it. Tap a card to read it first.');
  if (C.enemies.some(e => ENEMIES[e.key].turncoat)) hint('bolom', 'Ti Bolom serves whoever moves first. Play a Skill as your first card and it turns on the other jumbies.');
  if (C.enemies.some(e => e.key === 'imp')) hint('imp', 'Imps snatch your gold and run off with it. Kill one before it leaves and you get the gold back.');
  if (C.clock) hint('devil', "The Devil's roots stand in front of him: cut them down before you can hit him. Each one that stands pays him Might. Hold on till turn 7, when J'ouvert comes.");
  else if (alive(C).some(e => guardsBoss(C, e))) hint('guards', `The ${C.enemies[0].name}'s ${alive(C).find(e => guardsBoss(C, e)).name}s stand in front of it: cut them down before you can hit it.`);
  if (C.enemies.some(e => Object.values(CHARMS).some(c => c.spoilt === e.key))) hint('spoilt', 'The Devil has written this old mas into his Book. Beat it to free it, and it gives you its own charm.');
  if (C.enemies.some(e => ENEMIES[e.key].rises)) hint('rises', 'Graveyard duppies get up once more, unless they are Salted when they fall.');
  render();
  deal();
  flushLog();
  if (scene) story(lead);
  else if (lead) banner(C.kind === 'boss' ? `The ${ENEMIES[lead].name}!` : ENEMIES[lead].name);
}
function select(i) {
  if (busy || C.phase !== 'player' || C.over || i >= C.hand.length) return;
  if (sel === i) return playSelected(false);
  sel = i;
  ui.info = null;
  ui.tea = null;
  if (needsTarget(C.hand[i]) && !targets(C).includes(C.enemies[aim])) aim = targets(C)[0].i;
  sfx.lift();
  render();
}
// A fresh hand flies in from the left, one card after another.
function deal() {
  const h = $('hand');
  [...h.children].forEach((el, k) => Object.assign(el.style, { animationDuration: `${T(320)}ms`, animationDelay: `${T(k * 70)}ms` }));
  h.classList.add('deal');
}
// Plays the lifted card: on `ti`, or (keyboard/second tap) on the aimed jumbie when that's not ambiguous.
function playSelected(byKey, ti = null) {
  const c = C.hand[sel];
  if (!c) return;
  if (!canPlay(C, sel)) { buzz(30); restart($('tip'), 'hit'); return; }
  if (ti == null && needsTarget(c)) {
    if (targets(C).length > 1 && !byKey) return; // two or more jumbies: tap the one you mean
    ti = byKey ? aim : targets(C)[0].i;
  }
  play(sel, ti);
}
async function play(i, ti, fromRect) {
  const c = C.hand[i], cardEl = document.querySelector(`#hand [data-hand="${i}"]`), from = fromRect ?? cardEl?.getBoundingClientRect(), myC = C;
  if (!playCard(C, i, ti)) return;
  busy = true;
  sel = null;
  ui.tea = null;
  ui.info = null;
  const L = C.log.findLast(l => l.t === 'play');
  const to = L.target != null ? unitEl(L.target) : allOps(cardDef(c)).some(o => o.all || o.random) ? $('field') : unitEl('p');
  if (cardEl) cardEl.style.visibility = 'hidden';
  flyCard(c, from, to);
  await wait(150);
  if (C !== myC) return;
  if (C.played === 1) hint('intent', 'The bubble over each jumbie shows what it will do on its turn. Block it with Guard, or knock it down first.');
  if (C.cracks === 1 && C.phase === 'player') hint('whip', 'Whip cracked! Your next Whip card this turn hits one more time.');
  if (C.played === 1 && heroOf(run).chant) hint('read', 'Read the bubbles: a Read bonus fires when the jumbie you aim at is about to attack.');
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
  ui.tea = null;
  const left = [...document.querySelectorAll('#hand .card')].map((el, k) => [C.hand[k], el.getBoundingClientRect()]);
  endTurn(C);
  render();
  const used = document.querySelector('[data-pile="discard"]');
  left.forEach(([c, r], k) => setTimeout(() => flyCard(c, r, used), T(k * 45))); // the cards you kept go to the discard pile
  flushLog();
  if (C.over) return fightOver(myC);
  for (const e of C.enemies) {
    if (e.dead || !e.intent) continue; // no intent: a root that just grew back
    if (!(await beat(430, myC))) return;
    enemyAct(C, e);
    render();
    flushLog();
    if (C.over) return fightOver(myC);
  }
  if (!(await beat(420, myC))) return;
  endEnemyTurn(C);
  render();
  deal();
  flushLog();
  if (C.over) return fightOver(myC);
  busy = false;
}
async function fightOver(myC) {
  noteFoes(myC, true);
  busy = true;
  if (!(await beat(myC.over === 'win' ? 750 : 1100, myC))) return;
  $('fx').replaceChildren(); // no damage numbers drifting over the next screen
  if (myC.over === 'win') {
    const boss = myC.kind === 'boss';
    if (boss) {
      const was = heroesOpen().length;
      await new Promise(done => story(`${myC.enemies[0].key}Beaten`, done));
      meet('devil');
      if (heroesOpen().length > was) ui.unlocked = HEROES[heroesOpen().at(-1)].name;
    }
    fightWon(myC);
    if (run.reward.teaGot) teaHint();
    if (run.event) EVENTS[run.event].pages?.forEach(meet); // the Fair Maid's comb
    C = null;
    if (boss) run[lastAct(run) ? 'dawn' : 'midnight'] = true; // on to the next chapter, or dawn after the last one
    if (run.dawn) run.masNew = unlockMas(); // a win opens the next Higher Mas
    sfx.win();
    if (run.reward.gold) setTimeout(sfx.coin, 450);
    busy = false;
    render();
    newPages();
  } else {
    ui.newPages = [];
    const left = alive(myC), hp = left.reduce((a, e) => a + e.hp, 0), max = left.reduce((a, e) => a + e.maxHp, 0);
    const names = [...new Set(left.map(e => e.name))].join(' and ');
    ui.lossText = `Night ${run.night}, chapter ${run.act ?? 1}, floor ${run.floor} of ${actOf(run).floors + 1}. ${names} had ${hp} HP left${hp <= max * 0.25 ? '. So close!' : '.'}`;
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
  if (type === 'chest' && !run.event) { run.chest ??= 'gold'; sfx.coin(); } // in Chapter 2 Papa Bois' hog may lie by it (an event)
  if (run.event) EVENTS[run.event].pages?.forEach(meet);
  render();
  if (run.event) newPages(); // a fight tells you after you win it
}
function chooseOffer(i) {
  const k = takeOffer(run, i);
  if (k) { sfx.pan(4); toast(`<b>${CHARMS[k].name}</b> is yours.`); } else sfx.click();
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
  if (kind === 'teas' && (run.teas ?? []).length >= teaRoom(run)) { buzz(30); return toast('Your bag is full. Use a bush tea in a fight first.'); }
  if (kind === 'cards' ? buyCard(run, i) : kind === 'teas' ? buyTea(run, i) : buyCharm(run, i)) {
    sfx.coin();
    toast(`Bought <b>${kind === 'cards' ? CARDS[w.id].name : kind === 'teas' ? TEAS[w.k].name : CHARMS[w.key].name}</b>.`);
    if (kind === 'teas') teaHint();
    render();
  }
}
// Bush teas (the green squares up top): tap one to read it, then again to use it. The Bag of Rice is thrown at the
// jumbie you tap. Outside a fight, a tap just says what it does.
function tapTea(i) {
  const k = (C ? C.teas : run.teas ?? [])[i];
  if (!k) return;
  const now = C && !busy && C.phase === 'player' && !C.over;
  if (!now) { placeTip(teaTip(k, false), document.querySelector(`[data-tea="${i}"]`), true); tipTimer = setTimeout(() => placeTip(null), 3500); return; }
  if (ui.tea === i) {
    if (!teaAims(k) || targets(C).length === 1) return drinkTea(i, targets(C)[0].i);
    buzz(30); return restart($('tip'), 'hit'); // more than one jumbie: tap the one you mean
  }
  Object.assign(ui, { tea: i, info: null });
  sel = null;
  sfx.lift();
  render();
}
function drinkTea(i, ti) {
  const myC = C;
  if (busy || !useTea(C, i, ti)) return;
  ui.tea = null;
  render();
  flushLog();
  if (C.over) fightOver(myC);
}
function openDeck(which) {
  const list = which === 'deck' ? run.deck : which === 'draw' ? [...C.draw].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name)) : C.discard;
  $('deckTitle').textContent = which === 'deck' ? `YOUR DECK (${list.length})` : which === 'draw' ? `DRAW PILE (${list.length})` : `DISCARD PILE (${list.length})`;
  $('deckNote').textContent = which === 'draw' ? 'Shown in name order, not the order you draw them.' : list.length ? '' : 'Nothing here yet.';
  $('deckCards').innerHTML = list.map(c => cardHtml(c, { cls: 'big', attr: 'tabindex="-1"' })).join('');
  app.state = app.state === 'run' ? 'sheet' : app.state;
  showScreen('deckScreen', true);
}
function closeDeck() {
  if (app.state === 'sheet') { app.state = 'run'; showScreen(null); } else back();
}

// ---------- Story: characters talk in a box with their portrait; the act card; the Folklore Book ----------
const portrait = who => (PORTRAITS.includes(who) ? `<img src="assets/portraits/${who}.png" alt="">` : ART[FOLKLORE[who]?.art ?? ENEMIES[who]?.art ?? who] ?? '');
const talkHtml = (who, text) => {
  const hero = run?.hero ?? 'moko';
  if (who === 'you') who = hero; // a line either hero says
  return `<div class="talkbox ${who === hero ? 'left' : 'right'}"><div class="face">${portrait(who)}</div>`
    + `<div class="say"><b class="nm">${PEOPLE[who].name}</b><p>${text}</p><i class="more"></i></div></div>`;
};
let talking = null;
// Plays a scene (STORY[key]): its lines the first time, its `again` lines after that. Tap to finish a line or go on.
function story(key, done = () => {}) {
  const sc = STORY[key], lines = told.has(key) ? sc?.again : sc?.[run?.hero] ?? sc?.lines;
  if (!lines?.length) return done();
  told.add(key);
  store.set('jr-told', [...told]);
  const was = app.state, box = $('talkIn');
  let i = -1, timer = null;
  const finish = () => { clearInterval(timer); timer = null; box.querySelector('.shown').textContent = lines[i][1]; box.querySelector('.rest').textContent = ''; $('talk').classList.add('done'); };
  const next = () => {
    if (timer) return finish();
    if (++i >= lines.length) return close();
    const [who, text] = lines[i];
    box.innerHTML = talkHtml(who, '<span class="shown"></span><span class="rest"></span>');
    box.querySelector('.rest').textContent = text; // the rest is laid out but hidden, so the box doesn't grow as it types
    $('talk').classList.remove('done');
    let n = 0;
    timer = setInterval(() => {
      n++;
      box.querySelector('.shown').textContent = text.slice(0, n);
      box.querySelector('.rest').textContent = text.slice(n);
      if (n % 2) sfx.talk();
      if (n >= text.length) finish();
    }, T(24));
  };
  const close = () => { clearInterval(timer); talking = null; $('talk').hidden = true; app.state = was; done(); };
  talking = { next, close };
  app.state = 'talk';
  $('talk').hidden = false;
  next();
}
$('talk').addEventListener('click', e => (e.target.closest('#talkSkip') ? talking?.close() : talking?.next()));
// The act card: which night it is and where, for a moment at dusk.
function actCard() {
  const d = document.createElement('div');
  d.className = 'actcard';
  const A = actOf(run);
  d.innerHTML = `<small>Night ${run.night} · Chapter ${run.act ?? 1} · ${A.time}</small><b>${A.name}</b><span>${A.dusk[run.night > 1 ? 1 : 0]}</span>`;
  d.addEventListener('animationend', () => d.remove());
  $('fx').append(d);
}
// The Folklore Book: a chapter each for the jumbies, the people and places, and the things you carry. A page opens the
// first time you meet or own its subject. `book` holds the FOLKLORE pages found; `found` the rest: charms, teas and cards
// you've had, the jumbies met by kind, how many of each you've beaten, and which pages you've read.
const found = { charms: [], teas: [], cards: [], kinds: [], beaten: {}, read: [...book].map(k => 'lore:' + k), ...store.get('jr-found', {}) };
const saveFound = () => store.set('jr-found', found);
const pageOf = k => ENEMIES[k].page ?? k; // the page a jumbie is on
const JUMBIES = Object.keys(FOLKLORE).filter(p => Object.keys(ENEMIES).some(k => pageOf(k) === p));
const CHAPTERS = {
  jumbies: { name: 'Jumbies', kind: 'lore', keys: JUMBIES, has: k => book.has(k), item: k => FOLKLORE[k] },
  folk: { name: 'People', kind: 'lore', keys: Object.keys(FOLKLORE).filter(k => !JUMBIES.includes(k)), has: k => book.has(k), item: k => FOLKLORE[k] },
  charms: { name: 'Charms', kind: 'charms', keys: Object.keys(CHARMS), has: k => found.charms.includes(k), item: k => CHARMS[k] },
  teas: { name: 'Teas', kind: 'teas', keys: Object.keys(TEAS), has: k => found.teas.includes(k), item: k => TEAS[k] },
  cards: { name: 'Cards', kind: 'cards', keys: Object.keys(CARDS), has: k => found.cards.includes(k), item: k => CARDS[k] },
};
const pagesFound = c => CHAPTERS[c].keys.filter(CHAPTERS[c].has), isNew = (c, k) => !found.read.includes(`${CHAPTERS[c].kind}:${k}`);
const bookCount = () => { const cs = Object.keys(CHAPTERS), got = cs.map(pagesFound); return { got: got.flat().length, all: cs.reduce((n, c) => n + CHAPTERS[c].keys.length, 0), fresh: cs.reduce((n, c, i) => n + got[i].filter(k => isNew(c, k)).length, 0) }; };

function meet(key) {
  if (!FOLKLORE[key] || book.has(key)) return;
  book.add(key);
  store.set('jr-book', [...book]);
  ui.newPages.push(FOLKLORE[key].name);
}
// What you carry goes in the book as you get it (called whenever the run is drawn).
function noteItems() {
  let more = false;
  for (const [list, keys] of [['charms', run.charms], ['teas', C ? C.teas : run.teas ?? []], ['cards', run.deck.map(c => c.id)]])
    for (const k of keys) if (!found[list].includes(k)) { found[list].push(k); more = true; }
  if (more) saveFound();
}
function noteFoes(myC, over) {
  for (const e of myC.enemies) {
    if (!found.kinds.includes(e.key)) found.kinds.push(e.key);
    if (over && e.dead && !e.fled) found.beaten[e.key] = (found.beaten[e.key] ?? 0) + 1;
  }
  saveFound();
}
function newPages() {
  const say = [ui.unlocked && `New hero: <b>${ui.unlocked}</b>! Choose him on your next New run.`, ui.newPages.length && `New in the Folklore Book: <b>${ui.newPages.join(', ')}</b>`];
  if (say.some(Boolean)) toast(say.filter(Boolean).join('<br>'), ui.unlocked ? 5000 : 3200);
  ui.newPages = [];
  ui.unlocked = null;
}
// Where a jumbie you haven't met walks (Chapter 4 stays a surprise).
function whereIs(page) {
  const at = ACTS.slice(0, 3).findIndex(A => [...A.early, ...A.normal, ...A.elites, A.bosses].flat().some(k => pageOf(k) === page));
  return at < 0 ? 'Somewhere on the road' : `Chapter ${at + 1}`;
}
// A move in a few words, as the book tells it: on the first night, before anything makes it stronger.
function moveWords(mv) {
  return mv.ops.flatMap(o => [
    o.dmg != null && `Hits for ${o.dmg}${o.hits > 1 ? ` ×${o.hits}` : ''}`, o.guard && `Guard ${o.guard}`, o.might && `Might +${o.might}`, o.heal && `Heals itself ${o.heal}`,
    o.mend && `Heals the boss ${o.mend}`, o.burnBoss && `The boss gets Burn ${o.burnBoss}`, ...['salted', 'shaken', 'burn'].map(k => o[k] && `${STATUS_NAME[k]} ${o[k]} on you`),
    o.addCard && `Adds ${o.addCard[1]} ${CARDS[o.addCard[0]].name} to your deck`, o.grab && `Grabs ${o.grab} of your cards`, o.pull && `Pulls ${o.pull} of your cards away`,
    o.capsize && `If it gets through, you draw ${o.capsize} fewer`, o.steal && `Snatches up to ${o.steal} gold`, o.ledger && `Turns up to ${o.ledger} of your gold into Guard`,
    o.jinx && `Bad Luck on ${o.jinx} card${o.jinx > 1 ? 's' : ''}`, o.write && 'Writes one of your cards in the Book', o.flee && 'Runs off', o.shield && `Guard ${o.shield} to the others`,
    o.debt && `The boss gets Might +${o.debt}`, o.regrow && 'Cut roots grow back']).filter(Boolean).join(', ');
}
// The fighting side of a jumbie's page: each kind you've met, how many you've beaten and what it can do.
function foeNotes(page) {
  return Object.keys(ENEMIES).filter(k => pageOf(k) === page && (k === page || found.kinds.includes(k))).map(k => {
    const e = ENEMIES[k], n = found.beaten[k] ?? 0, moves = [...Object.values(e.moves), ...Object.values(e.phase2?.moves ?? {})], uniq = moves.filter((m, i) => moves.findIndex(x => x.name === m.name) === i);
    return `<div class="foe"><div class="pic">${ART[e.art]}</div><div><b>${e.name}</b><small>${e.boss ? 'Boss' : e.elite ? 'Strong jumbie' : e.minion ? 'Minion' : 'Jumbie'} · ${e.hp[0] === e.hp[1] ? e.hp[0] : e.hp.join('-')} HP · ${n ? `You beat ${n}` : 'Not beaten yet'}</small>`
      + `<ul>${uniq.map(m => `<li><b>${m.name}:</b> ${chips(moveWords(m))}</li>`).join('')}</ul></div></div>`;
  }).join('');
}
// One page, by chapter.
function pageHtml(c, k) {
  const f = CHAPTERS[c].item(k);
  if (CHAPTERS[c].kind === 'lore') return `<div class="pic ${f.cls ?? ''}">${ART[f.art]}</div><h3>${f.name}</h3><p class="from">${f.from}</p><p>${f.lore}</p><p class="road"><b>On the road:</b> ${f.road}</p>${c === 'jumbies' ? `<h4>In a fight</h4>${foeNotes(k)}` : ''}`;
  if (c === 'cards') return `<h3>${f.name}</h3><p class="from">${f.hero ? `${HEROES[f.hero].name} · ` : ''}${f.rarity[0].toUpperCase() + f.rarity.slice(1)}</p><p>${CARD_LORE[k]}</p><div class="look"><figure>${cardHtml({ id: k, up: false }, { cls: 'big', attr: 'tabindex="-1"' })}<figcaption>Now</figcaption></figure>${f.up ? `<figure>${cardHtml({ id: k, up: true }, { cls: 'big', attr: 'tabindex="-1"' })}<figcaption>Upgraded</figcaption></figure>` : ''}</div><div class="lookKeys">${kwHtml([false, true].map(up => cardText({ id: k, up: up && !!f.up })).join(' '))}</div>`;
  const what = c === 'teas' ? 'Bush tea or bottle · one use' : [f.hero && `${HEROES[f.hero].name}'s own`, f.gift ? 'One of the three gifts' : f.spoilt ? `From the ${ENEMIES[f.spoilt].name}` : f.bargain ? "Devil's bargain" : 'Charm'].filter(Boolean).join(' · ');
  const pairs = c === 'charms' ? CHARM_PAIRS.filter(p => p.of.includes(k)).map(p => { const o = p.of.find(x => x !== k); return `<p class="road"><b>Pairs with ${found.charms.includes(o) ? CHARMS[o].name : 'a charm you have not found yet'}:</b> ${p.name}. ${chips(p.text)}</p>`; }).join('') : '';
  return `<div class="pic thing">${pic(f.icon)}</div><h3>${f.name}</h3><p class="from">${what}</p><p>${(c === 'teas' ? TEA_LORE : CHARM_LORE)[k]}</p><p class="road"><b>${c === 'teas' ? 'In a fight' : 'What it does'}:</b> ${chips(f.text)}</p>`
    + (f.catchText ? `<p class="catch"><b>The catch:</b> ${chips(f.catchText)}</p>` : '') + pairs;
}
// Opens the book: a chapter's list, or one page of it. `key` alone finds its own chapter among the lore pages.
function openBook(c = ui.chapter ?? 'jumbies', key = '') {
  const ch = CHAPTERS[c], got = pagesFound(c), one = key && ch.has(key);
  ui.chapter = c;
  if (one) {
    const id = `${ch.kind}:${key}`, i = got.indexOf(key), near = d => got[(i + d + got.length) % got.length];
    if (!found.read.includes(id)) { found.read.push(id); saveFound(); }
    $('bookBody').innerHTML = `<div class="page">${pageHtml(c, key)}</div><div class="turn">${got.length > 1 ? `<button data-page="${near(-1)}" aria-label="Page before: ${ch.item(near(-1)).name}">‹</button>` : ''}<button data-page="">All ${ch.name.toLowerCase()}</button>${got.length > 1 ? `<button data-page="${near(1)}" aria-label="Next page: ${ch.item(near(1)).name}">›</button>` : ''}</div>`;
  } else {
    const n = bookCount(), art = k => (ch.kind === 'lore' ? `<span class="pic ${FOLKLORE[k].cls ?? ''}">${ART[FOLKLORE[k].art]}</span>` : `<span class="pic thing">${pic(ch.item(k).icon)}</span>`);
    $('bookBody').innerHTML = talkHtml('anansi', `Every story in the world belong to Anansi. You find ${n.got} of ${n.all} so far. Walk the road and find the rest.`)
      + `<div class="chapters" role="tablist">${Object.keys(CHAPTERS).map(x => `<button role="tab" aria-selected="${x === c}" class="${x === c ? 'on' : ''}" data-chapter="${x}">${CHAPTERS[x].name}<small>${pagesFound(x).length}/${CHAPTERS[x].keys.length}</small>${pagesFound(x).some(k => isNew(x, k)) ? '<i class="dot" title="New pages"></i>' : ''}</button>`).join('')}</div>`
      + `<div class="pages">${[...got, ...ch.keys.filter(k => !ch.has(k))].map(k => (ch.has(k) ? `<button class="pg" data-page="${k}">${art(k)}${ch.item(k).name}${isNew(c, k) ? '<i class="new">New</i>' : ''}</button>`
        : `<button class="pg locked" disabled>${art(k)}${c === 'jumbies' ? `<small>${whereIs(k)}</small>` : '<small>Not found yet</small>'}</button>`)).join('')}</div>`;
  }
  $('bookBack').textContent = ui.readFrom ? (C ? 'Back to the fight' : 'Back to the road') : 'Back';
  if ($('book').hidden) showScreen('book', true);
  $('book').scrollTop = 0;
}
// From a jumbie's or a charm's bubble: the road waits, and Back returns to it.
function readAbout(c, key) {
  if (app.state !== 'run' || busy) return;
  placeTip(null);
  app.state = 'paused';
  ui.readFrom = true;
  openBook(c, key);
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
  const both = (a = [], b = []) => [...new Set([...a, ...b])];
  const merged = await account.sync({ best, book: [...book], found }, (here, cloud) => ({ ...cloud, best: Math.max(here.best ?? 0, cloud.best ?? 0), book: both(here.book, cloud.book),
    found: { ...Object.fromEntries(['charms', 'teas', 'cards', 'kinds', 'read'].map(k => [k, both(here.found[k], cloud.found?.[k])])), beaten: mergeMax(here.found.beaten, cloud.found?.beaten) } }));
  best = merged.best ?? best;
  for (const k of merged.book) book.add(k);
  Object.assign(found, merged.found);
  store.set('jr-book', [...book]);
  saveFound();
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
function playSeed() {
  const seed = $('seedInput').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!seed) { $('seedErr').textContent = 'Type a seed: letters and numbers.'; return; }
  newGame(false, seed);
}
$('seedInput').addEventListener('keydown', e => { if (e.key === 'Enter') playSeed(); });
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
  if (b.dataset.chapter) { sfx.click(); return openBook(b.dataset.chapter); }
  if (b.dataset.page != null) { sfx.click(); return openBook(ui.chapter, b.dataset.page); }
  if (b.dataset.hero) return startRun(b.dataset.hero);
  if (b.dataset.mas) { store.set('jr-masPick', Math.max(0, Math.min(masOpen(), masPicked() + Number(b.dataset.mas)))); sfx.click(); return drawMas(); }
  const a = b.dataset.action;
  if (a === 'new') newGame(false);
  else if (a === 'daily') newGame(true);
  else if (a === 'continue') continueGame();
  else if (a === 'again') { run = null; newGame(ui.lastDaily); }
  else if (a === 'resume') resume();
  else if (a === 'menu') toMenu();
  else if (a === 'settings') showScreen('settings', true);
  else if (a === 'howto') showScreen('howto', true);
  else if (a === 'book') openBook();
  else if (a === 'board') openBoard();
  else if (a === 'closeDeck') closeDeck();
  else if (a === 'signin') signIn();
  else if (a === 'signout') account.signOut();
  else if (a === 'rename') openName();
  else if (a === 'saveName') saveName();
  else if (a === 'seed') { showScreen('seedScreen', true); $('seedErr').textContent = "Seeded runs don't go on the leaderboard."; $('seedInput').focus({ preventScroll: true }); }
  else if (a === 'seedGo') playSeed();
  else if (a === 'back') back();
});
$('tip').addEventListener('click', e => { const b = e.target.closest('[data-read]'); if (b) readAbout(...b.dataset.read.split(':')); });
$('game').addEventListener('click', e => {
  if (eatClick) { eatClick = false; return; } // the click a drag leaves behind isn't a tap
  if (app.state !== 'run') return;
  const b = e.target.closest('button');
  if (!b) {
    if (!e.target.closest('summary')) $('stage').querySelector('.maphelp[open]')?.removeAttribute('open'); // a tap anywhere else closes the map key
    if (C && ui.tea != null) { ui.tea = null; render(); } // tapping away puts the tea down
    else if (C && e.target.closest('#field') && sel != null) { // tapping the open field plays a card that needs no target
      if (!needsTarget(C.hand[sel])) return playSelected(false);
      sel = null;
      render();
    } else if (C && ui.info) { ui.info = null; render(); }
    return;
  }
  const d = b.dataset, a = d.action;
  if (a === 'pause') return pauseGame();
  if (a === 'deck') return openDeck('deck');
  if (d.tea != null) return tapTea(Number(d.tea));
  if (d.charm) { const ch = CHARMS[d.charm]; placeTip(`<b>${ch.name}</b><br>${charmLine(d.charm)}<button class="readon" data-read="charms:${d.charm}">Read its page</button>`, b, true); tipTimer = setTimeout(() => placeTip(null), 5000); return; }
  if (d.offer != null) return chooseOffer(Number(d.offer));
  if (C) {
    if (d.hand != null) return select(Number(d.hand));
    if (d.unit != null) return tapUnit(d.unit);
    if (d.pile) return openDeck(d.pile);
    if (a === 'end') return endPlayerTurn();
    return;
  }
  if (d.node) return goNode(Number(d.node));
  if (d.take) return lookAt(d.take);
  if (a === 'lookTake') return takeLooked();
  if (a === 'lookBack') return closeLook();
  if (d.swap != null) { if (swapTea(run, Number(d.swap))) { sfx.pan(4); toast(`<b>${TEAS[run.reward.tea].name}</b> is in your bag.`); teaHint(); render(); } return; }
  if (d.buytea != null) return buy('teas', Number(d.buytea));
  if (d.opt) return chooseOption(Number(d.opt));
  if (d.buy) return lookAt(run.shop.cards[d.buy].id, Number(d.buy));
  if (d.buycharm) return buy('charms', Number(d.buycharm));
  if (d.pick) { ui.pickSel = Number(d.pick); sfx.click(); return render(); }
  if (a === 'skip') { skipCards(run); ui.result = null; return render(); }
  if (a === 'resultOk') { ui.result = null; return render(); }
  if (a === 'pickOk') return pickOk();
  if (a === 'pickCancel') return pickCancel();
  if (a === 'rest') { const h = Math.min(restHeal(run), run.maxHp - run.hp); rest(run); run.room = null; toast(`You rest and heal ${h} HP.`); jingle([523, 659, 784], 120); return render(); }
  if (a === 'practise') { ui.pick = 'upgrade'; return render(); }
  if (a === 'grave' && visitGrave(run)) { run.room = null; meet('sara'); jingle([392, 523, 659, 784], 150); render(); return story('sara', () => { toast("<b>Sara's Salt</b>: one of the three gifts."); newPages(); }); }
  if (a === 'shopRemove') { if (run.gold < run.removeCost) { buzz(30); return toast("You don't have enough gold."); } ui.pick = 'shopRemove'; return render(); }
  if (a === 'leave') { run.room = null; run.shop = null; return render(); }
  if (a === 'chestOk') { run.chest = null; return render(); }
  if (a === 'nextAct') { nextAct(run); Object.assign(run, { midnight: false, toldMidnight: false, path: [], room: null }); jingle([392, 523, 659, 784], 110); render(); return actCard(); }
  if (a === 'nextNight') { nextNight(run); Object.assign(run, { dawn: false, toldDawn: false, masNew: 0, path: [], room: null }); jingle([523, 659, 784, 1047, 1319], 90); render(); return actCard(); }
  if (a === 'home') return gameOver(true);
});
// ---------- Drag a card onto a jumbie (touch or mouse). A tap that doesn't move still lifts the card, as before. ----------
let drag = null, eatClick = false;
const unlight = () => document.querySelectorAll('.drop').forEach(x => x.classList.remove('drop'));
// Where card i dropped at (x, y) lands: a jumbie's index, 'field' for a card that needs no target, or null (back to the hand).
function dropAt(x, y, i) {
  const f = $('field')?.getBoundingClientRect();
  if (!f || y < f.top || y > f.bottom) return null;
  if (!needsTarget(C.hand[i])) return 'field';
  if (x < unitEl('p').getBoundingClientRect().right) return null;
  let best = null, bd = Infinity; // ponytail: the nearest jumbie by x, so a sloppy drop still lands (they stand in one row)
  for (const e of alive(C)) {
    const r = unitEl(e.i).getBoundingClientRect(), d = Math.abs(x - (r.left + r.width / 2));
    if (d < bd) [best, bd] = [e.i, d];
  }
  return best != null && guarded(C, C.enemies[best]) ? 'walled' : best; // its minions stand in the way
}
$('stage').addEventListener('pointerdown', e => {
  if (drag) dropCard(null);
  const el = e.target.closest('#hand .card');
  if (el && C && !busy && app.state === 'run' && C.phase === 'player' && !C.over) drag = { i: Number(el.dataset.hand), x: e.clientX, y: e.clientY, id: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    if (busy || app.state !== 'run' || !canPlay(C, drag.i)) { drag = null; return; } // the tap that follows says why
    const r = document.querySelector(`#hand [data-hand="${drag.i}"]`).getBoundingClientRect();
    sel = drag.i;
    ui.info = null;
    sfx.lift();
    render(); // shows the card's text and lights up the jumbies it can hit
    document.querySelector(`#hand [data-hand="${drag.i}"]`).style.visibility = 'hidden';
    const box = document.createElement('div');
    box.innerHTML = cardHtml(C.hand[drag.i], { C });
    const g = box.firstElementChild;
    g.classList.add('drag');
    Object.assign(g.style, { width: `${r.width}px`, height: `${r.height}px` });
    $('fx').append(g);
    Object.assign(drag, { ghost: g, home: r, ox: drag.x - r.left, oy: drag.y - r.top });
    placeTip(null); // the card in your hand is the readout while you drag
  }
  Object.assign(drag.ghost.style, { left: `${e.clientX - drag.ox}px`, top: `${e.clientY - drag.oy}px` });
  const t = dropAt(e.clientX, e.clientY, drag.i);
  if (t === drag.t) return;
  drag.t = t;
  unlight();
  if (t != null && t !== 'walled') (t === 'field' ? $('field') : unitEl(t)).classList.add('drop');
  drag.ghost.classList.toggle('hot', t != null && t !== 'walled');
});
addEventListener('pointerup', e => { if (drag?.id === e.pointerId) dropCard(drag.ghost ? dropAt(e.clientX, e.clientY, drag.i) : null); });
addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) dropCard(null); });
// Plays the dragged card on target t, or springs it back into the hand.
function dropCard(t) {
  const d = drag;
  drag = null;
  if (!d?.ghost) return; // a plain tap: the click handler takes it
  eatClick = true;
  if (t === 'walled') { t = null; if (C) walled(bosses(C).find(e => guarded(C, e))); }
  unlight();
  const s = d.ghost.style, r = { left: parseFloat(s.left), top: parseFloat(s.top), width: d.home.width, height: d.home.height };
  if (t != null && C && !busy && app.state === 'run' && canPlay(C, d.i)) { d.ghost.remove(); return play(d.i, t === 'field' ? null : t, r); }
  sfx.back();
  d.ghost.classList.remove('hot');
  d.ghost.animate([{ left: s.left, top: s.top }, { left: `${d.home.left}px`, top: `${d.home.top}px` }], { duration: T(180), easing: 'ease-out', fill: 'forwards' }).onfinish = () => {
    d.ghost.remove();
    if (!C || busy) return;
    sel = null;
    render();
  };
}
// A card aimed at a boss whose minions still stand: it can't get through.
function walled(boss) {
  const g = alive(C).filter(e => guardsBoss(C, e)), n = g.length;
  buzz(30);
  toast(`The ${boss.name} is behind its ${g[0].name}${n > 1 ? 's' : ''}: cut ${n > 1 ? 'them' : 'it'} down first.`);
}
function tapUnit(key) {
  if (busy) return;
  const u = key === 'p' ? C.p : C.enemies[Number(key)];
  if (ui.tea != null && C.phase === 'player' && !u.isPlayer && !u.dead && teaAims(C.teas[ui.tea])) return guarded(C, u) ? walled(u) : drinkTea(ui.tea, u.i);
  ui.tea = null;
  if (sel != null && !busy && C.phase === 'player' && canPlay(C, sel)) {
    if (needsTarget(C.hand[sel]) && !u.isPlayer && guarded(C, u)) return walled(u);
    if (!u.isPlayer && !u.dead) return playSelected(false, needsTarget(C.hand[sel]) ? u.i : null);
    if (!needsTarget(C.hand[sel])) return playSelected(false);
  }
  sel = null;
  ui.info = ui.info?.at === key || u.dead ? null : { at: key, html: unitTip(u) };
  render();
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (app.state === 'talk') {
    if (k === 'escape') talking?.close();
    else if (k === 'enter' || k === ' ') { e.preventDefault(); talking?.next(); }
    return;
  }
  if (k === 'escape' && app.state === 'run' && ui.look) return closeLook();
  if (k === 'escape' || k === 'p') {
    if (app.state === 'run') { e.preventDefault(); return pauseGame(); }
    if (k === 'escape' && !$('book').hidden) { e.preventDefault(); return back(); }
    if (k === 'escape' && app.state === 'paused' && !$('pause').hidden) return resume();
    if (k === 'escape' && app.state === 'sheet') return closeDeck();
    return;
  }
  if (app.state !== 'run' || !C || e.target.tagName === 'INPUT') return;
  ui.kb = true;
  if (/^[0-9]$/.test(k)) { select((Number(k) + 9) % 10); return; }
  if (k === 'e') return endPlayerTurn();
  if (k === 'enter' && sel != null) { e.preventDefault(); return playSelected(true); }
  if ((k === 'arrowleft' || k === 'arrowright') && targets(C).length > 1) {
    const ids = targets(C).map(x => x.i), j = ids.indexOf(aim);
    aim = ids[(j + (k === 'arrowright' ? 1 : ids.length - 1)) % ids.length] ?? ids[0];
    e.preventDefault();
    render();
  }
});
addEventListener('pointerdown', () => { ui.kb = false; eatClick = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
// Only a change in width redraws (phones resize the height whenever the address bar slides, which would jump the map).
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; if (app.state === 'run' && run && !busy) render(); });
for (const id of ['sound', 'vibrate', 'fast']) {
  $(id).checked = settings[id];
  $(id).addEventListener('change', e => { settings[id] = e.target.checked; saveSettings(); });
}

document.querySelector('#main .gear').innerHTML = ICON.gear;
updateMain();
showScreen('main');
// For the playtest (tools/playtest.js): read-only peeks at the state.
$('iconCredit').textContent = PIC_CREDIT.join(', ').replace(/, ([^,]*)$/, ' and $1'); // every icon artist, from tools/icons.js
window.jr = { get run() { return run; }, get C() { return C; }, get busy() { return busy; }, get state() { return app.state; } };
