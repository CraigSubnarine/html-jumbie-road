// Jumbie Road: all the game's content as data. Plain script (globals), loaded first; rules.js reads it, and
// tools/check.js loads it in Node. Numbers here are the tuning knobs.

const HERO = { name: 'Moko Jumbie', hp: 70, beats: 3, draw: 5, deck: ['kick', 'kick', 'kick', 'kick', 'kick', 'sway', 'sway', 'sway', 'sway', 'pinch'], charm: 'beads' };

// Card ops (run in order by rules.js `runOps`):
//   dmg (+hits, all, random)   damage to the target (or every / a random enemy); Might, Shaken and Salted apply
//   guard, heal, draw, beats    for you
//   salted / shaken / burn      applied to the target (or `all` enemies)
//   might                        for you
//   dmgGuard                     deal damage equal to your Guard
//   power: [key, n]              a lasting effect for this fight (POWERS below)
// `rhythm` ops run too when this is the 3rd (or later) card you play this turn. `up` overrides fields when upgraded.
const CARDS = {
  // Starter
  kick:    { name: 'Stilt Kick', rarity: 'starter', type: 'attack', cost: 1, icon: 'kick', ops: [{ dmg: 6 }], up: { ops: [{ dmg: 9 }] } },
  sway:    { name: 'Sway', rarity: 'starter', type: 'skill', cost: 1, icon: 'guard', ops: [{ guard: 5 }], up: { ops: [{ guard: 8 }] } },
  pinch:   { name: 'Pinch of Salt', rarity: 'starter', type: 'attack', cost: 2, icon: 'salt', ops: [{ dmg: 8 }, { salted: 2 }], up: { ops: [{ dmg: 10 }, { salted: 3 }] } },
  // Common
  highStep:  { name: 'High Step', rarity: 'common', type: 'attack', cost: 1, icon: 'kick', ops: [{ dmg: 9 }], up: { ops: [{ dmg: 12 }] } },
  stride:    { name: 'Long Stride', rarity: 'common', type: 'attack', cost: 1, icon: 'foot', ops: [{ dmg: 5 }, { draw: 1 }], up: { ops: [{ dmg: 8 }, { draw: 1 }] } },
  ribbons:   { name: 'Ribbon Twirl', rarity: 'common', type: 'attack', cost: 1, icon: 'sweep', ops: [{ dmg: 4, all: true }], up: { ops: [{ dmg: 7, all: true }] } },
  towerOver: { name: 'Tower Over', rarity: 'common', type: 'skill', cost: 1, icon: 'mask', ops: [{ guard: 6 }, { shaken: 1 }], up: { ops: [{ guard: 8 }, { shaken: 2 }] } },
  torch:     { name: 'Flambeau Swing', rarity: 'common', type: 'attack', cost: 1, icon: 'fire', ops: [{ dmg: 5 }, { burn: 3 }], up: { ops: [{ dmg: 6 }, { burn: 5 }] } },
  stomp:     { name: 'Stomp', rarity: 'common', type: 'attack', cost: 2, icon: 'foot', ops: [{ dmg: 12 }], rhythm: [{ dmg: 6 }], up: { ops: [{ dmg: 15 }], rhythm: [{ dmg: 8 }] } },
  backStep:  { name: 'Back Pedal', rarity: 'common', type: 'skill', cost: 1, icon: 'guard', ops: [{ guard: 7 }], rhythm: [{ draw: 1 }], up: { ops: [{ guard: 10 }] } },
  drumroll:  { name: 'Drumroll', rarity: 'common', type: 'skill', cost: 0, icon: 'drum', ops: [{ draw: 1 }], up: { ops: [{ draw: 2 }] } },
  saltLine:  { name: 'Salt Line', rarity: 'common', type: 'skill', cost: 1, icon: 'salt', ops: [{ guard: 4 }, { salted: 1, all: true }], up: { ops: [{ guard: 6 }, { salted: 2, all: true }] } },
  quickFeet: { name: 'Quick Feet', rarity: 'common', type: 'attack', cost: 0, icon: 'foot', ops: [{ dmg: 3 }], rhythm: [{ dmg: 3 }], up: { ops: [{ dmg: 4 }], rhythm: [{ dmg: 4 }] } },
  shakeDown: { name: 'Shake Down', rarity: 'common', type: 'attack', cost: 1, icon: 'kick', ops: [{ dmg: 4, hits: 2 }], up: { ops: [{ dmg: 6, hits: 2 }] } },
  // Uncommon
  panRoll:   { name: 'Pan Roll', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'drum', ops: [{ dmg: 3, hits: 3 }], up: { ops: [{ dmg: 4, hits: 3 }] } },
  jabWhip:   { name: 'Jab Whip', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'whip', ops: [{ dmg: 7 }, { salted: 1 }, { shaken: 1 }], up: { ops: [{ dmg: 9 }, { salted: 2 }, { shaken: 1 }] } },
  sweep:     { name: 'Stilt Sweep', rarity: 'uncommon', type: 'attack', cost: 2, icon: 'sweep', ops: [{ dmg: 10, all: true }], up: { ops: [{ dmg: 14, all: true }] } },
  spirit:    { name: 'Carnival Spirit', rarity: 'uncommon', type: 'power', cost: 2, icon: 'spirit', ops: [{ power: ['spirit', 1] }], up: { cost: 1 } },
  section:   { name: 'Rhythm Section', rarity: 'uncommon', type: 'power', cost: 1, icon: 'note', ops: [{ power: ['section', 4] }], up: { ops: [{ power: ['section', 6] }] } },
  bushBath:  { name: 'Bush Bath', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'heart', fade: true, ops: [{ heal: 5 }], up: { ops: [{ heal: 8 }] } },
  lantern:   { name: 'Lantern Glow', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'lantern', ops: [{ guard: 8 }, { draw: 1 }], up: { ops: [{ guard: 11 }, { draw: 1 }] } },
  costume:   { name: 'Mas Costume', rarity: 'uncommon', type: 'skill', cost: 2, icon: 'mask', ops: [{ guard: 15 }], up: { ops: [{ guard: 20 }] } },
  fireBreath:{ name: 'Fire Breath', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'fire', ops: [{ burn: 6 }], up: { ops: [{ burn: 9 }] } },
  surge:     { name: 'Crowd Surge', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'beats', fade: true, ops: [{ beats: 2 }], up: { cost: 0 } },
  robberTalk:{ name: 'Robber Talk', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'tale', fade: true, ops: [{ shaken: 2, all: true }], up: { ops: [{ shaken: 3, all: true }] } },
  // Rare
  jouvert:   { name: "J'ouvert Morning", rarity: 'rare', type: 'attack', cost: 3, icon: 'sun', fade: true, ops: [{ dmg: 24, all: true }], up: { ops: [{ dmg: 32, all: true }] } },
  blessing:  { name: "Moko's Blessing", rarity: 'rare', type: 'power', cost: 2, icon: 'spirit', ops: [{ power: ['blessing', 5] }], up: { ops: [{ power: ['blessing', 7] }] } },
  saltEarth: { name: 'Salt the Earth', rarity: 'rare', type: 'skill', cost: 1, icon: 'salt', ops: [{ salted: 3, all: true }], rhythm: [{ salted: 2, all: true }], up: { ops: [{ salted: 4, all: true }], rhythm: [{ salted: 3, all: true }] } },
  steelBand: { name: 'Steel Band', rarity: 'rare', type: 'power', cost: 3, icon: 'note', ops: [{ power: ['band', 2] }], up: { cost: 2 } },
  giantStep: { name: 'Giant Step', rarity: 'rare', type: 'attack', cost: 2, icon: 'foot', ops: [{ dmgGuard: true }], up: { cost: 1 } },
  fireDance: { name: 'Fire Dance', rarity: 'rare', type: 'power', cost: 1, icon: 'fire', ops: [{ power: ['fireDance', 1] }, { burn: 3, all: true }], up: { ops: [{ power: ['fireDance', 1] }, { burn: 6, all: true }] } },
  // Not offered as rewards: added by enemies and events.
  lured:     { name: 'Lured', rarity: 'status', type: 'curse', cost: null, icon: 'eye', unplayable: true, fadeAtEnd: true, text: "Can't be played. Fades at the end of your turn." },
  riverCurse:{ name: "River's Grudge", rarity: 'curse', type: 'curse', cost: null, icon: 'wave', unplayable: true, text: "Can't be played. Stays in your deck." },
};

