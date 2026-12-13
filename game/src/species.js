// The fish of Dawnwater Lake: eight original species, where and when they
// feed, how hard they fight, and how each one is drawn so it reads as itself.

// spots: 0 Willow Dock, 1 Reed Beds, 2 Deep Channel.
// feed: [dawn, morning, afternoon, dusk] appetite multipliers.
export const SPECIES = [
  { id: 'minnow', name: 'Reed Minnow', kg: [0.05, 0.3], coinsPerKg: 14, fight: 0.25,
    spots: [1.2, 2.2, 0.3], feed: [1.2, 1.0, 0.9, 1.1],
    body: '#b9c9a8', back: '#7d9b6a', belly: '#eef3df', fin: '#93b47e',
    depth: 0.30, pattern: 'stripe', note: 'Small, quick, everywhere the reeds are.' },
  { id: 'sunperch', name: 'Sunperch', kg: [0.2, 0.9], coinsPerKg: 22, fight: 0.45,
    spots: [2.0, 1.4, 0.5], feed: [1.3, 1.1, 0.8, 1.2],
    body: '#e8a33d', back: '#b96f22', belly: '#f7ddae', fin: '#d98a2b',
    depth: 0.46, pattern: 'bars', note: 'Wears the sunrise on its flanks.' },
  { id: 'trout', name: 'Amber Trout', kg: [0.4, 1.8], coinsPerKg: 38, fight: 0.8,
    spots: [1.0, 0.7, 1.5], feed: [1.6, 1.0, 0.6, 1.4],
    body: '#c98d5a', back: '#7c5636', belly: '#f2e2c8', fin: '#a06a3e',
    depth: 0.34, pattern: 'speckle', note: 'Leaps twice before it tires. Usually.' },
  { id: 'carp', name: 'Mirror Carp', kg: [0.8, 4.2], coinsPerKg: 26, fight: 0.9,
    spots: [1.3, 1.6, 0.8], feed: [0.9, 1.1, 1.2, 1.0],
    body: '#cbb26a', back: '#8f7a3e', belly: '#f0e3ba', fin: '#b0944e',
    depth: 0.48, pattern: 'scales', note: 'Slow, heavy, and worth the patience.' },
  { id: 'pike', name: 'Silver Pike', kg: [0.7, 3.4], coinsPerKg: 44, fight: 1.15,
    spots: [0.5, 1.5, 1.2], feed: [1.4, 0.9, 0.7, 1.3],
    body: '#aebfc4', back: '#5d7a80', belly: '#e8f0f0', fin: '#7d9aa0',
    depth: 0.26, pattern: 'spots', note: 'All teeth and bad temper at the reeds.' },
  { id: 'catfish', name: 'Dusky Catfish', kg: [1.2, 6.5], coinsPerKg: 34, fight: 1.3,
    spots: [0.7, 0.6, 1.8], feed: [1.1, 0.6, 0.6, 1.7],
    body: '#6d7d8c', back: '#41505e', belly: '#c3ced4', fin: '#556776',
    depth: 0.38, pattern: 'plain', whiskers: true,
    note: 'Comes up from the deep channel at last light.' },
  { id: 'koi', name: 'Golden Koi', kg: [0.6, 2.4], coinsPerKg: 120, fight: 0.95,
    spots: [0.8, 0.9, 0.5], feed: [2.2, 0.5, 0.3, 0.9],
    body: '#f2b13c', back: '#d98a1e', belly: '#fbe8bc', fin: '#eda93a',
    depth: 0.40, pattern: 'patch', note: 'A rumour with fins. Dawn only, mostly.' },
  { id: 'eel', name: 'Moon Eel', kg: [0.5, 2.8], coinsPerKg: 66, fight: 1.45,
    spots: [0.3, 0.8, 1.6], feed: [0.8, 0.4, 0.4, 2.0],
    body: '#7e93b8', back: '#44597e', belly: '#d5deee', fin: '#5d76a0',
    depth: 0.20, pattern: 'stripe', note: 'Fights like a rope that hates you.' },
];

// How the log talks about a species: value per kilo is the rarity signal.
export function rarityOf(species) {
  if (species.coinsPerKg >= 100) return 'Legendary';
  if (species.coinsPerKg >= 60) return 'Rare';
  if (species.coinsPerKg >= 32) return 'Uncommon';
  return 'Common';
}

