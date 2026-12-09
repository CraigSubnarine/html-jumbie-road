// Jumbie Road: all the game's content as data. Plain script (globals), loaded first; rules.js reads it, and
// tools/check.js loads it in Node. Numbers here are the tuning knobs.

// The heroes (story: ../jumbie-road-story.md). `unlock`: the story scene that unlocks one (STORY key, once seen).
// `art` is the ART key, and the key is also who talks (PEOPLE) and the Folklore Book page.
const HEROES = {
  moko: { name: 'Moko Jumbie', role: 'The Protector', art: 'hero', hp: 70, beats: 3, draw: 5, charm: 'beads', rhythm: true,
    deck: ['kick', 'kick', 'kick', 'kick', 'kick', 'sway', 'sway', 'sway', 'sway', 'pinch'],
    blurb: 'Rhythm, Salt and Guard. Tall enough to see the jumbies coming.',
    ending: "The Moko Jumbie strides home over the J'ouvert crowd with mud on his stilts. He leans them on Tantie's porch and sleeps till next Carnival." },
  robber: { name: 'Midnight Robber', role: 'The Talker', art: 'robber', hp: 66, beats: 3, draw: 5, charm: 'hat', rob: 5,
    deck: ['capGun', 'capGun', 'capGun', 'capGun', 'cape', 'cape', 'cape', 'cape', 'bigTalk', 'bigTalk'],
    unlock: 'soucouyantBeaten', locked: 'Beat the Soucouyant to unlock him.',
    blurb: 'Boast, then pay out: at 5, your next attack deals double and Shakes every jumbie. Each killing blow robs 5 gold.',
    ending: 'The Midnight Robber walks home at sunrise, whistle blowing, pockets full. By next Carnival the story of this night is twice as long.' },
};