// Lasting effects from power cards. n = their strength (stacks if played twice).
const POWERS = {
  spirit:    { name: 'Carnival Spirit', text: n => `Gain ${n} Might at the start of each turn.` },
  section:   { name: 'Rhythm Section', text: n => `Your 3rd card each turn gives you ${n} Guard.` },
  blessing:  { name: "Moko's Blessing", text: n => `Gain ${n} Guard at the start of each turn.` },
  band:      { name: 'Steel Band', text: n => `Every card you play deals ${n} damage to a random enemy.` },
  fireDance: { name: 'Fire Dance', text: () => "Burn on enemies doesn't go down." },
};

// What each keyword means, shown when you lift a card that uses it.
const KEYWORDS = {
  Guard: 'Blocks damage until your next turn.',
  Salted: 'Takes 50% more damage from attacks. Goes down by 1 each turn.',
  Shaken: 'Deals 25% less attack damage. Goes down by 1 each turn.',
  Might: 'Each point adds 1 damage to every hit. Lasts the whole fight.',
  Burn: 'Loses that much HP at the start of each turn, then Burn goes down by 1.',
  Rhythm: 'Bonus when this is the 3rd (or later) card you play this turn.',
  Fade: 'Gone for the rest of this fight once played.',
  Beats: 'Your energy: you get 3 each turn to spend on cards.',
};

