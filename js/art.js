// Jumbie Road art: SVG strings behind art keys, so real art can replace any of them later (an <img> per key).
// Creatures are night silhouettes with glowing eyes and one accent colour; CSS adds the rim light.
const INK = '#120d1f';
const eyes = (x1, y1, x2, y2, c = '#ffd84a', r = 3.2) =>
  `<circle class="glow" cx="${x1}" cy="${y1}" r="${r}" fill="${c}"/><circle class="glow" cx="${x2}" cy="${y2}" r="${r}" fill="${c}"/>`;
const svg = (body, vb = '0 0 100 120') => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`; // feet on the ground

const ART = {
  // The hero: a Moko Jumbie on tall stilts, striped costume, feathered hat.
  hero: svg(`
    <g fill="${INK}">
      <rect x="40" y="70" width="5" height="48" rx="2"/><rect x="55" y="70" width="5" height="48" rx="2"/>
      <path d="M33 72 L50 36 L67 72 Z"/>
      <circle cx="50" cy="28" r="9"/>
      <path d="M38 22 Q50 2 62 22 Z"/>
    </g>
    <path d="M37 64 L63 64 M40 56 L60 56 M43 48 L57 48" stroke="#ff5a7a" stroke-width="3"/>
    <path d="M44 14 Q40 0 48 6 M52 12 Q56 -2 60 8 M48 10 Q50 -4 54 4" stroke="#ffd84a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M33 50 L18 40 M67 50 L82 42" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M18 40 L12 34 M82 42 L90 36" stroke="#ff5a7a" stroke-width="3" stroke-linecap="round"/>
    ${eyes(46, 28, 54, 28, '#fff2c4', 2)}`),
  // Douen: a child-sized figure, huge straw hat, no face, feet on backwards.
  douen: svg(`
    <ellipse cx="50" cy="52" rx="36" ry="9" fill="#c8a24a"/>
    <path d="M30 52 Q50 20 70 52 Z" fill="#a8823a"/>
    <g fill="${INK}"><path d="M38 58 Q50 54 62 58 L60 98 L40 98 Z"/>
      <path d="M40 98 L30 104 L40 106 Z M60 98 L70 104 L60 106 Z"/></g>
    ${eyes(44, 64, 56, 64, '#bff27a', 2.4)}`),
  // Jumbie Bird: an owl, a death omen.
  bird: svg(`
    <g fill="${INK}"><ellipse cx="50" cy="66" rx="24" ry="30"/>
      <path d="M30 42 L26 26 L40 38 Z M70 42 L74 26 L60 38 Z"/>
      <path d="M26 66 Q8 56 14 84 Z M74 66 Q92 56 86 84 Z"/></g>
    <path d="M30 110 L70 110" stroke="#3a2a52" stroke-width="5" stroke-linecap="round"/>
    <circle cx="40" cy="52" r="9" fill="#2a1d3d"/><circle cx="60" cy="52" r="9" fill="#2a1d3d"/>
    ${eyes(40, 52, 60, 52, '#ff9a3a', 4.5)}
    <path d="M47 60 L53 60 L50 67 Z" fill="#ff9a3a"/>`),
  // Duppy: a drifting ghost.
  duppy: svg(`
    <path d="M24 108 Q22 30 50 22 Q78 30 76 108 L68 98 L60 108 L50 98 L40 108 L32 98 Z" fill="#cfe6ff" opacity=".85"/>
    <path d="M30 60 Q14 70 18 86 M70 60 Q86 70 82 86" stroke="#cfe6ff" stroke-width="5" fill="none" opacity=".7" stroke-linecap="round"/>
    <ellipse cx="41" cy="50" rx="5" ry="7" fill="${INK}"/><ellipse cx="59" cy="50" rx="5" ry="7" fill="${INK}"/>
    <ellipse cx="50" cy="68" rx="5" ry="8" fill="${INK}"/>`),
  // Bacoo: a small mischievous spirit that lives in a bottle.
  bacoo: svg(`
    <path d="M64 112 L64 74 Q64 64 72 60 L72 48 L82 48 L82 60 Q90 64 90 74 L90 112 Z" fill="#3c7a4a" opacity=".85"/>
    <g fill="${INK}"><circle cx="40" cy="58" r="16"/><path d="M26 70 Q40 66 54 70 L52 104 L28 104 Z"/>
      <path d="M28 46 L20 30 L36 42 Z M52 46 L60 30 L44 42 Z"/>
      <path d="M28 104 L24 112 L34 112 Z M52 104 L56 112 L46 112 Z"/></g>
    ${eyes(34, 56, 46, 56, '#7af2a0', 3)}
    <path d="M33 66 Q40 71 47 66" stroke="#7af2a0" stroke-width="2" fill="none"/>`),
  // Rolling Calf: a huge bull wrapped in chains, eyes of fire.
  calf: svg(`
    <g fill="${INK}"><ellipse cx="56" cy="70" rx="34" ry="22"/><circle cx="24" cy="56" r="15"/>
      <path d="M14 46 Q4 34 12 30 Q14 40 20 44 Z M30 42 Q36 30 42 34 Q36 38 34 46 Z"/>
      <rect x="32" y="84" width="7" height="26" rx="2"/><rect x="46" y="86" width="7" height="24" rx="2"/>
      <rect x="66" y="86" width="7" height="24" rx="2"/><rect x="78" y="84" width="7" height="26" rx="2"/></g>
    <path d="M30 62 Q56 80 88 62 M36 76 Q60 92 86 76" stroke="#8a8a9a" stroke-width="2.5" stroke-dasharray="4 3" fill="none"/>
    ${eyes(18, 54, 28, 54, '#ff4a2a', 3.6)}`),
  // Lagahoo: the werewolf who drags a coffin on a chain.
  lagahoo: svg(`
    <rect x="62" y="84" width="34" height="14" rx="3" fill="#3a2a22" transform="rotate(-12 79 91)"/>
    <path d="M44 66 Q60 80 66 86" stroke="#8a8a9a" stroke-width="2.5" stroke-dasharray="4 3" fill="none"/>
    <g fill="${INK}"><path d="M28 112 L32 60 Q34 40 50 36 Q64 40 64 60 L66 112 L54 112 L50 84 L44 112 Z"/>
      <path d="M38 40 L34 16 L46 30 L50 24 L54 30 L64 16 L60 40 Q50 48 38 40 Z"/>
      <path d="M32 60 L16 82 L22 84 M64 60 L76 78"/></g>
    <path d="M32 60 L16 82 M64 60 L78 80" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    ${eyes(44, 34, 56, 34, '#ff3a3a', 2.8)}`),
  // La Diablesse: a beautiful woman in a wide hat and long dress; one cow's hoof shows under the hem.
  diablesse: svg(`
    <ellipse cx="50" cy="22" rx="30" ry="6" fill="#e0607a"/>
    <path d="M38 22 Q50 4 62 22 Z" fill="#b04460"/>
    <g fill="${INK}"><circle cx="50" cy="30" r="8"/><path d="M44 38 L56 38 L60 60 L76 108 L24 108 L40 60 Z"/>
      <path d="M42 46 L28 64 M58 46 L70 62" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>
    <path d="M28 92 Q50 100 72 92" stroke="#e0607a" stroke-width="3" fill="none"/>
    <path d="M60 108 L66 116 L72 108 Z" fill="#6a4a3a"/>
    ${eyes(47, 30, 53, 30, '#ff7aa8', 1.8)}`),
  // Soucouyant: an old woman in a headwrap, hunched, with a glow of fire behind her.
  soucouyant: svg(`
    <circle cx="50" cy="52" r="38" fill="#ff6a2a" opacity=".18"/>
    <g fill="${INK}"><path d="M30 112 Q26 70 44 50 Q60 44 66 60 Q74 80 72 112 Z"/>
      <circle cx="46" cy="40" r="12"/><path d="M34 36 Q46 16 60 34 Q52 28 34 36 Z"/>
      <path d="M40 66 L18 76 L14 70 M62 66 L84 74 L88 68" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>
    <path d="M34 34 Q46 22 58 32" stroke="#ff6a2a" stroke-width="3" fill="none"/>
    <path d="M14 70 L10 66 M14 70 L9 72 M88 68 L93 64 M88 68 L94 70" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    ${eyes(42, 41, 51, 41, '#ff5a1a', 2.6)}`),
  // The Soucouyant out of her skin: a ball of fire.
  fireball: svg(`
    <circle cx="50" cy="62" r="40" fill="#ff6a2a" opacity=".25"/>
    <path d="M50 108 Q16 104 22 70 Q26 50 38 40 Q36 56 46 58 Q40 36 56 18 Q56 40 68 46 Q72 36 70 28 Q88 50 80 80 Q74 106 50 108 Z" fill="#ff7a2a"/>
    <path d="M50 100 Q30 96 34 76 Q38 64 46 60 Q46 72 54 72 Q52 58 62 50 Q74 70 68 86 Q64 100 50 100 Z" fill="#ffd84a"/>
    ${eyes(44, 80, 58, 80, INK, 3.4)}`),

  // Event pictures (wide)
  papaBois: svg(`
    <g fill="${INK}"><path d="M40 112 L42 60 Q42 40 56 38 Q70 40 70 60 L72 112 L64 112 L60 90 L54 112 Z"/>
      <circle cx="56" cy="30" r="11"/><path d="M48 36 Q56 62 64 36 Z"/>
      <path d="M46 24 Q36 10 30 16 Q38 18 44 28 M66 24 Q76 10 82 16 Q74 18 68 28"/></g>
    <path d="M52 112 L50 118 L58 118 Z M68 112 L66 118 L74 118 Z" fill="#6a4a3a"/>
    <path d="M47 40 Q44 50 50 56 M65 40 Q68 50 62 56" stroke="#5aa860" stroke-width="3" fill="none"/>
    <path d="M30 40 L30 118" stroke="#5a3a2a" stroke-width="4"/>
    ${eyes(52, 30, 60, 30, '#bff27a', 2)}`),
  rice: svg(`
    <path d="M10 104 L90 104" stroke="#3a2a52" stroke-width="3"/><path d="M50 20 L50 104 M14 62 L86 62" stroke="#3a2a52" stroke-width="10"/>
    <path d="M34 104 Q30 78 42 70 L58 70 Q70 78 66 104 Z" fill="#c8a24a"/><path d="M42 70 L46 62 L54 62 L58 70" fill="#a8823a"/>
    ${[...Array(14)].map((_, i) => `<ellipse cx="${20 + ((i * 37) % 62)}" cy="${106 + (i % 3) * 3}" rx="1.6" ry="0.9" fill="#fff2c4"/>`).join('')}`),
  anansi: svg(`
    <path d="M50 0 L50 46" stroke="#cfe6ff" stroke-width="1"/>
    <g fill="${INK}"><ellipse cx="50" cy="62" rx="14" ry="16"/><circle cx="50" cy="44" r="8"/></g>
    <g stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round">
      <path d="M38 54 L20 40 L12 52 M36 62 L16 60 L8 72 M38 70 L20 80 L16 94 M42 76 L32 94 L32 108"/>
      <path d="M62 54 L80 40 L88 52 M64 62 L84 60 L92 72 M62 70 L80 80 L84 94 M58 76 L68 94 L68 108"/></g>
    ${eyes(46, 43, 54, 43, '#ffd84a', 1.8)}
    <path d="M45 48 Q50 52 55 48" stroke="#ffd84a" stroke-width="1.5" fill="none"/>`),
  wake: svg(`
    <rect x="16" y="70" width="68" height="8" rx="2" fill="#5a3a2a"/><path d="M22 78 L22 104 M78 78 L78 104" stroke="#5a3a2a" stroke-width="4"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${26 + i * 13}" y="62" width="10" height="7" rx="1" fill="#fff2c4"/><circle cx="${31 + i * 13}" cy="65.5" r="1" fill="${INK}"/>`).join('')}
    <path d="M14 70 L14 44 M86 70 L86 44" stroke="#5a3a2a" stroke-width="2"/>
    <circle class="glow" cx="14" cy="40" r="5" fill="#ffd84a"/><circle class="glow" cx="86" cy="40" r="5" fill="#ffd84a"/>
    <g fill="${INK}"><circle cx="34" cy="38" r="7"/><path d="M26 62 Q34 44 42 62 Z"/><circle cx="66" cy="38" r="7"/><path d="M58 62 Q66 44 74 62 Z"/></g>`),
  mamaDlo: svg(`
    <path d="M0 96 Q25 88 50 96 T100 96 L100 120 L0 120 Z" fill="#1f4a6a"/>
    <path d="M50 96 Q72 84 80 104 Q86 116 96 108" stroke="#2e6a3a" stroke-width="10" fill="none" stroke-linecap="round"/>
    <g fill="${INK}"><path d="M40 96 Q38 60 50 52 Q62 60 60 96 Z"/><circle cx="50" cy="42" r="10"/>
      <path d="M40 40 Q34 70 30 80 M60 40 Q66 70 70 80" stroke="${INK}" stroke-width="4" fill="none"/></g>
    <circle cx="44" cy="70" r="3" fill="none" stroke="#ffd84a" stroke-width="1.5"/><circle cx="56" cy="70" r="3" fill="none" stroke="#ffd84a" stroke-width="1.5"/>
    ${eyes(46, 42, 54, 42, '#7af2e0', 1.8)}`),
  tree: svg(`
    <g fill="${INK}"><path d="M40 112 L44 50 L56 50 L60 112 Z"/>
      <path d="M20 112 Q34 100 42 86 L46 112 Z M80 112 Q66 100 58 86 L54 112 Z"/>
      <path d="M50 54 Q10 50 8 34 Q30 40 46 30 Q30 18 40 8 Q50 22 54 30 Q68 14 82 18 Q70 30 60 36 Q86 34 94 46 Q70 54 50 54 Z"/></g>
    ${eyes(30, 104, 36, 104, '#bff27a', 1.6)}${eyes(64, 100, 70, 100, '#bff27a', 1.6)}${eyes(48, 80, 53, 80, '#ffd84a', 1.4)}`),
};

// Small glyphs for cards, charms, map rooms and intents (24×24, drawn in currentColor).
const g = body => `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICON = {
  kick: g('<path d="M8 3 L10 13 L19 15 L19 19 L7 19 L5 13"/>'),
  guard: g('<path d="M12 3 L20 6 L19 14 Q17 19 12 21 Q7 19 5 14 L4 6 Z"/>'),
  salt: g('<path d="M8 9 L16 9 L17 20 L7 20 Z M9 9 L10 5 L14 5 L15 9"/><circle cx="10.5" cy="3" r=".5"/><circle cx="13.5" cy="2.5" r=".5"/>'),
  foot: g('<path d="M9 21 L9 4 M15 21 L15 4 M6 21 L12 21 M12 21 L18 21"/>'),
  sweep: g('<path d="M3 17 Q12 5 21 17 M6 20 L18 20"/>'),
  mask: g('<path d="M3 8 Q12 4 21 8 Q20 18 12 20 Q4 18 3 8 Z"/><path d="M7 11 L10 11 M14 11 L17 11"/>'),
  fire: g('<path d="M12 21 Q5 20 6 13 Q7 9 10 7 Q10 11 12 11 Q11 6 14 3 Q15 8 18 10 Q20 14 18 18 Q16 21 12 21 Z"/>'),
  drum: g('<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8 L4 16 Q12 21 20 16 L20 8"/>'),
  whip: g('<path d="M4 20 L8 16 Q18 14 20 4"/>'),
  spirit: g('<path d="M12 3 L14 9 L20 9 L15 13 L17 20 L12 16 L7 20 L9 13 L4 9 L10 9 Z"/>'),
  note: g('<path d="M9 18 L9 5 L19 3 L19 16"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>'),
  heart: g('<path d="M12 20 Q3 13 4 8 Q6 3 12 7 Q18 3 20 8 Q21 13 12 20 Z"/>'),
  lantern: g('<path d="M9 5 L15 5 L17 9 L17 17 L7 17 L7 9 Z M10 3 L14 3 M9 20 L15 20"/><path d="M12 11 L12 14"/>'),
  beats: g('<path d="M3 12 L7 12 L9 6 L13 18 L15 12 L21 12"/>'),
  tale: g('<path d="M4 5 L20 5 L20 15 L12 15 L7 19 L7 15 L4 15 Z"/>'),
  sun: g('<circle cx="12" cy="14" r="4"/><path d="M12 4 L12 7 M4 14 L7 14 M17 14 L20 14 M6 8 L8 10 M18 8 L16 10 M3 20 L21 20"/>'),
  eye: g('<path d="M2 12 Q12 4 22 12 Q12 20 2 12 Z"/><circle cx="12" cy="12" r="3"/>'),
  wave: g('<path d="M3 9 Q7 5 11 9 T19 9 M3 15 Q7 11 11 15 T19 15"/>'),
  beads: g('<circle cx="12" cy="5" r="2"/><circle cx="17" cy="8" r="2"/><circle cx="18" cy="14" r="2"/><circle cx="14" cy="19" r="2"/><circle cx="8" cy="18" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="7" cy="7" r="2"/>'),
  cup: g('<path d="M5 8 L17 8 L16 18 Q11 21 6 18 Z M17 10 Q21 10 20 13 Q19 15 16 15 M9 3 Q8 5 10 6 M13 3 Q12 5 14 6"/>'),
  blue: g('<path d="M12 3 Q5 12 6 15 Q8 21 12 21 Q16 21 18 15 Q19 12 12 3 Z"/>'),
  pan: g('<ellipse cx="12" cy="10" rx="9" ry="5"/><path d="M3 10 L4 17 Q12 21 20 17 L21 10"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="9" r="1.5"/>'),
  bamboo: g('<path d="M8 3 L8 21 M16 3 L16 21 M6 8 L10 8 M6 15 L10 15 M14 6 L18 6 M14 13 L18 13"/>'),
  gourd: g('<circle cx="12" cy="15" r="6"/><circle cx="12" cy="6" r="3"/><path d="M12 3 L13 1"/>'),
  blade: g('<path d="M5 19 L8 16 M7 14 L10 17 M9 15 Q16 10 20 3 Q18 12 11 17"/>'),
  horn: g('<path d="M4 18 Q6 8 18 4 Q12 10 10 18 Z"/>'),
  coconut: g('<circle cx="12" cy="13" r="8"/><circle cx="9" cy="10" r="1"/><circle cx="13" cy="9" r="1"/><circle cx="11" cy="13" r="1"/>'),
  leaf: g('<path d="M5 19 Q4 6 19 4 Q19 16 5 19 Z M5 19 L13 11"/>'),
  // Map rooms and intents
  fight: g('<path d="M5 19 L19 5 M14 5 L19 5 L19 10 M19 19 L5 5 M10 5 L5 5 L5 10"/>'),
  elite: g('<path d="M4 18 L4 8 L8 12 L12 5 L16 12 L20 8 L20 18 Z"/>'),
  event: g('<path d="M9 9 Q9 5 12 5 Q16 5 15 9 Q14 11 12 12 L12 15"/><circle cx="12" cy="19" r=".6"/>'),
  rest: g('<path d="M4 20 L4 10 L12 4 L20 10 L20 20 Z M10 20 L10 14 L14 14 L14 20"/>'),
  shop: g('<circle cx="12" cy="12" r="8"/><path d="M14.5 9 Q12 7 10 8.5 Q9 10.5 12 11.5 Q15 12.5 14 15 Q12 17 9.5 15 M12 6 L12 18"/>'),
  chest: g('<path d="M3 10 L21 10 L21 20 L3 20 Z M3 10 Q3 5 12 5 Q21 5 21 10 M10 13 L14 13 L14 16 L10 16 Z"/>'),
  boss: g('<path d="M12 21 Q4 20 5 12 Q6 8 9 6 Q9 10 11 10 Q10 5 13 2 Q14 7 17 9 Q20 13 18 17 Q16 21 12 21 Z"/>'),
  attack: g('<path d="M5 19 L16 8 M14 4 L20 4 L20 10 M8 13 L11 16"/>'),
  buff: g('<path d="M12 20 L12 5 M6 11 L12 5 L18 11"/>'),
  debuff: g('<path d="M12 4 L12 19 M6 13 L12 19 L18 13"/>'),
  heal: g('<path d="M12 5 L12 19 M5 12 L19 12"/>'),
  gold: g('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'),
  deck: g('<rect x="4" y="6" width="12" height="15" rx="2"/><path d="M8 3 L19 3 Q20 3 20 4 L20 17"/>'),
  pause: g('<path d="M8 5 L8 19 M16 5 L16 19"/>'),
};
