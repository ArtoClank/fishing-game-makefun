// The lake itself: sky and water that change from dawn to dusk, three
// fishing spots with their own scenery, and the angler with a bending rod.

export const VIEW = { w: 1280, h: 720, sceneW: 952, horizon: 318 };
export const SPOTS = [
  { name: 'Willow Dock', hint: 'Sunperch under the boards, koi at dawn' },
  { name: 'Reed Beds', hint: 'Pike ambush the shallows; minnows everywhere' },
  { name: 'Deep Channel', hint: 'Catfish and moon eels after the light goes' },
];

// Palette stops across the day: [minute, skyTop, skyLow, waterTop, waterDeep, sun]
const PALETTE = [
  [360, '#7d9fc4', '#f6c98f', '#7fa8b8', '#33586b', '#ffd9a0'],
  [540, '#6fb3e0', '#cfe9f2', '#5f9db8', '#27566e', '#fff3c4'],
  [780, '#5aa7dd', '#d8f0f4', '#4f97b5', '#21506a', '#fff8d8'],
  [990, '#7d9cc4', '#f2cf9e', '#6d9db0', '#2c5568', '#ffdf9e'],
  [1140, '#4a5d8f', '#f0915e', '#546f8a', '#223c52', '#ffb066'],
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function paletteAt(minutes) {
  let i = 0;
  while (i < PALETTE.length - 2 && minutes > PALETTE[i + 1][0]) i++;
  const a = PALETTE[i], b = PALETTE[i + 1];
  const t = Math.min(1, Math.max(0, (minutes - a[0]) / (b[0] - a[0])));
  return {
    skyTop: mixHex(a[1], b[1], t), skyLow: mixHex(a[2], b[2], t),
    waterTop: mixHex(a[3], b[3], t), waterDeep: mixHex(a[4], b[4], t),
    sun: mixHex(a[5], b[5], t),
  };
}

const CLOUDS = [
  { x: 120, y: 74, s: 1.1, v: 2.2 }, { x: 430, y: 48, s: 0.8, v: 3.1 },
  { x: 700, y: 96, s: 1.3, v: 1.7 }, { x: 880, y: 58, s: 0.7, v: 2.6 },
];
const REEDS = Array.from({ length: 46 }, (_, i) => ({
  x: 300 + ((i * 173) % 640), h: 60 + ((i * 41) % 70), sway: (i * 29) % 10,
}));

export function drawSkyAndWater(ctx, g, time) {
  const pal = paletteAt(g.minutes);
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.horizon);

  // sun travels the arc; low and warm at both ends of the day
  const dayT = (g.minutes - 360) / 780;
  const sunX = 90 + dayT * (VIEW.sceneW - 180);
  const sunY = VIEW.horizon - 36 - Math.sin(dayT * Math.PI) * 205;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,220,160,0.55)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();

  // clouds drift
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  for (const c of CLOUDS) {
    const x = ((c.x + time * c.v) % (VIEW.sceneW + 240)) - 120;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * c.s, c.y + dy * c.s, r * c.s * 1.5, r * c.s * 0.55, 0, 0, 7);
      ctx.fill();
    }
  }

  // distant birds crossing the morning sky
  ctx.strokeStyle = 'rgba(40,60,74,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + time * 14) % (VIEW.sceneW + 160)) - 80;
    const by = 92 + i * 23 + Math.sin(time * 1.3 + i * 2) * 6;
    const flap = Math.sin(time * 7 + i * 1.7) * 4.5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap);
    ctx.quadraticCurveTo(bx - 3, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }

  // far hills and treeline
  ctx.fillStyle = 'rgba(74,105,96,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.horizon);
  ctx.quadraticCurveTo(180, VIEW.horizon - 92, 390, VIEW.horizon - 34);
  ctx.quadraticCurveTo(610, VIEW.horizon - 108, 800, VIEW.horizon - 40);
  ctx.quadraticCurveTo(900, VIEW.horizon - 66, VIEW.sceneW, VIEW.horizon - 26);
  ctx.lineTo(VIEW.sceneW, VIEW.horizon);
  ctx.fill();
  ctx.fillStyle = 'rgba(46,79,66,0.85)';
  for (let x = 6; x < VIEW.sceneW; x += 17) {
    const hgt = 26 + ((x * 37) % 30);
    ctx.beginPath();
    ctx.moveTo(x, VIEW.horizon + 2);
    ctx.lineTo(x + 8, VIEW.horizon - hgt);
    ctx.lineTo(x + 16, VIEW.horizon + 2);
    ctx.fill();
  }

  // water
  const water = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, VIEW.horizon, VIEW.sceneW, VIEW.h - VIEW.horizon);

  // sun glitter path on the water
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 42; i++) {
    const y = VIEW.horizon + 8 + i * 9.4;
    const spread = 14 + i * 2.6;
    const x = sunX + Math.sin(time * 1.7 + i * 2.3) * spread * 0.55;
    const w = 12 + ((i * 29) % 26) + i * 0.5;
    ctx.globalAlpha = 0.34 - i * 0.006;
    ctx.beginPath(); ctx.ellipse(x, y, w, 2.1, 0, 0, 7); ctx.fill();
  }
  ctx.restore();

  // moving wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 30; i++) {
    const y = VIEW.horizon + 16 + i * 13.5;
    const x = ((i * 211 + time * (9 + i % 5)) % (VIEW.sceneW + 90)) - 45;
    const w = 26 + ((i * 47) % 44);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3.2, x + w, y);
    ctx.stroke();
  }
}

