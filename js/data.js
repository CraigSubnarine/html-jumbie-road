// Jumbie Road: all the game's content as data. Plain script (globals), loaded first; rules.js reads it, and
// tools/check.js loads it in Node. Numbers here are the tuning knobs.

// The heroes (story: ../jumbie-road-story.md). `unlock`: the story scene that unlocks one (STORY key, once seen).
// `art` is the ART key, and the key is also who talks (PEOPLE) and the Folklore Book page.
const HEROES = {
  moko: { name: 'Moko Jumbie', role: 'The Protector', art: 'hero', hp: 70, beats: 3, draw: 5, charm: 'beads', rhythm: true,
    deck: ['kick', 'kick', 'kick', 'kick', 'kick', 'sway', 'sway', 'sway', 'sway', 'pinch'],
    blurb: 'Rhythm, Salt and Guard. Tall enough to see the jumbies coming.',
    ending: "The Moko Jumbie strides home over the J'ouvert crowd with mud on his stilts. He leans them on Tantie's porch and sleeps till next Carnival." },
  robber: { name: 'Midnight Robber', role: 'The Talker', art: 'robber', hp: 68, beats: 3, draw: 5, charm: 'hat', rob: 5,
    deck: ['capGun', 'capGun', 'capGun', 'capGun', 'cape', 'cape', 'cape', 'cape', 'bigTalk', 'bigTalk'],
    unlock: ['soucouyantBeaten', 'horseBeaten'], locked: 'Finish Chapter 1 (beat its boss) to unlock him.',
    blurb: 'Boast, then pay out: at 5, your next attack deals double and Shakes every jumbie. Each killing blow robs 5 gold.',
    ending: 'The Midnight Robber walks home at sunrise, whistle blowing, pockets full. By next Carnival the story of this night is twice as long.' },
  jab: { name: 'Jab Jab', role: 'The Whip', art: 'jab', hp: 80, beats: 3, draw: 5, charm: 'tarWhip',
    deck: ['crack', 'crack', 'crack', 'crack', 'molasses', 'molasses', 'molasses', 'molasses', 'payDevil', 'payDevil'],
    unlock: ['massaBeaten', 'luscaBeaten'], locked: 'Finish Chapter 2 (beat its boss) to unlock him.',
    blurb: "Crack the whip: each Whip card hits once more for every whip before it. His best cards cost HP. Tarred jumbies can't guard.",
    ending: 'The Jab Jab cracks his whip once at sunrise, and the whole road hears it. This year, the devils paid him.' },
  stick: { name: 'Stickfighter', role: 'The Counter', art: 'stick', hp: 66, beats: 3, draw: 5, charm: 'bois', chant: true,
    deck: ['boisStrike', 'boisStrike', 'boisStrike', 'boisStrike', 'parry', 'parry', 'parry', 'parry', 'duckStrike', 'duckStrike'],
    unlock: ['bookmanBeaten', 'dutchmanBeaten'], locked: 'Finish Chapter 3 (beat its boss) to unlock her.',
    blurb: 'Ready: every jumbie that attacks her gets hit back. Her Chant grows each turn and makes every counter hit harder.',
    ending: "The Stickfighter walks at the front of the J'ouvert band with the drums she won back. Every drum on the road answers hers." },
};

// Card ops (run in order by rules.js `runOps`):
//   dmg (+hits, all, random)   damage to the target (or every / a random enemy); Might, Shaken and Salted apply
//   guard, heal, draw, beats    for you
//   salted / shaken / burn      applied to the target (or `all` enemies)
//   might, boast                 for you
//   dmgGuard                     deal damage equal to your Guard
//   dmgBoast: n                  deal n for each Boast you have
//   dmgChant: n                  deal n for each Chant you have
//   ready, chant                 Ready (strike back at each jumbie that attacks you) and Chant, for you
//   power: [key, n]              a lasting effect for this fight (POWERS below)
//   count                        the target skips its next move to count rice (Ole Higue's fight)
//   tar                          Tarred on the target (or `all`): it can't gain Guard
// `rhythm` ops run too when this is the 3rd (or later) card you play this turn; `read` ops if the jumbie you aim at is about to attack. `up` overrides fields when upgraded.
// `hero`: only that hero is offered it (no `hero`: everyone). `whip`: hits once more per whip already played this turn.
// `hpCost`: costs that much HP on top of its Beats (the Jab Jab's Pay the Devil cards cost 0 Beats).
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
  kalindaStick: { name: 'Kalinda Stick', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'stick', ops: [{ dmg: 6 }, { ready: 3 }], up: { ops: [{ dmg: 8 }, { ready: 5 }] } },
  jabWhip:   { name: 'Jab Whip', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'whip', whip: true, ops: [{ dmg: 7 }, { salted: 1 }, { shaken: 1 }], up: { ops: [{ dmg: 9 }, { salted: 2 }, { shaken: 1 }] } },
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
  // The Jab Jab. Whips crack harder each one in a turn; Pay the Devil cards cost HP; Tar stops a jumbie guarding.
  crack:      { name: 'Whip Crack', hero: 'jab', rarity: 'starter', type: 'attack', cost: 1, icon: 'whip', whip: true, ops: [{ dmg: 3 }], up: { ops: [{ dmg: 4 }] } },
  molasses:   { name: 'Molasses Skin', hero: 'jab', rarity: 'starter', type: 'skill', cost: 1, icon: 'molasses', ops: [{ guard: 5 }], up: { ops: [{ guard: 8 }] } },
  payDevil:   { name: 'Pay the Devil', hero: 'jab', rarity: 'starter', type: 'attack', cost: 0, hpCost: 3, icon: 'devil', ops: [{ dmg: 9 }], up: { ops: [{ dmg: 13 }] } },
  doubleCrack:{ name: 'Double Crack', hero: 'jab', rarity: 'common', type: 'attack', cost: 1, icon: 'lash', whip: true, ops: [{ dmg: 3, hits: 2 }], up: { ops: [{ dmg: 4, hits: 2 }] } },
  flick:      { name: 'Flick', hero: 'jab', rarity: 'common', type: 'attack', cost: 0, icon: 'whip', whip: true, ops: [{ dmg: 2 }], up: { ops: [{ dmg: 3 }] } },
  tarBall:    { name: 'Tar Ball', hero: 'jab', rarity: 'common', type: 'attack', cost: 1, icon: 'tar', ops: [{ dmg: 6 }, { tar: 2 }], up: { ops: [{ dmg: 8 }, { tar: 3 }] } },
  rattle:     { name: 'Rattle the Chains', hero: 'jab', rarity: 'common', type: 'skill', cost: 1, icon: 'chains', ops: [{ guard: 6 }, { shaken: 1 }], up: { ops: [{ guard: 8 }, { shaken: 2 }] } },
  bloodMoney: { name: 'Blood Money', hero: 'jab', rarity: 'common', type: 'attack', cost: 0, hpCost: 2, icon: 'blood', ops: [{ dmg: 7 }], up: { ops: [{ dmg: 10 }] } },
  pitchOil:   { name: 'Pitch Oil', hero: 'jab', rarity: 'common', type: 'skill', cost: 1, icon: 'drop', ops: [{ guard: 7 }, { tar: 1, all: true }], up: { ops: [{ guard: 9 }, { tar: 2, all: true }] } },
  jabChant:   { name: 'Jab Jab!', hero: 'jab', rarity: 'common', type: 'skill', cost: 0, hpCost: 2, icon: 'imp', ops: [{ draw: 2 }], up: { ops: [{ draw: 3 }] } },
  bullwhip:   { name: 'Bullwhip', hero: 'jab', rarity: 'uncommon', type: 'attack', cost: 2, icon: 'whip', whip: true, ops: [{ dmg: 7 }], up: { ops: [{ dmg: 9 }] } },
  whipRound:  { name: 'Whip Round', hero: 'jab', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'lash', whip: true, ops: [{ dmg: 3, all: true }], up: { ops: [{ dmg: 4, all: true }] } },
  snapBack:   { name: 'Snap Back', hero: 'jab', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'whip', whip: true, ops: [{ dmg: 3 }, { guard: 4 }], up: { ops: [{ dmg: 4 }, { guard: 6 }] } },
  payMe:      { name: 'Pay Me!', hero: 'jab', rarity: 'uncommon', type: 'skill', cost: 0, hpCost: 3, icon: 'devil', ops: [{ beats: 1 }, { draw: 1 }], up: { hpCost: 2 } },
  tarPit:     { name: 'Tar Pit', hero: 'jab', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'tarPot', ops: [{ tar: 2, all: true }, { shaken: 1, all: true }], up: { ops: [{ tar: 3, all: true }, { shaken: 2, all: true }] } },
  bargain:    { name: "Devil's Bargain", hero: 'jab', rarity: 'uncommon', type: 'power', cost: 1, icon: 'devil', ops: [{ power: ['bargain', 1] }], up: { cost: 0 } },
  inFull:     { name: 'Pay in Full', hero: 'jab', rarity: 'rare', type: 'attack', cost: 0, hpCost: 8, icon: 'blood', ops: [{ dmg: 30 }], up: { ops: [{ dmg: 40 }] } },
  longWhip:   { name: 'The Long Whip', hero: 'jab', rarity: 'rare', type: 'power', cost: 2, icon: 'lash', ops: [{ power: ['lash', 1] }], up: { cost: 1 } },
  molassie:   { name: 'Jab Molassie', hero: 'jab', rarity: 'rare', type: 'power', cost: 1, icon: 'molasses', ops: [{ power: ['molassie', 1] }], up: { cost: 0 } },
  ledger:     { name: "The Devil's Ledger", hero: 'robber', rarity: 'rare', type: 'skill', cost: 1, icon: 'quill', fade: true, ops: [{ boast: 5 }], up: { cost: 0 } },
  // The Stickfighter. Ready hits back at each jumbie that attacks her (Ready + Chant); Chant grows every turn; Read
  // bonuses fire if the jumbie you aim at is about to attack.
  boisStrike: { name: 'Bois Strike', hero: 'stick', rarity: 'starter', type: 'attack', cost: 1, icon: 'stick', ops: [{ dmg: 6 }], up: { ops: [{ dmg: 9 }] } },
  parry:      { name: 'Parry', hero: 'stick', rarity: 'starter', type: 'skill', cost: 1, icon: 'parry', ops: [{ guard: 4 }, { ready: 2 }], up: { ops: [{ guard: 6 }, { ready: 3 }] } },
  duckStrike: { name: 'Duck and Hit', hero: 'stick', rarity: 'starter', type: 'attack', cost: 1, icon: 'dodge', ops: [{ dmg: 5 }], read: [{ dmg: 5 }], up: { ops: [{ dmg: 6 }], read: [{ dmg: 7 }] } },
  comeNah:    { name: 'Come Nah!', hero: 'stick', rarity: 'common', type: 'skill', cost: 0, icon: 'dare', ops: [{ ready: 4 }], up: { ops: [{ ready: 6 }] } },
  twoLicks:   { name: 'Two Licks', hero: 'stick', rarity: 'common', type: 'attack', cost: 1, icon: 'stick', ops: [{ dmg: 4, hits: 2 }], up: { ops: [{ dmg: 5, hits: 2 }] } },
  stepIn:     { name: 'Step In', hero: 'stick', rarity: 'common', type: 'attack', cost: 1, icon: 'thrust', ops: [{ dmg: 7 }], read: [{ guard: 5 }], up: { ops: [{ dmg: 9 }], read: [{ guard: 7 }] } },
  crossBois:  { name: 'Cross Bois', hero: 'stick', rarity: 'common', type: 'skill', cost: 1, icon: 'parry', ops: [{ guard: 7 }, { ready: 2 }], up: { ops: [{ guard: 10 }, { ready: 3 }] } },
  lowBois:    { name: 'Low Bois', hero: 'stick', rarity: 'common', type: 'attack', cost: 0, icon: 'leg', ops: [{ dmg: 4 }], read: [{ shaken: 2 }], up: { ops: [{ dmg: 5 }], read: [{ shaken: 3 }] } },
  callDrum:   { name: 'Call the Drum', hero: 'stick', rarity: 'common', type: 'skill', cost: 1, icon: 'drum', ops: [{ chant: 1 }, { draw: 1 }], up: { ops: [{ chant: 2 }, { draw: 1 }] } },
  bussHead:   { name: 'Buss Head', hero: 'stick', rarity: 'common', type: 'attack', cost: 2, icon: 'wound', ops: [{ dmg: 12 }], read: [{ salted: 2 }], up: { ops: [{ dmg: 15 }], read: [{ salted: 3 }] } },
  turnBack:   { name: 'Turn It Back', hero: 'stick', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'riposte', ops: [{ ready: 7 }], up: { ops: [{ ready: 10 }] } },
  chantCry:   { name: "Chantwell's Cry", hero: 'stick', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'sing', ops: [{ dmgChant: 3 }], up: { ops: [{ dmgChant: 4 }] } },
  ringDance:  { name: 'Circle the Ring', hero: 'stick', rarity: 'uncommon', type: 'skill', cost: 2, icon: 'ring', ops: [{ guard: 9 }, { ready: 5 }], up: { ops: [{ guard: 12 }, { ready: 7 }] } },
  flurry:     { name: 'Stick Flurry', hero: 'stick', rarity: 'uncommon', type: 'attack', cost: 1, icon: 'whirl', ops: [{ dmg: 3, hits: 3 }], up: { ops: [{ dmg: 4, hits: 3 }] } },
  waitForIt:  { name: 'Wait For It', hero: 'stick', rarity: 'uncommon', type: 'skill', cost: 1, icon: 'riposte', ops: [{ ready: 4 }, { draw: 2 }], up: { ops: [{ ready: 6 }, { draw: 2 }] } },
  lavway:     { name: 'Lavway', hero: 'stick', rarity: 'uncommon', type: 'power', cost: 1, icon: 'sing', ops: [{ power: ['lavway', 1] }], up: { cost: 0 } },
  bataille:   { name: 'Bataille!', hero: 'stick', rarity: 'rare', type: 'attack', cost: 2, icon: 'knockout', ops: [{ dmg: 10 }], read: [{ dmg: 14 }], up: { ops: [{ dmg: 13 }], read: [{ dmg: 18 }] } },
  queen:      { name: 'Queen of the Gayelle', hero: 'stick', rarity: 'rare', type: 'power', cost: 2, icon: 'queen', ops: [{ power: ['queen', 1] }], up: { cost: 1 } },
  moruga:     { name: 'Moruga Drums', hero: 'stick', rarity: 'rare', type: 'power', cost: 1, icon: 'drum', ops: [{ power: ['moruga', 1] }], up: { cost: 0 } },
  // Not offered as rewards: added by enemies and events.
  lured:     { name: 'Lured', rarity: 'status', type: 'curse', cost: null, icon: 'eye', unplayable: true, fadeAtEnd: true, text: 'Unplayable\nGone at the end of your turn' },
  riverCurse:{ name: "River's Grudge", rarity: 'curse', type: 'curse', cost: null, icon: 'wave', unplayable: true, text: 'Unplayable\nStays in your deck' },
  called:    { name: 'Called', rarity: 'status', type: 'curse', cost: null, icon: 'tale', unplayable: true, text: 'Unplayable\nGone after the fight' },
  badLuck:   { name: 'Bad Luck', rarity: 'curse', type: 'curse', cost: null, icon: 'eye', unplayable: true, text: 'Unplayable\nStays in your deck' },
  rice:      { name: 'Throw Rice', rarity: 'status', type: 'skill', cost: 0, icon: 'rice', fade: true, ops: [{ count: 1, angers: 2 }], text: 'It skips a move\nMight +2\nFade' },
};