// Charms (relics). Effects live in rules.js, keyed by these names.
const CHARMS = {
  beads:    { name: 'Jumbie Beads', icon: 'beads', text: 'At the start of each fight, every enemy is Salted 1.' },
  cocoaTea: { name: 'Cocoa Tea', icon: 'cup', text: 'Heal 5 HP after each fight.' },
  blue:     { name: 'Washing Blue', icon: 'blue', text: 'Start each fight with 8 Guard.' },
  flambeau: { name: 'Flambeau', icon: 'fire', text: 'At the start of each fight, every enemy gets 3 Burn.' },
  steelpan: { name: 'Steelpan', icon: 'pan', text: 'Draw a card when you reach Rhythm (your 3rd card in a turn).' },
  tamboo:   { name: 'Tamboo Bamboo', icon: 'bamboo', text: 'Your first turn in each fight has 1 extra Beat.' },
  calabash: { name: 'Calabash', icon: 'gourd', text: '+10 max HP.' },
  cutlass:  { name: 'Cutlass', icon: 'blade', text: 'Start each fight with 1 Might.' },
  bullHorn: { name: "Papa Bois' Horn", icon: 'horn', text: 'At the start of each fight, every enemy is Shaken 1.' },
  coconut:  { name: 'Coconut Water', icon: 'coconut', text: "Resting at Tantie's Porch heals 15 more HP." },
  mauby:    { name: 'Mauby Bark', icon: 'leaf', text: 'Gain 25% more gold.' },
  saltPouch:{ name: 'Salt Pouch', icon: 'salt', text: 'Whenever you make an enemy Salted, add 1 more.' },
};