// Card ops (run in order by rules.js `runOps`):
//   dmg (+hits, all, random)   damage to the target (or every / a random enemy); Might, Shaken and Salted apply
//   guard, heal, draw, beats    for you
//   salted / shaken / burn      applied to the target (or `all` enemies)
//   might, boast                 for you
//   dmgGuard                     deal damage equal to your Guard
//   dmgBoast: n                  deal n for each Boast you have
//   power: [key, n]              a lasting effect for this fight (POWERS below)
// `rhythm` ops run too when this is the 3rd (or later) card you play this turn. `up` overrides fields when upgraded.
// `hero`: only that hero is offered it (no `hero`: everyone).
const CARDS = {
  // Starter
  kick:    { name: 'Stilt Kick', rarity: 'starter', type: 'attack', cost: 1, icon: 'kick', ops: [{ dmg: 6 }], up: { ops: [{ dmg: 9 }] } },
  sway:    { name: 'Sway', rarity: 'starter', type: 'skill', cost: 1, icon: 'guard', ops: [{ guard: 5 }], up: { ops: [{ guard: 8 }] } },
  pinch:   { name: 'Pinch of Salt', rarity: 'starter', type: 'attack', cost: 2, icon: 'salt', ops: [{ dmg: 8 }, { salted: 2 }], up: { ops: [{ dmg: 10 }, { salted: 3 }] } },
  // Common
  highStep:  { name: 'High Step', hero: 'moko', rarity: 'common', type: 'attack', cost: 1, icon: 'kick', ops: [{ dmg: 9 }], up: { ops: [{ dmg: 12 }] } },
  stride:    { name: 'Long Stride', hero: 'moko', rarity: 'common', type: 'attack', cost: 1, icon: 'foot', ops: [{ dmg: 5 }, { draw: 1 }], up: { ops: [{ dmg: 8 }, { draw: 1 }] } },
  ribbons:   { name: 'Ribbon Twirl', hero: 'moko', rarity: 'common', type: 'attack', cost: 1, icon: 'sweep', ops: [{ dmg: 4, all: true }], up: { ops: [{ dmg: 7, all: true }] } },
  towerOver: { name: 'Tower Over', hero: 'moko', rarity: 'common', type: 'skill', cost: 1, icon: 'mask', ops: [{ guard: 6 }, { shaken: 1 }], up: { ops: [{ guard: 8 }, { shaken: 2 }] } },
  torch:     { name: 'Flambeau Swing', rarity: 'common', type: 'attack', cost: 1, icon: 'fire', ops: [{ dmg: 5 }, { burn: 3 }], up: { ops: [{ dmg: 6 }, { burn: 5 }] } },
  stomp:     { name: 'Stomp', hero: 'moko', rarity: 'common', type: 'attack', cost: 2, icon: 'foot', ops: [{ dmg: 12 }], rhythm: [{ dmg: 6 }], up: { ops: [{ dmg: 15 }], rhythm: [{ dmg: 8 }] } },
  backStep:  { name: 'Back Pedal', hero: 'moko', rarity: 'common', type: 'skill', cost: 1, icon: 'guard', ops: [{ guard: 7 }], rhythm: [{ draw: 1 }], up: { ops: [{ guard: 10 }] } },
  drumroll:  { name: 'Drumroll', rarity: 'common', type: 'skill', cost: 0, icon: 'drum', ops: [{ draw: 1 }], up: { ops: [{ draw: 2 }] } },
  saltLine:  { name: 'Salt Line', rarity: 'common', type: 'skill', cost: 1, icon: 'salt', ops: [{ guard: 4 }, { salted: 1, all: true }], up: { ops: [{ guard: 6 }, { salted: 2, all: true }] } },
  quickFeet: { name: 'Quick Feet', hero: 'moko', rarity: 'common', type: 'attack', cost: 0, icon: 'foot', ops: [{ dmg: 3 }], rhythm: [{ dmg: 3 }], up: { ops: [{ dmg: 4 }], rhythm: [{ dmg: 4 }] } },
  shakeDown: { name: 'Shake Down', hero: 'moko', rarity: 'common', type: 'attack', cost: 1, icon: 'kick', ops: [{ dmg: 4, hits: 2 }], up: { ops: [{ dmg: 6, hits: 2 }] } },
  // Uncommon
  panRoll:   { name: 'Pan Roll', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'drum', ops: [{ dmg: 3, hits: 3 }], up: { ops: [{ dmg: 4, hits: 3 }] } },
  jabWhip:   { name: 'Jab Whip', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'whip', ops: [{ dmg: 7 }, { salted: 1 }, { shaken: 1 }], up: { ops: [{ dmg: 9 }, { salted: 2 }, { shaken: 1 }] } },
  sweep:     { name: 'Stilt Sweep', hero: 'moko', rarity: 'uncommon', type: 'attack', cost: 2, icon: 'sweep', ops: [{ dmg: 10, all: true }], up: { ops: [{ dmg: 14, all: true }] } },
  spirit:    { name: 'Carnival Spirit', rarity: 'uncommon', type: 'power', cost: 2, icon: 'spirit', ops: [{ power: ['spirit', 1] }], up: { cost: 1 } },
  section:   { name: 'Rhythm Section', hero: 'moko', rarity: 'uncommon', type: 'power', cost: 1, icon: 'note', ops: [{ power: ['section', 4] }], up: { ops: [{ power: ['section', 6] }] } },
  bushBath:  { name: 'Bush Bath', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'heart', fade: true, ops: [{ heal: 5 }], up: { ops: [{ heal: 8 }] } },
  lantern:   { name: 'Lantern Glow', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'lantern', ops: [{ guard: 8 }, { draw: 1 }], up: { ops: [{ guard: 11 }, { draw: 1 }] } },
  costume:   { name: 'Mas Costume', rarity: 'uncommon', type: 'skill', cost: 2, icon: 'mask', ops: [{ guard: 15 }], up: { ops: [{ guard: 20 }] } },
  fireBreath:{ name: 'Fire Breath', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'fire', ops: [{ burn: 6 }], up: { ops: [{ burn: 9 }] } },
  surge:     { name: 'Crowd Surge', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'beats', fade: true, ops: [{ beats: 2 }], up: { cost: 0 } },
  robberTalk:{ name: 'Robber Talk', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'tale', fade: true, ops: [{ shaken: 2, all: true }], up: { ops: [{ shaken: 3, all: true }] } },
  // Rare
  jouvert:   { name: "J'ouvert Morning", rarity: 'rare', type: 'attack', cost: 3, icon: 'sun', fade: true, ops: [{ dmg: 24, all: true }], up: { ops: [{ dmg: 32, all: true }] } },
  blessing:  { name: "Moko's Blessing", hero: 'moko', rarity: 'rare', type: 'power', cost: 2, icon: 'spirit', ops: [{ power: ['blessing', 5] }], up: { ops: [{ power: ['blessing', 7] }] } },
  saltEarth: { name: 'Salt the Earth', hero: 'moko', rarity: 'rare', type: 'skill', cost: 1, icon: 'salt', ops: [{ salted: 3, all: true }], rhythm: [{ salted: 2, all: true }], up: { ops: [{ salted: 4, all: true }], rhythm: [{ salted: 3, all: true }] } },
  steelBand: { name: 'Steel Band', rarity: 'rare', type: 'power', cost: 3, icon: 'note', ops: [{ power: ['band', 2] }], up: { cost: 2 } },
  giantStep: { name: 'Giant Step', hero: 'moko', rarity: 'rare', type: 'attack', cost: 2, icon: 'foot', ops: [{ dmgGuard: true }], up: { cost: 1 } },
  fireDance: { name: 'Fire Dance', rarity: 'rare', type: 'power', cost: 1, icon: 'fire', ops: [{ power: ['fireDance', 1] }, { burn: 3, all: true }], up: { ops: [{ power: ['fireDance', 1] }, { burn: 6, all: true }] } },
  // The Midnight Robber. Boast builds up; at 5 his next attack pays out (double damage, every jumbie Shaken 1).
  capGun:     { name: 'Cap Gun', hero: 'robber', rarity: 'starter', type: 'attack', cost: 1, icon: 'gun', ops: [{ dmg: 6 }], up: { ops: [{ dmg: 9 }] } },
  cape:       { name: 'Swirl the Cape', hero: 'robber', rarity: 'starter', type: 'skill', cost: 1, icon: 'cape', ops: [{ guard: 5 }], up: { ops: [{ guard: 8 }] } },
  bigTalk:    { name: 'Big Talk', hero: 'robber', rarity: 'starter', type: 'skill', cost: 1, icon: 'shout', ops: [{ boast: 3 }, { guard: 3 }], up: { ops: [{ boast: 4 }, { guard: 5 }] } },
  whistle:    { name: 'Whistle Blast', hero: 'robber', rarity: 'common', type: 'attack', cost: 1, icon: 'whistle', ops: [{ dmg: 5 }, { boast: 1 }], up: { ops: [{ dmg: 8 }, { boast: 1 }] } },
  hearMe:     { name: 'Hear Me!', hero: 'robber', rarity: 'common', type: 'skill', cost: 0, icon: 'shout', ops: [{ boast: 1 }], up: { ops: [{ boast: 2 }] } },
  coffinStomp:{ name: 'Coffin Stomp', hero: 'robber', rarity: 'common', type: 'attack', cost: 2, icon: 'coffin', ops: [{ dmg: 12 }, { boast: 1 }], up: { ops: [{ dmg: 16 }, { boast: 1 }] } },
  moneyBox:   { name: 'Money Box', hero: 'robber', rarity: 'common', type: 'skill', cost: 1, icon: 'money', ops: [{ guard: 6 }, { boast: 1 }], up: { ops: [{ guard: 9 }, { boast: 1 }] } },
  thunderTalk:{ name: 'Thunder Talk', hero: 'robber', rarity: 'common', type: 'skill', cost: 1, icon: 'thunder', ops: [{ shaken: 1, all: true }, { boast: 1 }], up: { ops: [{ shaken: 2, all: true }, { boast: 1 }] } },
  quickDraw:  { name: 'Quick Draw', hero: 'robber', rarity: 'common', type: 'attack', cost: 0, icon: 'gun', ops: [{ dmg: 4 }], up: { ops: [{ dmg: 6 }] } },
  hatTip:     { name: 'Tip the Hat', hero: 'robber', rarity: 'common', type: 'skill', cost: 1, icon: 'hat', ops: [{ guard: 5 }, { draw: 1 }], up: { ops: [{ guard: 7 }, { draw: 1 }] } },
  cashIn:     { name: 'Cash In', hero: 'robber', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'money', ops: [{ dmgBoast: 3 }], up: { ops: [{ dmgBoast: 4 }] } },
  lightning:  { name: 'Lightning Is My Lamp', hero: 'robber', rarity: 'uncommon', type: 'attack', cost: 2, icon: 'lightning', ops: [{ dmg: 8, all: true }, { boast: 1 }], up: { ops: [{ dmg: 11, all: true }, { boast: 1 }] } },
  drumTalk:   { name: 'Thunder Is My Drum', hero: 'robber', rarity: 'uncommon', type: 'power', cost: 1, icon: 'drum', ops: [{ power: ['drum', 1] }], up: { cost: 0 } },
  tallTale:   { name: 'Tall Tale', hero: 'robber', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'scroll', fade: true, ops: [{ boast: 3 }, { draw: 1 }], up: { cost: 0 } },
  coffinLid:  { name: 'Coffin Lid', hero: 'robber', rarity: 'uncommon', type: 'skill', cost: 2, icon: 'coffin', ops: [{ guard: 13 }, { boast: 1 }], up: { ops: [{ guard: 18 }, { boast: 1 }] } },
  dareYou:    { name: 'I Dare You', hero: 'robber', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'skull', ops: [{ shaken: 2 }, { salted: 1 }, { boast: 1 }], up: { ops: [{ shaken: 3 }, { salted: 2 }, { boast: 1 }] } },
  kingRoad:   { name: 'King of the Road', hero: 'robber', rarity: 'rare', type: 'power', cost: 2, icon: 'crown', ops: [{ power: ['king', 1] }], up: { cost: 1 } },
  lastWord:   { name: 'The Last Word', hero: 'robber', rarity: 'rare', type: 'attack', cost: 3, icon: 'bolt', fade: true, ops: [{ dmg: 28 }], up: { ops: [{ dmg: 36 }] } },
  ledger:     { name: "The Devil's Ledger", hero: 'robber', rarity: 'rare', type: 'skill', cost: 1, icon: 'quill', fade: true, ops: [{ boast: 5 }], up: { cost: 0 } },
  // Not offered as rewards: added by enemies and events.
  lured:     { name: 'Lured', rarity: 'status', type: 'curse', cost: null, icon: 'eye', unplayable: true, fadeAtEnd: true, text: 'Unplayable\nGone at the end of your turn' },
  riverCurse:{ name: "River's Grudge", rarity: 'curse', type: 'curse', cost: null, icon: 'wave', unplayable: true, text: 'Unplayable\nStays in your deck' },
};