// Lasting effects from power cards. n = their strength (stacks if played twice).
const POWERS = {
  spirit:    { icon: 'spirit', name: 'Carnival Spirit', text: n => `Each turn: Might +${n}` },
  section:   { icon: 'note', name: 'Rhythm Section', text: n => `3rd card each turn: Guard ${n}` },
  blessing:  { icon: 'spirit', name: "Moko's Blessing", text: n => `Each turn: Guard ${n}` },
  band:      { icon: 'note', name: 'Steel Band', text: n => `Each card played: Deal ${n} to a random jumbie` },
  fireDance: { icon: 'fire', name: 'Fire Dance', text: () => 'Burn never goes down' },
  drum:      { icon: 'drum', name: 'Thunder Is My Drum', text: n => `Each turn: Boast +${n}` },
  king:      { icon: 'crown', name: 'King of the Road', text: () => 'Boast pays out at 3' },
  lash:      { icon: 'lash', name: 'The Long Whip', text: n => `Whips hit ${n} more time${n > 1 ? 's' : ''}` },
  bargain:   { icon: 'devil', name: "Devil's Bargain", text: n => `Each turn: Beats +${n}, pay ${2 * n} HP` },
  molassie:  { icon: 'molasses', name: 'Jab Molassie', text: n => `Each time you pay HP: Might +${n}` },
  lavway:    { icon: 'sing', name: 'Lavway', text: n => `Each turn: Chant +${n} more` },
  queen:     { icon: 'queen', name: 'Queen of the Gayelle', text: n => `Counters hit ${n + 1} times` },
  moruga:    { icon: 'drum', name: 'Moruga Drums', text: n => `Each counter: Chant +${n}` },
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
  Whip: 'Hits 1 more time for every whip you already played this turn.',
  Tarred: "Can't gain Guard. Drops by 1 each turn.",
  Ready: 'Each jumbie that attacks you gets hit back for Ready plus your Chant. Gone at the start of your turn.',
  Chant: "The chantwell's song. Grows by 1 each turn, and adds to every counter.",
  Read: 'Bonus if the jumbie you aim at is about to attack.',
};

// Charms (relics). Effects live in rules.js, keyed by these names. `hero`: only that hero finds it.
const CHARMS = {
  beads:    { name: 'Jumbie Beads', icon: 'beads', text: 'Fight start: Salted 1 to ALL' },
  cocoaTea: { name: 'Cocoa Tea', icon: 'cup', text: 'After each fight: Heal 5', catch: { restAdd: -10 } },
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
  tarWhip:  { name: 'Tarred Whip', hero: 'jab', icon: 'whip', text: 'Your first attack each fight hits twice. Rolling Calves take triple damage.' },
  pitchTar: { name: 'Pitch Lake Tar', hero: 'jab', icon: 'tar', text: 'Whips: Tarred 1 to what they hit' },
  helmet:   { name: 'Horned Helmet', hero: 'jab', icon: 'helmet', text: 'Pay HP: Might +1 (once a turn)', catch: { gain: { maxHp: -8 } } },
  molassesTin: { name: 'Molasses Tin', hero: 'jab', icon: 'molasses', text: 'A Tarred jumbie dies: Heal 3' },
  bois:     { name: 'Bois', hero: 'stick', icon: 'stick', text: 'Each turn: Ready 2' },
  chantVerse: { name: "Chantwell's Verse", hero: 'stick', icon: 'sing', text: 'Fight start: Chant +1' },
  kalindaDrum: { name: 'Kalinda Drum', hero: 'stick', icon: 'drum', text: 'Your counters deal 3 more' },
  gayelleRing: { name: 'Gayelle Ring', hero: 'stick', icon: 'ring', text: 'Each counter: Guard 2' },
  feather:  { name: 'Chickcharney Feather', icon: 'feather', text: 'Rare cards turn up more often' },
  iceBox:   { name: 'Ice Box', icon: 'cooler', text: 'Carry 1 more bush tea' },
  // The three gifts (`gift`): carry all three past Chapter 3's boss to reach Chapter 4. Never in a chest or a shop.
  leafGift: { name: "Papa Bois' Leaf", gift: true, icon: 'leafGift', text: 'After each fight: Heal 4. One of the three gifts', where: "calm the sick hog by Chapter 2's treasure" },
  comb:     { name: "Mama D'Glo's Comb", gift: true, icon: 'comb', text: 'Your deck is shuffled: Draw 1. One of the three gifts', where: 'beat the Fair Maid and give her comb back' },
  saraSalt: { name: "Sara's Salt", gift: true, icon: 'powder', text: 'Salted jumbies take 75% more damage, not 50%. One of the three gifts', where: "visit Sara's grave at a Chapter 3 rest stop" },
  // The Spoilt Mas (`spoilt`: who gives it): beat one to free it and it gives you its charm. Never in a chest or a shop.
  powderTin: { name: "Sailor's Powder Tin", spoilt: 'fancySailor', icon: 'powderTin', text: 'Fight start: Shaken 2 to ALL' },
  devilFire: { name: "Blue Devil's Fire", spoilt: 'blueDevil', icon: 'fireBreath', text: 'Each turn: Burn 1 to ALL' },
  // ---- Charms written as data (rules.js "Charms written as data"): their text is built from what they do. ----
  // Fight start
  doubles:     { name: 'Doubles', icon: 'doubles', start: [{ draw: 2 }] },
  pepperpot:   { name: 'Pepperpot', icon: 'pepperpot', start: [{ guard: 3 }, { burn: 2, random: true }] },
  conch:       { name: 'Conch Shell', icon: 'conch', start: [{ dmg: 5, all: true }] },
  coalPot:     { name: 'Coal Pot', icon: 'coalPot', start: [{ burn: 2, all: true }, { guard: 4 }] },
  chacChac:    { name: 'Chac-Chac', icon: 'chacChac', start: [{ shaken: 2, random: true }, { draw: 1 }] },
  tassa:       { name: 'Tassa Drum', icon: 'tassa', start: [{ beats: 1 }, { draw: 1 }] },
  sorrel:      { name: 'Sorrel', icon: 'sorrel', start: [{ salted: 1, all: true }, { draw: 1 }] },
  cassava:     { name: 'Cassava Bread', icon: 'cassava', start: [{ guard: 6 }, { shaken: 1, all: true }] },
  seine:       { name: 'Seine Net', icon: 'seine', start: [{ tar: 3, all: true }] },
  cricketBat:  { name: 'Cricket Bat', icon: 'cricketBat', start: [{ dmg: 6, random: true }] },
  // Each turn
  cocoaPod:    { name: 'Cocoa Pod', icon: 'cocoaPod', every: 2, turn: [{ guard: 3 }] },
  lamp:        { name: 'Kerosene Lamp', icon: 'lamp', turn: [{ burn: 1, random: true }] },
  lime:        { name: 'Lime', icon: 'lime', every: 2, turn: [{ salted: 1, random: true }] },
  whistle:     { name: 'Band Whistle', icon: 'whistle', every: 2, turn: [{ draw: 1 }] },
  ironBell:    { name: 'The Iron', icon: 'ironBell', every: 3, turn: [{ beats: 1 }] },
  hammock:     { name: 'Hammock', icon: 'hammock', every: 4, turn: [{ heal: 3 }] },
  mosquitoCoil:{ name: 'Mosquito Coil', icon: 'mosquitoCoil', every: 2, turn: [{ dmg: 3, all: true }] },
  birdPepper:  { name: 'Bird Pepper', icon: 'birdPepper', every: 2, turn: [{ burn: 2, all: true }] },
  kite:        { name: 'Kite', icon: 'kite', every: 2, turn: [{ shaken: 1, all: true }] },
  // Cards you play
  caneStalk:   { name: 'Cane Stalk', icon: 'caneStalk', attack: [{ guard: 1 }] },
  spinningTop: { name: 'Spinning Top', icon: 'spinningTop', attack: [{ dmg: 1, random: true }] },
  marbles:     { name: 'Marbles', icon: 'marbles', once: true, attack: [{ draw: 1 }] },
  slingshot:   { name: 'Catapult', icon: 'slingshot', once: true, attack: [{ dmg: 3, random: true }] },
  bambooCannon:{ name: 'Bamboo Cannon', icon: 'bambooCannon', once: true, attack: [{ burn: 2, random: true }] },
  cocoyeaBroom:{ name: 'Cocoyea Broom', icon: 'cocoyeaBroom', skill: [{ dmg: 2, random: true }] },
  flourBag:    { name: 'Flour Bag', icon: 'flourBag', skill: [{ guard: 1 }] },
  mortar:      { name: 'Mortar and Pestle', icon: 'mortar', once: true, skill: [{ draw: 1 }] },
  tamarindBall:{ name: 'Tamarind Ball', icon: 'tamarindBall', once: true, skill: [{ shaken: 1, random: true }] },
  bandFlag:    { name: 'Band Flag', icon: 'bandFlag', power: [{ draw: 2 }] },
  costumeWire: { name: 'Costume Wire', icon: 'costumeWire', power: [{ guard: 8 }] },
  engineRoom:  { name: 'Engine Room', icon: 'engineRoom', third: [{ dmg: 2, all: true }] },
  bottleSpoon: { name: 'Bottle and Spoon', icon: 'bottleSpoon', third: [{ guard: 2 }] },
  cuatro:      { name: 'Cuatro', icon: 'cuatro', third: [{ heal: 1 }] },
  boxBass:     { name: 'Box Bass', icon: 'boxBass', third: [{ might: 1 }] },
  // When a jumbie dies, hurts you, or your deck is shuffled
  corbeau:     { name: 'Corbeau Feather', icon: 'corbeau', kill: [{ heal: 3 }] },
  fireflyJar:  { name: 'Firefly Jar', icon: 'fireflyJar', kill: [{ burn: 4, all: true }] },
  tinCup:      { name: 'Tin Cup', icon: 'tinCup', kill: [{ beats: 1 }, { draw: 1 }] },
  pomerac:     { name: 'Pomerac Seed', icon: 'pomerac', kill: [{ draw: 2 }] },
  coffinNail:  { name: 'Coffin Nail', icon: 'coffinNail', kill: [{ might: 2 }] },
  bananaLeaf:  { name: 'Banana Leaf', icon: 'bananaLeaf', kill: [{ guard: 4 }] },
  silkThorn:   { name: 'Silk Cotton Thorn', icon: 'silkThorn', hurt: [{ dmg: 3 }] },
  pricklyPear: { name: 'Prickly Pear', icon: 'pricklyPear', hurt: [{ shaken: 1 }] },
  jackSpaniard:{ name: 'Jack Spaniard Nest', icon: 'jackSpaniard', hurt: [{ burn: 2 }] },
  allFours:    { name: 'All Fours Deck', icon: 'allFours', shuffle: [{ beats: 1 }] },
  dominoes:    { name: 'Domino Set', icon: 'dominoes', shuffle: [{ guard: 6 }] },
  warri:       { name: 'Warri Board', icon: 'warri', shuffle: [{ dmg: 6, all: true }] },
  // Between fights, and always on
  bakeShark:   { name: 'Bake and Shark', icon: 'bakeShark', won: { heal: 3, gold: 5 } },
  seaGrape:    { name: 'Sea Grape', icon: 'seaGrape', won: { maxHp: 1 } },
  sousou:      { name: 'Sou-Sou Card', icon: 'sousou', won: { gold: 10 } },
  huckster:    { name: "Huckster's Scale", icon: 'huckster', shopOff: 0.25 },
  marketBasket:{ name: 'Market Basket', icon: 'marketBasket', cards: 1 },
  breadfruit:  { name: 'Breadfruit', icon: 'breadfruit', gain: { maxHp: 10 } },
  callaloo:    { name: 'Callaloo', icon: 'callaloo', restAdd: 10, gain: { maxHp: 5 } },
  pepperSeeds: { name: 'Pepper Seeds', icon: 'pepperSeeds', burnUp: 1 },
  tamarindRod: { name: 'Tamarind Rod', icon: 'tamarindRod', shakenUp: 1 },
  galvanize:   { name: 'Galvanize Sheet', icon: 'galvanize', guardAdd: 1 },
  // One hero's own
  stiltRibbons:{ name: 'Stilt Ribbons', hero: 'moko', icon: 'stiltRibbons', rhythm: [{ guard: 4 }] },
  stiltCaps:   { name: 'Stilt Caps', hero: 'moko', icon: 'stiltCaps', rhythm: [{ dmg: 5, random: true }] },
  mokoPlume:   { name: "Moko's Plume", hero: 'moko', icon: 'mokoPlume', once: true, rhythm: [{ beats: 1 }] },
  gunBelt:     { name: 'Gun Belt', hero: 'robber', icon: 'gunBelt', payout: [{ guard: 4 }] },
  goldTooth:   { name: 'Gold Tooth', hero: 'robber', icon: 'goldTooth', payout: [{ draw: 2 }] },
  jabChains:   { name: 'Jab Chains', hero: 'jab', icon: 'jabChains', pay: [{ guard: 2 }] },
  greasePot:   { name: 'Grease Pot', hero: 'jab', icon: 'greasePot', attack: [{ tar: 1, random: true }, { burn: 1, random: true }] },
  gayelleFlag: { name: 'Gayelle Flag', hero: 'stick', icon: 'gayelleFlag', counter: [{ heal: 1 }] },
  drumSkin:    { name: 'Drum Skin', hero: 'stick', icon: 'drumSkin', start: [{ chant: 2 }] },
  // Devil's bargains (`bargain`): strong, with a catch you see before you take it. A boss offers three, a strong jumbie
  // sometimes one, some shops sell one (rules.js `bargains`).
  devilDrum:   { name: "Devil's Drum", bargain: true, icon: 'devilDrum', turn: [{ beats: 1 }], catch: { noRest: true } },
  douenHat:    { name: "Douen's Hat", bargain: true, icon: 'douenHat', start: [{ might: 2 }], catch: { blind: true } },
  bookQuill:   { name: "Bookman's Quill", bargain: true, icon: 'bookQuill', drawAdd: 1, catch: { gain: { curse: ['badLuck', 1] } } },
  goldJar:     { name: "Dutchman's Gold Jar", bargain: true, icon: 'goldJar', goldX: 1, catch: { gain: { maxHp: -6 } } },
  paddle:      { name: "Massacooraman's Paddle", bargain: true, icon: 'paddle', turn: [{ guard: 4 }], catch: { drawAdd: -1 } },
  fireSkin:    { name: "Soucouyant's Fire", bargain: true, icon: 'fireSkin', start: [{ burn: 6, all: true }], catch: { me: { burn: 2 } } },
  cottonSeed:  { name: 'Silk Cotton Seed', bargain: true, icon: 'cottonSeed', gain: { maxHp: 20 }, catch: { foes: { might: 1 } } },
  horseShoe:   { name: 'Three-Foot Horseshoe', bargain: true, icon: 'horseShoe', start: [{ beats: 2 }, { draw: 2 }], catch: { start: [{ lose: 2 }] } },
  lagahooChain:{ name: "Lagahoo's Chain", bargain: true, icon: 'lagahooChain', attack: [{ dmg: 2, all: true }], catch: { me: { shaken: 2 } } },
  oleGourd:    { name: "Ole Higue's Gourd", bargain: true, icon: 'oleGourd', won: { heal: 8 }, catch: { cards: -1 } },
};