// Enemy moves use the same ops, aimed at you: dmg (+hits), guard, might (for itself), salted / shaken / burn (on you),
// heal (itself), addCard: [card, n] (into your draw pile). Each enemy either cycles through `cycle` after its `first`
// move, or picks from `weights` (never the same move three times in a row). Intents show before you act.
const ENEMIES = {
  douen: { name: 'Douen', art: 'douen', hp: [14, 18], weights: { scratch: 0.65, call: 0.35 },
    moves: { scratch: { name: 'Scratch', ops: [{ dmg: 6 }] }, call: { name: 'Calls Your Name', ops: [{ dmg: 3 }, { shaken: 1 }] } } },
  bird: { name: 'Jumbie Bird', art: 'bird', hp: [32, 36], first: 'omen', cycle: ['peck', 'peck', 'omen'],
    moves: { peck: { name: 'Peck', ops: [{ dmg: 8 }] }, omen: { name: 'Death Omen', ops: [{ salted: 2 }] } } },
  duppy: { name: 'Duppy', art: 'duppy', hp: [28, 32], weights: { chill: 0.6, drift: 0.4 },
    moves: { chill: { name: 'Cold Touch', ops: [{ dmg: 8 }, { shaken: 1 }] }, drift: { name: 'Drift Away', ops: [{ guard: 8 }, { might: 1 }] } } },
  bacoo: { name: 'Bacoo', art: 'bacoo', hp: [42, 46], weights: { pelt: 0.6, bottle: 0.4 },
    moves: { pelt: { name: 'Pelt Stones', ops: [{ dmg: 4, hits: 3 }] }, bottle: { name: 'Back in the Bottle', ops: [{ guard: 10 }, { might: 2 }] } } },
  calf: { name: 'Rolling Calf', art: 'calf', hp: [48, 52], first: 'eyes', cycle: ['charge', 'charge', 'eyes'],
    moves: { charge: { name: 'Charge', ops: [{ dmg: 13 }] }, eyes: { name: 'Fiery Eyes', ops: [{ burn: 4 }, { guard: 8 }] } } },
  lagahoo: { name: 'Lagahoo', art: 'lagahoo', hp: [88, 94], elite: true, first: 'shift', cycle: ['lash', 'coffin', 'lash', 'shift'],
    moves: { shift: { name: 'Shape-shift', ops: [{ might: 3 }] }, lash: { name: 'Chain Lash', ops: [{ dmg: 12 }] }, coffin: { name: 'Drag the Coffin', ops: [{ dmg: 8 }, { guard: 12 }] } } },
  diablesse: { name: 'La Diablesse', art: 'diablesse', hp: [86, 90], elite: true, first: 'beckon', weights: { hoof: 0.4, dance: 0.4, beckon: 0.2 },
    moves: { beckon: { name: 'Beckon', ops: [{ addCard: ['lured', 2] }, { might: 1 }] }, hoof: { name: 'Hoof Kick', ops: [{ dmg: 16 }] }, dance: { name: 'Swirling Dance', ops: [{ dmg: 6, hits: 2 }] } } },
  soucouyant: { name: 'Soucouyant', art: 'soucouyant', hp: [170, 170], boss: true, saltX2: true, first: 'hex', cycle: ['claw', 'cackle', 'claw', 'hex'],
    moves: { hex: { name: 'Old Hex', ops: [{ salted: 2 }, { shaken: 1 }] }, claw: { name: 'Claw', ops: [{ dmg: 12 }] }, cackle: { name: 'Cackle', ops: [{ guard: 14 }, { might: 1 }] } },
    // At half health she sheds her skin and flies as a ball of fire.
    phase2: { at: 0.5, name: 'Soucouyant (Fireball)', art: 'fireball', first: 'fireball', cycle: ['blaze', 'suck', 'fireball'],
      moves: { fireball: { name: 'Fireball', ops: [{ dmg: 11 }, { burn: 3 }] }, blaze: { name: 'Blaze', ops: [{ dmg: 4, hits: 3 }] }, suck: { name: 'Blood Suck', ops: [{ dmg: 9 }, { heal: 8 }] } } },
    taunts: ['Ah smell sweet blood on the road tonight...', 'Yuh salt cyah hold me! Watch me shed this skin!'] },
};

const ACT = {
  name: 'The Village Road', floors: 12,
  early: [['douen', 'douen'], ['bird'], ['duppy']], // the first 3 fights
  normal: [['bacoo'], ['calf'], ['douen', 'bird'], ['duppy', 'duppy'], ['douen', 'douen', 'douen'], ['bird', 'duppy']],
  elites: [['lagahoo'], ['diablesse']],
  boss: ['soucouyant'],
};