// Lasting effects from power cards. n = their strength (stacks if played twice).
const POWERS = {
  spirit:    { name: 'Carnival Spirit', text: n => `Each turn: Might +${n}` },
  section:   { name: 'Rhythm Section', text: n => `3rd card each turn: Guard ${n}` },
  blessing:  { name: "Moko's Blessing", text: n => `Each turn: Guard ${n}` },
  band:      { name: 'Steel Band', text: n => `Each card played: Deal ${n} to a random jumbie` },
  fireDance: { name: 'Fire Dance', text: () => 'Burn never goes down' },
  drum:      { name: 'Thunder Is My Drum', text: n => `Each turn: Boast +${n}` },
  king:      { name: 'King of the Road', text: () => 'Boast pays out at 3' },
};

// What each keyword means, shown when you lift a card that uses it.
const KEYWORDS = {
  Guard: 'Blocks damage until your next turn.',
  Salted: 'Takes 50% more attack damage. Drops by 1 each turn.',
  Shaken: 'Deals 25% less attack damage. Drops by 1 each turn.',
  Might: '+1 damage per hit, all fight.',
  Burn: 'Loses that much HP each turn, then drops by 1.',
  Rhythm: 'Bonus if it is your 3rd card (or later) this turn.',
  Fade: 'Gone for the rest of the fight once played.',
  Beats: 'Your energy. 3 each turn to play cards.',
  Boast: 'Big talk. At 5, your next attack pays out: double damage, and every jumbie gets Shaken 1.',
};

