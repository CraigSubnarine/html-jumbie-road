// Jumbie Road art: SVG strings behind art keys, so real art can replace any of them later (an <img> per key).
// Fighters are drawn in colour with a dark outline, so they read on the night scene: the hero in warm Carnival colours,
// each jumbie in its own. The event pictures are still night silhouettes with glowing eyes.
const INK = "#120d1f";
const LINE = "#1c1228", SKIN = "#8a5232";
const O = `stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`; // the outline on filled shapes
// An arm, tail or chain: a dark outline stroke under a coloured one (the colour can be dashed, like chain links).
const limb = (d, c, w = 3.5, dash = "") => `<path d="${d}" stroke="${LINE}" stroke-width="${w + 3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const eyes = (x1, y1, x2, y2, c = '#ffd84a', r = 3.2) =>
  `<circle class="glow" cx="${x1}" cy="${y1}" r="${r}" fill="${c}"/><circle class="glow" cx="${x2}" cy="${y2}" r="${r}" fill="${c}"/>`;
const svg = (body, vb = '0 0 100 120') => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`; // feet on the ground

// The Three-Foot Horse without its rider: one front leg, two back, and a puff of poison breath.
const HORSE = `
    ${limb('M84 64 Q98 72 95 96', '#3a3058', 4)}${limb('M86 66 Q94 80 90 100', '#3a3058', 3)}
    ${limb('M36 80 L33 109', '#5a6890', 7)}${limb('M70 82 L68 109 M81 80 L85 109', '#5a6890', 7)}
    <g fill="#241a30"><rect x="28.5" y="107" width="9" height="6" rx="1"/><rect x="63.5" y="107" width="9" height="6" rx="1"/><rect x="80.5" y="107" width="9" height="6" rx="1"/></g>
    <g ${O}><ellipse cx="60" cy="70" rx="28" ry="15" fill="#5a6890"/>
      <path d="M40 64 L26 38 Q22 30 14 33 L5 44 Q5 51 12 51 L20 49 L32 76 Z" fill="#5a6890"/>
      <path d="M21 34 L23 25 L28 33 Z" fill="#5a6890"/></g>
    <path d="M27 35 Q35 44 39 62 Q42 52 37 44 Q33 36 27 35 Z" fill="#2a2440"/>
    <circle class="glow" cx="16" cy="40" r="2.8" fill="#ff4a3a"/><circle cx="8" cy="47" r="1.2" fill="${LINE}"/>
    <g fill="#9ae07a" opacity=".55"><circle cx="3" cy="54" r="3.4"/><circle cx="8" cy="59" r="2.2"/><circle cx="1" cy="61" r="1.6"/></g>`;

// A duppy: a white sheet ghost with blue eyes (the graveyard duppy is the same ghost, muddy and green-eyed).
const DUPPY = `
    <path d="M30 60 Q14 70 18 88 M70 60 Q86 70 82 88" stroke="#7a8ab8" stroke-width="8.5" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M30 60 Q14 70 18 88 M70 60 Q86 70 82 88" stroke="#e6f0ff" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M24 108 Q22 30 50 22 Q78 30 76 108 L68 98 L60 108 L50 98 L40 108 L32 98 Z" fill="#e6f0ff" stroke="#7a8ab8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M62 32 Q72 44 70 98" stroke="#bccbec" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="41" cy="50" rx="5" ry="7" fill="${LINE}"/><ellipse cx="59" cy="50" rx="5" ry="7" fill="${LINE}"/>
    ${eyes(41, 51, 59, 51, '#7ac8ff', 1.7)}
    <ellipse cx="50" cy="68" rx="5" ry="8" fill="${LINE}"/>`;

// An imp of the devil band (red, horns, tail, a big grin); `imp` carries a pitchfork, `chainImp` holds the Dragon's chain.
const IMP = `
    ${limb('M60 94 Q80 100 84 84 Q86 74 78 74', '#b02430', 3)}<path d="M76 70 L84 70 L79 78 Z" fill="#b02430" ${O}/>
    ${limb('M44 98 L41 112 M56 98 L59 112', '#b02430', 4.5)}
    <g fill="${LINE}"><ellipse cx="40" cy="113" rx="5" ry="2.5"/><ellipse cx="60" cy="113" rx="5" ry="2.5"/></g>
    <g ${O}><path d="M37 72 Q50 64 63 72 L64 98 Q50 104 36 98 Z" fill="#d8343a"/>
      <path d="M39 46 L31 28 L46 40 Z M61 46 L69 28 L54 40 Z" fill="#f2e6c8"/>
      <path d="M37 52 L26 47 L36 58 Z M63 52 L74 47 L64 58 Z" fill="#d8343a"/><circle cx="50" cy="54" r="14" fill="#d8343a"/></g>
    <path d="M44 82 Q50 86 56 82" stroke="#8a1a24" stroke-width="2" fill="none"/>
    ${eyes(45, 51, 55, 51, '#ffd84a', 2.6)}
    <path d="M42 59 Q50 67 58 59 L55.5 60.5 L53.5 64 L50 61.5 L46.5 64 L44.5 60.5 Z" fill="#fff6e0" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round"/>`;