export function timeBand(minutes) {
  if (minutes < 8 * 60) return 0;        // dawn
  if (minutes < 12 * 60) return 1;       // morning
  if (minutes < 16.5 * 60) return 2;     // afternoon
  return 3;                              // dusk
}

export const BAND_NAMES = ['Dawn bite', 'Morning', 'Slow afternoon', 'Dusk bite'];

// Weighted pick: spot and time of day genuinely change what is down there.
export function pickSpecies(spot, minutes, rng) {
  const band = timeBand(minutes);
  let total = 0;
  const weights = SPECIES.map((s) => {
    const w = s.spots[spot] * s.feed[band];
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// A caught fish: size rolls toward the small end, trophies are rare.
export function rollCatch(species, rng) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const cm = Math.round(14 + Math.cbrt(kg) * 34 + rng() * 3);
  const coins = Math.max(1, Math.round(kg * species.coinsPerKg));
  return { species, kg, cm, coins, trophy: t > 0.86 };
}

// Draw one fish centred on (0,0), facing +x, `len` pixels nose to tail.
// `wiggle` bends the tail; used for the fight, the card and the log icons.
export function drawFish(ctx, species, len, wiggle = 0) {
  const h = len * species.depth;
  const bend = Math.sin(wiggle) * len * 0.06;
  ctx.save();
  // tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, bend * 0.4);
  ctx.quadraticCurveTo(-len * 0.52, -h * 0.75 + bend, -len * 0.56, -h * 0.62 + bend);
  ctx.quadraticCurveTo(-len * 0.47, bend, -len * 0.56, h * 0.62 + bend);
  ctx.quadraticCurveTo(-len * 0.52, h * 0.75 + bend, -len * 0.34, bend * 0.4);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.back);
  grad.addColorStop(0.45, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.18, -h * 0.55, -len * 0.38, bend * 0.4);
  ctx.bezierCurveTo(-len * 0.18, h * 0.55, len * 0.28, h * 0.62, len * 0.5, 0);
  ctx.fill();
  // patterns, clipped to the body
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  if (species.pattern === 'bars') {
    ctx.fillStyle = species.back;
    for (let i = 0; i < 5; i++) ctx.fillRect(len * (0.22 - i * 0.13), -h / 2, len * 0.055, h);
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = species.back;
    ctx.fillRect(-len * 0.4, -h * 0.09, len * 0.9, h * 0.18);
  } else if (species.pattern === 'speckle' || species.pattern === 'spots') {
    ctx.fillStyle = species.pattern === 'speckle' ? '#5e3d22' : '#e9f2f2';
    for (let i = 0; i < 26; i++) {
      const px = len * (0.38 - ((i * 37) % 70) / 100);
      const py = ((i * 53) % 60 - 30) / 100 * h;
      ctx.beginPath(); ctx.arc(px, py, len * 0.016, 0, 7); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.back; ctx.lineWidth = Math.max(1, len * 0.008);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      ctx.beginPath();
      ctx.arc(len * (0.3 - c * 0.1), -h * 0.3 + r * h * 0.2, len * 0.05, 0.2, 2.9);
      ctx.stroke();
    }
  } else if (species.pattern === 'patch') {
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.ellipse(len * 0.12, -h * 0.1, len * 0.16, h * 0.3, 0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-len * 0.2, h * 0.12, len * 0.12, h * 0.24, -0.3, 0, 7); ctx.fill();
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.7, -len * 0.24, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.04, -h * 0.34, len * 0.14, -h * 0.44);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.24, len * 0.11, h * 0.16, 0.7, 0, 7);
  ctx.fill();
  // gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(30,40,40,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.01);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#17242c';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(1.6, len * 0.028), 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(len * 0.37, -h * 0.17, Math.max(0.7, len * 0.011), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,40,0.5)';
  ctx.beginPath(); ctx.arc(len * 0.47, h * 0.05, len * 0.035, 2.6, 4.2); ctx.stroke();
  if (species.whiskers) {
    ctx.strokeStyle = species.back; ctx.lineWidth = Math.max(1, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.58, h * 0.52 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}
