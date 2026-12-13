// Everything that is not water: the top bar with the day clock, the side
// panel with the catch log and creel, tension and cast meters, the catch
// card, the tackle shop and the day's summary. UI stays out of the lake.

import { drawFish, BAND_NAMES, timeBand, rarityOf } from './species.js';
import { GEAR, creelValue } from './shop.js';
import { SPOTS, VIEW } from './world.js';

const PANEL_X = VIEW.sceneW;
const INK = '#20313c';
const PAPER = '#f6efdd';
const PAPER_DIM = '#e9dec6';
const ACCENT = '#b3543e';
const GOLD = '#c98f2d';

export function clockText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PAPER) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,25,35,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(90,70,40,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(24,40,52,0.88)';
  ctx.fillRect(0, 0, VIEW.w, 54);
  text(ctx, 'DAWNWATER ANGLER', 18, 36, 21, '#f2e3bc', 'left', 'bold');
  text(ctx, `Day ${g.day}`, 262, 36, 17, '#cfe0ea');
  // day clock with a sun travelling its track
  const tx = 348, tw = 300;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(tx, 30); ctx.lineTo(tx + tw, 30); ctx.stroke();
  const t = Math.min(1, (g.minutes - 360) / 780);
  ctx.strokeStyle = '#f2b13c';
  ctx.beginPath(); ctx.moveTo(tx, 30); ctx.lineTo(tx + tw * t, 30); ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(tx + tw * t, 30, 8, 0, 7); ctx.fill();
  text(ctx, clockText(g.minutes), tx + tw + 16, 37, 19, '#ffffff', 'left', 'bold');
  text(ctx, BAND_NAMES[timeBand(g.minutes)], tx + tw + 86, 36, 15, '#ffd97a');
  // coins and catch count
  ctx.fillStyle = '#f2b13c';
  ctx.beginPath(); ctx.arc(872, 27, 11, 0, 7); ctx.fill();
  text(ctx, 'c', 872, 32, 13, '#7a5510', 'center', 'bold');
  text(ctx, `${g.coins}`, 890, 36, 19, '#ffffff', 'left', 'bold');
  text(ctx, `Caught today: ${g.caughtToday}`, 952, 36, 16, '#cfe0ea');
  button(ctx, buttons, 'shop', 1112, 10, 74, 34, 'Shop [B]', g.phase === 'shop');
  button(ctx, buttons, 'mute', 1196, 10, 66, 34, g.muted ? 'Muted' : 'Sound', g.muted);
}

function button(ctx, buttons, id, x, y, w, h, label, active = false) {
  roundRect(ctx, x, y, w, h, 9);
  ctx.fillStyle = active ? ACCENT : 'rgba(246,239,221,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 5.5, 15, active ? '#ffffff' : INK, 'center', 'bold');
  buttons.push({ id, x, y, w, h });
}

export function drawSpotTabs(ctx, g, buttons) {
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 178, y = 64;
    const active = g.spot === i;
    roundRect(ctx, x, y, 168, 40, 10);
    ctx.fillStyle = active ? 'rgba(179,84,62,0.95)' : 'rgba(24,40,52,0.72)';
    ctx.fill();
    text(ctx, `${i + 1}  ${spot.name}`, x + 84, y + 26, 16.5, '#ffffff', 'center', 'bold');
    buttons.push({ id: `spot${i}`, x, y, w: 168, h: 40 });
  });
  text(ctx, SPOTS[g.spot].hint, 18, 128, 15, 'rgba(255,255,255,0.92)');
}