// Spot scenery in front of the water: dock boards, reed wall, or channel buoys.
export function drawSpotScenery(ctx, g, time) {
  if (g.spot === 0) {
    // willow tree leaning over the dock
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(52, 470); ctx.quadraticCurveTo(66, 330, 128, 238); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(112, 262); ctx.quadraticCurveTo(190, 208, 262, 222); ctx.stroke();
    ctx.strokeStyle = 'rgba(96,138,84,0.85)'; ctx.lineWidth = 3;
    for (let i = 0; i < 34; i++) {
      const x = 84 + ((i * 53) % 230);
      const sway = Math.sin(time * 0.9 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x, 196 + ((i * 31) % 46));
      ctx.quadraticCurveTo(x + sway, 300, x + sway * 1.6, 372 + ((i * 17) % 60));
      ctx.stroke();
    }
    // dock planks and posts
    ctx.fillStyle = '#8a6a48';
    ctx.fillRect(0, 478, 252, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 22; x < 252; x += 34) ctx.fillRect(x, 478, 3, 16);
    ctx.fillStyle = '#6d5439';
    for (const x of [26, 118, 222]) ctx.fillRect(x, 492, 13, 96);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const x of [26, 118, 222]) ctx.fillRect(x - 5, 584, 24, 3);
  } else if (g.spot === 1) {
    // grassy bank and a wall of reeds with cattails
    ctx.fillStyle = '#5e7f4c';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.h); ctx.lineTo(0, 520);
    ctx.quadraticCurveTo(150, 492, 258, 540);
    ctx.quadraticCurveTo(210, 640, 236, VIEW.h);
    ctx.fill();
    for (const r of REEDS) {
      const sway = Math.sin(time * 1.1 + r.sway) * 5;
      ctx.strokeStyle = 'rgba(74,116,66,0.9)'; ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(r.x, VIEW.horizon + 118);
      ctx.quadraticCurveTo(r.x + sway, VIEW.horizon + 118 - r.h * 0.6, r.x + sway * 1.7, VIEW.horizon + 118 - r.h);
      ctx.stroke();
      if (r.h > 104) {
        ctx.fillStyle = '#7a5636';
        ctx.beginPath();
        ctx.ellipse(r.x + sway * 1.7, VIEW.horizon + 112 - r.h, 4.5, 13, sway * 0.02, 0, 7);
        ctx.fill();
      }
    }
    drawLilyPads(ctx, time);
  } else {
    // rocky point, channel buoys marking the deep water
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.h); ctx.lineTo(0, 548);
    ctx.lineTo(96, 512); ctx.lineTo(178, 536); ctx.lineTo(232, 592); ctx.lineTo(214, VIEW.h);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.moveTo(30, 560); ctx.lineTo(96, 522); ctx.lineTo(150, 540); ctx.lineTo(90, 566); ctx.fill();
    for (const [x, y] of [[560, 420], [760, 386]]) {
      const bob = Math.sin(time * 1.4 + x) * 3;
      ctx.fillStyle = '#c94f38';
      ctx.beginPath(); ctx.moveTo(x - 13, y + bob); ctx.lineTo(x + 13, y + bob); ctx.lineTo(x, y - 26 + bob); ctx.fill();
      ctx.fillStyle = '#f3ede0'; ctx.fillRect(x - 8, y - 9 + bob, 16, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x, y + 6 + bob, 24, 4.5, 0, 0, 7); ctx.stroke();
    }
  }
}