// Pairs: own both and the pair's own effect switches on too (the same keys as a charm). A charm's tip names its partner.
const CHARM_PAIRS = [
  { name: 'Slight Pepper', of: ['doubles', 'pepperSeeds'], start: [{ burn: 2, all: true }] },
  { name: 'Canboulay', of: ['flambeau', 'lamp'], turn: [{ burn: 1, all: true }] },
  { name: 'Chow', of: ['lime', 'birdPepper'], start: [{ salted: 1, all: true }, { burn: 1, all: true }] },
  { name: 'Maracas Bay', of: ['bakeShark', 'seine'], won: { heal: 4 } },
  { name: 'Tamboo Band', of: ['tamboo', 'bottleSpoon'], third: [{ draw: 1 }] },
  { name: 'Crop Over', of: ['cutlass', 'caneStalk'], start: [{ might: 1 }] },
  { name: 'Rum Shop Table', of: ['dominoes', 'allFours'], shuffle: [{ guard: 4 }, { beats: 1 }] },
  { name: 'Gravedigger', of: ['corbeau', 'coffinNail'], kill: [{ guard: 5 }] },
  { name: 'Bush Fence', of: ['silkThorn', 'pricklyPear'], hurt: [{ dmg: 3 }] },
  { name: 'Mas Band', of: ['whistle', 'bandFlag'], power: [{ beats: 1 }] },
  { name: 'Parang Side', of: ['cuatro', 'boxBass'], third: [{ draw: 1 }] },
  { name: 'Ole Mas', of: ['powderTin', 'devilFire'], start: [{ dmg: 6, all: true }] },
  { name: 'Road March', of: ['tassa', 'engineRoom'], third: [{ beats: 1 }] },
  { name: 'Market Day', of: ['huckster', 'sousou'], won: { gold: 10 } },
  { name: "Tantie's Kitchen", of: ['cocoaTea', 'coconut'], won: { heal: 3 } },
  { name: 'Full Costume', of: ['stiltRibbons', 'stiltCaps'], once: true, rhythm: [{ draw: 1 }] },
  { name: "Robber's Getup", of: ['gunBelt', 'goldTooth'], payout: [{ boast: 2 }] },
  { name: 'Ole Jab', of: ['jabChains', 'greasePot'], pay: [{ dmg: 3, all: true }] },
  { name: 'Kalinda Yard', of: ['gayelleFlag', 'drumSkin'], counter: [{ guard: 2 }] },
];

// Bush teas and bottles: one use each, on your turn in a fight (tap it up top). You carry TUNE.tea.carry (1 more with
// the Ice Box). They drop after some fights, shops sell them and a few folk tales give them. Folk remedies from
// Tantie's kitchen, never health advice. `use` is the verb on the tip; ops are card ops (cleanse: clear your Salted,
// Shaken and Burn; purge: the curse cards in your hand are gone for this fight; count: the jumbie skips its next move).
// The design's Washing Blue bottle is the Garlic String here: Washing Blue is already a charm.
const TEAS = {
  feverGrass: { name: 'Fever Grass Tea', use: 'drink', icon: 'teapot', ops: [{ heal: 12 }], text: 'Heal 12', lore: "Tantie's lemongrass tea, for when the night gets into your bones." },
  shadoBeni:  { name: 'Shado Beni Tea', use: 'drink', icon: 'heart', ops: [{ cleanse: 1 }], text: 'Clear your Salted, Shaken and Burn', lore: 'Some call the herb spirit weed.' },
  cerasee:    { name: 'Cerasee', use: 'drink', icon: 'cup', ops: [{ purge: 1 }], text: 'Curse cards in your hand are gone for this fight', lore: 'The bitterest bush tea of all. One sip and bad luck lets go.' },
  ginger:     { name: 'Ginger Tea', use: 'drink', icon: 'mug', ops: [{ beats: 2 }], text: 'Beats +2', lore: 'Hot enough to keep a drummer going till morning.' },
  seaMoss:    { name: 'Sea Moss', use: 'drink', icon: 'jar', ops: [{ might: 2 }], text: 'Might +2 for this fight', lore: 'Drunk for strength, the old people say.' },
  pepper:     { name: 'Pepper Sauce', use: 'throw', icon: 'pepper', ops: [{ burn: 4, all: true }], text: 'Burn 4 to ALL', lore: 'Scotch bonnet. Mind your eyes.' },
  coarseSalt: { name: 'Coarse Salt', use: 'throw', icon: 'salt', ops: [{ salted: 3, all: true }], text: 'Salted 3 to ALL', lore: 'Every jumbie on the road fears salt.' },
  riceBag:    { name: 'Bag of Rice', use: 'throw', icon: 'rice', ops: [{ count: 1 }], text: 'A jumbie skips its next move to count the grains', lore: 'Spill rice and a jumbie must stop and count every grain.' },
  garlic:     { name: 'Garlic String', use: 'hang up', icon: 'garlic', ops: [{ guard: 12 }], text: 'Guard 12', lore: 'Hung over the door so a soucouyant stays outside.' },
};