// Right-hand panel: gear summary, creel value, and the catch log.
export function drawSidePanel(ctx, g) {
  ctx.fillStyle = '#22384a';
  ctx.fillRect(PANEL_X, 54, VIEW.w - PANEL_X, VIEW.h - 54);
  const x = PANEL_X + 18;
  text(ctx, 'TACKLE', x, 92, 14, '#9fb8c8', 'left', 'bold');
  const gearLine = (kind, y) => {
    text(ctx, GEAR[kind].label, x, y, 15, '#cfe0ea');
    text(ctx, GEAR[kind].tiers[g.gear[kind]].name, PANEL_X + 310, y, 15, '#ffffff', 'right', 'bold');
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i <= g.gear[kind] ? '#f2b13c' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 8 + i * 17, y + 13, 4.6, 0, 7); ctx.fill();
    }
  };
  gearLine('rod', 118);
  gearLine('line', 158);
  gearLine('bait', 198);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.moveTo(x, 228); ctx.lineTo(PANEL_X + 310, 228); ctx.stroke();
  text(ctx, `CREEL — ${g.creel.length} fish`, x, 254, 14, '#9fb8c8', 'left', 'bold');
  text(ctx, `worth ${creelValue(g)} coins`, PANEL_X + 310, 254, 15, '#ffd97a', 'right', 'bold');
  text(ctx, `Earned today: ${g.earnedToday} coins`, x, 278, 14.5, '#cfe0ea');

  text(ctx, 'CATCH LOG', x, 316, 14, '#9fb8c8', 'left', 'bold');
  if (g.log.length === 0) {
    text(ctx, 'Nothing yet. The lake is', x, 346, 15, '#8fa9ba');
    text(ctx, 'keeping its secrets…', x, 368, 15, '#8fa9ba');
  }
  g.log.slice(0, 7).forEach((entry, i) => {
    const y = 330 + i * 52;
    roundRect(ctx, x, y, 292, 44, 9);
    ctx.fillStyle = i === 0 ? 'rgba(242,177,60,0.20)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.save();
    ctx.translate(x + 42, y + 23);
    drawFish(ctx, entry.species, 62, i * 1.7);
    ctx.restore();
    text(ctx, entry.species.name, x + 86, y + 20, 15.5, '#ffffff', 'left', 'bold');
    text(ctx, `${entry.kg.toFixed(2)} kg · ${entry.cm} cm · ${clockText(entry.when)}`, x + 86, y + 38, 13.5, '#b9cfdd');
    text(ctx, `${entry.coins}c`, x + 282, y + 28, 15, '#ffd97a', 'right', 'bold');
  });
}

export function drawCastPower(ctx, g) {
  if (g.phase !== 'charging') return;
  const x = 330, y = 664, w = 420;
  panel(ctx, x - 14, y - 34, w + 28, 62, 'rgba(246,239,221,0.95)');
  text(ctx, 'CAST POWER', x, y - 12, 13, INK, 'left', 'bold');
  roundRect(ctx, x, y, w, 16, 8);
  ctx.fillStyle = '#d8cdb2'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fae6a'); grad.addColorStop(0.7, '#f2b13c'); grad.addColorStop(1, '#c94f38');
  roundRect(ctx, x, y, w * g.power, 16, 8);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, 'release to cast', x + w, y - 12, 13, '#6b5a3e', 'right');
}

// The fight meter: keep tension in the green, red means the line is going.
export function drawTensionMeter(ctx, g) {
  if (g.phase !== 'reeling' || !g.fight) return;
  const cap = [100, 122, 148, 178][g.gear.line];
  const x = 286, y = 640, w = 520;
  panel(ctx, x - 16, y - 40, w + 32, 86, 'rgba(246,239,221,0.96)');
  const running = g.now < g.fight.runUntil;
  text(ctx, running ? 'IT RUNS — EASE OFF!' : 'LINE TENSION — hold to reel',
    x, y - 16, 15, running ? ACCENT : INK, 'left', 'bold');
  text(ctx, `${Math.max(0, Math.round(g.fight.dist))} m out`, x + w, y - 16, 15, '#6b5a3e', 'right', 'bold');
  roundRect(ctx, x, y, w, 20, 10);
  ctx.fillStyle = '#d8cdb2'; ctx.fill();
  const zone = (from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * from / cap, y, w * (to - from) / cap, 20);
  };
  zone(0, 12, '#b9c9d4');            // slack: it can shake free
  zone(12, cap * 0.72, '#8fbf74');   // the green
  zone(cap * 0.72, cap * 0.9, '#f2b13c');
  zone(cap * 0.9, cap, '#c94f38');
  const nx = x + w * Math.min(1, g.tension / cap);
  ctx.fillStyle = '#20313c';
  ctx.beginPath();
  ctx.moveTo(nx, y - 5); ctx.lineTo(nx - 7, y - 15); ctx.lineTo(nx + 7, y - 15);
  ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, 28);
  text(ctx, 'slack', x + 4, y + 36, 12, '#6b7d8a');
  text(ctx, 'snap!', x + w - 4, y + 36, 12, ACCENT, 'right', 'bold');
}