// Charms (relics). Effects live in rules.js, keyed by these names. `hero`: only that hero finds it.
const CHARMS = {
  beads:    { name: 'Jumbie Beads', icon: 'beads', text: 'Fight start: Salted 1 to ALL' },
  cocoaTea: { name: 'Cocoa Tea', icon: 'cup', text: 'After each fight: Heal 5' },
  blue:     { name: 'Washing Blue', icon: 'blue', text: 'Fight start: Guard 8' },
  flambeau: { name: 'Flambeau', icon: 'fire', text: 'Fight start: Burn 3 to ALL' },
  steelpan: { name: 'Steelpan', hero: 'moko', icon: 'pan', text: 'On Rhythm: Draw 1' },
  tamboo:   { name: 'Tamboo Bamboo', icon: 'bamboo', text: 'First turn: Beats +1' },
  calabash: { name: 'Calabash', icon: 'gourd', text: '+10 max HP' },
  cutlass:  { name: 'Cutlass', icon: 'blade', text: 'Fight start: Might +1' },
  bullHorn: { name: "Papa Bois' Horn", icon: 'horn', text: 'Fight start: Shaken 1 to ALL' },
  coconut:  { name: 'Coconut Water', icon: 'coconut', text: "Resting at Tantie's heals 15 more" },
  mauby:    { name: 'Mauby Bark', icon: 'leaf', text: '+25% gold' },
  saltPouch:{ name: 'Salt Pouch', icon: 'salt', text: 'Salted you give is 1 higher' },
  hat:      { name: "Robber's Hat", hero: 'robber', icon: 'hat', text: 'Fight start: Boast +2' },
  coffinShoes: { name: 'Coffin Shoes', hero: 'robber', icon: 'coffin', text: 'A jumbie dies: Boast +1' },
  skullBrim:{ name: 'Skull Brim', hero: 'robber', icon: 'skull', text: 'Boast pays out at 4' },
  purse:    { name: "Robber's Purse", hero: 'robber', icon: 'money', text: 'Each payout: +5 gold' },
};