// Enemy moves use the same ops, aimed at you: dmg (+hits), guard, might (for itself), salted / shaken / burn (on you),
// heal (itself), addCard: [card, n] (into your draw pile), mend (heals the boss), burnBoss (Burn on the boss),
// grab: n (takes cards from your draw pile and holds them till it dies), pull: n (takes them for the rest of the fight),
// capsize: n (if any of this move's damage gets through your Guard, you draw n fewer next turn), steal: n (takes your
// gold; kill it to get the gold back), flee (it leaves the fight with what it stole), ledger: n (takes your gold as
// Guard), jinx: n (n random cards in your next hand cost 1 more), write (one of your cards goes in the Book: no copy of
// it can be played until you deal the enemy `tear` damage in one turn), shield: n (each other jumbie gets n Guard), debt: n
// (each boss gets Might n), regrow: key (its cut minions of that kind grow back).
// Each enemy either cycles through `cycle` after its `first` move, or picks from `weights` (never the same move three
// times in a row). Intents show before you act. A move's `ifSalted` is the move it does instead while Salted; `note`
// (on the move or the enemy) is shown when you tap it. A `minion` doesn't need beating: it dies with its boss, and its
// `onDie` statuses land on the boss. A boss's minions stand in front of it: while one stands, cards can't be aimed at
// the boss (not a `flat` one, which lies on the road). `with`: minions that start the fight beside it. `page`: its Folklore Book page,
// if not its own. `turncoat: n`: play a Skill as your first card and it hits each other jumbie for n, then runs off.
// `rises`: it gets up once more at half health, unless it's Salted when it falls. `gives: [card, n]`: cards it puts in
// your draw pile when the fight starts. `clock: n`: J'ouvert comes on turn n of its fight (Beats +1 a turn, and every
// card counts as Rhythm).
const ENEMIES = {
  douen: { name: 'Douen', art: 'douen', hp: [14, 18], weights: { scratch: 0.65, call: 0.35 },
    moves: { scratch: { name: 'Scratch', ops: [{ dmg: 6 }] }, call: { name: 'Calls Your Name', ops: [{ dmg: 3 }, { shaken: 1 }] } } },
  bird: { name: 'Jumbie Bird', art: 'bird', hp: [32, 36], first: 'omen', cycle: ['peck', 'peck', 'omen'],
    moves: { peck: { name: 'Peck', ops: [{ dmg: 8 }] }, omen: { name: 'Death Omen', ops: [{ salted: 2 }] } } },
  duppy: { name: 'Duppy', art: 'duppy', hp: [28, 32], weights: { chill: 0.6, drift: 0.4 },
    moves: { chill: { name: 'Cold Touch', ops: [{ dmg: 8 }, { shaken: 1 }] }, drift: { name: 'Drift Away', ops: [{ guard: 8 }, { might: 1 }] } } },
  bacoo: { name: 'Bacoo', art: 'bacoo', hp: [42, 46], weights: { pelt: 0.6, bottle: 0.4 },
    moves: { pelt: { name: 'Pelt Stones', ops: [{ dmg: 4, hits: 3 }] }, bottle: { name: 'Back in the Bottle', ops: [{ guard: 10 }, { might: 2 }] } } },
  // The Spoilt Mas: old mas characters the Devil has written into his Book, so tonight they play for him. Beat a big
  // one and it's free, and gives you its charm (CHARMS `spoilt`). They walk every road on later nights (SPOILT_MAS).
  fancySailor: { name: 'Fancy Sailor', art: 'fancySailor', hp: [94, 100], elite: true, first: 'powder', cycle: ['dance', 'barge', 'powder'], taunts: ['Ahoy! Powder for everybody!'],
    note: 'Every time he powders you, his dance hits harder. Beat him to free him: he gives you his Powder Tin.',
    moves: { powder: { name: 'Powder in Your Eyes', ops: [{ shaken: 2 }, { might: 1 }] }, dance: { name: 'The Sailor Dance', ops: [{ dmg: 3, hits: 4 }] },
      barge: { name: 'Bad Behaviour', ops: [{ dmg: 14 }] } } },
  badSailor: { name: 'Bad Behaviour Sailor', art: 'badSailor', hp: [26, 30], page: 'fancySailor', weights: { shove: 0.6, powder: 0.4 },
    moves: { shove: { name: 'Shove', ops: [{ dmg: 8 }] }, powder: { name: 'Throw Powder', ops: [{ dmg: 3 }, { shaken: 1 }] } } },
  blueDevil: { name: 'Blue Devil', art: 'blueDevil', hp: [92, 98], elite: true, first: 'pay', cycle: ['fire', 'fork', 'pay'], taunts: ['Pay the devil! PAY!'],
    note: 'He keeps the gold you pay as Guard. Beat him to get it all back, and to free him: he gives you his fire.',
    moves: { pay: { name: 'Pay the Devil!', ops: [{ ledger: 15 }, { guard: 6 }] }, fire: { name: 'Breathe Fire', ops: [{ dmg: 6 }, { burn: 4 }] },
      fork: { name: 'Pitchfork', ops: [{ dmg: 14 }] } } },
  blueImp: { name: 'Little Blue Devil', art: 'blueImp', hp: [22, 26], page: 'blueDevil', weights: { poke: 0.6, pay: 0.4 }, note: 'Beat it to get back the gold it took.',
    moves: { poke: { name: 'Fork Poke', ops: [{ dmg: 6 }] }, pay: { name: 'Pay the Devil!', ops: [{ dmg: 3 }, { ledger: 8 }] } } },
  calf: { name: 'Rolling Calf', art: 'calf', hp: [48, 52], first: 'eyes', cycle: ['charge', 'charge', 'eyes'],
    moves: { charge: { name: 'Charge', ops: [{ dmg: 13 }] }, eyes: { name: 'Fiery Eyes', ops: [{ burn: 4 }, { guard: 8 }] } } },
  lagahoo: { name: 'Lagahoo', art: 'lagahoo', hp: [88, 94], elite: true, first: 'shift', cycle: ['lash', 'coffin', 'lash', 'shift'], taunts: ['Chain and coffin!'],
    moves: { shift: { name: 'Shape-shift', ops: [{ might: 3 }] }, lash: { name: 'Chain Lash', ops: [{ dmg: 12 }] }, coffin: { name: 'Drag the Coffin', ops: [{ dmg: 8 }, { guard: 12 }] } } },
  diablesse: { name: 'La Diablesse', art: 'diablesse', hp: [86, 90], elite: true, first: 'beckon', weights: { hoof: 0.4, dance: 0.4, beckon: 0.2 }, taunts: ['Come walk with me, handsome...'],
    moves: { beckon: { name: 'Beckon', ops: [{ addCard: ['lured', 2] }, { might: 1 }] }, hoof: { name: 'Hoof Kick', ops: [{ dmg: 16 }] }, dance: { name: 'Swirling Dance', ops: [{ dmg: 6, hits: 2 }] } } },
  soucouyant: { name: 'Soucouyant', art: 'soucouyant', hp: [170, 170], boss: true, saltX2: true, first: 'hex', cycle: ['claw', 'cackle', 'claw', 'hex'],
    moves: { hex: { name: 'Old Hex', ops: [{ salted: 2 }, { shaken: 1 }] }, claw: { name: 'Claw', ops: [{ dmg: 12 }] }, cackle: { name: 'Cackle', ops: [{ guard: 14 }, { might: 1 }] } },
    // At half health she sheds her skin and flies as a ball of fire.
    // Her skin stays on the road (`spawn`): salt it or tear it up, or it creeps back and heals her.
    phase2: { at: 0.5, name: 'Soucouyant (Fireball)', art: 'fireball', spawn: 'skin', banner: 'She sheds her skin!', first: 'fireball', cycle: ['blaze', 'suck', 'fireball'],
      moves: { fireball: { name: 'Fireball', ops: [{ dmg: 11 }, { burn: 3 }] }, blaze: { name: 'Blaze', ops: [{ dmg: 4, hits: 3 }] }, suck: { name: 'Blood Suck', ops: [{ dmg: 9 }, { heal: 8 }] } } },
    taunts: ['Ah smell sweet blood on the road tonight...', 'Yuh salt cyah hold me! Watch me shed this skin!'] },
  // While it's Salted or torn up (beaten), she can't heal; tearing it up sets her on fire.
  skin: { name: 'Her Skin', art: 'skin', hp: [20, 20], minion: true, flat: true, page: 'soucouyant', onDie: { burn: 10 }, cycle: ['creep'],
    moves: { creep: { name: 'Creep Back', ifSalted: 'shrivel', note: 'Salt it or tear it up to stop it.', ops: [{ mend: 6 }] },
      shrivel: { name: 'Shrivel', note: "Salted, it can't creep back, and she can't heal.", ops: [{ burnBoss: 3 }] } } },
  // Chapter 1's other boss. With the boy on its back it gallops; at half health he falls off and fights on foot.
  horse: { name: 'Three-Foot Horse', art: 'horse', hp: [150, 150], boss: true, first: 'whoop', cycle: ['gallop', 'kick', 'rear', 'whoop'],
    moves: { whoop: { name: 'The Boy Whoops', ops: [{ dmg: 5 }, { shaken: 1 }] }, gallop: { name: 'Gallop', ops: [{ dmg: 4, hits: 3 }] },
      kick: { name: 'Three-Foot Kick', ops: [{ dmg: 12 }] }, rear: { name: 'Rear Up', ops: [{ guard: 14 }] } },
    phase2: { at: 0.5, name: 'Three-Foot Horse', art: 'horse2', spawn: 'boy', banner: 'The boy falls off!', first: 'breath', cycle: ['gallop', 'stamp', 'breath'],
      moves: { breath: { name: 'Poison Breath', ops: [{ dmg: 3 }, { burn: 3 }] }, gallop: { name: 'Gallop', ops: [{ dmg: 4, hits: 3 }] }, stamp: { name: 'Stamp', ops: [{ dmg: 14 }] } } },
    taunts: ['Hoo-hoo-HOOOO! Nothing outrun the three-foot horse!', 'Whoa! Horse, wait for me!'] },
  boy: { name: 'Whooping Boy', art: 'boy', hp: [28, 28], minion: true, page: 'horse', onDie: { shaken: 2 }, cycle: ['stone', 'whoop'],
    note: 'Beat the boy and the horse panics: Shaken 2.',
    moves: { whoop: { name: 'Whoop!', ops: [{ dmg: 3 }, { shaken: 1 }] }, stone: { name: 'Sling a Stone', ops: [{ dmg: 6 }] } } },

  // Chapter 2: the high woods and the river.
  caller: { name: 'Calling Douen', art: 'douen2', hp: [20, 24], page: 'douen', weights: { scratch: 0.6, call: 0.4 },
    moves: { scratch: { name: 'Scratch', ops: [{ dmg: 7 }] }, call: { name: 'Calls Your Name', ops: [{ dmg: 3 }, { addCard: ['called', 1] }] } } },
  hupia: { name: 'Hupia', art: 'hupia', hp: [30, 34], weights: { feed: 0.6, flit: 0.4 },
    moves: { feed: { name: 'Night Feed', ops: [{ dmg: 8 }, { heal: 5 }] }, flit: { name: 'Flit Away', ops: [{ guard: 8 }, { might: 1 }] } } },
  bolom: { name: 'Ti Bolom', art: 'bolom', hp: [22, 26], turncoat: 10, weights: { bite: 0.6, wail: 0.4 }, taunts: ['Wah! Wah! Help me, mister!'],
    note: 'Play a Skill as your first card of the fight and it turns on the other jumbies.',
    moves: { bite: { name: 'Bite', ops: [{ dmg: 8 }] }, wail: { name: 'Cry Like a Lost Child', ops: [{ shaken: 1 }, { salted: 1 }] } } },
  saapin: { name: 'Saapin', art: 'saapin', hp: [76, 82], elite: true, first: 'hiss', cycle: ['whip', 'coil', 'whip', 'hiss'], taunts: ['Such pretty eyes. Look at my snake, darling...'],
    moves: { whip: { name: 'Hair Whip', ops: [{ dmg: 13 }] }, coil: { name: 'Coil', ops: [{ dmg: 7 }, { guard: 12 }] }, hiss: { name: 'Hiss', ops: [{ salted: 2 }, { might: 1 }] } } },
  cobra: { name: 'Cobra', art: 'cobra', hp: [26, 30], minion: true, page: 'saapin', onDie: { shaken: 3 }, weights: { strike: 0.65, hood: 0.35 },
    note: 'Kill the cobra and the Saapin is Shaken 3.',
    moves: { strike: { name: 'Venom Strike', ops: [{ dmg: 5 }, { burn: 3 }] }, hood: { name: 'Spread Hood', ops: [{ guard: 8 }, { might: 1 }] } } },
  fairMaid: { name: 'Fair Maid', art: 'fairMaid', hp: [98, 104], elite: true, first: 'sing', cycle: ['comb', 'rush', 'sing'], taunts: ['Come closer, sweetness. The water warm tonight...'],
    moves: { sing: { name: 'Sing on the Rock', note: 'The cards she pulls are gone for the rest of the fight.', ops: [{ pull: 2 }, { guard: 14 }] },
      comb: { name: 'Golden Comb', ops: [{ dmg: 7, hits: 2 }] }, rush: { name: 'River Rush', ops: [{ dmg: 17 }] } } },
  // Massacooraman: every third turn he capsizes the boat; at half health he comes up angry and does it every other turn.
  massa: { name: 'Massacooraman', art: 'massa', hp: [215, 215], boss: true, cycle: ['reach', 'dive', 'capsize'],
    moves: { reach: { name: 'Grab the Boat', ops: [{ dmg: 15 }] }, dive: { name: 'Dive Under', ops: [{ guard: 20 }, { might: 1 }] },
      capsize: { name: 'Capsize!', ops: [{ dmg: 10 }, { capsize: 2 }] } },
    phase2: { at: 0.5, name: 'Massacooraman (Angry)', art: 'massa', banner: 'He comes up angry!', first: 'capsize', cycle: ['reach', 'capsize'],
      moves: { reach: { name: 'Grab the Boat', ops: [{ dmg: 14 }] },
        capsize: { name: 'Capsize!', ops: [{ dmg: 11 }, { capsize: 2 }] } } },
    taunts: ['Who paddling on MY river this late?', 'You wet me! Now I go turn this boat over for good!'] },
  // The Lusca: its hands grab your cards; cut a hand to get its card back. At half health it grows another hand.
  lusca: { name: 'Lusca', art: 'lusca', hp: [185, 185], boss: true, with: ['tentacle', 'tentacle'], first: 'ink', cycle: ['bite', 'drag', 'ink'],
    moves: { bite: { name: 'Shark Bite', ops: [{ dmg: 15 }] }, drag: { name: 'Pull Under', ops: [{ dmg: 7, hits: 2 }] }, ink: { name: 'Ink Cloud', ops: [{ guard: 12 }, { shaken: 1 }] } },
    phase2: { at: 0.5, name: 'Lusca', art: 'lusca', spawn: 'tentacle', banner: 'It grows another hand!', first: 'boil', cycle: ['drag', 'bite', 'boil'],
      moves: { bite: { name: 'Shark Bite', ops: [{ dmg: 16 }] }, drag: { name: 'Pull Under', ops: [{ dmg: 7, hits: 2 }] }, boil: { name: 'The Water Bubbles', ops: [{ guard: 14 }, { might: 1 }] } } },
    taunts: ['The blue hole deep, and it hungry.', 'Him of the Hands have plenty more hands!'] },
  tentacle: { name: 'Hand', art: 'tentacle', hp: [16, 16], minion: true, page: 'lusca', first: 'grab', cycle: ['squeeze', 'grab'], note: 'Cut the hand to get your card back.',
    moves: { grab: { name: 'Grab', ops: [{ grab: 1 }] }, squeeze: { name: 'Squeeze', ops: [{ dmg: 5 }] } } },

  // Chapter 3: the Great House.
  dutchy: { name: 'Dutchman Jumbie', art: 'dutchy', hp: [36, 40], page: 'dutchman', weights: { cane: 0.6, luck: 0.4 },
    moves: { cane: { name: "Planter's Cane", ops: [{ dmg: 10 }] }, luck: { name: 'Bad Luck', note: 'A jinxed card costs 1 more Beat that turn.', ops: [{ dmg: 4 }, { jinx: 1 }] } } },
  imp: { name: 'Imp', art: 'imp', hp: [18, 22], first: 'snatch', cycle: ['jab', 'snatch', 'flee'], note: 'Kill it before it runs off with your gold.',
    moves: { snatch: { name: 'Snatch', ops: [{ steal: 12 }] }, jab: { name: 'Pitchfork Jab', ops: [{ dmg: 7 }] },
      flee: { name: 'Run Off', note: 'It leaves the fight with the gold it took.', ops: [{ flee: true }] } } },
  graveDuppy: { name: 'Graveyard Duppy', art: 'graveDuppy', hp: [24, 28], page: 'duppy', rises: true, weights: { claw: 0.6, moan: 0.4 },
    note: 'It gets up once more, unless it is Salted when it falls.',
    moves: { claw: { name: 'Grave Claw', ops: [{ dmg: 9 }] }, moan: { name: 'Moan', ops: [{ dmg: 4 }, { shaken: 1 }] } } },
  // Ole Higue brings rice: throw a handful and she skips her next move to count it, but every count makes her angrier.
  oleHigue: { name: 'Ole Higue', art: 'oleHigue', hp: [100, 106], elite: true, gives: ['rice', 2], first: 'flare', cycle: ['swoop', 'suck', 'blaze', 'flare'],
    note: 'Throw rice and she must stop to count it. Every count makes her angrier.', taunts: ['Who leave the door open? Ole Higue thirsty tonight...'],
    moves: { flare: { name: 'Flare Up', ops: [{ guard: 12 }, { might: 1 }] }, swoop: { name: 'Swoop', ops: [{ dmg: 7, hits: 2 }, { burn: 2 }] },
      suck: { name: 'Blood Suck', ops: [{ dmg: 11 }, { heal: 8 }] }, blaze: { name: 'Blaze Down', ops: [{ dmg: 22 }] } } },
  // The devil band's Dragon, held back on a chain by two Imps: kill one and it lunges harder.
  dragon: { name: 'Dragon', art: 'dragon', hp: [98, 104], elite: true, first: 'roar', cycle: ['lunge', 'smoke', 'lunge', 'roar'], taunts: ['RRRAAAWR!'],
    moves: { roar: { name: 'Roar', ops: [{ guard: 10 }, { shaken: 1 }] }, lunge: { name: 'Lunge', ops: [{ dmg: 11 }] }, smoke: { name: 'Smoke and Fire', ops: [{ dmg: 5, hits: 2 }, { burn: 2 }] } } },
  chainImp: { name: 'Imp', art: 'chainImp', hp: [18, 20], minion: true, page: 'dragon', onDie: { might: 3 }, weights: { prod: 0.7, jeer: 0.3 },
    note: 'It holds the chain. Kill it and the Dragon lunges harder: Might 3.',
    moves: { prod: { name: 'Prod', ops: [{ dmg: 4 }] }, jeer: { name: 'Jeer', ops: [{ shaken: 1 }] } } },
  // The Bookman writes your cards into the Book; deal him `tear` in one turn to tear the newest page out.
  bookman: { name: 'Bookman', art: 'bookman', hp: [245, 245], boss: true, tear: 15, first: 'write', cycle: ['fork', 'band', 'write'],
    moves: { write: { name: 'Write a Name', note: 'Deal him 15 in one turn to tear a page out.', ops: [{ write: 1 }, { guard: 10 }] },
      fork: { name: "Devil's Fork", ops: [{ dmg: 18 }] }, band: { name: 'Strike Up the Band', ops: [{ dmg: 6, hits: 3 }] } },
    phase2: { at: 0.5, name: 'Bookman (Furious)', art: 'bookman', banner: 'The pages turn by themselves!', first: 'write', cycle: ['fork', 'write'],
      moves: { write: { name: 'Write a Name', note: 'Deal him 15 in one turn to tear a page out.', ops: [{ write: 1 }, { dmg: 10 }] },
        fork: { name: "Devil's Fork", ops: [{ dmg: 21 }] } } },
    taunts: ['Name? Every name go in the Book.', 'You tearing MY pages? Then I write faster!'] },
  // The Dutchman takes your gold into his ledger as Guard (you get it all back when he falls) and jinxes your cards.
  dutchman: { name: 'Dutchman', art: 'dutchman', hp: [250, 250], boss: true, first: 'ledger', cycle: ['cane', 'luck', 'ledger'],
    note: 'Beat him and you get back every coin he took.',
    moves: { ledger: { name: 'The Ledger', ops: [{ ledger: 20 }, { guard: 6 }] },
      cane: { name: "Planter's Cane", ops: [{ dmg: 18 }] }, luck: { name: 'Bad Luck', note: 'A jinxed card costs 1 more Beat that turn.', ops: [{ dmg: 8 }, { jinx: 2 }] } },
    phase2: { at: 0.5, name: 'Dutchman (Counting)', art: 'dutchman', banner: 'He counts his losses!', first: 'luck', cycle: ['cane', 'ledger', 'luck'],
      moves: { ledger: { name: 'The Ledger', ops: [{ ledger: 25 }, { guard: 8 }] },
        cane: { name: "Planter's Cane", ops: [{ dmg: 21 }] }, luck: { name: 'Bad Luck', note: 'A jinxed card costs 1 more Beat that turn.', ops: [{ dmg: 10 }, { jinx: 2 }] } } },
    taunts: ['Everything on this estate belong to me. Including you.', 'My gold! Who dig up my gold?'] },

  // Chapter 4: the silk cotton tree. The Phantome stands over the Lagahoo and shields him until you break his leg.
  phantome: { name: 'Phantome', art: 'phantome', hp: [80, 84], elite: true, first: 'straddle', cycle: ['stomp', 'kick', 'straddle'],
    note: 'He shields the Lagahoo until you break his leg (half his HP).', taunts: ['Walk between my legs, little one. Go on. Walk.', 'My leg! You break my leg!'],
    moves: { straddle: { name: 'Stand Over Him', ops: [{ shield: 14 }, { guard: 10 }] }, stomp: { name: 'Stomp', ops: [{ dmg: 13 }, { shield: 8 }] },
      kick: { name: 'Long Leg Kick', ops: [{ dmg: 6, hits: 2 }, { shield: 8 }] } },
    phase2: { at: 0.5, name: 'Phantome (Kneeling)', art: 'phantome', banner: 'His leg breaks!', first: 'fist', cycle: ['sweep', 'fist'],
      moves: { fist: { name: 'Giant Fist', ops: [{ dmg: 15 }] }, sweep: { name: 'Sweep the Road', ops: [{ dmg: 7, hits: 2 }] } } } },
  wolf: { name: 'Lagahoo', art: 'lagahoo', hp: [90, 94], page: 'lagahoo', first: 'shift', cycle: ['lash', 'coffin', 'lash', 'shift'],
    taunts: ['Remember me? This time the coffin is yours.'],
    moves: { shift: { name: 'Shape-shift', ops: [{ might: 2 }] }, lash: { name: 'Chain Lash', ops: [{ dmg: 12 }] }, coffin: { name: 'Drag the Coffin', ops: [{ dmg: 8 }, { guard: 10 }] } } },
  // The Devil: while his roots stand, the jumbies who owe him pay up (Might). Cut roots grow back. J'ouvert comes on turn 7.
  devil: { name: 'Devil', art: 'devil', hp: [265, 265], boss: true, clock: 7, with: ['root', 'root', 'root'], first: 'fork', cycle: ['brimstone', 'regrow', 'collect', 'fork'],
    note: "J'ouvert comes on turn 7: the drums give you 1 more Beat a turn, and every card counts as Rhythm.",
    moves: { fork: { name: 'Pitchfork', ops: [{ dmg: 7, hits: 2 }] }, brimstone: { name: 'Brimstone', ops: [{ dmg: 10 }, { burn: 2 }] },
      regrow: { name: 'The Roots Grow Back', ops: [{ regrow: 'root' }, { guard: 12 }] }, collect: { name: 'Collect', ops: [{ dmg: 16 }] } },
    phase2: { at: 0.5, name: 'Devil (Raging)', art: 'devil', banner: 'The whole tree shakes!', first: 'regrow', cycle: ['collect', 'brimstone', 'regrow'],
      moves: { collect: { name: 'Collect', ops: [{ dmg: 18 }] }, brimstone: { name: 'Brimstone', ops: [{ dmg: 11 }, { burn: 3 }] },
        regrow: { name: 'The Roots Grow Back', ops: [{ regrow: 'root' }, { guard: 12 }] } } },
    taunts: ["Every jumbie on this island owe me. Before J'ouvert, your name go be mine.", 'This tree is MINE! Every root, every soul!'] },
  root: { name: 'Root', art: 'root', hp: [16, 16], minion: true, regrows: true, page: 'devil', cycle: ['debt', 'grip'],
    note: 'While a root stands, the jumbies keep paying their debts to the Devil. Cut it, though it grows back.',
    debtors: ['The Soucouyant', 'The Lagahoo', 'La Diablesse', 'The Massacooraman', 'The Lusca', 'The Saapin', 'Ole Higue', 'The Dutchman'],
    moves: { debt: { name: 'Call in a Debt', ops: [{ debt: 1 }] }, grip: { name: 'Grip', ops: [{ dmg: 3 }] } } },
};