export function drawBannerAndHint(ctx, g) {
  if (g.banner && g.now < g.bannerUntil) {
    ctx.font = 'bold 20px Georgia, serif';
    const w = ctx.measureText(g.banner).width + 44;
    panel(ctx, (VIEW.sceneW - w) / 2, 140, w, 46, 'rgba(32,49,60,0.92)');
    text(ctx, g.banner, VIEW.sceneW / 2, 170, 20, '#ffe9b8', 'center', 'bold');
  }
  if (g.phase === 'idle' || g.phase === 'waiting' || g.phase === 'bite') {
    const label = g.phase === 'bite' ? 'STRIKE! SPACE / CLICK NOW!' : g.message;
    ctx.font = '16px Georgia, serif';
    const w = ctx.measureText(label).width + 36;
    panel(ctx, (VIEW.sceneW - w) / 2, 676, w, 36,
      g.phase === 'bite' ? 'rgba(201,79,56,0.96)' : 'rgba(24,40,52,0.78)');
    text(ctx, label, VIEW.sceneW / 2, 699, 16, '#ffffff', 'center',
      g.phase === 'bite' ? 'bold' : '');
  }
}

export function drawCatchCard(ctx, g, buttons) {
  if (g.phase !== 'caught' || !g.caught) return;
  const { fish } = g.caught;
  const x = 226, y = 168, w = 500, h = 330;
  panel(ctx, x, y, w, h);
  text(ctx, fish.trophy ? '★ TROPHY CATCH ★' : 'CAUGHT!', x + w / 2, y + 46, 26,
    fish.trophy ? GOLD : ACCENT, 'center', 'bold');
  // the fish, big, still dripping
  ctx.save();
  ctx.translate(x + w / 2, y + 138);
  const len = 235 + Math.min(95, fish.kg * 20);
  drawFish(ctx, fish.species, len, g.now * 6);
  ctx.restore();
  ctx.fillStyle = 'rgba(90,150,180,0.55)';
  for (let i = 0; i < 7; i++) {
    const dx = x + 130 + ((i * 67) % 250);
    const dy = y + 196 + ((g.now * 90 + i * 23) % 34);
    ctx.beginPath(); ctx.ellipse(dx, dy, 3, 5, 0, 0, 7); ctx.fill();
  }
  text(ctx, fish.species.name, x + w / 2, y + 244, 28, INK, 'center', 'bold');
  text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.cm} cm · worth ${fish.coins} coins`,
    x + w / 2, y + 274, 18, '#5d4c30', 'center');
  text(ctx, `${rarityOf(fish.species)} · “${fish.species.note}”`, x + w / 2, y + 300, 15, '#7a6a4c', 'center');
  button(ctx, buttons, 'keep', x + w / 2 - 110, y + h - 4, 220, 40, 'Into the creel  [Space]');
}

export function drawShop(ctx, g, buttons) {
  if (g.phase !== 'shop') return;
  ctx.fillStyle = 'rgba(16,30,42,0.55)';
  ctx.fillRect(0, 54, VIEW.sceneW, VIEW.h - 54);
  const x = 176, y = 116, w = 600, h = 512;
  panel(ctx, x, y, w, h);
  text(ctx, 'The Tackle Shed', x + 30, y + 48, 28, INK, 'left', 'bold');
  text(ctx, `${g.coins} coins`, x + w - 30, y + 48, 20, GOLD, 'right', 'bold');
  text(ctx, `Creel: ${g.creel.length} fish worth ${creelValue(g)} coins`,
    x + 30, y + 80, 16, '#5d4c30');
  button(ctx, buttons, 'sell', x + w - 196, y + 58, 166, 38,
    `Sell all · ${creelValue(g)}c`, false);
  let rowY = y + 122;
  for (const kind of ['rod', 'line', 'bait']) {
    const gear = GEAR[kind];
    const current = gear.tiers[g.gear[kind]];
    const next = gear.tiers[g.gear[kind] + 1];
    roundRect(ctx, x + 24, rowY, w - 48, 92, 12);
    ctx.fillStyle = PAPER_DIM; ctx.fill();
    text(ctx, gear.label.toUpperCase(), x + 44, rowY + 30, 13, ACCENT, 'left', 'bold');
    text(ctx, current.name, x + 44, rowY + 58, 20, INK, 'left', 'bold');
    text(ctx, gear.blurb, x + 44, rowY + 80, 14, '#7a6a4c');
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i <= g.gear[kind] ? GOLD : 'rgba(90,70,40,0.25)';
      ctx.beginPath(); ctx.arc(x + 250 + i * 19, rowY + 52, 6, 0, 7); ctx.fill();
    }
    if (next) {
      button(ctx, buttons, `buy-${kind}`, x + w - 236, rowY + 24, 188, 46,
        `${next.name} · ${next.price}c`, g.coins >= next.price);
    } else {
      text(ctx, 'Best on the lake', x + w - 48, rowY + 56, 16, GOLD, 'right', 'bold');
    }
    rowY += 106;
  }
  if (g.shopMessage) text(ctx, g.shopMessage, x + w / 2, rowY + 6, 16, ACCENT, 'center', 'bold');
  button(ctx, buttons, 'close-shop', x + w / 2 - 120, y + h - 58, 240, 42, 'Back to the water  [B]');
}

export function drawTitle(ctx, g, buttons) {
  if (g.phase !== 'title') return;
  ctx.fillStyle = 'rgba(16,30,42,0.38)';
  ctx.fillRect(0, 54, VIEW.sceneW, VIEW.h - 54);
  const x = 196, y = 150, w = 560, h = 400;
  panel(ctx, x, y, w, h, 'rgba(246,239,221,0.97)');
  text(ctx, 'Dawnwater Angler', x + w / 2, y + 70, 42, INK, 'center', 'bold');
  text(ctx, 'One lake, one day, eight kinds of fish.', x + w / 2, y + 104, 17, '#5d4c30', 'center');
  const lines = [
    'Move the mouse to aim · hold SPACE / mouse to charge, release to cast',
    'Land near a feeding ring. Nibbles lie — strike on the plunge!',
    'Hold to reel, ease off when it runs. Mind the tension meter.',
    'Keys 1–3 change spot · B opens the tackle shed · M mutes',
    'Dawn and dusk bite best. Sell the creel, upgrade your gear,',
    'and see what the day was worth by last light.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 152 + i * 30, 16, INK, 'center'));
  button(ctx, buttons, 'start', x + w / 2 - 130, y + h - 76, 260, 48, 'Start fishing  [Space]', true);
}

export function drawDayEnd(ctx, g, buttons) {
  if (g.phase !== 'dayend') return;
  ctx.fillStyle = 'rgba(16,30,42,0.5)';
  ctx.fillRect(0, 54, VIEW.sceneW, VIEW.h - 54);
  const x = 216, y = 140, w = 520, h = 420;
  panel(ctx, x, y, w, h);
  text(ctx, `Day ${g.day} — last light`, x + w / 2, y + 56, 30, INK, 'center', 'bold');
  const rows = [
    ['Fish caught', `${g.caughtToday}`],
    ['Best fish', g.bestToday ? `${g.bestToday.species.name}, ${g.bestToday.kg.toFixed(2)} kg` : '—'],
    ['Coins earned', `${g.earnedToday}`],
    ['Still in creel', `${g.creel.length} fish (${creelValue(g)}c)`],
    ['Purse', `${g.coins} coins`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 60, y + 116 + i * 40, 18, '#5d4c30');
    text(ctx, value, x + w - 60, y + 116 + i * 40, 18, INK, 'right', 'bold');
  });
  const grade = g.earnedToday >= 220 ? 'A day the lake will remember.'
    : g.earnedToday >= 110 ? 'A fine day on the water.'
    : g.earnedToday >= 40 ? 'Supper, at least. And a story.'
    : 'The fish won today. Dawn comes again.';
  text(ctx, grade, x + w / 2, y + 336, 17, ACCENT, 'center', 'bold');
  button(ctx, buttons, 'next-day', x + w / 2 - 140, y + h - 66, 280, 46,
    `Sleep, then Day ${g.day + 1}  [Space]`, true);
}