// A sailor mas player in white bell-bottoms and a navy collar, with the Devil's red eyes and his ink spilt on the
// whites (the Spoilt Mas). The Fancy Sailor adds his tall headpiece and powder tin; the Bad Behaviour Sailor is smaller.
const SAILOR_INK = '#3a1a4a', WHITE = '#f2f2fa';
const SAILOR = `
    <g ${O}><path d="M39 80 L34 111 L46 111 L49 86 Z M51 86 L54 111 L66 111 L61 80 Z" fill="${WHITE}"/>
      <path d="M33 110 L47 110 L47 115 L32 115 Z M53 110 L67 110 L68 115 L53 115 Z" fill="#1c1228"/>
      <path d="M36 50 Q50 45 64 50 L65 84 L35 84 Z" fill="${WHITE}"/>
      <path d="M38 49 L50 64 L62 49 L58 47 L50 57 L42 47 Z" fill="#1e3a8a"/></g>
    <path d="M40.5 49.5 L50 61 L59.5 49.5" stroke="${WHITE}" stroke-width="1.2" fill="none"/>
    <path d="M47 63 L50 60 L53 63 L51 70 L49 70 Z" fill="#d8343a" ${O} stroke-width="1.2"/>
    <rect x="35" y="79" width="30" height="5" rx="1.5" fill="#1e3a8a" ${O} stroke-width="1.4"/>
    <g fill="${SAILOR_INK}" opacity=".85"><path d="M35 106 Q38 100 42 104 Q44 99 46 105 L46 111 L34 111 Z"/><path d="M54 104 Q57 99 60 103 Q63 98 66 106 L66 111 L54 111 Z"/>
      <path d="M58 70 Q62 66 64 72 L65 78 Q60 80 58 76 Z"/></g>
    <circle cx="50" cy="38" r="8.5" fill="${SKIN}" ${O}/>
    ${eyes(46.5, 37.5, 53.5, 37.5, '#ff3a3a', 1.9)}
    <path d="M46 43 Q50 41 54 43" stroke="${LINE}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;

const ART = {
  // The Fancy Sailor: a tall fancy headpiece over his cap, one arm up in the dance, the other shaking a powder tin.
  fancySailor: svg(`
    <g fill="#fff" opacity=".8"><circle cx="10" cy="52" r="6"/><circle cx="5" cy="44" r="4"/><circle cx="15" cy="44" r="3.5"/><circle cx="7" cy="60" r="3"/></g>
    ${limb('M38 54 L26 64', WHITE, 5)}<rect x="15" y="57" width="9" height="11" rx="2" fill="#d8c8a8" ${O} stroke-width="1.6"/>
    <rect x="15" y="60.5" width="9" height="3.5" fill="#d8343a"/><circle cx="25" cy="65" r="3" fill="${SKIN}" ${O}/>
    ${limb('M62 54 L74 44 L77 33', WHITE, 5)}<circle cx="77" cy="31" r="3" fill="${SKIN}" ${O}/>
    ${SAILOR}
    <g ${O}><path d="M35 30 L29 4 Q50 -4 71 4 L65 30 Z" fill="#e8f0ff"/>
      <path d="M38 28 L34 9 Q50 3 66 9 L62 28 Z" fill="#38b6ff"/>
      <ellipse cx="50" cy="31" rx="17" ry="4" fill="${WHITE}"/></g>
    <path d="M30 5 Q50 -3 70 5 M36 28 L33 12 M64 28 L67 12" stroke="#ffd23a" stroke-width="2" fill="none"/>
    <path d="M50 11 L50 25 M44 15 L56 15 M44 22 Q50 28 56 22" stroke="#ffd23a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="10" r="2" fill="#ffd23a"/>`),
  // The Bad Behaviour Sailor: a smaller sailor in a plain white cap, throwing powder.
  badSailor: svg(`<g transform="translate(11 26) scale(.78)">
    <g fill="#fff" opacity=".8"><circle cx="13" cy="50" r="5"/><circle cx="7" cy="44" r="3.5"/><circle cx="17" cy="42" r="3"/></g>
    ${limb('M38 54 L24 50', WHITE, 5)}<circle cx="22" cy="49" r="3" fill="${SKIN}" ${O}/>
    ${limb('M62 54 L70 70', WHITE, 5)}<circle cx="70" cy="72" r="3" fill="${SKIN}" ${O}/>
    ${SAILOR}
    <g ${O}><path d="M39 32 Q40 22 50 21 Q60 22 61 32 Z" fill="${WHITE}"/><ellipse cx="50" cy="32" rx="14" ry="3.2" fill="${WHITE}"/></g>
    <path d="M41 29 L59 29" stroke="#1e3a8a" stroke-width="1.6"/></g>`),
  // The Blue Devil of Paramin: painted blue, horns, a tail and a pitchfork, breathing fire.
  blueDevil: svg(`
    ${limb('M60 92 Q84 100 88 84 Q90 74 82 74', '#2a4aa8', 3)}<path d="M78 70 L88 70 L83 78 Z" fill="#2a4aa8" ${O}/>
    ${limb('M44 92 L41 110 M56 92 L59 110', '#3a6ad8', 6)}
    <g fill="${LINE}"><path d="M35 110 L46 110 L45 114 L36 114 Z M54 110 L65 110 L64 114 L55 114 Z"/></g>
    ${limb('M80 14 L80 112', '#4a3020', 2.6)}
    <path d="M72 22 L72 10 M80 20 L80 5 M88 22 L88 10 M72 22 Q80 27 88 22" stroke="${LINE}" stroke-width="4.6" fill="none" stroke-linecap="round"/>
    <path d="M72 22 L72 10 M80 20 L80 5 M88 22 L88 10 M72 22 Q80 27 88 22" stroke="#d8d8e0" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <g ${O}><path d="M36 54 Q50 48 64 54 L62 84 L38 84 Z" fill="#3a6ad8"/><path d="M37 82 L63 82 L64 96 L36 96 Z" fill="#c8302a"/></g>
    <path d="M44 62 Q50 66 56 62 M45 72 Q50 75 55 72" stroke="#2a4aa8" stroke-width="2" fill="none"/>
    ${limb('M62 60 L78 68', '#3a6ad8', 5)}<circle cx="79" cy="68" r="3.4" fill="#3a6ad8" ${O}/>
    ${limb('M38 60 L28 72', '#3a6ad8', 5)}<circle cx="27" cy="73" r="3.4" fill="#3a6ad8" ${O}/>
    <g ${O}><path d="M42 30 Q30 22 32 8 Q38 20 47 26 Z M58 30 Q70 22 68 8 Q62 20 53 26 Z" fill="#f2e6c8"/>
      <path d="M38 32 Q50 22 62 32 L60 45 Q50 54 40 45 Z" fill="#3a6ad8"/></g>
    <path d="M42 35 L47 38 M58 35 L53 38" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>
    ${eyes(45, 39, 55, 39, '#ff3a3a', 2.4)}
    <ellipse cx="45" cy="47" rx="4" ry="3" fill="${LINE}"/>
    <path class="glow" d="M42 47 Q30 38 14 44 Q22 46 20 50 Q30 50 26 56 Q36 52 42 49 Z" fill="#ff9a3a"/>
    <path d="M40 47.5 Q30 44 22 47 Q30 49 38 49 Z" fill="#ffe066"/>`),
  // A Little Blue Devil: an imp painted blue, with the Devil's red eyes and a little fork.
  blueImp: svg(IMP.replace(/#d8343a/g, '#3a6ad8').replace(/#b02430/g, '#2a4aa8').replace('#8a1a24', '#1a2a6a').replace(/#ffd84a/g, '#ff3a3a') + `
    ${limb('M74 22 L74 112', '#8a6a3a', 2.6)}${limb('M67 32 L67 23 M74 32 L74 18 M81 32 L81 23 M66 32 L82 32', '#c8c8d8', 2)}
    ${limb('M61 76 L74 70', '#3a6ad8', 4)}<circle cx="74" cy="70" r="3" fill="#3a6ad8" ${O}/>
    ${limb('M39 76 L30 86', '#3a6ad8', 4)}`),
  // The hero: a Moko Jumbie in full Carnival colour (warm reds, gold and green: never mistaken for a jumbie).
  hero: svg(`
    <g ${O}>${[['#ff4d6d', -62], ['#ffd23a', -38], ['#2fc26b', -14], ['#38b6ff', 10], ['#ffd23a', 34], ['#ff4d6d', 58]]
      .map(([c, a]) => `<ellipse cx="50" cy="14" rx="4.6" ry="11" fill="${c}" transform="rotate(${a} 50 27)"/>`).join('')}</g>
    ${limb('M38 44 L18 34 M62 44 L82 36', '#ffd23a', 4.5)}
    <path d="M17 34 Q11 46 18 54 Q23 62 16 72" stroke="#ff4d6d" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M83 36 Q89 48 82 56 Q77 64 84 74" stroke="#38b6ff" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <g ${O}><circle cx="17" cy="33.5" r="3" fill="${SKIN}"/><circle cx="83" cy="35.5" r="3" fill="${SKIN}"/>
      <rect x="38.5" y="74" width="9" height="40" rx="2" fill="#e8344a"/><rect x="52.5" y="74" width="9" height="40" rx="2" fill="#e8344a"/></g>
    <path d="M43 77 L43 112 M57 77 L57 112" stroke="#ffd23a" stroke-width="2.4"/>
    <path d="M40 114 L46 114 L44.5 119 L41.5 119 Z M54 114 L60 114 L58.5 119 L55.5 119 Z" fill="#5a3a26" ${O}/>
    <g ${O}><path d="M38 38 L62 38 L70 72 L30 72 Z" fill="#ffd23a"/>
      <path d="M30 72 L35 78 L40 72 L45 78 L50 72 L55 78 L60 72 L65 78 L70 72 Z" fill="#2fc26b"/></g>
    <path d="M34.5 53 L65.5 53 M32.5 62 L67.5 62" stroke="#e8344a" stroke-width="3"/>
    <circle cx="50" cy="28" r="8.5" fill="${SKIN}" ${O}/>
    <path d="M41.6 25.5 Q50 21.5 58.4 25.5 L57.6 30 Q50 27.5 42.4 30 Z" fill="#fff6e0" ${O} stroke-width="1.2"/>
    <circle cx="46.5" cy="26.8" r="1.4" fill="${LINE}"/><circle cx="53.5" cy="26.8" r="1.4" fill="${LINE}"/>
    <path d="M47 32.5 Q50 34.5 53 32.5" stroke="${LINE}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`),

  // The Midnight Robber: a wide red-brimmed hat hung with skulls and fringe, a purple cape lined red, coffin shoes,
  // and a cap gun fired into the air.
  robber: svg(`
    <path d="M32 46 Q14 82 17 109 L83 109 Q86 82 68 46 Z" fill="#3a2a6a" ${O}/>
    <path d="M33 50 Q20 82 22 106 M67 50 Q80 82 78 106" stroke="#e8344a" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${limb('M62 52 L74 42 L79 27', '#3a2a6a', 5)}
    <g ${O}><rect x="76.5" y="12" width="6" height="13" rx="1.5" fill="#b8b8c8"/><path d="M76 23 L84 23 L85 30 L79 31 Z" fill="#7a4a26"/>
      <circle cx="79.5" cy="27" r="3.2" fill="${SKIN}"/></g>
    <path d="M79.5 9 L79.5 3 M83 10 L88 5 M76 10 L71 5" stroke="#ffd23a" stroke-width="2.2" stroke-linecap="round"/>
    ${limb('M38 52 L27 66 L25 77', '#3a2a6a', 5)}
    <circle cx="25" cy="78" r="3.2" fill="${SKIN}" ${O}/>
    <g ${O}><rect x="40" y="84" width="8.5" height="26" rx="2" fill="#2a2050"/><rect x="51.5" y="84" width="8.5" height="26" rx="2" fill="#2a2050"/></g>
    <path d="M44 86 L44 108 M56 86 L56 108" stroke="#e8344a" stroke-width="2.2"/>
    <g ${O}><path d="M37 109 L49 109 L50.5 113 L48 119 L39 119 L36 113 Z" fill="#9a6a3a"/>
      <path d="M51 109 L63 109 L64.5 113 L62 119 L53 119 L50 113 Z" fill="#9a6a3a"/></g>
    <g ${O}><path d="M38 46 L62 46 L64 86 L36 86 Z" fill="#fff0d0"/><rect x="35.5" y="79" width="29" height="7" rx="2" fill="#ffd23a"/></g>
    <path d="M39 48 L62 80" stroke="#ffd23a" stroke-width="4"/>
    <circle cx="50" cy="62" r="4.4" fill="#fff" ${O} stroke-width="1.4"/><circle cx="48.4" cy="61.6" r="1" fill="${LINE}"/><circle cx="51.6" cy="61.6" r="1" fill="${LINE}"/>
    <circle cx="50" cy="41" r="8.5" fill="${SKIN}" ${O}/>
    <circle cx="46.8" cy="40.5" r="1.4" fill="${LINE}"/><circle cx="53.2" cy="40.5" r="1.4" fill="${LINE}"/>
    <path d="M44 45 Q50 42.5 56 45 Q53 47 50 45.5 Q47 47 44 45 Z" fill="${LINE}"/>
    <path d="M34 31 Q36 9 50 8 Q64 9 66 31 Z" fill="#3a2a6a" ${O}/>
    <path d="M35.5 25 L64.5 25" stroke="#ffd23a" stroke-width="3"/>
    <ellipse cx="50" cy="31" rx="41" ry="6.5" fill="#e8344a" ${O}/>
    <path d="M12 34 L11 41 M17 35.5 L16.5 43 M22 36.5 L22 43 M27 37 L27.5 43 M73 37 L72.5 43 M78 36.5 L78 43 M83 35.5 L83.5 43 M88 34 L89 41" stroke="#ffd23a" stroke-width="2" stroke-linecap="round"/>
    ${[[50, 17, 4.2], [24, 31, 3], [76, 31, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${O} stroke-width="1.2"/>`
      + `<circle cx="${x - r * 0.38}" cy="${y - r * 0.1}" r="${r * 0.24}" fill="${LINE}"/><circle cx="${x + r * 0.38}" cy="${y - r * 0.1}" r="${r * 0.24}" fill="${LINE}"/>`).join('')}`),
  // The Jab Jab: skin shining with molasses, a red horned helmet, chains, short pants, and a whip cracking at the jumbies.
  jab: svg(`
    ${limb('M36 52 L28 66 L27 77', '#6a3418', 5)}<circle cx="27" cy="79" r="3.3" fill="#6a3418" ${O}/>
    <g ${O}><rect x="40" y="86" width="8.5" height="24" rx="2" fill="#6a3418"/><rect x="51.5" y="86" width="8.5" height="24" rx="2" fill="#6a3418"/></g>
    <g ${O}><path d="M37 109 L49 109 L50.5 113 L48 119 L39 119 L36 113 Z" fill="#241a30"/>
      <path d="M51 109 L63 109 L64.5 113 L62 119 L53 119 L50 113 Z" fill="#241a30"/></g>
    <path d="M37 46 Q50 42 63 46 L63 80 L37 80 Z" fill="#6a3418" ${O}/>
    <path d="M42 51 Q40.5 62 42.5 74 M57 50 Q59 56 58.5 62" stroke="#d08a44" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".85"/>
    <g ${O}><rect x="35.5" y="76" width="29" height="15" rx="2" fill="#ffd23a"/><rect x="35.5" y="76" width="29" height="4.5" rx="1.5" fill="#e8344a"/></g>
    ${limb('M39 48 L61 76', '#d0d0e0', 2.4, '3.5 2.5')}${limb('M43 47 Q50 54 57 47', '#d0d0e0', 2.2, '3 2')}
    ${limb('M62 51 L74 42 L80 31', '#6a3418', 5)}
    <rect x="77.5" y="15" width="5" height="13" rx="1.5" fill="#7a4a26" ${O}/>
    ${limb('M80 16 Q84 2 92 4 Q99 6 96 15', '#fff0d0', 1.8)}
    <path d="M96 15 L97.5 11.5 L98.5 15 L102 16 L98.5 17 L97.5 20.5 L96.5 17 L93 16 Z" fill="#ffd23a" stroke="${LINE}" stroke-width=".8"/>
    <circle cx="80" cy="29" r="3.4" fill="#6a3418" ${O}/>
    <circle cx="50" cy="38" r="8.5" fill="#6a3418" ${O}/>
    <circle cx="46" cy="34.5" r="1.4" fill="#d08a44"/>
    <circle cx="46.8" cy="38.5" r="1.9" fill="#fff"/><circle cx="53.2" cy="38.5" r="1.9" fill="#fff"/>
    <circle cx="47.4" cy="38.6" r="1" fill="${LINE}"/><circle cx="53.8" cy="38.6" r="1" fill="${LINE}"/>
    <path d="M44 42.5 Q50 48.5 56 42.5 Q50 44.5 44 42.5 Z" fill="#e8344a" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/>
    <ellipse cx="51.5" cy="46.2" rx="2.2" ry="1.8" fill="#ff7a8a" stroke="${LINE}" stroke-width=".9"/>
    <g ${O}><path d="M42 28 Q30 26 29 12 Q35 21 45 25 Z" fill="#f2e6c8"/><path d="M58 28 Q70 26 71 12 Q65 21 55 25 Z" fill="#f2e6c8"/>
      <path d="M40 35 Q40 24 50 23 Q60 24 60 35 Z" fill="#e8344a"/></g>
    <rect x="40" y="31.5" width="20" height="3.5" rx="1" fill="#ffd23a"/>`),
  // The Stickfighter: madras head tie, white top, red sash, wide pants, and her bois held across in guard.
  stick: svg(`
    ${limb('M44 92 L37 101 L35 111', SKIN, 5)}${limb('M56 92 L63 101 L66 111', SKIN, 5)}
    <g ${O}><ellipse cx="33" cy="113.5" rx="5" ry="2.8" fill="${SKIN}"/><ellipse cx="68" cy="113.5" rx="5" ry="2.8" fill="${SKIN}"/></g>
    <path d="M38 77 L62 77 L71 99 L56 101 L50 89 L44 101 L29 99 Z" fill="#5aa0d8" ${O}/>
    <path d="M40 50 Q50 46 60 50 L62 79 L38 79 Z" fill="#fff4e0" ${O}/>
    <path d="M43 50 Q50 55 57 50" stroke="${LINE}" stroke-width="1.6" fill="none"/>
    <g ${O}><rect x="36.5" y="74" width="27" height="6" rx="2" fill="#e8344a"/><path d="M58 79 L61 90 L56 88 Z" fill="#e8344a"/></g>
    ${limb('M24 87 L86 17', '#8a5a2a', 3.6)}
    <path d="M30 80 L33 77 M72 33 L75 30" stroke="#ffd23a" stroke-width="2" stroke-linecap="round"/>
    ${limb('M40 52 L32 62 L38 70', SKIN, 5)}${limb('M60 52 L72 49 L65 41', SKIN, 5)}
    <g ${O}><circle cx="38.5" cy="70" r="3.4" fill="${SKIN}"/><circle cx="64.5" cy="41" r="3.4" fill="${SKIN}"/></g>
    <circle cx="50" cy="38" r="8.5" fill="${SKIN}" ${O}/>
    <circle cx="46.8" cy="38.5" r="1.4" fill="${LINE}"/><circle cx="53.2" cy="38.5" r="1.4" fill="${LINE}"/>
    <path d="M44.8 35.6 L48.4 36.4 M55.2 35.6 L51.6 36.4" stroke="${LINE}" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M47 43 Q50 44.4 53 43" stroke="${LINE}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <circle cx="41.6" cy="42.5" r="1.8" fill="none" stroke="#ffd23a" stroke-width="1.2"/>
    <g ${O}><path d="M40.5 37 Q39 25 50 24 Q61 25 59.5 37 Q50 31 40.5 37 Z" fill="#e8344a"/>
      <path d="M56 26 Q64 17 66 23 Q63 27 58 29 Z" fill="#e8344a"/></g>
    <path d="M43 29 Q50 26 57 29 M41.5 33 Q50 29 58.5 33 M47 24.5 L45 34 M53 24.5 L55 34" stroke="#ffd23a" stroke-width="1.2" fill="none"/>`),
  // The Soucouyant's skin, shed and lying on the road: an empty face at one end.
  skin: svg(`
    <path d="M8 112 Q10 97 26 98 Q36 90 50 95 Q64 88 76 97 Q92 96 93 110 Q82 119 62 114 Q48 120 33 115 Q18 120 8 112 Z" fill="#b07a50" ${O}/>
    <path d="M36 101 Q44 106 54 101 M60 100 Q68 106 78 102 M30 110 Q44 114 58 109 M64 110 Q74 113 84 108" stroke="#7a4a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M9 104 Q4 98 10 95 M12 101 Q9 94 15 93" stroke="#e8e0d8" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <ellipse cx="18" cy="104" rx="2.4" ry="3" fill="${LINE}"/><ellipse cx="26" cy="103" rx="2.4" ry="3" fill="${LINE}"/>
    <path d="M18 111 Q22 108.5 26 111" stroke="${LINE}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`, '0 80 100 42'),
  // Douen: a child-sized figure in a green smock, huge straw hat, no face, feet on backwards.
  douen: svg(`
    ${limb('M40 64 L30 84 M60 64 L70 82', SKIN)}
    <g ${O}><path d="M39 60 Q50 56 61 60 L64 100 L60 97 L56 100 L52 97 L48 100 L44 97 L40 100 L36 100 Z" fill="#7aa070"/>
      <rect x="41" y="99" width="5" height="12" fill="${SKIN}"/><rect x="54" y="99" width="5" height="12" fill="${SKIN}"/>
      <ellipse cx="48.5" cy="113" rx="7" ry="3.2" fill="${SKIN}"/><ellipse cx="61.5" cy="113" rx="7" ry="3.2" fill="${SKIN}"/></g>
    <path d="M45 76 L55 76 M47 86 L53 86" stroke="#55784c" stroke-width="2"/>
    <ellipse cx="50" cy="64" rx="12" ry="9" fill="#2a1e34"/>
    <g ${O}><ellipse cx="50" cy="52" rx="38" ry="9" fill="#e8c45a"/><path d="M32 51 Q50 16 68 51 Z" fill="#d4a845"/></g>
    <path d="M34.5 45 Q50 39 65.5 45" stroke="#b83a2a" stroke-width="3" fill="none"/>
    <path d="M20 53 L24 52 M76 53 L80 52 M28 56 L32 55 M68 56 L72 55" stroke="#b8902e" stroke-width="1.4"/>
    ${eyes(45, 65, 55, 65, '#bff27a', 2.4)}`),
  // Jumbie Bird: a brown owl on a branch, a death omen.
  bird: svg(`
    ${limb('M22 110 L78 110', '#7a5232', 5)}
    <g ${O}><path d="M28 58 Q10 70 18 96 Q28 90 32 76 Z M72 58 Q90 70 82 96 Q72 90 68 76 Z" fill="#6a4a34"/>
      <path d="M32 48 L28 30 L42 42 Z M68 48 L72 30 L58 42 Z" fill="#6a4a34"/>
      <ellipse cx="50" cy="72" rx="24" ry="32" fill="#8a6448"/></g>
    <ellipse cx="50" cy="85" rx="14" ry="17" fill="#d9b98a"/>
    <path d="M44 76 L46 79 L48 76 M52 76 L54 79 L56 76 M45 86 L47 89 L49 86 M51 86 L53 89 L55 86 M44 96 L46 99 L48 96 M52 96 L54 99 L56 96" stroke="#8a6448" stroke-width="1.6" fill="none"/>
    <g ${O}><circle cx="40" cy="56" r="10" fill="#e8d2a8"/><circle cx="60" cy="56" r="10" fill="#e8d2a8"/></g>
    ${eyes(40, 56, 60, 56, '#ff9a3a', 5)}<circle cx="40" cy="56" r="2" fill="${LINE}"/><circle cx="60" cy="56" r="2" fill="${LINE}"/>
    <path d="M46 63 L54 63 L50 71 Z" fill="#f0a830" ${O}/>
    <path d="M40 103 L38 110 M44 104 L44 110 M56 104 L56 110 M60 103 L62 110" stroke="#f0a830" stroke-width="2.4" stroke-linecap="round"/>`),
  // Duppy: a drifting ghost.
  duppy: svg(DUPPY),
  // Bacoo: a small rust-red imp that lives in a green bottle.
  bacoo: svg(`
    <g ${O}><path d="M66 112 L66 76 Q66 66 74 62 L74 50 L82 50 L82 62 Q90 66 90 76 L90 112 Z" fill="#3c9a5a"/>
      <rect x="73" y="43" width="10" height="8" rx="2" fill="#c8a070"/></g>
    <path d="M70.5 78 L70.5 104" stroke="#9ae0b0" stroke-width="3" stroke-linecap="round"/>
    ${limb('M29 76 L18 92 M51 76 L62 86', '#b0603a')}
    <g ${O}><path d="M26 72 Q40 66 54 72 L52 104 L28 104 Z" fill="#b0603a"/>
      <path d="M30 104 L26 112 L36 112 Z M50 104 L54 112 L44 112 Z" fill="#8a4428"/>
      <path d="M28 52 L16 34 L36 46 Z M52 52 L64 34 L44 46 Z" fill="#b0603a"/>
      <circle cx="40" cy="58" r="16" fill="#b0603a"/></g>
    <ellipse cx="40" cy="88" rx="8" ry="10" fill="#d89068"/>
    <ellipse cx="34" cy="56" rx="4.5" ry="4" fill="#3a1a10"/><ellipse cx="46" cy="56" rx="4.5" ry="4" fill="#3a1a10"/>
    ${eyes(34, 56, 46, 56, '#7af2a0', 2.8)}
    <path d="M32 65 Q40 72 48 65 Z" fill="#fff6e0" stroke="#3a1a10" stroke-width="1.8" stroke-linejoin="round"/>`),
  // Rolling Calf: a huge red-brown bull wrapped in chains, eyes of fire.
  calf: svg(`
    ${limb('M92 64 Q100 78 94 92', '#8a4636', 3)}
    <g ${O} fill="#6a3428"><rect x="32" y="84" width="8" height="26" rx="2"/><rect x="46" y="86" width="8" height="24" rx="2"/>
      <rect x="66" y="86" width="8" height="24" rx="2"/><rect x="78" y="84" width="8" height="26" rx="2"/></g>
    <path d="M32 106 h8 v5 h-8 Z M46 106 h8 v5 h-8 Z M66 106 h8 v5 h-8 Z M78 106 h8 v5 h-8 Z" fill="#2a1a14"/>
    <ellipse cx="58" cy="72" rx="34" ry="22" fill="#8a4636" ${O}/>
    ${limb('M34 62 Q58 82 90 64 M38 78 Q62 94 88 80', '#c4c8d8', 2.6, '4 2.5')}
    <g ${O}><path d="M14 50 Q2 40 8 30 Q12 42 20 46 Z M30 46 Q36 34 44 36 Q36 40 34 50 Z" fill="#efe2c0"/>
      <ellipse cx="24" cy="60" rx="15" ry="14" fill="#8a4636"/><ellipse cx="17" cy="69" rx="9" ry="7" fill="#c07a62"/></g>
    <circle cx="14" cy="68" r="1.4" fill="${LINE}"/><circle cx="20" cy="68" r="1.4" fill="${LINE}"/>
    <circle cx="17" cy="75" r="3.4" fill="none" stroke="#ffd23a" stroke-width="1.8"/>
    ${eyes(19, 57, 29, 57, '#ff4a2a', 3.6)}`),
  // Lagahoo: a grey werewolf who drags a coffin on a chain.
  lagahoo: svg(`
    <rect x="64" y="86" width="34" height="15" rx="3" fill="#7a5030" ${O} transform="rotate(-12 81 93)"/>
    <path d="M67 92 L96 86" stroke="#a87a50" stroke-width="2" transform="rotate(-2 81 93)"/>
    ${limb('M32 84 Q50 92 66 90', '#c4c8d8', 2.4, '4 2.5')}
    ${limb('M32 62 L16 84 M64 62 L78 80', '#74708e', 5)}
    <path d="M16 84 L12 88 M16 84 L14 90 M78 80 L82 84 M78 80 L80 86" stroke="#fff6e0" stroke-width="1.6" stroke-linecap="round"/>
    <g ${O}><path d="M28 112 L32 62 Q34 42 50 38 Q66 42 66 62 L68 112 L56 112 L50 86 L44 112 Z" fill="#74708e"/>
      <path d="M36 42 L32 16 L44 30 L50 24 L56 30 L68 16 L64 42 Q50 52 36 42 Z" fill="#74708e"/></g>
    <path d="M42 50 Q50 58 58 50 L56 70 Q50 74 44 70 Z" fill="#a8a4c0"/>
    <path d="M43 38 Q50 44 57 38 L55 44 Q50 47 45 44 Z" fill="#a8a4c0" ${O} stroke-width="1.4"/>
    <path d="M46 43 L47.5 47 L49 43 M51 43 L52.5 47 L54 43" fill="#fff6e0"/>
    ${eyes(44, 33, 56, 33, '#ff3a3a', 2.8)}`),
  // La Diablesse: a woman in a wide pink hat and a long red dress; one cow's hoof shows under the hem.
  diablesse: svg(`
    ${limb('M42 44 L28 64 M58 44 L72 60', SKIN)}
    <g ${O}><path d="M42 38 L58 38 L62 60 L80 108 L20 108 L38 60 Z" fill="#c8304a"/>
      <path d="M60 108 L66 117 L72 108 Z" fill="#5a3a2a"/><ellipse cx="37" cy="110" rx="6" ry="3" fill="${SKIN}"/></g>
    <path d="M22 101 Q30 96 36 102 Q44 96 50 102 Q56 96 64 102 Q70 96 78 101 M31 86 Q50 92 69 86" stroke="#ffd0d8" stroke-width="2.4" fill="none"/>
    <path d="M39 57 L61 57" stroke="#ffd23a" stroke-width="3"/>
    <circle cx="50" cy="31" r="8" fill="${SKIN}" ${O}/>
    <g ${O}><ellipse cx="50" cy="23" rx="31" ry="6.5" fill="#e86a8a"/><path d="M38 23 Q50 4 62 23 Z" fill="#b8406a"/></g>
    <circle cx="60" cy="16" r="3" fill="#ffd23a" ${O} stroke-width="1.2"/>
    ${eyes(47, 31, 53, 31, '#ff7aa8', 1.8)}`),
  // Soucouyant: an old woman in a madras headwrap and a plum robe, with a glow of fire behind her.
  soucouyant: svg(`
    <circle cx="50" cy="56" r="42" fill="#ff6a2a" opacity=".22"/><circle cx="50" cy="56" r="30" fill="#ffb03a" opacity=".16"/>
    ${limb('M40 66 L18 76 L14 70 M62 66 L84 74 L88 68', '#6a4030', 4)}
    <path d="M14 70 L10 66 M14 70 L9 72 M88 68 L93 64 M88 68 L94 70" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>
    <path d="M30 112 Q26 70 44 50 Q60 44 66 60 Q74 80 72 112 Z" fill="#7a4a8a" ${O}/>
    <path d="M44 66 Q40 90 42 110 M58 66 Q62 90 60 110" stroke="#5a3270" stroke-width="2.2" fill="none"/>
    <path d="M36 56 Q48 66 64 56 L62 64 Q48 72 38 64 Z" fill="#e8b030" ${O}/>
    <circle cx="46" cy="41" r="11" fill="#6a4030" ${O}/>
    <path d="M34 39 Q42 22 60 34 Q53 30 46 31 Q38 33 34 39 Z" fill="#e8662a" ${O}/>
    <path d="M41 29 L42 34 M48 27.5 L49 32 M54 29.5 L55 33" stroke="#ffd23a" stroke-width="1.6"/>
    <path d="M42 48 Q46 51 50 48" stroke="${LINE}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${eyes(42, 41, 51, 41, '#ff5a1a', 2.6)}`),
  // The Soucouyant out of her skin: a ball of fire.
  fireball: svg(`
    <circle cx="50" cy="62" r="40" fill="#ff6a2a" opacity=".25"/>
    <path d="M50 108 Q16 104 22 70 Q26 50 38 40 Q36 56 46 58 Q40 36 56 18 Q56 40 68 46 Q72 36 70 28 Q88 50 80 80 Q74 106 50 108 Z" fill="#ff7a2a"/>
    <path d="M50 100 Q30 96 34 76 Q38 64 46 60 Q46 72 54 72 Q52 58 62 50 Q74 70 68 86 Q64 100 50 100 Z" fill="#ffd84a"/>
    ${eyes(44, 80, 58, 80, INK, 3.4)}`),

  // The Three-Foot Horse: a blue-grey duppy horse on three legs, red-eyed, poison breath. `horse` has the Whooping Boy
  // on its back; `horse2` is after he falls off.
  horse: svg(HORSE + `
    ${limb('M56 64 L50 76', SKIN, 3)}
    <g ${O}><path d="M50 51 Q58 47 66 51 L64 65 L52 65 Z" fill="#e8e0d0"/><circle cx="58" cy="41" r="7" fill="${SKIN}"/></g>
    <path d="M51 39 Q52 32 58 33 Q64 32 65 39 Q61 35 58 36 Q55 35 51 39 Z" fill="${LINE}"/>
    ${limb('M53 54 L42 50 M63 54 L68 42', SKIN, 3)}
    <ellipse cx="58" cy="45.5" rx="2" ry="2.4" fill="${LINE}"/>
    ${eyes(55.5, 40, 60.5, 40, '#bff27a', 1.4)}
    <path d="M70 34 Q74 31 75 26 M72 39 Q78 37 81 33" stroke="#fff6e0" stroke-width="1.6" fill="none" stroke-linecap="round"/>`),
  horse2: svg(HORSE),
  // The Whooping Boy: a duppy child in a ragged shirt, hands cupped round his mouth.
  boy: svg(`
    <circle cx="50" cy="70" r="40" fill="#bff27a" opacity=".07"/>
    ${limb('M45 92 L43 111 M55 92 L57 111', SKIN, 4.5)}
    <g ${O}><ellipse cx="42" cy="113" rx="5" ry="2.6" fill="${SKIN}"/><ellipse cx="58" cy="113" rx="5" ry="2.6" fill="${SKIN}"/>
      <path d="M37 62 Q50 56 63 62 L65 95 L59 91 L54 96 L49 91 L44 96 L35 93 Z" fill="#e8e0d0"/>
      <circle cx="50" cy="43" r="12" fill="${SKIN}"/></g>
    <path d="M38 40 Q40 29 50 30 Q60 29 62 40 Q56 34 50 35 Q44 34 38 40 Z" fill="${LINE}"/>
    ${limb('M40 66 L33 56 L44 50 M60 66 L67 56 L56 50', SKIN, 3.5)}
    <ellipse cx="50" cy="50" rx="3" ry="3.6" fill="${LINE}"/>
    ${eyes(45, 41, 55, 41, '#bff27a', 2)}
    <path d="M67 34 Q73 30 74 23 M71 41 Q79 39 83 32 M33 34 Q27 30 26 23" stroke="#fff6e0" stroke-width="1.8" fill="none" stroke-linecap="round"/>`),

  // Massacooraman: a huge, hairy river giant rising out of the water, claws up.
  massa: svg(`
    ${limb('M24 62 Q8 58 9 40 M76 62 Q92 58 91 40', '#5a4a34', 9)}
    <g ${O} fill="#6a5a40"><path d="M3 40 L5 28 L9 36 L12 26 L14 37 L18 30 L16 44 Q9 48 3 40 Z"/>
      <path d="M97 40 L95 28 L91 36 L88 26 L86 37 L82 30 L84 44 Q91 48 97 40 Z"/></g>
    <path d="M16 112 Q12 62 30 42 Q50 24 70 42 Q88 62 84 112 Z" fill="#5a4a34" ${O}/>
    <path d="M30 48 Q26 72 28 100 M40 40 Q35 70 38 104 M60 40 Q65 70 62 104 M70 48 Q74 72 72 100 M50 34 Q47 44 50 50" stroke="#3e6a2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M35 54 Q50 46 65 54 L63 66 Q50 72 37 66 Z" fill="#241a12"/>
    ${eyes(43, 58, 57, 58, '#ffd23a', 3)}
    <path d="M40 70 L60 70 L57 77 L54 72 L50 78 L46 72 L43 77 Z" fill="#fff6e0" ${O} stroke-width="1.2"/>
    <path d="M0 96 Q12 90 25 96 T50 96 T75 96 T100 96 L100 120 L0 120 Z" fill="#2f6fb0" opacity=".93"/>
    <path d="M6 103 Q14 99 22 103 M40 108 Q50 104 60 108 M74 103 Q82 99 92 103" stroke="#8ac8ff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`),

  // The Lusca: a shark's head over an octopus's arms, rising out of a blue hole.
  lusca: svg(`
    ${limb('M34 84 Q16 90 12 104 Q10 113 19 112', '#8a4a9a', 7)}${limb('M66 84 Q84 90 88 104 Q90 113 81 112', '#8a4a9a', 7)}
    ${limb('M44 90 Q38 104 28 112', '#8a4a9a', 7)}${limb('M56 90 Q62 104 72 112', '#8a4a9a', 7)}
    <g fill="#e8c0f0"><circle cx="16" cy="100" r="1.6"/><circle cx="21" cy="93" r="1.6"/><circle cx="84" cy="100" r="1.6"/><circle cx="79" cy="93" r="1.6"/>
      <circle cx="38" cy="104" r="1.6"/><circle cx="62" cy="104" r="1.6"/></g>
    <g ${O}><path d="M46 36 Q52 18 66 10 Q60 24 62 40 Z" fill="#4a6a8a"/><path d="M20 90 Q16 50 50 30 Q84 50 80 90 Z" fill="#5a7a9a"/></g>
    <path d="M30 90 Q28 70 50 64 Q72 70 70 90 Z" fill="#c8d4e0"/>
    <path d="M24 56 L28 62 M22 62 L26 68 M76 56 L72 62 M78 62 L74 68" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M33 66 Q50 80 67 66 L64 74 Q50 86 36 74 Z" fill="${LINE}"/>
    <path d="M36 70 L39 75 L42 71 L45 77 L48 72 L51 78 L54 72 L57 77 L60 71 L63 75" stroke="#fff6e0" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
    ${eyes(37, 52, 63, 52, '#7af2e0', 3.2)}
    <path d="M0 106 Q12 101 25 106 T50 106 T75 106 T100 106 L100 120 L0 120 Z" fill="#1f5a9a" opacity=".85"/>
    <g fill="none" stroke="#bfe0ff" stroke-width="1.4"><circle cx="8" cy="96" r="2.4"/><circle cx="92" cy="90" r="3"/><circle cx="88" cy="80" r="1.8"/></g>`),
  // One of the Lusca's hands: a purple arm curling up out of the water.
  tentacle: svg(`
    ${limb('M50 116 Q32 94 44 72 Q56 52 42 36 Q34 26 44 20 Q52 16 56 24', '#8a4a9a', 10)}
    <g fill="#e8c0f0"><circle cx="40" cy="92" r="2"/><circle cx="44" cy="80" r="2"/><circle cx="52" cy="66" r="2"/><circle cx="50" cy="52" r="2"/><circle cx="42" cy="42" r="1.8"/></g>
    <path d="M0 106 Q12 101 25 106 T50 106 T75 106 T100 106 L100 120 L0 120 Z" fill="#1f5a9a" opacity=".85"/>`),

  // Hupia: a pale spirit of the dead with bat wings and no navel, holding a guava.
  hupia: svg(`
    <g ${O}><path d="M44 60 L6 40 Q11 54 5 63 Q16 62 18 73 Q26 66 32 75 Q36 66 44 70 Z" fill="#4a3a6a"/>
      <path d="M56 60 L94 40 Q89 54 95 63 Q84 62 82 73 Q74 66 68 75 Q64 66 56 70 Z" fill="#4a3a6a"/></g>
    <path d="M42 62 L14 46 M40 64 L20 62 M58 62 L86 46 M60 64 L80 62" stroke="#2e2244" stroke-width="1.6"/>
    ${limb('M45 96 L44 112 M55 96 L56 112', '#a8a0c8', 4)}
    <g ${O}><path d="M40 58 Q50 52 60 58 L62 96 Q50 102 38 96 Z" fill="#a8a0c8"/>
      <path d="M40 38 L35 23 L46 33 Z M60 38 L65 23 L54 33 Z" fill="#a8a0c8"/><circle cx="50" cy="44" r="12" fill="#a8a0c8"/></g>
    ${limb('M42 64 L52 80 M58 64 L60 76', '#a8a0c8', 3)}
    <g ${O}><circle cx="57" cy="80" r="6" fill="#9ad05a"/></g><circle cx="57" cy="80" r="2.6" fill="#ff8a9a"/>
    ${eyes(45, 44, 55, 44, '#ff7a9a', 2.4)}
    <path d="M46 51 L47.5 55 L49 51 Z M51 51 L52.5 55 L54 51 Z" fill="#fff6e0"/>`),

  // Ti Bolom: a tiny child spirit in a nightgown, crying, little horns.
  bolom: svg(`
    <circle cx="50" cy="90" r="26" fill="#bff27a" opacity=".1"/>
    ${limb('M45 104 L44 113 M55 104 L56 113', '#6a4a3a', 3.5)}
    <g ${O}><path d="M40 60 L38 52 L45 57 Z M60 60 L62 52 L55 57 Z" fill="#c8303a"/>
      <path d="M40 82 Q50 76 60 82 L63 106 L37 106 Z" fill="#e8e0d0"/><circle cx="50" cy="70" r="13" fill="#6a4a3a"/></g>
    ${limb('M41 86 L34 95 M59 86 L66 95', '#6a4a3a', 3)}
    ${eyes(45, 68, 55, 68, '#bff27a', 2.6)}
    <path d="M44.5 72 Q43.5 76 44.5 80 M55.5 72 Q56.5 76 55.5 80" stroke="#8ac8ff" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M46 76 Q50 73 54 76 Q50 80.5 46 76 Z" fill="${LINE}"/>`),

  // The Saapin: a woman in a green and gold sari, her black hair down to her waist.
  saapin: svg(`
    <path d="M36 32 Q27 62 30 98 L70 98 Q73 62 64 32 Z" fill="#1a1428" ${O}/>
    <g ${O}><path d="M40 52 L60 52 L66 76 L75 112 L25 112 L34 76 Z" fill="#2a8a5a"/></g>
    <path d="M27 106 L73 106" stroke="#ffd23a" stroke-width="3"/>
    <path d="M59 53 Q46 66 36 82" stroke="#ffd23a" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${limb('M42 56 L31 75 M58 56 L69 71', SKIN)}
    <g fill="none" stroke="#ffd23a" stroke-width="1.8"><circle cx="31" cy="75" r="2.6"/><circle cx="69" cy="71" r="2.6"/></g>
    <circle cx="50" cy="40" r="10" fill="${SKIN}" ${O}/>
    <path d="M39 39 Q40 28 50 28 Q60 28 61 39 Q56 33 50 33 Q44 33 39 39 Z" fill="#1a1428"/>
    ${eyes(46, 40, 54, 40, '#7af27a', 1.9)}
    <path d="M47 45 Q50 47 53 45" stroke="${LINE}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`),
  // Her cobra: coiled, hood spread.
  cobra: svg(`
    <g ${O}><ellipse cx="50" cy="108" rx="32" ry="8" fill="#5a7a30"/><ellipse cx="50" cy="100" rx="23" ry="7" fill="#6a8a3a"/></g>
    ${limb('M56 98 Q68 80 53 66 Q43 56 50 46', '#7a9a44', 11)}
    <path d="M60 92 Q64 82 58 74" stroke="#d8e0a0" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="3 3"/>
    <g ${O}><path d="M50 20 Q28 28 33 52 Q42 61 50 58 Q58 61 67 52 Q72 28 50 20 Z" fill="#7a9a44"/></g>
    <path d="M42 44 Q50 52 58 44" stroke="#2e3a14" stroke-width="2.2" fill="none"/>
    <g fill="none" stroke="#2e3a14" stroke-width="1.8"><circle cx="42" cy="42" r="2.6"/><circle cx="58" cy="42" r="2.6"/></g>
    <ellipse cx="50" cy="30" rx="8" ry="7" fill="#8aaa54" ${O}/>
    ${eyes(46.5, 29, 53.5, 29, '#ffd23a', 1.6)}
    <path d="M50 37 L50 43 L48 46 M50 43 L52 46" stroke="#e8344a" stroke-width="1.4" fill="none" stroke-linecap="round"/>`),

  // The Fair Maid: golden-haired and fish-tailed, on a rock in the river, combing with a golden comb.
  fairMaid: svg(`
    <path d="M12 112 Q14 88 38 84 Q68 82 86 96 Q92 106 88 112 Z" fill="#5a5a6a" ${O}/>
    ${limb('M50 88 Q70 98 80 86 Q86 78 84 70', '#2aa08a', 10)}
    <path d="M84 70 L76 58 L84 63 L93 56 Z" fill="#2aa08a" ${O}/>
    <path d="M58 92 Q61 89 64 92 M66 93 Q69 90 72 93 M74 89 Q77 86 80 89" stroke="#7af2d0" stroke-width="1.4" fill="none"/>
    <path d="M37 40 Q29 64 35 88 L45 88 Q41 64 45 46 Z M63 40 Q71 64 65 88 L55 88 Q59 64 55 46 Z" fill="#e8c860" ${O}/>
    <g ${O}><path d="M41 60 Q50 54 59 60 L57 90 L43 90 Z" fill="#e0b890"/></g>
    <path d="M43 66 Q50 70 57 66" stroke="#fff6e0" stroke-width="2" fill="none"/>
    ${limb('M43 63 L35 78', '#e0b890', 3.5)}${limb('M57 62 L67 51 L64 41', '#e0b890', 3.5)}
    <rect x="58" y="33" width="13" height="5" rx="1" fill="#ffd23a" ${O} transform="rotate(-25 64 36)"/>
    <circle cx="50" cy="44" r="10" fill="#e0b890" ${O}/>
    <path d="M39 44 Q38 32 50 31 Q62 32 61 44 Q56 36 50 37 Q44 36 39 44 Z" fill="#e8c860"/>
    ${eyes(46, 44, 54, 44, '#7af2e0', 1.9)}
    <path d="M47 49 Q50 51 53 49" stroke="${LINE}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    <path d="M0 104 Q15 99 30 104 T60 104 T90 104 L100 104 L100 120 L0 120 Z" fill="#2f6fb0" opacity=".9"/>`),

  // The Chickcharney: a red-eyed little owl creature with three toes, on a pine branch.
  chick: svg(`
    ${limb('M58 90 Q72 104 68 118', '#6a5030', 4)}
    ${limb('M2 104 L98 98', '#6a4a2a', 5)}
    <path d="M12 103 L6 93 M12 103 L17 92 M84 99 L78 89 M84 99 L90 89 M28 102 L24 93" stroke="#3a7a3a" stroke-width="2" stroke-linecap="round"/>
    <g ${O}><path d="M38 34 L33 20 L45 29 Z M62 34 L67 20 L55 29 Z" fill="#8a6a3a"/>
      <path d="M31 64 Q22 84 34 96 Z M69 64 Q78 84 66 96 Z" fill="#6a5030"/>
      <ellipse cx="50" cy="72" rx="19" ry="25" fill="#8a6a3a"/><circle cx="50" cy="44" r="16" fill="#8a6a3a"/></g>
    <ellipse cx="50" cy="46" rx="13" ry="10.5" fill="#d9b98a"/>
    <path d="M44 72 L46 75 L48 72 M52 72 L54 75 L56 72 M45 82 L47 85 L49 82 M51 82 L53 85 L55 82" stroke="#d9b98a" stroke-width="1.6" fill="none"/>
    ${eyes(44, 45, 56, 45, '#ff3a3a', 4.4)}<circle cx="44" cy="45" r="1.6" fill="${LINE}"/><circle cx="56" cy="45" r="1.6" fill="${LINE}"/>
    <path d="M47.5 51 L52.5 51 L50 56 Z" fill="#f0a830" ${O} stroke-width="1.2"/>
    <path d="M44 95 L41 101 M44 95 L44 101 M44 95 L47 101 M56 95 L53 101 M56 95 L56 101 M56 95 L59 101" stroke="#f0a830" stroke-width="2.2" stroke-linecap="round"/>`),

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

  // ---- Chapter 3: the Great House ----
  // Dutchman jumbie: the ghost of an old planter, broad hat, long coat, a cane, and no feet.
  dutchy: svg(`
    <circle cx="50" cy="76" r="36" fill="#9af2c8" opacity=".08"/>
    ${limb('M80 76 L84 112', '#6a4a2a', 3)}
    <g ${O}><path d="M34 62 Q50 56 66 62 L70 108 Q63 100 57 110 Q51 100 45 110 Q39 100 30 108 Z" fill="#2e4a56"/>
      <circle cx="50" cy="45" r="12" fill="#b8d8c8"/>
      <path d="M39 35 L41 16 L59 16 L61 35 Z" fill="#1e2a30"/><ellipse cx="50" cy="35" rx="23" ry="5" fill="#1e2a30"/></g>
    <path d="M41 30 L59 30" stroke="#c8a040" stroke-width="3"/>
    <path d="M44 62 L50 74 L56 62 Z" fill="#e8e0d0" ${O}/>
    <g fill="#c8a040"><circle cx="50" cy="82" r="1.8"/><circle cx="50" cy="90" r="1.8"/></g>
    ${limb('M64 70 L80 76', '#2e4a56', 4.5)}<circle cx="80" cy="76" r="3" fill="#b8d8c8" ${O}/>
    ${limb('M36 70 L28 86', '#2e4a56', 4.5)}<circle cx="27" cy="88" r="3" fill="#b8d8c8" ${O}/>
    ${eyes(45, 46, 55, 46, '#9af2c8', 2.6)}
    <path d="M45 53 Q50 51 55 53" stroke="${LINE}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`),
  imp: svg(IMP + `
    ${limb('M74 22 L74 112', '#8a6a3a', 2.6)}${limb('M67 32 L67 23 M74 32 L74 18 M81 32 L81 23 M66 32 L82 32', '#c8c8d8', 2)}
    ${limb('M61 76 L74 70', '#d8343a', 4)}<circle cx="74" cy="70" r="3" fill="#d8343a" ${O}/>
    ${limb('M39 76 L30 86', '#d8343a', 4)}`),
  chainImp: svg(IMP + `
    ${limb('M0 64 Q16 76 33 79', '#a8a8c0', 3.5, '4 3')}
    ${limb('M39 76 L33 79', '#d8343a', 4)}<circle cx="33" cy="79" r="3" fill="#d8343a" ${O}/>
    ${limb('M61 76 L67 88', '#d8343a', 4)}`),
  // A graveyard duppy rising out of its grave, muddy and green-eyed.
  graveDuppy: svg(`
    <g ${O}><path d="M62 112 L62 56 Q62 42 77 42 Q92 42 92 56 L92 112 Z" fill="#5a5a74"/></g>
    <path d="M70 60 L84 60 M77 53 L77 74" stroke="#3a3a50" stroke-width="3.5" stroke-linecap="round"/>
    ${DUPPY.replaceAll('#e6f0ff', '#d4e2cc').replaceAll('#7a8ab8', '#5a7a5a').replaceAll('#bccbec', '#b0c4a6').replaceAll('#7ac8ff', '#bff27a')}
    <path d="M10 116 Q28 100 50 104 Q72 100 90 116 Z" fill="#4a3424" ${O}/>
    <g fill="#6a4a34"><circle cx="30" cy="110" r="2"/><circle cx="62" cy="107" r="1.6"/><circle cx="76" cy="112" r="1.8"/></g>`),
  // Ole Higue: Guyana's soucouyant, a blue ball of fire with an old woman's face and wild white hair.
  oleHigue: svg(`
    <circle cx="50" cy="62" r="42" fill="#3ac8ff" opacity=".2"/>
    <path d="M50 110 Q14 106 20 70 Q24 48 36 38 Q34 54 44 56 Q38 34 54 14 Q55 36 66 44 Q70 32 68 24 Q90 48 82 80 Q76 108 50 110 Z" fill="#2a8ae8" ${O}/>
    <path d="M50 102 Q30 98 32 78 Q34 66 42 60 Q44 70 50 70 Q50 58 60 50 Q72 68 68 84 Q64 100 50 102 Z" fill="#8ae8ff"/>
    <path d="M28 86 Q22 62 34 50 Q38 40 50 38 Q62 40 66 50 Q78 62 72 86 Q66 70 64 60 Q56 54 50 56 Q44 54 36 60 Q34 70 28 86 Z" fill="#f2f2f2" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M37 74 Q41 70 46 73 M54 73 Q59 70 63 74" stroke="${LINE}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${eyes(42, 79, 58, 79, '#ff4a6a', 3)}
    <path d="M47 82 L50 86 L53 82" stroke="${LINE}" stroke-width="1.6" fill="none"/>
    <path d="M42 90 Q50 96 58 90 L55.5 91 L53.5 95 L50 91.5 L46.5 95 L44.5 91 Z" fill="#fff6e0" stroke="${LINE}" stroke-width="1.3" stroke-linejoin="round"/>`),
  // The devil band's Dragon: green, gold spikes, jaws open toward you, a chain trailing back to its imps.
  dragon: svg(`
    ${limb('M36 78 Q62 106 100 100', '#a8a8c0', 3.5, '4 3')}
    ${limb('M72 88 Q92 92 94 74 Q96 62 86 60', '#2e8a4a', 6)}<path d="M84 55 L93 53 L89 64 Z" fill="#e8b030" ${O}/>
    ${limb('M42 96 L40 110 M66 96 L68 110', '#2e8a4a', 7)}
    <g fill="${LINE}"><path d="M34 109 L46 109 L44 114 L36 114 Z M62 109 L74 109 L72 114 L64 114 Z"/></g>
    <g ${O}><path d="M32 66 L38 56 L44 66 L50 56 L56 66 L62 56 L68 66 L74 58 L76 70 Z" fill="#e8b030"/>
      <ellipse cx="56" cy="82" rx="24" ry="17" fill="#3aa860"/>
      <path d="M42 72 Q32 50 20 46 L4 52 Q2 60 10 61 L6 66 Q8 72 16 70 L22 70 Q34 74 38 86 Z" fill="#3aa860"/>
      <path d="M21 47 L24 35 L30 49 Z" fill="#e8b030"/></g>
    <path d="M6 62.5 L19 61" stroke="#c8302a" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M9 60 L10 63 M13 59.6 L14 62.6" stroke="#fff6e0" stroke-width="1.5"/>
    <ellipse cx="58" cy="88" rx="14" ry="8" fill="#9ad07a"/>
    ${limb('M34 74 L40 80', '#a8a8c0', 4.5, '3 2')}
    <g fill="#c8c8d8" opacity=".6"><circle cx="2" cy="50" r="3"/><circle cx="6" cy="44" r="2"/></g>
    <circle class="glow" cx="18" cy="52" r="2.8" fill="#ffd84a"/>`),
  // The Bookman: devil mas, a huge horned mask, a long gown, the open Book and a quill.
  bookman: svg(`
    <circle cx="50" cy="62" r="44" fill="#ff4a3a" opacity=".1"/>
    <g ${O}><path d="M30 62 Q50 54 70 62 L80 113 L20 113 Z" fill="#5a1a2e"/></g>
    <path d="M23 108 L77 108" stroke="#e8b030" stroke-width="3"/><path d="M44 64 L41 106 M56 64 L59 106" stroke="#7a2a42" stroke-width="2"/>
    <g ${O}><path d="M32 22 L22 4 L41 16 Z M68 22 L78 4 L59 16 Z" fill="#f2e6c8"/>
      <path d="M30 24 Q50 12 70 24 L68 50 Q50 62 32 50 Z" fill="#c8302a"/></g>
    <path d="M36 30 Q42 26 46 31 M54 31 Q58 26 64 30" stroke="${LINE}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${eyes(41, 35, 59, 35, '#ffd84a', 3.4)}
    <path d="M47 38 L50 43 L53 38" stroke="${LINE}" stroke-width="1.8" fill="none"/>
    <path d="M38 46 Q50 54 62 46 L58.5 47.5 L56 51 L53 48.5 L50 52 L47 48.5 L44 51 L41.5 47.5 Z" fill="#fff6e0" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round"/>
    ${limb('M66 68 L78 76', '#5a1a2e', 5)}${limb('M79 75 L89 54', '#f2f2f2', 1.6)}<path d="M87 58 Q96 44 93 34 Q84 44 85 57 Z" fill="#f2f2f2" ${O}/>
    ${limb('M34 68 L26 80', '#5a1a2e', 5)}
    <g ${O}><path d="M12 76 L46 70 L48 96 L14 102 Z" fill="#f4ecd4"/></g>
    <path d="M30 73 L31 99" stroke="#8a7a5a" stroke-width="1.6"/>
    <path d="M17 82 L27 80.5 M17 87 L27 85.5 M17 92 L27 90.5 M34 79 L44 77.5 M34 84 L44 82.5 M34 89 L44 87.5" stroke="#8a7a5a" stroke-width="1.2"/>`),
  // The Dutchman: a grander ghost planter, with a ruff, a grey beard, his ledger and spilled gold.
  dutchman: svg(`
    <circle cx="50" cy="66" r="44" fill="#9af2c8" opacity=".1"/>
    <g fill="#e8c040" ${O}><ellipse cx="20" cy="112" rx="6" ry="2.5"/><ellipse cx="28" cy="109" rx="6" ry="2.5"/><ellipse cx="80" cy="112" rx="6" ry="2.5"/></g>
    <g ${O}><path d="M30 60 Q50 52 70 60 L76 112 L24 112 Z" fill="#3a2a4a"/></g>
    <path d="M50 62 L50 112" stroke="#e8c040" stroke-width="2.5"/>
    <g fill="#e8c040"><circle cx="45" cy="74" r="1.8"/><circle cx="45" cy="84" r="1.8"/><circle cx="45" cy="94" r="1.8"/></g>
    <g ${O}><circle cx="50" cy="40" r="13" fill="#bcd4c4"/>
      <ellipse cx="50" cy="57" rx="17" ry="5" fill="#f2eee4"/>
      <path d="M40 46 Q50 68 60 46 Q56 52 50 52 Q44 52 40 46 Z" fill="#9aa8a0"/>
      <path d="M38 30 L40 8 L60 8 L62 30 Z" fill="#1e1a28"/><ellipse cx="50" cy="30" rx="26" ry="6" fill="#1e1a28"/></g>
    <path d="M40 24 L60 24" stroke="#e8c040" stroke-width="3"/>
    ${limb('M68 64 L82 80', '#3a2a4a', 5)}
    <g ${O}><path d="M74 72 L94 68 L96 92 L76 96 Z" fill="#6a3a22"/></g>
    <path d="M78 77 L92 74 M78 82 L92 79 M78 87 L92 84" stroke="#e8c040" stroke-width="1.4"/>
    ${limb('M32 64 L20 84', '#3a2a4a', 5)}<circle cx="19" cy="86" r="3.5" fill="#bcd4c4" ${O}/>
    ${eyes(45, 40, 55, 40, '#9af2c8', 2.8)}`),
  // Folk tale pictures (night silhouettes).
  dameLorraine: svg(`
    <g fill="${INK}"><path d="M30 112 Q20 92 32 78 Q24 68 36 60 Q50 54 64 60 Q76 68 68 78 Q80 92 70 112 Z"/>
      <circle cx="50" cy="44" r="10"/><ellipse cx="50" cy="34" rx="24" ry="5"/><path d="M38 34 Q40 20 50 18 Q60 20 62 34 Z"/></g>
    <path d="M60 22 Q70 8 80 14" stroke="#ff7ac8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M70 72 L86 58 Q93 67 84 77 Z" fill="#ffd84a" opacity=".85"/>
    <g fill="#fff2c4"><circle cx="44" cy="58" r="1.5"/><circle cx="50" cy="59" r="1.5"/><circle cx="56" cy="58" r="1.5"/></g>
    ${eyes(46, 44, 54, 44, '#ff9ad0', 1.8)}`),
  pierrot: svg(`
    <g fill="${INK}"><path d="M34 112 L30 100 L36 96 L28 84 L36 80 L30 68 L40 62 Q50 56 60 62 L70 68 L64 80 L72 84 L64 96 L70 100 L66 112 Z"/>
      <circle cx="50" cy="46" r="10"/><path d="M40 40 L50 18 L60 40 Z"/></g>
    <g stroke-width="2.4" stroke-linecap="round"><path d="M36 86 L42 84" stroke="#ff4d6d"/><path d="M58 76 L64 78" stroke="#ffd23a"/>
      <path d="M44 100 L50 98" stroke="#38b6ff"/><path d="M56 94 L62 96" stroke="#2fc26b"/><path d="M40 70 L46 72" stroke="#38b6ff"/></g>
    <circle cx="50" cy="16" r="3" fill="#ffd23a"/>
    <path d="M70 70 L86 56 L90 62 L76 74 Z" fill="#fff2c4"/>
    ${eyes(46, 46, 54, 46, '#ffd84a', 1.8)}`),

  // ---- Chapter 4: the silk cotton tree ----
  // The Devil at the head of the band: red, long horns, a black cape, a pitchfork and a fireball in his hand.
  devil: svg(`
    <circle cx="50" cy="60" r="46" fill="#ff3a2a" opacity=".12"/>
    <g ${O}><path d="M26 52 Q50 42 74 52 L90 113 L10 113 Z" fill="#2a0a16"/></g>
    <path d="M30 60 L20 108 M70 60 L80 108" stroke="#5a1a2e" stroke-width="2"/>
    ${limb('M62 98 Q86 106 90 90 Q92 80 84 80', '#c8302a', 3)}<path d="M80 76 L90 76 L85 84 Z" fill="#c8302a" ${O}/>
    ${limb('M43 94 L41 110 M57 94 L59 110', '#c8302a', 6)}
    <g fill="${LINE}"><path d="M35 110 L46 110 L45 114 L36 114 Z M54 110 L65 110 L64 114 L55 114 Z"/></g>
    ${limb('M82 14 L82 112', '#4a3020', 2.6)}
    <path d="M74 22 L74 10 M82 20 L82 5 M90 22 L90 10 M74 22 Q82 27 90 22" stroke="${LINE}" stroke-width="4.6" fill="none" stroke-linecap="round"/>
    <path d="M74 22 L74 10 M82 20 L82 5 M90 22 L90 10 M74 22 Q82 27 90 22" stroke="#d8d8e0" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <g ${O}><path d="M35 56 Q50 50 65 56 L63 96 L37 96 Z" fill="#c8302a"/></g>
    <path d="M37 84 L63 84" stroke="#1c0a10" stroke-width="4"/><rect x="47" y="81.5" width="6" height="5" rx="1" fill="#e8b030" ${O}/>
    ${limb('M63 62 L80 70', '#c8302a', 5)}<circle cx="81" cy="70" r="3.4" fill="#c8302a" ${O}/>
    ${limb('M37 62 L24 74', '#c8302a', 5)}<circle cx="22" cy="75" r="3.4" fill="#c8302a" ${O}/>
    <circle class="glow" cx="18" cy="66" r="6" fill="#ff9a3a"/><circle cx="18" cy="67" r="3" fill="#ffe066"/>
    <g ${O}><path d="M41 28 Q28 18 31 2 Q38 16 47 24 Z M59 28 Q72 18 69 2 Q62 16 53 24 Z" fill="#f2e6c8"/>
      <path d="M37 30 Q50 20 63 30 L61 44 Q50 54 39 44 Z" fill="#c8302a"/></g>
    <path d="M41 33 L47 36 M59 33 L53 36" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>
    ${eyes(45, 38, 55, 38, '#ffd84a', 2.6)}
    <path d="M42 45 Q50 50 58 45" stroke="${LINE}" stroke-width="1.8" fill="#fff6e0"/>
    <path d="M46 49 L50 60 L54 49 Z" fill="${LINE}"/>`),
  // One of his roots: a knotted root of the silk cotton, rising out of the road with a grip like a hand.
  root: svg(`
    <path d="M18 113 Q34 104 42 112 M82 113 Q66 104 58 112" stroke="${LINE}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M18 113 Q34 104 42 112 M82 113 Q66 104 58 112" stroke="#6a4028" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <g ${O}><path d="M36 113 Q40 88 34 70 Q28 52 40 40 Q50 32 54 42 Q50 50 56 62 Q66 82 64 113 Z" fill="#6a4028"/></g>
    <path d="M44 104 Q48 86 42 70 M54 100 Q58 88 54 76" stroke="#4a2a18" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${limb('M40 42 Q30 34 30 24 M46 38 Q44 26 50 18 M52 42 Q62 34 66 26', '#6a4028', 3.4)}
    <ellipse cx="47" cy="78" rx="4" ry="5" fill="#3a2010"/>
    ${eyes(44, 58, 52, 58, '#ff6a3a', 2)}`),
  // The Phantome: so tall you never see his head. Just his legs across the road, his coat tails, and the moon.
  phantome: svg(`
    <circle cx="20" cy="16" r="11" fill="#f2f0d8" opacity=".85"/>
    <g ${O}><path d="M28 -2 L42 -2 L40 104 L28 104 Z M58 -2 L72 -2 L72 104 L60 104 Z" fill="#3a4a6a"/>
      <path d="M22 -2 L78 -2 L76 30 Q64 22 50 30 Q36 22 24 30 Z" fill="#202838"/>
      <path d="M22 104 L42 104 Q44 112 40 114 L18 114 Q16 108 22 104 Z M58 104 L78 104 Q84 108 82 114 L60 114 Q56 112 58 104 Z" fill="#2a1a10"/></g>
    <path d="M34 40 L34 96 M66 40 L66 96" stroke="#2a3650" stroke-width="2"/>
    <path d="M28 60 L40 58 M60 58 L72 60" stroke="#2a3650" stroke-width="2" opacity=".7"/>
    ${eyes(46, 6, 54, 6, '#bff27a', 1.4)}`),
  // Gang Gang Sara flying home east at sunrise, arms spread, white dress and headwrap (for her Folklore page).
  sara: svg(`
    <circle cx="50" cy="112" r="34" fill="#ffb040" opacity=".55"/><circle cx="50" cy="112" r="22" fill="#ffd060"/>
    <path d="M50 52 Q30 48 8 34 Q24 52 40 60 Z M50 52 Q70 48 92 34 Q76 52 60 60 Z" fill="#f2f0e8" stroke="#a89a80" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16 40 L30 50 M84 40 L70 50 M24 46 L36 54 M76 46 L64 54" stroke="#c8bca0" stroke-width="1.2"/>
    <g ${O}><path d="M40 52 Q50 48 60 52 L66 92 Q58 88 50 94 Q42 88 34 92 Z" fill="#f2f0e8"/>
      <circle cx="50" cy="40" r="9" fill="${SKIN}"/>
      <path d="M40 38 Q40 24 52 24 Q62 26 60 38 Q56 32 50 32 Q44 32 40 38 Z" fill="#2a6ab0"/></g>
    <path d="M42 30 Q50 27 58 30" stroke="#e8b030" stroke-width="2"/>
    <path d="M46 42 Q50 45 54 42" stroke="${LINE}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <circle cx="46" cy="39" r="1.2" fill="${LINE}"/><circle cx="54" cy="39" r="1.2" fill="${LINE}"/>
    <g fill="#ffffff" opacity=".8"><circle cx="30" cy="72" r="1.2"/><circle cx="70" cy="78" r="1"/><circle cx="24" cy="84" r=".9"/><circle cx="76" cy="66" r="1.1"/></g>`),
};