// The chapters of a night, walked one after another in the same run. Each has its own map, jumbies, rooms and a pool
// of bosses: every run picks one per chapter, and the map shows which one is waiting.
const ACTS = [
  { name: 'The Village Road', time: 'Dusk', start: 'Night falls.', floors: 12,
    dusk: ['The jumbies are bold on the roads tonight.', 'The jumbies are back, and angrier.'], // the act card: night 1, later nights
    early: [['douen', 'douen'], ['bird'], ['duppy']], // the first 3 fights
    normal: [['bacoo'], ['calf'], ['douen', 'bird'], ['duppy', 'duppy'], ['douen', 'douen', 'douen'], ['bird', 'duppy'], ['badSailor', 'badSailor'], ['badSailor', 'bird']],
    elites: [['lagahoo'], ['diablesse'], ['fancySailor']],
    bosses: ['soucouyant', 'horse'],
    rest: { name: "Tantie's Porch", text: "The porch light is on and there's bush tea on the stove. Tantie says you can stay till you're ready." },
    shop: { name: 'The Parlour', text: 'Miss Ivy sells a little of everything from her front room. Tap something to buy it.' } },
  { name: 'The High Woods and the River', time: 'Midnight', start: 'Midnight.', floors: 12,
    arrive: { title: 'Midnight', text: 'The church bell strikes twelve.' }, scene: 'midnight', // the screen and story before it
    dusk: ['The road climbs into the high woods, then down to the black river.', 'Midnight again, and the river is high.'],
    early: [['caller', 'caller'], ['hupia'], ['bolom', 'caller']],
    normal: [['caller', 'caller', 'caller'], ['hupia', 'hupia'], ['bolom', 'hupia'], ['caller', 'hupia'], ['bolom', 'caller', 'caller'], ['duppy', 'caller'], ['bird', 'hupia'], ['calf', 'caller'], ['blueImp', 'blueImp'], ['blueImp', 'caller']],
    elites: [['saapin', 'cobra'], ['fairMaid'], ['blueDevil']],
    bosses: ['massa', 'lusca'],
    rest: { name: "Cousin Dolly's Hut", text: "Tantie's cousin Dolly keeps a fishing hut on the riverbank. There's fish broth on the fire and a hammock free." },
    shop: { name: "Boysie's Pirogue", cheapTea: true, text: 'Boysie the river huckster sells from his boat, tied up at the bank. Bush tea cheap, cards dear. Tap something to buy it.' } },
  { name: 'The Great House', time: "Two o'clock", start: "Two o'clock.", floors: 12,
    arrive: { title: "Two o'clock", text: 'A cock crows, far too early.' }, scene: 'twoOclock',
    dusk: ['The road ends at the old Great House, and the devil band is playing inside.', "Two o'clock again, and the Great House lamps are lit."],
    early: [['graveDuppy', 'imp'], ['dutchy'], ['imp', 'imp']],
    normal: [['dutchy', 'imp'], ['graveDuppy', 'graveDuppy'], ['imp', 'imp', 'dutchy'], ['dutchy', 'dutchy'], ['graveDuppy', 'imp', 'imp'], ['dutchy', 'graveDuppy'], ['calf', 'imp'], ['hupia', 'graveDuppy']],
    elites: [['oleHigue'], ['dragon', 'chainImp', 'chainImp']],
    bosses: ['bookman', 'dutchman'],
    rest: { name: 'The Estate Kitchen', text: 'Tantie got here before you. "My great-grandmother cooked in this kitchen," she says, and puts the pot on.' },
    shop: { name: 'The Mas Camp', text: "An old wire-bender builds costumes in the back of the estate yard, and sells what he can't wear. Tap something to buy it." } },
  // Chapter 4, only with all three gifts (rules.js lastAct): one straight road (`road`) to the silk cotton tree.
  { name: 'The Silk Cotton Tree', time: "Four o'clock", start: "Four o'clock.", floors: 3, road: ['event', 'elite', 'rest'],
    arrive: { title: "Four o'clock", text: 'The Book is shut, but the great silk cotton tree still stands, and something inside it is laughing.' }, scene: 'fourOclock',
    dusk: ['One road left, straight to the great silk cotton tree.', "Four o'clock again, and the tree is waiting."],
    early: [], normal: [], elites: [['phantome', 'wolf']], bosses: ['devil'],
    rest: { name: 'The Band Gathers', full: true, text: "The Chantwell's band waits up the road with drums and flags, and Tantie has brought cocoa tea. Nobody goes to the tree alone." } },
];
// Later nights: the Devil has spoilt more of the old mas, so they walk every chapter's road (not Chapter 4's), big and small.
const SPOILT_MAS = { elites: [['fancySailor'], ['blueDevil']], normal: [['badSailor', 'badSailor', 'badSailor'], ['blueImp', 'blueImp'], ['badSailor', 'blueImp']] };

// Folklore encounters (the ? on the map). Outcomes are ops for rules.js `eventOutcome`:
// gold, hp (lose or heal), maxHp, charm, remove (pick a card to remove), upgrade (a random card), addCard, rareCard
// (pick 1 of 3 rares), nextFight (statuses on the next fight's enemies), weakRoots (the Devil's roots fight at half HP), gamble: [chance, win, lose] (with `odds`: a
// different chance for some heroes).
// `talk`: [who (PEOPLE), what they say]; `pages`: the Folklore Book pages it unlocks; `acts`: the chapters it turns up
// in (Chapter 1 if not given; none for the ones the rules start themselves).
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
      { label: 'Keep a bag for the road', note: 'Get a Bag of Rice (throw it in a fight: a jumbie skips a move)', out: { tea: 'riceBag' } },
    ] },
  anansi: { title: "Anansi's Bargain", art: 'anansi', pages: ['anansi'], acts: [1, 2, 3],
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
      { label: 'Take some tea for the road', note: 'Get a random bush tea', out: { tea: 'random' } },
      { label: 'Play dominoes', note: 'Even odds: win 60 gold or lose 25', out: { gamble: [0.5, { gold: 60 }, { gold: -25 }] } },
    ] },
  mamaDlo: { title: "Mama D'Glo", art: 'mamaDlo', pages: ['mamaDlo'],
    talk: ['mamaDlo', 'Who come to trouble my river? The gold is for the greedy. The long way home is for the wise.'],
    text: 'A woman with an anaconda\'s tail rises from the river, gold bangles shining. Gold glints on the bank behind her.',
    options: [
      { label: 'Shoe in hand, walk home backwards', note: 'Upgrade a random card', out: { upgrade: true } },
      { label: 'Grab the gold', note: "+75 gold. Add River's Grudge (a curse) to your deck", out: { gold: 75, addCard: 'riverCurse' } },
    ] },
  // Two of the three gifts. Chapter 2's treasure, while you don't have Papa Bois' Leaf (rules.js enterNode)...
  hog: { title: 'The Sick Hog', art: 'papaBois', pages: ['papaBois'], acts: [],
    talk: ['papaBois', 'Black sap in the river, and now my animals sick. You go help him, or help yourself?'],
    text: 'A wild hog lies beside a buried box, black sap on its tusks, too sick to stand. An old man with goat hooves watches from the trees. You keep your eyes on his face.',
    options: [
      { label: 'Calm the hog', note: "Leave the box. Papa Bois gives you his Leaf, one of the three gifts", out: { charm: 'leafGift' } },
      { label: 'Open the box', note: 'Get a random charm', out: { charm: 'random' } },
    ] },
  // ...and after you beat the Fair Maid, while you don't have Mama D'Glo's Comb (rules.js fightWon).
  goldComb: { title: 'The Golden Comb', art: 'mamaDlo', pages: ['mamaDlo'], acts: [],
    talk: ['mamaDlo', 'That comb belong to the river. Give it back to the water, and the river go remember you.'],
    text: "The Fair Maid's golden comb lies on her rock, heavy and bright. Mama D'Glo rises from the water beside it.",
    options: [
      { label: "Give it back to Mama D'Glo", note: "Get Mama D'Glo's Comb, one of the three gifts", out: { charm: 'comb' } },
      { label: 'Keep it and sell it', note: '+150 gold', out: { gold: 150 } },
    ] },
  rumRice: { title: 'Rum and Rice', art: 'tree', pages: ['tree'], acts: [4],
    talk: ['tree', 'Nobody cut this tree without rum and rice at the roots. Nobody fight what living in it without them, neither.'],
    text: 'The great silk cotton tree fills the sky ahead. Its roots spread across the road, and something under them is whispering.',
    options: [
      { label: 'Pour rum and rice at the roots', note: "-40 gold. The tree's spirits weaken the Devil's roots: half HP", need: { gold: 40 }, out: { gold: -40, weakRoots: true } },
      { label: 'Sit with the spirits a while', note: 'Heal 12 HP', out: { hp: 12 } },
    ] },
  // The heroes you aren't playing turn up as folk tales (`npc`: never while you play them).
  robber: { title: 'The Midnight Robber', art: 'robber', npc: 'robber', pages: ['robber'], acts: [1, 2, 3],
    talk: ['robber', 'Halt! I am the Robber of the Midnight Road! Thunder is my drum and lightning is my lamp. Who dares walk MY road?'],
    text: 'A man in black blocks the road, his wide hat hung with skulls. He wants a robber-talk contest.',
    options: [
      { label: 'Boast back', note: 'Even odds: get Robber Talk, or lose 6 HP', out: { gamble: [0.5, { addCard: 'robberTalk' }, { hp: -6 }] } },
      { label: 'Drop a coin in his money box', note: '-20 gold. Upgrade a random card', need: { gold: 20 }, out: { gold: -20, upgrade: true } },
    ] },
  jab: { title: 'The Jab at the Bridge', art: 'jab', npc: 'jab', pages: ['jab'], acts: [1, 2, 3],
    talk: ['jab', 'Pay the devil! Pay me, or I go pay you.'],
    text: 'A man shining black with molasses, horns on his helmet, cracks a long whip across the bridge.',
    options: [
      { label: 'Pay in gold', note: '-25 gold. He shows you a trick: upgrade a random card', need: { gold: 25 }, out: { gold: -25, upgrade: true } },
      { label: 'Pay in blood', note: 'Lose 7 HP. He gives you his whip card', out: { hp: -7, addCard: 'jabWhip' } },
      { label: 'Go round by the river', note: 'The long way: nothing gained', out: {} },
    ] },
  stick: { title: 'The Gayelle', art: 'stick', npc: 'stick', pages: ['stick'], acts: [1, 2, 3],
    talk: ['stick', 'Bring the drum. I ready. Who stepping in the ring with me?'],
    text: 'Drummers beat out a ring by the roadside. In the middle, a woman with her head tied turns a seasoned stick, waiting.',
    options: [
      { label: 'Step in the ring', note: 'Even odds: win her Kalinda Stick card, or lose 8 HP', out: { gamble: [0.5, { addCard: 'kalindaStick' }, { hp: -8 }] } },
      { label: 'Play the drum for her', note: 'Heal 10 HP', out: { hp: 10 } },
    ] },
  silkCotton: { title: 'The Silk Cotton Tree', art: 'tree', pages: ['tree', 'devil'],
    talk: ['tree', 'Come closer, little one. I could teach you something old... Just tell me your name first.'],
    text: 'Jumbies whisper from the roots of a giant silk cotton tree. One voice is deeper than the rest.',
    options: [
      { label: 'Listen', note: 'Lose 8 HP. Pick a rare card', out: { hp: -8, rareCard: true } },
      { label: 'Hurry past', note: 'Nothing happens', out: {} },
    ] },
  // Chapter 2
  guava: { title: 'The Guava Trees', art: 'hupia', pages: ['hupia'], acts: [2],
    text: 'Ripe guavas hang low over the path, and something with leathery wings is already feeding. Hupia, the old dead, out for their fruit.',
    options: [
      { label: 'Pick a few guavas', note: 'Heal 15 HP. Jumbies in your next fight start with Might 2', out: { hp: 15, nextFight: { might: 2 } } },
      { label: 'Leave the trees to them', note: 'Nothing happens', out: {} },
    ] },
  crying: { title: 'A Child Crying', art: 'bolom', pages: ['bolom'], acts: [2],
    text: 'Somewhere off the path, deep in the bush, a child is crying. It sounds lost. It sounds very close.',
    options: [
      { label: 'Follow the cry', note: 'Even odds: pick a rare card, or lose 12 HP', out: { gamble: [0.5, { rareCard: true }, { hp: -12 }] } },
      { label: 'Stay on the road', note: 'Nothing happens', out: {} },
    ] },
  chickcharney: { title: 'The Chickcharney', art: 'chick', pages: ['chickcharney'], acts: [2],
    text: 'Red eyes blink from a nest in two pine trees bent together. The little creature turns its head nearly all the way round to watch you pass.',
    options: [
      { label: 'Bow and wish it good night', note: 'Get the Chickcharney Feather', out: { charm: 'feather' } },
      { label: 'Shake its tree', note: '+60 gold. Add Bad Luck (a curse) to your deck', out: { gold: 60, addCard: 'badLuck' } },
    ] },
  // Chapter 3
  dameLorraine: { title: "Dame Lorraine's Ball", art: 'dameLorraine', pages: ['dameLorraine'], acts: [3],
    talk: ['dameLorraine', "Come in, come in, darling! The ball just starting. Mind your manners, the planters' wives watching."],
    text: "Music in the Great House ballroom. The ghosts of the old planters' wives are dancing, and the Dame Lorraine mas is mocking every step.",
    options: [
      { label: 'Dance the quadrille', note: 'Lose 6 HP. Upgrade a random card', out: { hp: -6, upgrade: true } },
      { label: 'Mock them, like the Dame Lorraine', note: '+50 gold. Jumbies in your next fight start with Might 2', out: { gold: 50, nextFight: { might: 2 } } },
      { label: 'Slip out the back', note: 'Nothing happens', out: {} },
    ] },
  extempo: { title: 'Extempo', art: 'imp', pages: ['imp'], acts: [3],
    talk: ['imp', 'You think you could sing? Picong me, then! First one to run out of verses lose!'],
    text: 'An Imp jumps on a barrel by the estate gate and starts a calypso duel, making up verses about you on the spot.',
    options: [
      { label: 'Sing back', note: 'Even odds (the Robber wins 4 in 5): pick a rare card, or lose 8 HP', out: { gamble: [0.5, { rareCard: true }, { hp: -8 }], odds: { robber: 0.8 } } },
      { label: 'Laugh and walk on', note: 'Nothing happens', out: {} },
    ] },
  pierrot: { title: 'Pierrot Grenade', art: 'pierrot', pages: ['pierrot'], acts: [3],
    talk: ['pierrot', 'Good evening! I am Pierrot Grenade, the most educated man in the Caribbean. Jumbie: J, U, M, B... I, E, E, E, E!'],
    text: 'A jester in a suit of bright rags blocks the road, spelling every word his own way and daring you to argue.',
    options: [
      { label: 'Correct his spelling', note: 'Even odds: +80 gold, or lose 10 HP', out: { gamble: [0.5, { gold: 80 }, { hp: -10 }] } },
      { label: 'Laugh along', note: 'Heal 12 HP', out: { hp: 12 } },
    ] },
  treasure: { title: "The Dutchman's Gold", art: 'dutchy', pages: ['dutchman'], acts: [3],
    text: 'Under a huge old tree at the edge of the cane, the ground is soft and freshly turned. Dutchman gold, they say, is never buried without a curse.',
    options: [
      { label: 'Dig it up', note: '+100 gold. Add Bad Luck (a curse) to your deck', out: { gold: 100, addCard: 'badLuck' } },
      { label: 'Leave it in the ground', note: 'Nothing happens', out: {} },
    ] },
};