// Enemy moves use the same ops, aimed at you: dmg (+hits), guard, might (for itself), salted / shaken / burn (on you),
// heal (itself), addCard: [card, n] (into your draw pile), mend (heals the boss), burnBoss (Burn on the boss).
// Each enemy either cycles through `cycle` after its `first` move, or picks from `weights` (never the same move three
// times in a row). Intents show before you act. A move's `ifSalted` is the move it does instead while Salted; `note`
// is shown when you tap it. A `minion` doesn't need beating: it dies with its boss.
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
  lagahoo: { name: 'Lagahoo', art: 'lagahoo', hp: [88, 94], elite: true, first: 'shift', cycle: ['lash', 'coffin', 'lash', 'shift'], taunts: ['Chain and coffin, stilt-man!'],
    moves: { shift: { name: 'Shape-shift', ops: [{ might: 3 }] }, lash: { name: 'Chain Lash', ops: [{ dmg: 12 }] }, coffin: { name: 'Drag the Coffin', ops: [{ dmg: 8 }, { guard: 12 }] } } },
  diablesse: { name: 'La Diablesse', art: 'diablesse', hp: [86, 90], elite: true, first: 'beckon', weights: { hoof: 0.4, dance: 0.4, beckon: 0.2 }, taunts: ['Come walk with me, handsome...'],
    moves: { beckon: { name: 'Beckon', ops: [{ addCard: ['lured', 2] }, { might: 1 }] }, hoof: { name: 'Hoof Kick', ops: [{ dmg: 16 }] }, dance: { name: 'Swirling Dance', ops: [{ dmg: 6, hits: 2 }] } } },
  soucouyant: { name: 'Soucouyant', art: 'soucouyant', hp: [170, 170], boss: true, saltX2: true, first: 'hex', cycle: ['claw', 'cackle', 'claw', 'hex'],
    moves: { hex: { name: 'Old Hex', ops: [{ salted: 2 }, { shaken: 1 }] }, claw: { name: 'Claw', ops: [{ dmg: 12 }] }, cackle: { name: 'Cackle', ops: [{ guard: 14 }, { might: 1 }] } },
    // At half health she sheds her skin and flies as a ball of fire.
    // Her skin stays on the road (`spawn`): salt it or tear it up, or it creeps back and heals her.
    phase2: { at: 0.5, name: 'Soucouyant (Fireball)', art: 'fireball', spawn: 'skin', first: 'fireball', cycle: ['blaze', 'suck', 'fireball'],
      moves: { fireball: { name: 'Fireball', ops: [{ dmg: 11 }, { burn: 3 }] }, blaze: { name: 'Blaze', ops: [{ dmg: 4, hits: 3 }] }, suck: { name: 'Blood Suck', ops: [{ dmg: 9 }, { heal: 8 }] } } },
    taunts: ['Ah smell sweet blood on the road tonight...', 'Yuh salt cyah hold me! Watch me shed this skin!'] },
  // While it's Salted or torn up (beaten), she can't heal; tearing it up sets her on fire (tornBurn).
  skin: { name: 'Her Skin', art: 'skin', hp: [20, 20], minion: true, tornBurn: 10, cycle: ['creep'],
    moves: { creep: { name: 'Creep Back', ifSalted: 'shrivel', note: 'Salt it or tear it up to stop it.', ops: [{ mend: 6 }] },
      shrivel: { name: 'Shrivel', note: "Salted, it can't creep back, and she can't heal.", ops: [{ burnBoss: 3 }] } } },
};

const ACT = {
  name: 'The Village Road', floors: 12,
  dusk: ['The jumbies are bold on the roads tonight.', 'The jumbies are back, and angrier.'], // the act card: night 1, later nights
  early: [['douen', 'douen'], ['bird'], ['duppy']], // the first 3 fights
  normal: [['bacoo'], ['calf'], ['douen', 'bird'], ['duppy', 'duppy'], ['douen', 'douen', 'douen'], ['bird', 'duppy']],
  elites: [['lagahoo'], ['diablesse']],
  boss: ['soucouyant'],
};