// Small glyphs for cards, charms, map rooms and intents (24×24, drawn in currentColor).
ART.douen2 = ART.douen.replaceAll('#7aa070', '#8a6ac0').replaceAll('#55784c', '#5a3a90'); // Chapter 2's calling douens, in purple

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
  tar: g('<path d="M12 3 Q18 11 18 15 A6 6 0 0 1 6 15 Q6 11 12 3 Z"/>'),
  spirit: g('<path d="M12 3 L14 9 L20 9 L15 13 L17 20 L12 16 L7 20 L9 13 L4 9 L10 9 Z"/>'),
  note: g('<path d="M9 18 L9 5 L19 3 L19 16"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>'),
  heart: g('<path d="M12 20 Q3 13 4 8 Q6 3 12 7 Q18 3 20 8 Q21 13 12 20 Z"/>'),
  lantern: g('<path d="M9 5 L15 5 L17 9 L17 17 L7 17 L7 9 Z M10 3 L14 3 M9 20 L15 20"/><path d="M12 11 L12 14"/>'),
  beats: g('<path d="M3 12 L7 12 L9 6 L13 18 L15 12 L21 12"/>'),
  tale: g('<path d="M4 5 L20 5 L20 15 L12 15 L7 19 L7 15 L4 15 Z"/>'),
  shout: g('<path d="M3 10 L7 10 L13 5 L13 19 L7 14 L3 14 Z M16 9 Q18.5 12 16 15 M18.5 6 Q23 12 18.5 18"/>'),
  sun: g('<circle cx="12" cy="14" r="4"/><path d="M12 4 L12 7 M4 14 L7 14 M17 14 L20 14 M6 8 L8 10 M18 8 L16 10 M3 20 L21 20"/>'),
  eye: g('<path d="M2 12 Q12 4 22 12 Q12 20 2 12 Z"/><circle cx="12" cy="12" r="3"/>'),
  ready: g('<path d="M4 20 L20 4 M4 4 L20 20 M3 17 L7 21 M17 21 L21 17"/>'), // crossed sticks
  chant: g('<path d="M4 9 L8 9 L13 5 L13 19 L8 15 L4 15 Z M16 9 Q18 12 16 15 M19 6 Q23 12 19 18"/>'),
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
  info: g('<circle cx="12" cy="12" r="9"/><path d="M12 11 L12 16.5 M12 7.6 L12 7.8"/>'),
  gear: g('<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.5"/><path stroke-width="3.4" d="M12 2.6v2M12 19.4v2M2.6 12h2M19.4 12h2M5.4 5.4l1.4 1.4M17.2 17.2l1.4 1.4M5.4 18.6l1.4-1.4M17.2 6.8l1.4-1.4"/>'),
};