// ---------- Story (see ../jumbie-road-story.md). Every line is our own, written in the style. ----------
// Who talks. Their portrait is assets/portraits/<key>.png once it's listed in PORTRAITS (until then the frame shows their drawing).
// The hero you're playing talks from the left, everyone else from the right. `you` is whichever hero you're playing.
const PEOPLE = {
  moko: { name: 'Moko Jumbie' },
  robber: { name: 'Midnight Robber' },
  jab: { name: 'Jab Jab' },
  stick: { name: 'Stickfighter' },
  anansi: { name: 'Anansi' },
  soucouyant: { name: 'Soucouyant' },
  lagahoo: { name: 'Lagahoo' },
  diablesse: { name: 'La Diablesse' },
  papaBois: { name: 'Papa Bois' },
  mamaDlo: { name: "Mama D'Glo" },
  wake: { name: 'Auntie at the wake' },
  tree: { name: 'A voice in the roots' },
  boy: { name: 'Whooping Boy' },
  massa: { name: 'Massacooraman' },
  lusca: { name: 'Lusca' },
  saapin: { name: 'Saapin' },
  fairMaid: { name: 'Fair Maid' },
  bookman: { name: 'Bookman' },
  dutchman: { name: 'Dutchman' },
  oleHigue: { name: 'Ole Higue' },
  imp: { name: 'Imp' },
  dameLorraine: { name: 'Dame Lorraine' },
  pierrot: { name: 'Pierrot Grenade' },
  fancySailor: { name: 'Fancy Sailor' },
  blueDevil: { name: 'Blue Devil' },
  devil: { name: 'The Devil' },
  phantome: { name: 'Phantome' },
  sara: { name: 'Gang Gang Sara' },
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
  ], robber: [
    ['soucouyant', 'Ah smell sweet blood on the road tonight... and a big mouth.'],
    ['robber', 'Madame, the Midnight Robber has heard of your skin. I shall rob it, and sell it back to you!'],
    ['soucouyant', 'Hah! Every drop I take go to the one in the silk cotton tree. Come, Robber. Come let me taste you.'],
  ] },
  soucouyantBeaten: { lines: [
    ['soucouyant', 'Aieee! Not the salt! My skin, I must get back in my skin!'],
    ['you', 'She drop something as she fly off. A page torn out of a big book... with every name in the village on it.'],
    ['anansi', "So the Devil's Book is real. One page saved. The rest of it still open, somewhere in the night."],
  ] },
  dawn: {
    lines: [
      ['anansi', "Look east! J'ouvert morning coming over the hill, and every jumbie running back in the bush."],
      ['anansi', 'The Book shut, and every name in it fly home. You hear the drums? The band coming down the road.'],
      ['anansi', 'Rest your feet now, or walk the road again tonight?'],
    ],
    again: [['anansi', "J'ouvert again! You walking this road like you own it."]],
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
  horse: { lines: [
    ['boy', 'Hoo-hoo-HOOOO! Look, horse! A man on stilts, walking slow-slow!'],
    ['moko', 'A horse with three legs, and a duppy boy on its back. Keep that poison breath to yourself, horse.'],
    ['boy', 'Nothing outrun the three-foot horse! Nobody! Run, stilt-man!'],
    ['moko', 'I not running. Long legs take long steps.'],
  ], robber: [
    ['boy', 'Hoo-hoo-HOOOO! Look, horse! A big hat walking by itself!'],
    ['robber', 'Halt, small duppy! You address the Midnight Robber, whose horse has SIX legs and breathes thunder!'],
    ['boy', 'Six? Hoo! Mine only need three. Run, Robber, run!'],
  ] },
  horseBeaten: { lines: [
    ['boy', 'Hoo... hoo... Horse, get up! Wait for me!'],
    ['you', 'They gallop off into the cane, and a torn page fall out of the saddlebag. Every name in the village, written in a big hand.'],
    ['anansi', "So the Devil's Book is real. One page saved. The rest of it still open, somewhere in the night."],
  ] },
  // Chapter 2 starts at midnight, straight after Chapter 1's boss.
  midnight: {
    lines: [
      ['anansi', "Hear that? The church bell striking twelve, and the Devil's Book still open."],
      ['anansi', 'The village was the easy part. The road go up through the high woods now, and down to the river.'],
      ['moko', 'Douens in the woods, and something big in the water. I hear the stories.'],
      ['anansi', "Then mind the douens. Whatever you do, don't answer when they call your name."],
    ],
    robber: [
      ['anansi', "Hear that? The church bell striking twelve, and the Devil's Book still open."],
      ['anansi', 'The village was the easy part. The road go up through the high woods now, and down to the river.'],
      ['robber', 'The river? I have crossed SEVEN rivers of fire! Lead on, spider.'],
      ['anansi', "Then mind the douens. Whatever you do, don't answer when they call your name."],
    ],
    again: [['anansi', 'Midnight! Down to the river, quick-quick.']],
  },
  massa: { lines: [
    ['massa', 'Who paddling on MY river this late? Every boat that cross here belong to me.'],
    ['moko', 'Massacooraman. Hair like river weed, and hands as big as the canoe.'],
    ['massa', 'The Devil promise me every name that drown tonight. Hold on to your boat, stilt-man!'],
  ], robber: [
    ['massa', 'Who paddling on MY river this late? Every boat that cross here belong to me.'],
    ['robber', 'YOUR river? I have robbed rivers of their FISH, hairy one! Out of my way!'],
    ['massa', 'The Devil promise me every name that drown tonight. Hold on to your boat, big-mouth!'],
  ] },
  massaBeaten: { lines: [
    ['massa', 'Gloop... the river take me back...'],
    ['anansi', 'He sink, and up float a page of the Book, wet but readable. Every fisherman on the river.'],
  ] },
  lusca: { lines: [
    ['lusca', 'Blub... the blue hole deep, and it hungry.'],
    ['moko', 'Half shark, half octopus. Him of the Hands. Keep them hands to yourself.'],
    ['lusca', 'Every hand hold a name for the Devil. Give me yours.'],
  ], robber: [
    ['lusca', 'Blub... the blue hole deep, and it hungry.'],
    ['robber', 'Hands? I have picked a thousand pockets, fish-face. Let us see whose hands are quicker!'],
    ['lusca', 'Every hand hold a name for the Devil. Give me yours.'],
  ] },
  luscaBeaten: { lines: [
    ['lusca', 'Blub... blub...'],
    ['anansi', 'It let go and sink back down the blue hole. One hand still holding a torn page of the Book: every name from the river villages.'],
  ] },
  saapin: { lines: [
    ['saapin', 'Such pretty eyes. Come, look at the snake on my back, darling.'],
    ['moko', 'I hear about you, Saapin. When you turn around, the snake come loose.'],
    ['saapin', "Then don't let me turn around..."],
  ], robber: [
    ['saapin', 'Such a loud mouth. Come, look at the snake on my back, darling.'],
    ['robber', 'Madame, the Robber of the Midnight Road fears no snake! ...Keep it on your side, though.'],
  ] },
  fairMaid: { lines: [
    ['fairMaid', 'Come closer, sweetness. Help me find my golden comb. The water warm tonight.'],
    ['moko', 'Golden comb, and a fish tail under the water. I know better than to swim with you.'],
  ], robber: [
    ['fairMaid', 'Come closer, sweetness. Help me find my golden comb. The water warm tonight.'],
    ['robber', 'Madame, the Midnight Robber does not swim. He WADES, majestically!'],
  ] },
  // The Spoilt Mas: old mas the Devil has written into his Book.
  fancySailor: { lines: [
    ['fancySailor', 'Ahoy, stilt-man! Hold still, let me powder you nice for the Devil.'],
    ['moko', 'Sailor, your eyes red like coals. Somebody write your name in that Book.'],
    ['fancySailor', 'Tonight I sail for HIM. Come, dance with me, nuh!'],
  ], robber: [
    ['fancySailor', 'Ahoy, big-mouth! Hold still, let me powder you nice for the Devil.'],
    ['robber', 'Sailor, you have powdered the wrong man. I shall knock your name clean out of that Book!'],
  ] },
  blueDevil: { lines: [
    ['blueDevil', 'Pay the devil! Pay the devil, or I hug you up and you go home blue!'],
    ['moko', 'Paramin devil? Every Carnival you play devil. Tonight you playing it for real.'],
    ['blueDevil', 'He write my name, stilt-man. Now everything I take, I take for him. PAY!'],
  ], robber: [
    ['blueDevil', 'Pay the devil! Pay the devil, or I hug you up and you go home blue!'],
    ['robber', 'Pay? PAY? The Midnight Robber does not PAY. The Midnight Robber gets PAID!'],
  ] },
  // Chapter 3 starts at two o'clock, straight after Chapter 2's boss.
  twoOclock: {
    lines: [
      ['anansi', "Two o'clock. Hear that cock crowing? Too early. Even the fowls frighten tonight."],
      ['anansi', 'The road end at the old Great House. The devil band playing inside, and the Book is there.'],
      ['moko', 'Then that is where I going.'],
      ['anansi', 'Mind the imps, they thief anything. And if a duppy fall down in the graveyard, salt it, or it get back up.'],
    ],
    robber: [
      ['anansi', "Two o'clock. Hear that cock crowing? Too early. Even the fowls frighten tonight."],
      ['anansi', 'The road end at the old Great House. The devil band playing inside, and the Book is there.'],
      ['robber', 'A Great House? Excellent. I have always wanted to rob one!'],
      ['anansi', 'Mind the imps, they thief anything. And if a duppy fall down in the graveyard, salt it, or it get back up.'],
    ],
    again: [['anansi', "Two o'clock! Up to the Great House, quick-quick."]],
  },
  bookman: { lines: [
    ['bookman', 'Name? Name, please. Everybody who pass here go in the Book.'],
    ['moko', 'The Bookman. Long gown, big book, and the whole devil band behind you.'],
    ['bookman', "The Devil want every name by J'ouvert, and I write fast. Starting with yours, stilt-man."],
    ['moko', 'Then I go tear out every page you write.'],
  ], robber: [
    ['bookman', 'Name? Name, please. Everybody who pass here go in the Book.'],
    ['robber', 'My NAME? My name is written in thunder across seven skies! Your little book cannot hold it!'],
    ['bookman', 'It hold it already, Robber. Page one. Now I write the rest of you.'],
  ] },
  bookmanBeaten: { lines: [
    ['bookman', 'No! Not the Book! Every name... every name getting away!'],
    ['you', 'The Book slam shut in his hands, and the pages tear loose and fly off like birds. Every name going home.'],
    ['anansi', "That's it! The Book shut. Hear the cock crowing? Morning coming."],
  ] },
  dutchman: { lines: [
    ['dutchman', 'Who walking on my estate? Everything here belong to me. The cane, the gold... and you.'],
    ['moko', 'The old Dutchman. Your trees bring bad luck, and your gold bring worse.'],
    ['dutchman', 'The Devil keep my ledger, and I keep his Book. Pay what you owe, stilt-man.'],
  ], robber: [
    ['dutchman', 'Who walking on my estate? Everything here belong to me. The cane, the gold... and you.'],
    ['robber', 'Belong to YOU? Old man, I have robbed richer ghosts than you before breakfast!'],
    ['dutchman', 'Then pay what you owe, Robber. Every coin go in my ledger.'],
  ] },
  dutchmanBeaten: { lines: [
    ['dutchman', 'My ledger! My gold! Everything on this estate belong to...'],
    ['you', "He crumble to dust, and his ledger fall open. The Devil's Book was hiding inside it the whole time."],
    ['you', 'One slam, and the Book shut. Every name in it fly home.'],
    ['anansi', "That's it! Hear the cock crowing? Morning coming."],
  ] },
  oleHigue: { lines: [
    ['oleHigue', 'Who leave the door open? Ole Higue thirsty tonight...'],
    ['moko', "Guyana's own soucouyant. Good thing I bring rice. Count every grain, old lady."],
    ['oleHigue', 'Throw your rice, then. Every grain I count, I come back hotter!'],
  ], robber: [
    ['oleHigue', 'Who leave the door open? Ole Higue thirsty tonight...'],
    ['robber', 'Madame, I come prepared! Rice in my pocket, and thunder in my mouth!'],
    ['oleHigue', 'Throw it, then. Every grain I count, I come back hotter!'],
  ] },
  dragon: { lines: [
    ['imp', 'Hold him! Hold the chain! He want to eat the tall one!'],
    ['moko', 'A dragon on a chain, and two imps holding it. Let them hold on.'],
    ['imp', 'Hee hee! Kill us, and he get loose!'],
  ], robber: [
    ['imp', 'Hold him! Hold the chain! He want to eat the loud one!'],
    ['robber', 'A dragon? I ride dragons to market on Saturdays! Release him, I DARE you!'],
    ['imp', 'Hee hee! Kill us, and he get loose!'],
  ] },
  // The Robber's first run.
  // Gang Gang Sara's grave, at a Chapter 3 rest stop: the third gift.
  sara: { lines: [
    ['you', 'Behind the kitchen stands an old silk cotton tree, and under it a grave, with salt crusted white on the stone.'],
    ['anansi', 'Gang Gang Sara. The wind carry her here from Africa, long ago. When her husband dead, she climb a silk cotton to fly home.'],
    ['anansi', 'But she did eat salt, and salt make you too heavy to fly. She never reach.'],
    ['anansi', 'Take a pinch of her salt. Jumbies fear it. And who know? Maybe tonight somebody help her home.'],
  ] },
  // Chapter 4 starts at four o'clock, straight after Chapter 3's boss, only with the three gifts.
  fourOclock: {
    lines: [
      ['anansi', "Four o'clock. The Book shut... but listen. The big silk cotton tree still laughing."],
      ['anansi', "Papa Bois' leaf, Mama D'Glo's comb, Gang Gang Sara's salt. A hundred years, and nobody bring all three."],
      ['you', 'Then I going to the tree.'],
      ['anansi', 'Rum and rice at the roots first. And mind the crossroads: the Phantome standing guard there tonight.'],
    ],
    again: [['anansi', "Four o'clock! The tree waiting. Go, go."]],
  },
  phantome: { lines: [
    ['phantome', 'Walk between my legs, little one. Go on. Walk.'],
    ['you', 'A giant across the crossroads, so tall his head is lost in the dark. And the Lagahoo crouching under him.'],
    ['lagahoo', 'Remember me? This time the coffin is yours.'],
    ['you', "Nobody walk between the Phantome's legs. Everybody know that. So I go break one."],
  ] },
  devil: { lines: [
    ['devil', 'So. The stilt-man shut my Book. Brave. Foolish, but brave.'],
    ['moko', 'You in the wrong tree, Devil. This one belong to the spirits.'],
    ['devil', "Every jumbie on this island owe me. Watch them pay. Before J'ouvert, your name go be mine."],
    ['anansi', "Cut the roots, or his debtors keep paying him! And hold on: when the J'ouvert drums come, they come for YOU."],
  ], robber: [
    ['devil', 'The Robber. I know you. Plenty talk, and all of it borrowed from me.'],
    ['robber', 'Borrowed? I am the Robber! I take, I never borrow! And tonight I take this tree!'],
    ['devil', "Every jumbie on this island owe me. Watch them pay. Before J'ouvert, your name go be mine."],
    ['anansi', "Cut the roots, or his debtors keep paying him! And hold on: when the J'ouvert drums come, they come for YOU."],
  ] },
  devilBeaten: { lines: [
    ['devil', 'No! This tree is MINE! Every root, every soul in it, MINE!'],
    ['you', 'The roots let go of the road. The Devil sinks into the dark like smoke into rain, and the old tree lets out a long breath.'],
    ['anansi', 'Look! The spirits in the roots, going home. Every one of them.'],
  ] },
  // The true ending (Chapter 4 beaten): plays instead of `dawn`.
  trueDawn: {
    lines: [
      ['anansi', 'Look up! Up in the branches!'],
      ['sara', 'Thank you, child. All these years that salt hold me down. Tonight it carry you instead.'],
      ['you', 'Gang Gang Sara stands at the top of the silk cotton, shakes the last salt from her hands, and flies east into the sunrise.'],
      ['anansi', "She gone home at last. And hear that? The J'ouvert band coming down the road, in mud and oil."],
      ['anansi', 'Go on, walk with them. This story yours now... but Anansi keeping a copy.'],
    ],
    again: [['anansi', 'The tree free again, and the band coming down the road! You make it look easy.']],
  },
  robberIntro: { lines: [
    ['anansi', "Dimanche Gras again, and the Devil's Book still open. Who walking the road tonight?"],
    ['robber', 'I am the Robber of the Midnight Road! Thunder is my drum and lightning is my lamp!'],
    ['robber', "Last Carnival I boast I would rob the Devil's own ledger. He take me at my word and write MY name in his Book."],
    ['anansi', 'So you have till J\'ouvert to rob it back. Talk loud, Robber. Boast enough, and your words pay out.'],
  ] },
  jabIntro: { lines: [
    ['anansi', "Dimanche Gras again, and the Devil's Book still open. Who that cracking a whip in the dark?"],
    ['jab', 'Is me. Jab Jab. Molasses on my skin, horns on my head, and a whip that talk louder than thunder.'],
    ['jab', 'That Book have the name of every soul in my village. It take a devil to whip a devil, spider.'],
    ['anansi', 'Then crack it, Jab. Every whip you crack in a turn hit harder. And when you short of Beats, pay the devil in blood.'],
  ] },
  stickIntro: { lines: [
    ['anansi', "Dimanche Gras again, and the Devil's Book still open. Who that standing in the road with a stick?"],
    ['stick', 'I from Moruga, spider. I fight in the gayelle, and I never lose a ring yet.'],
    ['stick', "The Bookman write the drums in his Book. No drum, no J'ouvert. So I come to take them back."],
    ['anansi', 'Then hold your bois ready, sister. Let them come at you, and hit back harder. The chantwell singing for you, louder every turn.'],
    ['stick', 'Bring the drum. I ready.'],
  ] },
};