// Folklore encounters (the ? on the map). Outcomes are ops for rules.js `eventOutcome`:
// gold, hp (lose or heal), maxHp, charm, remove (pick a card to remove), upgrade (a random card), addCard, rareCard
// (pick 1 of 3 rares), nextFight (statuses on the next fight's enemies), gamble: [chance, win, lose].
// `talk`: [who (PEOPLE), what they say]; `pages`: the Folklore Book pages it unlocks.
const EVENTS = {
  papaBois: { title: 'Papa Bois', art: 'papaBois', pages: ['papaBois'],
    talk: ['papaBois', "Who walking through my forest this late? Speak up, and don't stare at my feet."],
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
  anansi: { title: "Anansi's Bargain", art: 'anansi', pages: ['anansi'],
    talk: ['anansi', 'A little trade, friend? Anansi always fair... mostly.'],
    text: "A spider with a man's grin drops on a thread, right in front of your face.",
    options: [
      { label: 'Trade a card', note: 'Remove a card from your deck', out: { remove: true } },
      { label: 'Trade 50 gold', note: 'Get a random charm', need: { gold: 50 }, out: { gold: -50, charm: 'random' } },
      { label: 'Keep walking', note: 'Nothing happens', out: {} },
    ] },
  wake: { title: 'Nine-Night', art: 'wake', pages: ['wake'],
    talk: ['wake', 'Come in, come in, the singing just starting. Eat something, child. The night long.'],
    text: 'Lamps and singing at a wake. Someone hands you a plate and pulls up a chair at the domino table.',
    options: [
      { label: 'Join the singing', note: 'Heal 15 HP', out: { hp: 15 } },
      { label: 'Play dominoes', note: 'Even odds: win 60 gold or lose 25', out: { gamble: [0.5, { gold: 60 }, { gold: -25 }] } },
    ] },
  mamaDlo: { title: "Mama D'Glo", art: 'mamaDlo', pages: ['mamaDlo'],
    talk: ['mamaDlo', 'Who come to trouble my river? The gold is for the greedy. The long way home is for the wise.'],
    text: 'A woman with an anaconda\'s tail rises from the river, gold bangles shining. Gold glints on the bank behind her.',
    options: [
      { label: 'Shoe in hand, walk home backwards', note: 'Upgrade a random card', out: { upgrade: true } },
      { label: 'Grab the gold', note: "+75 gold. Add River's Grudge (a curse) to your deck", out: { gold: 75, addCard: 'riverCurse' } },
    ] },
  // The heroes you aren't playing turn up as folk tales (`npc`: never while you play them).
  robber: { title: 'The Midnight Robber', art: 'robber', npc: 'robber', pages: ['robber'],
    talk: ['robber', 'Halt! I am the Robber of the Midnight Road! Thunder is my drum and lightning is my lamp. Who dares walk MY road?'],
    text: 'A man in black blocks the road, his wide hat hung with skulls. He wants a robber-talk contest.',
    options: [
      { label: 'Boast back', note: 'Even odds: get Robber Talk, or lose 6 HP', out: { gamble: [0.5, { addCard: 'robberTalk' }, { hp: -6 }] } },
      { label: 'Drop a coin in his money box', note: '-20 gold. Upgrade a random card', need: { gold: 20 }, out: { gold: -20, upgrade: true } },
    ] },
  silkCotton: { title: 'The Silk Cotton Tree', art: 'tree', pages: ['tree', 'devil'],
    talk: ['tree', 'Come closer, little stilt-man. I could teach you something old... Just tell me your name first.'],
    text: 'Jumbies whisper from the roots of a giant silk cotton tree. One voice is deeper than the rest.',
    options: [
      { label: 'Listen', note: 'Lose 8 HP. Pick a rare card', out: { hp: -8, rareCard: true } },
      { label: 'Hurry past', note: 'Nothing happens', out: {} },
    ] },
};

// ---------- Story (see ../jumbie-road-story.md). Every line is our own, written in the style. ----------
// Who talks. Their portrait is assets/portraits/<key>.png once it's listed in PORTRAITS (until then the frame is blank).
// The hero you're playing talks from the left, everyone else from the right.
const PEOPLE = {
  moko: { name: 'Moko Jumbie' },
  robber: { name: 'Midnight Robber' },
  anansi: { name: 'Anansi' },
  soucouyant: { name: 'Soucouyant' },
  lagahoo: { name: 'Lagahoo' },
  diablesse: { name: 'La Diablesse' },
  papaBois: { name: 'Papa Bois' },
  mamaDlo: { name: "Mama D'Glo" },
  wake: { name: 'Auntie at the wake' },
  tree: { name: 'A voice in the roots' },
};
const PORTRAITS = []; // keys of PEOPLE whose assets/portraits/<key>.png exists

// Scenes: [who, line]. `lines` play the first time (or the hero's own lines, keyed by hero, if any), `again` (if any)
// every time after. A boss's or elite's scene is keyed by its enemy key and plays when you first meet it; after that it
// speaks in a bubble (its taunts).
const STORY = {
  intro: { lines: [
    ['anansi', 'Psst! Down here, tall man. Is me, Anansi. Sit a minute, let me tell you a story.'],
    ['anansi', "Tonight is Dimanche Gras, the Sunday before Carnival. Every year the old mas walks the roads, so the jumbies stay in the bush and J'ouvert can come."],
    ['anansi', 'But this year the Devil move into the big silk cotton tree, and he open up his Book.'],
    ['anansi', "Every name written in that Book before the J'ouvert drums belong to him. Fill the Book, and morning never come."],
    ['moko', 'Not while I standing on these stilts. Somebody have to walk the road.'],
    ['anansi', 'Then walk, Moko Jumbie. Start on the village road. The Soucouyant waiting at the end, and she owe the Devil plenty.'],
  ] },
  soucouyant: { lines: [
    ['soucouyant', 'Ah smell sweet blood on the road tonight...'],
    ['moko', 'I know you, old lady. Your skin hanging behind the door, and you out flying as fire.'],
    ['soucouyant', 'Every drop I take, I sell to the one in the silk cotton tree. Tonight he paying in names!'],
    ['moko', 'Then I bring salt for your skin, and rice for your doorstep.'],
    ['soucouyant', 'Hah! Come, stilt-man. Come let me taste you.'],
  ] },
  soucouyantBeaten: { lines: [
    ['soucouyant', 'Aieee! Not the salt! My skin, I must get back in my skin!'],
    ['moko', 'She drop something as she fly off. A page torn out of a big book... with every name in the village on it.'],
    ['anansi', "So the Devil's Book is real. One page saved, Moko. The rest of it still open, somewhere in the night."],
  ] },
  dawn: {
    lines: [
      ['anansi', "Look east! J'ouvert morning coming over the hill, and every jumbie running back in the bush."],
      ['anansi', 'The village keep its names one more night. Rest your stilts now, or walk the road again tonight?'],
    ],
    again: [['anansi', "J'ouvert again! You walking this road like you own it, tall man."]],
  },
  lagahoo: { lines: [
    ['lagahoo', 'Chain and coffin, stilt-man. I drag the one... and you go fill the other.'],
    ['moko', 'Change your shape all you want. From up here, I see you coming.'],
  ], robber: [
    ['lagahoo', 'Chain and coffin, big-mouth. I drag the one... and you go fill the other.'],
    ['robber', 'Chains? I wear chains of GOLD, dog! Step aside before I talk you back in your coffin.'],
  ] },
  diablesse: { lines: [
    ['diablesse', 'Such a tall, handsome man. Come walk with me a little way, off the road...'],
    ['moko', 'I see the cow foot under that long skirt, madame. My shirt going inside out.'],
  ], robber: [
    ['diablesse', 'Such a fine, loud gentleman. Come walk with me a little way, off the road...'],
    ['robber', 'Madame, I see that cow foot. The Robber of the Midnight Road walks with NOBODY!'],
  ] },
  // The Robber's first run.
  robberIntro: { lines: [
    ['anansi', "Dimanche Gras again, and the Devil's Book still open. Who walking the road tonight?"],
    ['robber', 'I am the Robber of the Midnight Road! Thunder is my drum and lightning is my lamp!'],
    ['robber', "Last Carnival I boast I would rob the Devil's own ledger. He take me at my word and write MY name in his Book."],
    ['anansi', 'So you have till J\'ouvert to rob it back. Talk loud, Robber. Boast enough, and your words pay out.'],
  ] },
};

// The Folklore Book, narrated by Anansi: a page unlocks when you meet each one. `from` credits the islands, `lore` is
// the story as it's told, `road` is how it plays here.
const FOLKLORE = {
  moko: { name: 'Moko Jumbie', art: 'hero', from: 'Trinidad and Tobago, from West African roots',
    lore: "Carnival's stilt-walker, dressed in bright colours and standing high over the crowd. Moko is often said to be a West African guardian spirit, tall enough to see evil coming. Many say the spirit crossed the ocean with the enslaved ancestors to watch over them.",
    road: 'That is you. Salt, Guard and Rhythm are your tools.' },
  robber: { name: 'Midnight Robber', art: 'robber', from: 'Trinidad and Tobago Carnival',
    lore: 'An outlaw of the old Carnival in a wide hat hung with skulls, a long cape and coffin-shaped shoes. He blocks your way and blasts you with robber talk, thundering boasts of his terrible deeds in the tradition of the West African griots, until you pay him a coin to let you pass.',
    road: 'Boast, then pay out: double damage, and every jumbie Shaken. Every killing blow robs gold.' },
  anansi: { name: 'Anansi', art: 'anansi', from: 'The Akan stories of Ghana, Jamaica, and across the Caribbean',
    lore: 'The spider trickster, called Anancy in Jamaica. In the old tale he won all the stories in the world from Nyame, the Sky God, so every story is an Anansi story. This book too.',
    road: 'His bargains always cost you something.' },
  douen: { name: 'Douen', art: 'douen', from: 'Trinidad and Tobago, St Lucia',
    lore: "The souls of children who died before they were baptised. Their feet point backwards and their faces hide under big straw hats. They call children's names to lead them into the forest, so parents won't call a child's name out loud near the bush at night.",
    road: 'They come in pairs, and Calls Your Name leaves you Shaken.' },
  bird: { name: 'Jumbie Bird', art: 'bird', from: 'Trinidad and Tobago, Guyana',
    lore: 'A small owl whose call at night is said to warn that someone in the house will soon die.',
    road: 'Its Death Omen Salts you, then it pecks. Guard up after the omen.' },
  duppy: { name: 'Duppy', art: 'duppy', from: 'Jamaica',
    lore: 'The spirit of a dead person that lingers after burial. Some duppies are harmless, some are cruel, and the old stories say a duppy can be sent to trouble someone.',
    road: 'It drifts away to build Guard and Might. Hit it while it is close.' },
  bacoo: { name: 'Bacoo', art: 'bacoo', from: 'Guyana',
    lore: 'A tiny man kept in a bottle. Feed him milk and bananas and he brings his keeper money. Neglect him and he pelts the house with stones.',
    road: 'Pelt Stones hits three times, so one big Guard stops all of it.' },
  calf: { name: 'Rolling Calf', art: 'calf', from: 'Jamaica',
    lore: 'A ghostly calf with fiery eyes that drags a clanking chain through the night. It is said to be the spirit of a wicked person, and it fears a tarred whip held in the left hand.',
    road: 'After Fiery Eyes come two big Charges.' },
  lagahoo: { name: 'Lagahoo', art: 'lagahoo', from: 'Trinidad and Tobago',
    lore: 'A shape-shifter whose name comes from the French loup-garou, the werewolf. At night it can take any shape, and it drags chains and a coffin behind it.',
    road: 'It gets stronger every time it shape-shifts, so end it fast.' },
  diablesse: { name: 'La Diablesse', art: 'diablesse', from: 'Trinidad and Tobago, and the eastern Caribbean',
    lore: "A beautiful woman in a long dress and a wide hat, with one cow's hoof hidden under her skirts. She leads men off lonely roads and into the bush. Turning your clothes inside out is said to break her spell.",
    road: 'Beckon fills your hand with Lured cards. They are gone at the end of your turn.' },
  soucouyant: { name: 'Soucouyant', art: 'soucouyant', from: 'Trinidad and Tobago, Dominica, Guadeloupe (Guyana and Jamaica call her Ole Higue)',
    lore: 'An old woman by day. At night she sheds her skin and flies as a ball of fire to drink blood. Rice or sand at the door makes her stop and count every grain, and salt in her skin stops her putting it back on. Trinidad tells that she sells the blood to the demon in the silk cotton tree.',
    road: 'Salt hurts her double. At half health she sheds her skin and leaves it on the road: salt it or tear it up, or it creeps back to heal her.' },
  papaBois: { name: 'Papa Bois', art: 'papaBois', from: 'Trinidad and Tobago',
    lore: 'The keeper of the forest: an old man with goat hooves and leaves in his beard, who blows a horn to warn the animals of hunters. Greet him politely, "Bonjour, vieux papa", and never stare at his hooves.',
    road: 'Greet him for max HP, or ask for his horn.' },
  mamaDlo: { name: "Mama D'Glo", art: 'mamaDlo', from: 'Trinidad and Tobago',
    lore: 'The mother of the water: half woman, half anaconda. She guards the rivers and punishes people who spoil them. To get away from her, take off your left shoe, turn it upside down and walk home backwards.',
    road: 'Grab her gold and the river holds a grudge.' },
  wake: { name: 'Nine-Night', art: 'wake', from: 'Jamaica, Trinidad and Tobago, and across the Caribbean',
    lore: 'A wake that goes on for nine nights after a death, with hymns, food, dominoes and stories, to see the spirit safely on its way.',
    road: 'Sing to heal, or try your luck at dominoes.' },
  tree: { name: 'The Silk Cotton Tree', art: 'tree', from: 'Across the Caribbean',
    lore: 'The giant ceiba. Taino, Kalinago and African beliefs all say the spirits of the dead live in its roots, and nobody cuts one down without first pouring rum and rice at its foot.',
    road: 'Its whispers teach rare cards, for a price.' },
  devil: { name: 'The Devil in the Tree', art: 'tree', cls: 'devil', from: 'Trinidad and Tobago',
    lore: "Old Trinidad stories tell of a demon who lives in a silk cotton tree and buys the blood that soucouyants bring him. Some call him Bazil. At Carnival the devil mas puts the Devil at the head of a band of imps and beasts, with the Bookman writing names in his book.",
    road: 'He is waiting at the end of the night. Not yet.' },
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