// Folklore encounters (the ? on the map). Outcomes are ops for rules.js `eventOutcome`:
// gold, hp (lose or heal), maxHp, charm, remove (pick a card to remove), upgrade (a random card), addCard, rareCard
// (pick 1 of 3 rares), nextFight (statuses on the next fight's enemies), gamble: [chance, win, lose].
const EVENTS = {
  papaBois: { title: 'Papa Bois', art: 'papaBois',
    text: 'An old man with goat hooves and leaves in his beard blocks the path. The forest is his, and so are its animals.',
    options: [
      { label: 'Greet him: "Bonjour, vieux papa"', note: '+8 max HP', out: { maxHp: 8 } },
      { label: 'Ask for his horn', note: "Get Papa Bois' Horn. Lose 10 HP", out: { charm: 'bullHorn', hp: -10 } },
    ] },
  crossroads: { title: 'The Crossroads', art: 'rice',
    text: 'Midnight at the crossroads, and a sack of rice sits in the dust. Every jumbie must stop and count each grain.',
    options: [
      { label: 'Scatter it behind you', note: 'Enemies in your next fight start Shaken 2', out: { nextFight: { shaken: 2 } } },
      { label: 'Sell it at the market', note: '+40 gold', out: { gold: 40 } },
    ] },
  anansi: { title: "Anansi's Bargain", art: 'anansi',
    text: 'A spider with a man\'s grin drops on a thread. "A little trade, friend? Anansi always fair."',
    options: [
      { label: 'Trade a card', note: 'Remove a card from your deck', out: { remove: true } },
      { label: 'Trade 50 gold', note: 'Get a random charm', need: { gold: 50 }, out: { gold: -50, charm: 'random' } },
      { label: 'Keep walking', note: 'Nothing happens', out: {} },
    ] },
  wake: { title: 'Nine-Night', art: 'wake',
    text: 'Lamps and singing at a wake. Someone hands you a plate and pulls up a chair at the domino table.',
    options: [
      { label: 'Join the singing', note: 'Heal 15 HP', out: { hp: 15 } },
      { label: 'Play dominoes', note: 'Even odds: win 60 gold or lose 25', out: { gamble: [0.5, { gold: 60 }, { gold: -25 }] } },
    ] },
  mamaDlo: { title: "Mama D'Glo", art: 'mamaDlo',
    text: 'A woman with an anaconda\'s tail rises from the river, gold bangles shining. Gold glints on the bank behind her.',
    options: [
      { label: 'Shoe in hand, walk home backwards', note: 'Upgrade a random card', out: { upgrade: true } },
      { label: 'Grab the gold', note: "+75 gold. Add River's Grudge (a curse) to your deck", out: { gold: 75, addCard: 'riverCurse' } },
    ] },
  silkCotton: { title: 'The Silk Cotton Tree', art: 'tree',
    text: 'Jumbies whisper from the roots of a giant silk cotton tree. They offer to teach you something old.',
    options: [
      { label: 'Listen', note: 'Lose 8 HP. Pick a rare card', out: { hp: -8, rareCard: true } },
      { label: 'Hurry past', note: 'Nothing happens', out: {} },
    ] },
};

// Map, rewards, shop and score tuning.
const TUNE = {
  mapCols: 4, mapPaths: 4,
  // Room odds on the free rows (row 0 is always a fight, the middle row a chest, the last row a rest).
  rooms: { fight: 0.5, event: 0.22, elite: 0.12, rest: 0.1, shop: 0.06 },
  gold: { fight: [12, 18], elite: [30, 40], boss: [100, 100] },
  rarity: { fight: { rare: 0.03, uncommon: 0.35 }, elite: { rare: 0.1, uncommon: 0.4 }, boss: { rare: 1, uncommon: 0 } },
  rareStep: 0.01, // the rare chance rises this much after each offer without a rare, and resets when one shows
  price: { common: [45, 55], uncommon: [70, 80], rare: [140, 160], charm: [150, 210], remove: 75, removeStep: 25 },
  rest: 0.3, // share of max HP healed
  nightScale: 0.2, // enemy HP and damage +20% for each night after the first
  score: { floor: 10, fight: 25, elite: 75, boss: 400, perfect: 15, nightMult: 0.5 },
};