// The Jab Jab's side of each scene, where the Moko Jumbie would speak. Scenes play once per player, so these show
// where a Jab Jab run meets a scene first.
const JAB_LINES = {
  fancySailor: [
    ['fancySailor', 'Ahoy, sticky man! Hold still, let me powder you nice for the Devil.'],
    ['jab', 'Powder on molasses? Sailor, you go make a real mess. Come, let me crack the devil out of you.'],
  ],
  blueDevil: [
    ['blueDevil', 'Pay the devil! Pay the devil, or I hug you up and you go home blue!'],
    ['jab', 'Brother, I is a devil too, and I never make a man pay the one in the tree.'],
  ],
  soucouyant: [
    ['soucouyant', 'Ah smell sweet blood on the road tonight... and molasses!'],
    ['jab', 'Old lady, you out of your skin and I out of patience. Pay the devil!'],
    ['soucouyant', 'Pay? I is the one who collect! Come, sticky man. Come let me taste you.'],
  ],
  lagahoo: [
    ['lagahoo', 'Chain and coffin, devil-man. I drag the one... and you go fill the other.'],
    ['jab', 'Chain? I wearing chain too, dog. Mine rattle louder.'],
  ],
  diablesse: [
    ['diablesse', 'Such a strong, shining man. Come walk with me a little way, off the road...'],
    ['jab', 'Madame, I is a devil myself. I know a cow foot when I see one.'],
  ],
  horse: [
    ['boy', 'Hoo-hoo-HOOOO! Look, horse! A devil with a whip!'],
    ['jab', 'Boy, get off that horse. Pay the devil, or feel the whip!'],
    ['boy', 'Hoo! Three foot run faster than one whip. Catch us, Jab!'],
  ],
  midnight: [
    ['anansi', "Hear that? The church bell striking twelve, and the Devil's Book still open."],
    ['anansi', 'The village was the easy part. The road go up through the high woods now, and down to the river.'],
    ['jab', 'Woods, river, I ent care. Any name in that Book, I whipping it out.'],
    ['anansi', "Then mind the douens. Whatever you do, don't answer when they call your name."],
  ],
  massa: [
    ['massa', 'Who paddling on MY river this late? Every boat that cross here belong to me.'],
    ['jab', 'Your river? Pay the devil a toll, hairy man, or I whip the water off your back.'],
    ['massa', 'The Devil promise me every name that drown tonight. Hold on to your boat, devil!'],
  ],
  lusca: [
    ['lusca', 'Blub... the blue hole deep, and it hungry.'],
    ['jab', 'Plenty hands, eh? Good. More hands, more places for the whip to land.'],
    ['lusca', 'Every hand hold a name for the Devil. Give me yours.'],
  ],
  saapin: [
    ['saapin', 'Such a sticky one. Come, look at the snake on my back, darling.'],
    ['jab', "Snake or lady, the whip don't choose."],
  ],
  fairMaid: [
    ['fairMaid', 'Come closer, sweetness. Help me find my golden comb. The water warm tonight.'],
    ['jab', "Molasses and river water don't mix, madame. I staying on the bank."],
  ],
  twoOclock: [
    ['anansi', "Two o'clock. Hear that cock crowing? Too early. Even the fowls frighten tonight."],
    ['anansi', 'The road end at the old Great House. The devil band playing inside, and the Book is there.'],
    ['jab', 'A devil band playing without me? Then they playing the wrong tune. Lead on.'],
    ['anansi', 'Mind the imps, they thief anything. And if a duppy fall down in the graveyard, salt it, or it get back up.'],
  ],
  bookman: [
    ['bookman', 'Name? Name, please. Everybody who pass here go in the Book.'],
    ['jab', 'You have my whole village in there, Bookman. I come to collect. Pay the devil!'],
    ['bookman', "I am the Devil's own pen, Jab. Now I write you down."],
  ],
  dutchman: [
    ['dutchman', 'Who walking on my estate? Everything here belong to me. The cane, the gold... and you.'],
    ['jab', 'My people cut your cane for nothing, old man. Tonight the devil come to collect.'],
    ['dutchman', 'Then pay what you owe, devil. Every coin go in my ledger.'],
  ],
  oleHigue: [
    ['oleHigue', 'Who leave the door open? Ole Higue thirsty tonight...'],
    ['jab', 'Thirsty for molasses? Come and taste, then. It have a whip in it.'],
    ['oleHigue', 'Throw your rice, devil. Every grain I count, I come back hotter!'],
  ],
  dragon: [
    ['imp', 'Hold him! Hold the chain! A real Jab come to take our place in the band!'],
    ['jab', 'Small devils, let go that chain. Only one of us cracking a whip tonight.'],
    ['imp', 'Hee hee! Kill us, and he get loose!'],
  ],
  devil: [
    ['devil', 'A Jab Jab. You dress like my band, boy. You come to join?'],
    ['jab', 'I dress like your band to mock it. "Pay the devil," they say. Well, tonight the devil paying ME.'],
    ['devil', "Every jumbie on this island owe me. Watch them pay. Before J'ouvert, your name go be mine."],
    ['anansi', "Cut the roots, or his debtors keep paying him! And hold on: when the J'ouvert drums come, they come for YOU."],
  ],
};
for (const [k, lines] of Object.entries(JAB_LINES)) STORY[k].jab = lines;
// The Stickfighter's side of each scene, the same way.
const STICK_LINES = {
  fancySailor: [
    ['fancySailor', 'Ahoy, stick-woman! Hold still, let me powder you nice for the Devil.'],
    ['stick', 'You is mas, sailor, not jumbie. Come in the ring and I go knock you back to yourself.'],
  ],
  blueDevil: [
    ['blueDevil', 'Pay the devil! Pay the devil, or I hug you up and you go home blue!'],
    ['stick', 'I come to win the drums back, not to pay. Put down the fork and fight me fair.'],
  ],
  soucouyant: [
    ['soucouyant', 'Ah smell sweet blood on the road tonight... and somebody ready to spill it.'],
    ['stick', 'Come down out the sky, fireball. In the gayelle we fight on the ground.'],
    ['soucouyant', 'Hah! Swing your little stick, then. Come let me taste you.'],
  ],
  lagahoo: [
    ['lagahoo', 'Chain and coffin, stick-woman. I drag the one... and you go fill the other.'],
    ['stick', 'Change your shape all you want, dog. Whatever come at me, get hit back.'],
  ],
  diablesse: [
    ['diablesse', 'Such a fine fighting woman. Come walk with me a little way, off the road...'],
    ['stick', 'I watch your feet, not your face, madame. One shoe, one cow hoof. Step in the ring if you bad.'],
  ],
  horse: [
    ['boy', 'Hoo-hoo-HOOOO! Look, horse! A lady with a stick!'],
    ['stick', 'Get down off that horse, boy. Three foot or four, I hitting the one that kick me.'],
    ['boy', 'Hoo! Catch us first!'],
  ],
  midnight: [
    ['anansi', "Hear that? The church bell striking twelve, and the Devil's Book still open."],
    ['anansi', 'The village was the easy part. The road go up through the high woods now, and down to the river.'],
    ['stick', 'High woods, low river. The drums somewhere ahead. I walking.'],
    ['anansi', "Then mind the douens. Whatever you do, don't answer when they call your name."],
  ],
  massa: [
    ['massa', 'Who paddling on MY river this late? Every boat that cross here belong to me.'],
    ['stick', 'Swing first, hairy man. Every lick you throw, I sending one back.'],
    ['massa', 'The Devil promise me every name that drown tonight. Hold on to your boat!'],
  ],
  lusca: [
    ['lusca', 'Blub... the blue hole deep, and it hungry.'],
    ['stick', 'Plenty hands to hit me with, eh? Then plenty hands to get hit.'],
    ['lusca', 'Every hand hold a name for the Devil. Give me yours.'],
  ],
  saapin: [
    ['saapin', 'Such a strong one. Come, look at the snake on my back, darling.'],
    ['stick', "A snake strike fast. A boisman strike back faster."],
  ],
  fairMaid: [
    ['fairMaid', 'Come closer, sweetness. Help me find my golden comb. The water warm tonight.'],
    ['stick', 'I ent going in no river, madame. You want me, come out on the bank and fight.'],
  ],
  twoOclock: [
    ['anansi', "Two o'clock. Hear that cock crowing? Too early. Even the fowls frighten tonight."],
    ['anansi', 'The road end at the old Great House. The devil band playing inside, and the Book is there.'],
    ['stick', 'A band playing with no drums. That is why it sound so bad. Lead on.'],
    ['anansi', 'Mind the imps, they thief anything. And if a duppy fall down in the graveyard, salt it, or it get back up.'],
  ],
  bookman: [
    ['bookman', 'Name? Name, please. Everybody who pass here go in the Book.'],
    ['stick', 'You write the drums in there, Bookman. Every one from Moruga to town. I come for them.'],
    ['bookman', 'The drums were banned before, fighter. Now I write you down beside them.'],
  ],
  dutchman: [
    ['dutchman', 'Who walking on my estate? Everything here belong to me. The cane, the gold... and you.'],
    ['stick', 'Your people ban the drums and run the stick bands out of town, old man. We still here.'],
    ['dutchman', 'Then pay what you owe, fighter. Every coin go in my ledger.'],
  ],
  oleHigue: [
    ['oleHigue', 'Who leave the door open? Ole Higue thirsty tonight...'],
    ['stick', 'Rice in one hand, bois in the other. Come, old lady. Count, or fight.'],
    ['oleHigue', 'Throw your rice, then. Every grain I count, I come back hotter!'],
  ],
  dragon: [
    ['imp', 'Hold him! Hold the chain! He want to eat the stick-woman!'],
    ['stick', 'Let him loose, small devils. The bigger they come at me, the harder they get hit.'],
    ['imp', 'Hee hee! Kill us, and he get loose!'],
  ],
  devil: [
    ['devil', 'A stickfighter, in my yard. Come, girl. Let me see that stick break.'],
    ['stick', 'Step in the ring, Devil. The drums go tell us who right.'],
    ['devil', "Every jumbie on this island owe me. Watch them pay. Before J'ouvert, your name go be mine."],
    ['anansi', "Cut the roots, or his debtors keep paying him! And hold on: when the J'ouvert drums come, they come for YOU."],
  ],
};
for (const [k, lines] of Object.entries(STICK_LINES)) STORY[k].stick = lines;