function drawLilyPads(ctx, time) {
  ctx.fillStyle = 'rgba(70,122,72,0.9)';
  for (const [x, y, r] of [[430, 560, 30], [520, 610, 38], [660, 545, 26], [790, 625, 42], [360, 640, 34]]) {
    const bob = Math.sin(time + x) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.arc(x, y + bob, r, 0.5, 5.9);
    ctx.fill();
  }
  ctx.fillStyle = '#f2b8c6';
  ctx.beginPath(); ctx.arc(524, 600, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7d774';
  ctx.beginPath(); ctx.arc(524, 600, 3.4, 0, 7); ctx.fill();
}

// The angler stands at a fixed perch per spot; the rod bends with tension.
// Returns the rod tip position so the line can be drawn from it.
export function anglerPerch(spot) {
  return spot === 0 ? { x: 196, y: 478 } : spot === 1 ? { x: 196, y: 528 } : { x: 186, y: 538 };
}

export function drawAngler(ctx, g, time) {
  const perch = anglerPerch(g.spot);
  const { x, y } = perch;
  const lean = g.phase === 'reeling' ? Math.min(0.16, g.tension / 620) : 0.03;
  ctx.save();
  ctx.translate(x, y);
  // legs, boots
  ctx.strokeStyle = '#3c4a56'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(15, -4); ctx.stroke();
  ctx.fillStyle = '#2c343c';
  ctx.fillRect(-18, -7, 17, 7); ctx.fillRect(8, -7, 17, 7);
  // coat body, leaning into the fight
  ctx.rotate(lean);
  ctx.fillStyle = '#b3543e';
  ctx.beginPath();
  ctx.moveTo(-15, -54); ctx.quadraticCurveTo(-19, -104, -6, -118);
  ctx.lineTo(14, -118); ctx.quadraticCurveTo(22, -88, 16, -54);
  ctx.fill();
  ctx.fillStyle = '#96452f'; ctx.fillRect(-15, -66, 32, 7);
  // head and hat
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(5, -132, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#d9a84e';
  ctx.beginPath(); ctx.ellipse(5, -142, 23, 6, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -143, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(-8, -146, 26, 5);
  // arms to the rod grip
  const grip = { x: 34, y: -96 };
  ctx.strokeStyle = '#b3543e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(8, -108); ctx.quadraticCurveTo(26, -104, grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -100); ctx.quadraticCurveTo(20, -88, grip.x - 8, grip.y + 8); ctx.stroke();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 5.5, 0, 7); ctx.fill();
  ctx.restore();

  // rod: a curve whose bend follows cast charge or line tension
  const bendAmt = g.phase === 'charging' ? g.power * 0.5
    : g.phase === 'reeling' ? Math.min(1, g.tension / 95)
    : g.phase === 'bite' ? 0.35 : 0.08;
  const gx = x + 34, gy = y - 96;
  const tipX = gx + 168 - bendAmt * 46;
  const tipY = gy - 118 + bendAmt * 74;
  ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx - 16, gy + 12);
  ctx.quadraticCurveTo(gx + 96, gy - 96 + bendAmt * 30, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(74,56,38,0.75)'; ctx.lineWidth = 2.2;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const px = (1 - t) * (1 - t) * (gx - 16) + 2 * (1 - t) * t * (gx + 96) + t * t * tipX;
    const py = (1 - t) * (1 - t) * (gy + 12) + 2 * (1 - t) * t * (gy - 96 + bendAmt * 30) + t * t * tipY;
    ctx.beginPath(); ctx.arc(px, py + 4, 3.4, 0, 7); ctx.stroke();
  }
  // reel spool
  ctx.fillStyle = '#8b98a4';
  ctx.beginPath(); ctx.arc(gx + 2, gy + 13, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d6a74';
  ctx.beginPath(); ctx.arc(gx + 2, gy + 13, 3.6, 0, 7); ctx.fill();
  return { x: tipX, y: tipY };
}