// The Folklore Book, narrated by Anansi: a page unlocks when you meet each one. `from` credits the islands, `lore` is
// the story as it's told, `road` is how it plays here.
const FOLKLORE = {
  moko: { name: 'Moko Jumbie', art: 'hero', from: 'Trinidad and Tobago, from West African roots',
    lore: "Carnival's stilt-walker, dressed in bright colours and standing high over the crowd. Moko is often said to be a West African guardian spirit, tall enough to see evil coming. Many say the spirit crossed the ocean with the enslaved ancestors to watch over them.",
    road: 'That is you. Salt, Guard and Rhythm are your tools.' },
  robber: { name: 'Midnight Robber', art: 'robber', from: 'Trinidad and Tobago Carnival',
    lore: 'An outlaw of the old Carnival in a wide hat hung with skulls, a long cape and coffin-shaped shoes. He blocks your way and blasts you with robber talk, thundering boasts of his terrible deeds in the tradition of the West African griots, until you pay him a coin to let you pass.',
    road: 'Boast, then pay out: double damage, and every jumbie Shaken. Every killing blow robs gold.' },
  jab: { name: 'Jab Jab', art: 'jab', from: 'Grenada, Tobago and Trinidad Carnival',
    lore: "Jab comes from the French diable, devil. The Jab Jab is Carnival's devil mas: bodies shining black with oil or molasses (the Jab Molassie, the molasses devil), horned helmets, chains, and long whips that crack like gunshots. Many read it as a mas born of emancipation, mocking the old masters. An old custom says you pay the devil a coin to pass.",
    road: 'Crack the whip: each whip hits once more for every whip before it that turn. His strongest cards cost HP, and a Tarred jumbie cannot guard.' },
  stick: { name: 'Stickfighter', art: 'stick', from: 'Trinidad and Tobago, with African roots',
    lore: 'Kalinda is Trinidad\'s stickfighting. Two fighters, called boismen after the bois (the stick), meet in a ring called the gayelle, while drummers play and a chantwell sings the lavway to lift them. In the 1880s the colonial government banned the drums and drove the stick bands out of town. People kept the rhythm on tamboo bamboo instead, and that road led to the steelpan. Kalinda is still fought today, mostly in Moruga.',
    road: 'Ready: every jumbie that attacks her gets hit back, for Ready plus her Chant. The Chant grows every turn. Read cards hit harder if the jumbie is about to attack.' },
  anansi: { name: 'Anansi', art: 'anansi', from: 'The Akan stories of Ghana, Jamaica, and across the Caribbean',
    lore: 'The spider trickster, called Anancy in Jamaica. In the old tale he won all the stories in the world from Nyame, the Sky God, so every story is an Anansi story. This book too.',
    road: 'His bargains always cost you something.' },
  douen: { name: 'Douen', art: 'douen', from: 'Trinidad and Tobago, St Lucia',
    lore: "The souls of children who died before they were baptised. Their feet point backwards and their faces hide under big straw hats. They call children's names to lead them into the forest, so parents won't call a child's name out loud near the bush at night.",
    road: 'In the village they come in pairs and leave you Shaken. In the high woods they call your name, and a Called card clogs your hand.' },
  bird: { name: 'Jumbie Bird', art: 'bird', from: 'Trinidad and Tobago, Guyana',
    lore: 'A small owl whose call at night is said to warn that someone in the house will soon die.',
    road: 'Its Death Omen Salts you, then it pecks. Guard up after the omen.' },
  duppy: { name: 'Duppy', art: 'duppy', from: 'Jamaica',
    lore: 'The spirit of a dead person that lingers after burial. Some duppies are harmless, some are cruel, and the old stories say a duppy can be sent to trouble someone.',
    road: 'It drifts away to build Guard and Might. Hit it while it is close. In the Great House graveyard they get up once more, unless they are Salted when they fall.' },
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
  horse: { name: 'Three-Foot Horse', art: 'horse', from: 'Jamaica',
    lore: 'A duppy horse with only three legs that roams the roads at night. It can outrun anything, and its breath is poison. Some tellings put another duppy on its back, the Whooping Boy, whose whoops ring out in the dark.',
    road: 'It gallops in threes. At half health the boy falls off and fights on foot, and the horse starts breathing poison.' },
  hupia: { name: 'Hupia', art: 'hupia', from: 'The Taíno of Puerto Rico, Hispaniola and Cuba',
    lore: 'In Taíno belief, the spirit of a dead person. Hupia hide by day and come out at night to eat guavas, and they are linked with bats. In human shape you can always tell one: it has no navel.',
    road: 'It feeds on you to heal itself. Hit it hard before it drinks.' },
  bolom: { name: 'Ti Bolom', art: 'bolom', from: 'St Lucia, and across the eastern Caribbean',
    lore: 'A little spirit said to be the soul of a child who died before baptism, bound to serve the Devil. It hides in the bush and cries like a lost child, and going toward the cry is dangerous.',
    road: 'Play a Skill as your first card of the fight and it turns on the other jumbies, then runs off.' },
  saapin: { name: 'Saapin', art: 'saapin', from: 'Trinidad and Tobago (Indo-Trinidadian tales)',
    lore: 'A beautiful woman with long hair and a cobra on her back. At night she lets the snake loose to hunt.',
    road: 'The cobra is its own target, and its bite Burns. Kill it and she is Shaken 3.' },
  fairMaid: { name: 'Fair Maid', art: 'fairMaid', from: 'Guyana and Jamaica (also called Watta Mumma and River Mumma)',
    lore: 'A river woman, human above the waist and fish below, who sits by the water combing her hair with a golden comb. Keep her comb and, they say, she visits every night until she gets it back. Return it and she may make you rich.',
    road: 'Her song pulls cards from your deck into the river for the rest of the fight.' },
  massa: { name: 'Massacooraman', art: 'massa', from: 'Guyana',
    lore: "A huge, hairy creature of Guyana's rivers, blamed for overturning boats, tearing fishing nets and pulling people under.",
    road: 'He Capsizes the boat every third turn: block all of it, or your next hand is 2 cards short. Hurt him and he does it more.' },
  lusca: { name: 'Lusca', art: 'lusca', from: 'The Bahamas (Andros)',
    lore: 'A giant of the blue holes, the deep sea caves of Andros: half shark and half octopus, also called Him of the Hands. It grabs swimmers and boats and pulls them down, and the water is said to bubble before it strikes.',
    road: 'Each hand grabs one of your cards. Cut the hand to get the card back. At half health it grows another.' },
  chickcharney: { name: 'Chickcharney', art: 'chick', from: 'The Bahamas (Andros)',
    lore: 'A mischievous creature of the Andros pine forests, like a little owl with red eyes and three toes, that can turn its head almost all the way round. Treat one with respect and good luck follows. Trouble its tree and bad luck will.',
    road: 'Bow to it for its feather, or shake its tree for gold and a curse.' },
  imp: { name: 'Imp', art: 'imp', from: 'Trinidad and Tobago Carnival (devil mas)',
    lore: 'The little devils of the devil band, in red or black with horns, tails and pitchforks. They prance around the crowd demanding money, and they answer to the Bookman.',
    road: 'Imps snatch your gold and run off with it. Kill one before it leaves and you get the gold back.' },
  oleHigue: { name: 'Ole Higue', art: 'oleHigue', from: 'Guyana',
    lore: "Guyana's soucouyant: an old woman who sheds her skin at night and flies as a ball of fire to suck blood. Scatter rice at the door and she must stop and count every grain, and salt in her skin stops her putting it back on.",
    road: 'She brings rice into your deck. Throw it and she skips her next move to count, but she gets Might 2 each time.' },
  dragon: { name: 'Dragon', art: 'dragon', from: 'Trinidad and Tobago Carnival (devil mas)',
    lore: 'In the old devil band the Dragon, or Beast, strains at a chain held by a line of imps. It lunges at the crowd, and the imps drag it back.',
    road: 'Two imps hold its chain. Kill an imp and it lunges harder. Leave them and they keep prodding you.' },
  bookman: { name: 'Bookman', art: 'bookman', from: 'Trinidad and Tobago Carnival (devil mas)',
    lore: 'A devil mas character in a long gown and a huge head mask, carrying a big book and a quill. He writes down the names of the souls the Devil has claimed, and he leads the devil band with its imps and beasts.',
    road: "He writes your cards into the Book, and written cards can't be played. Deal him 15 in one turn to tear the page out." },
  dutchman: { name: 'Dutchman', art: 'dutchman', from: 'Guyana',
    lore: "Dutchman jumbies are said to be the ghosts of the old Dutch planters. They haunt the big old trees, which are dangerous to climb or cut, and they bring bad luck to anyone who troubles them. Guyanese stories also tell of jars of Dutch gold buried on the old estates, which a spirit may show you in a dream, and which are dangerous to dig up the wrong way.",
    road: 'Their Bad Luck makes your cards cost more. The Dutchman himself takes your gold and turns it into Guard: beat him to get it back.' },
  dameLorraine: { name: 'Dame Lorraine', art: 'dameLorraine', from: 'Trinidad and Tobago Carnival',
    lore: "A traditional mas from the years after emancipation that mocks the French planters' grand balls. Players in padded, exaggerated costumes dance the old quadrilles and make fun of the airs and graces of the plantation wives.",
    road: 'Dance for an upgrade, mock them for gold, or slip out.' },
  pierrot: { name: 'Pierrot Grenade', art: 'pierrot', from: 'Trinidad and Tobago Carnival',
    lore: 'A jester in a costume of bright rags and strips of cloth who claims to be the most learned man alive. He spells words in his own wild way and turns each spelling into a comic speech that pokes fun at the powerful.',
    road: 'Correct him for gold if you dare, or laugh along and heal.' },
  fancySailor: { name: 'Fancy Sailor', art: 'fancySailor', from: 'Trinidad and Tobago Carnival',
    lore: 'Sailor mas copies, and pokes fun at, the sailors who came ashore from the ships in Port of Spain harbour. The Fancy Sailor wears a tall, elaborate headpiece and dances his own rolling sailor dance. Sailor bands are known for their bad behaviour: they shower the crowd with baby powder.',
    road: 'Tonight the Devil has his name, so he plays for him. His powder leaves you Shaken and makes his dance hit harder. Beat him to free him, and he gives you his Powder Tin.' },
  blueDevil: { name: 'Blue Devil', art: 'blueDevil', from: 'Paramin, Trinidad',
    lore: 'In Paramin, a village high in the hills of the Northern Range, the Blue Devils come out at Carnival with their bodies painted blue, horns, tails and pitchforks. They breathe fire and lunge at the crowd, and unless you pay the devil a few coins, one may hug you and send you home blue.',
    road: 'Tonight the Devil has his name, so he plays for him. He takes your gold as Guard and breathes fire. Beat him to get the gold back and free him, and he gives you his fire.' },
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
  devil: { name: 'The Devil in the Tree', art: 'devil', from: 'Trinidad and Tobago',
    lore: "Old Trinidad stories tell of a demon who lives in a silk cotton tree and buys the blood that soucouyants bring him. Some call him Bazil. At Carnival the devil mas puts the Devil at the head of a band of imps and beasts, with the Bookman writing names in his book.",
    road: 'He waits in the silk cotton tree at the end of the night, for whoever carries the three gifts that far. His roots call in what every jumbie owes him, and they grow back.' },
  phantome: { name: 'Phantome', art: 'phantome', from: 'Trinidad and Tobago (in Guyana, the Moongazer)',
    lore: "A giant so tall you can't see his head, who stands with his legs across the road on moonlit nights. Never walk between them: he brings them together and crushes you. Guyana tells of the same giant and calls him the Moongazer, because he stands staring up at the moon.",
    road: 'At the last crossroads he stands guard over the Lagahoo. Break his leg to get past.' },
  sara: { name: 'Gang Gang Sara', art: 'sara', from: 'Tobago',
    lore: "Tobago remembers Sara as a woman who came on the wind from Africa and landed at Golden Lane, where she found her people and married. When her husband died she climbed a silk cotton tree to fly home, but she had eaten salt, and salt takes away the power to fly. She fell, and her grave lies at Golden Lane by the silk cotton. Tobago honours her as an ancestor.",
    road: "Her salt, from a grave behind the Great House kitchen, is one of the three gifts. Carry all three to the tree and see her fly." },
};

// Map, rewards, shop and score tuning.
// Higher Mas: harder levels, each unlocked by winning a run (reaching dawn) at the one below. Each level keeps every
// twist below it and adds its own. Keys: <kind>Hp (more jumbie HP in fights of that kind: fight, elite, boss), hit
// (jumbies hit harder), restCut (rest heals this much less of your max HP), goldCut (less gold from fights), curse (a
// card in your starting deck), hpCut (less max HP). The Daily road is always plain.
const HIGHER_MAS = [
  { text: 'Strong jumbies have 20% more HP', eliteHp: 0.2 },
  { text: 'Rest stops heal 20% of your max HP, not 30%', restCut: 0.1 },
  { text: 'Bosses have 15% more HP', bossHp: 0.15 },
  { text: 'Fights pay 25% less gold', goldCut: 0.25 },
  { text: 'Everyday jumbies have 10% more HP', fightHp: 0.1 },
  { text: 'You start with Bad Luck (a curse) in your deck', curse: 'badLuck' },
  { text: 'Every jumbie hits 10% harder', hit: 0.1 },
  { text: 'Your max HP is 10% lower', hpCut: 0.1 },
];

const TUNE = {
  mapCols: 4, mapPaths: 4,
  // Room odds on the free rows (row 0 is always a fight, the middle row a chest, the last row a rest).
  rooms: { fight: 0.5, event: 0.22, elite: 0.12, rest: 0.1, shop: 0.06 },
  gold: { fight: [12, 18], elite: [30, 40], boss: [100, 100] },
  rarity: { fight: { rare: 0.03, uncommon: 0.35 }, elite: { rare: 0.1, uncommon: 0.4 }, boss: { rare: 1, uncommon: 0 } },
  rareStep: 0.01, // the rare chance rises this much after each offer without a rare, and resets when one shows
  price: { common: [45, 55], uncommon: [70, 80], rare: [140, 160], charm: [150, 210], remove: 75, removeStep: 25, tea: [45, 60] },
  tea: { carry: 2, drop: 0.4 }, // bush teas you can carry, and the chance one drops after a fight
  bargain: { elite: 0.25, shop: 0.4, price: 1.6 }, // Devil's bargains: chance a strong jumbie offers one, chance a shop sells one, its price × a charm's
  rest: 0.3, // share of max HP healed
  nightScale: 0.2, // enemy HP and damage +20% for each night after the first
  actScale: [1, 1.08, 1.15, 1.3], // enemy HP and damage in each chapter (the charms make later chapters easier)
  score: { floor: 10, fight: 25, elite: 75, boss: 400, perfect: 15, nightMult: 0.5, masMult: 0.1 }, // each Higher Mas level: points +10%
};
