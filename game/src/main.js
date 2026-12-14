// Dawnwater Angler — entry point. Owns the game state, the frame loop,
// keyboard and mouse input, and drawing the line, bobber and hooked fish
// over the lake that world.js paints.

import { drawSkyAndWater, drawSpotScenery, drawAngler, VIEW } from './world.js';
import { drawFish, SPECIES } from './species.js';
import {
  newGameState, updateFishing, updateRings, startCharge, releaseCast,
  pressAction, castArcPoint, say,
} from './fishing.js';
import {
  drawTopBar, drawSpotTabs, drawSidePanel, drawCastPower, drawTensionMeter,
  drawBannerAndHint, drawCatchCard, drawShop, drawTitle, drawDayEnd,
} from './hud.js';
import { shopAction } from './shop.js';
import { sfx, setMuted } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').style.display = 'none';

// Deterministic rng when ?seed= is present (screenshots, testing).
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 0);
const rng = seed
  ? () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  : Math.random;

const g = newGameState();
g.now = 0;
g.tension = 0;
g.muted = false;
let buttons = [];
let holding = false;
let lastBirds = 0;

function beginDay() {
  g.started = true;
  g.minutes = 362;
  g.caughtToday = 0;
  g.earnedToday = 0;
  g.bestToday = null;
  g.phase = 'idle';
  g.message = 'Dawn bite! Hold SPACE or mouse to charge your cast.';
  sfx.birds();
}

function handleButton(id) {
  if (id === 'start') { if (g.started) g.phase = 'idle'; else beginDay(); }
  else if (id === 'next-day') { g.day++; beginDay(); }
  else if (id === 'keep') {
    g.caught = null;
    g.phase = g.minutes >= 1140 ? 'dayend' : 'idle';
    g.message = 'Hold SPACE or mouse to charge your cast.';
  } else if (id === 'shop') {
    if (['idle', 'title'].includes(g.phase)) { g.phase = 'shop'; g.shopMessage = null; }
  } else if (id === 'close-shop') g.phase = 'idle';
  else if (id === 'sell') { g.shopMessage = shopAction(g, 'sell'); sfx.coin(); }
  else if (id.startsWith('buy-')) {
    g.shopMessage = shopAction(g, id.slice(4));
    sfx.buy();
  } else if (id === 'mute') {
    g.muted = !g.muted;
    setMuted(g.muted);
  } else if (id.startsWith('spot') && ['idle', 'title'].includes(g.phase)) {
    g.spot = Number(id.slice(4));
    say(g, ['Willow Dock', 'Reed Beds', 'Deep Channel'][g.spot], g.now, 1.4);
  }
}

function pressDown() {
  holding = true;
  if (g.phase === 'title') return handleButton('start');
  if (g.phase === 'dayend') return handleButton('next-day');
  if (g.phase === 'caught') return handleButton('keep');
  if (g.phase === 'idle') startCharge(g);
  else if (g.phase === 'waiting' || g.phase === 'bite') pressAction(g, rng);
}

function pressUp() {
  holding = false;
  if (g.phase === 'charging') releaseCast(g);
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * VIEW.w;
  const y = (event.clientY - rect.top) / rect.height * VIEW.h;
  const hit = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  pressDown();
});
window.addEventListener('pointerup', pressUp);
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  g.aimX = (event.clientX - rect.left) / rect.width * VIEW.w;
});
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); pressDown(); }
  else if (key === 'b') handleButton(g.phase === 'shop' ? 'close-shop' : 'shop');
  else if (key === 'p' && g.phase === 'idle') { g.phase = 'title'; }
  else if (key === 'm') handleButton('mute');
  else if (['1', '2', '3'].includes(key)) handleButton(`spot${Number(key) - 1}`);
  else if (key === 'a' || key === 'arrowleft') g.aimX = Math.max(330, g.aimX - 46);
  else if (key === 'd' || key === 'arrowright') g.aimX = Math.min(918, g.aimX + 46);
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') pressUp();
});

// ---- drawing the tackle over the lake -------------------------------------

function drawRingsAndSplashes() {
  for (const ring of g.rings) {
    const age = g.now - ring.born;
    const fade = Math.min(1, age) * Math.min(1, ring.life - age);
    for (let i = 0; i < 3; i++) {
      const t = ((age * 0.55 + i / 3) % 1);
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * fade * (1 - t)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, 10 + t * 46, 3.5 + t * 13, 0, 0, 7);
      ctx.stroke();
    }
    // a dim back breaks the surface at the centre
    ctx.fillStyle = `rgba(30,55,66,${0.55 * fade})`;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y - 2, 17, 5.5, 0, Math.PI, 0);
    ctx.fill();
  }
  for (const splash of g.splashes) {
    const age = g.now - splash.born;
    const n = splash.big ? 22 : 12;
    ctx.fillStyle = 'rgba(240,250,255,0.9)';
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI - Math.PI;
      const speed = (splash.big ? 120 : 74) * (0.55 + ((i * 37) % 40) / 60);
      const x = splash.x + Math.cos(angle) * speed * age;
      const y = splash.y + Math.sin(angle) * speed * age * 0.8 + 300 * age * age;
      ctx.beginPath(); ctx.arc(x, y, 2.4 - age * 1.4, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = `rgba(255,255,255,${0.65 - age * 0.6})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(splash.x, splash.y + 2, 14 + age * 74, 4 + age * 17, 0, 0, 7);
    ctx.stroke();
  }
}

function drawLineAndBobber(tip) {
  let end = null;
  if (g.phase === 'casting' && g.castAnim) end = castArcPoint(g.castAnim);
  else if (g.bobber && ['waiting', 'bite'].includes(g.phase)) {
    end = { x: g.bobber.x, y: g.bobber.y + g.bobber.dip * 0.55 + Math.sin(g.now * 2.2) * 2.4 };
  } else if (g.phase === 'reeling' && g.fight) {
    end = { x: g.fight.x - 34, y: g.fight.y - (g.fight.lift || 0) - 4 };
  }
  else if (g.phase === 'charging' || g.phase === 'idle') {
    end = { x: tip.x + 26, y: tip.y + 118 + Math.sin(g.now * 1.8) * 5 };
  }
  if (!end) return;
  // sag when slack, ruler-straight when the tension is on
  const taut = g.phase === 'reeling' ? Math.min(1, g.tension / 70) : 0.25;
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + (1 - taut) * 54;
  ctx.strokeStyle = g.phase === 'reeling' && g.tension > 86
    ? 'rgba(255,240,220,0.95)' : 'rgba(250,250,246,0.8)';
  ctx.lineWidth = g.phase === 'reeling' ? 1.9 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
  if (g.bobber && ['waiting', 'bite', 'casting'].includes(g.phase)) {
    drawBobber(end.x, end.y, g.phase === 'bite');
  }
  if (g.phase === 'idle' || g.phase === 'charging') drawBobber(end.x, end.y, false);
}

function drawBobber(x, y, plunging) {
  if (plunging) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(x, y - 14, 30, 8, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - 14, 52, 13, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#c94f38';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 46 - Math.abs(Math.sin(g.now * 9)) * 8);
  }
  ctx.fillStyle = '#f6efdd';
  ctx.beginPath(); ctx.arc(x, y, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.arc(x, y, 8.5, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(32,49,60,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, 8.5, 0, 7); ctx.stroke();
  ctx.fillStyle = '#20313c';
  ctx.fillRect(x - 1.2, y - 17, 2.4, 10);
}

function drawFightFish() {
  if (g.phase !== 'reeling' || !g.fight) return;
  const f = g.fight;
  const jumpAge = g.now - f.jumpAt;
  const jumping = jumpAge >= 0 && jumpAge < 0.62;
  const lift = jumping ? Math.sin(jumpAge / 0.62 * Math.PI) * 74 : 0;
  f.lift = lift;
  // shadow and wake under the fish
  ctx.fillStyle = 'rgba(18,42,54,0.4)';
  ctx.beginPath(); ctx.ellipse(f.x, f.y + 12, 58, 12, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 8, 34 + i * 24 + Math.sin(g.now * 5 + i) * 5, 8 + i * 5, 0, 0, 7);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(f.x, f.y - lift);
  ctx.rotate(jumping ? -0.5 + jumpAge * 1.5 : Math.sin(g.now * 3.1) * 0.09);
  const len = 96 + Math.min(120, f.fish.kg * 26);
  ctx.scale(f.heading < 0 ? 1 : -1, 1);
  drawFish(ctx, f.fish.species, len, g.now * 13);
  ctx.restore();
  if (jumping && jumpAge > 0.4) {
    g.splashes.push({ x: f.x, y: f.y + 8, born: g.now, big: true });
    f.jumpAt = -10;
    sfx.splash(true);
  }
}

function drawAimMarker() {
  if (g.phase !== 'idle' && g.phase !== 'charging') return;
  const x = Math.max(330, Math.min(918, g.aimX));
  const y = 408 + (x - 330) / 588 * 150;
  ctx.strokeStyle = 'rgba(255,240,200,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.ellipse(x, y, 34, 10, 0, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
}

// ---- screenshot staging (?shot=cover|bite|caught|night|shop) --------------
// Real game states, staged deterministically so the maker can photograph
// the best moments. Not linked from the title screen.
function stageShot(name) {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  const sample = [
    { species: byId('sunperch'), kg: 0.62, cm: 31, coins: 14 },
    { species: byId('trout'), kg: 1.24, cm: 44, coins: 47 },
    { species: byId('carp'), kg: 2.31, cm: 56, coins: 60 },
  ];
  g.coins = 148;
  g.gear = { rod: 1, line: 1, bait: 1 };
  g.creel = [...sample];
  g.log = sample.map((f, i) => ({ ...f, when: 420 + i * 70, spot: 0 })).reverse();
  g.caughtToday = 3;
  g.earnedToday = 96;
  g.rings = [{ x: 690, y: 470, born: -1.2, life: 30 }, { x: 470, y: 540, born: -2.4, life: 30 }];
  if (name === 'cover') {
    g.minutes = 448; g.spot = 0; g.phase = 'reeling';
    const fish = { species: byId('koi'), kg: 1.86, cm: 52, coins: 223, trophy: true };
    g.fight = {
      fish, dist: 21, startDist: 78, x: 642, y: 512, heading: 1,
      runUntil: 9999, nextRun: 9999, slack: 0, jumpAt: 0.04, seed: 4,
    };
    g.tension = 88;
    g.banner = 'A Golden Koi is on — ease off, it runs!';
    g.bannerUntil = 9999;
  } else if (name === 'bite') {
    g.minutes = 1062; g.spot = 1; g.phase = 'bite';
    g.bobber = { x: 668, y: 478, dip: 26 };
    g.bite = { until: 9999 };
    g.message = '';
  } else if (name === 'caught') {
    g.minutes = 588; g.spot = 2; g.phase = 'caught';
    const fish = { species: byId('catfish'), kg: 4.18, cm: 74, coins: 142, trophy: true };
    g.caught = { fish, at: 0 };
    g.creel.push(fish);
    g.log.unshift({ ...fish, when: 588, spot: 2 });
    g.caughtToday = 4;
  } else if (name === 'night') {
    // Last light over the Deep Channel: the rare Moon Eel on the line,
    // buoys out, tension near the red — the dusk bite at its best.
    g.minutes = 1122; g.spot = 2; g.phase = 'reeling';
    const fish = { species: byId('eel'), kg: 2.14, cm: 88, coins: 141, trophy: true };
    g.fight = {
      fish, dist: 17, startDist: 82, x: 642, y: 518, heading: 1,
      runUntil: 9999, nextRun: 9999, slack: 0, jumpAt: 0.05, seed: 7,
    };
    g.tension = 94;
    g.banner = 'A Moon Eel! It fights like a rope that hates you.';
    g.bannerUntil = 9999;
    g.coins = 231;
    g.caughtToday = 6;
    g.earnedToday = 284;
  } else if (name === 'shop') {
    g.minutes = 1128; g.spot = 0; g.phase = 'shop';
    g.shopMessage = 'Glow Grubs bring the moon eels up at dusk.';
    g.coins = 269; g.earnedToday = 217;
  }
}
const shot = params.get('shot');
if (shot) stageShot(shot);

// ---- frame loop ------------------------------------------------------------

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  // Staged screenshots hold one composed instant still.
  g.now = shot ? 0.36 : g.now + dt;
  const clockRunning = !shot && ['idle', 'charging', 'casting', 'waiting', 'bite', 'reeling'].includes(g.phase);
  if (clockRunning) {
    g.minutes += dt * 2.6; // a full day in about five minutes
    if (g.minutes >= 1140 && g.phase === 'idle') g.phase = 'dayend';
    if (g.now - lastBirds > 26 && g.minutes < 600) { lastBirds = g.now; sfx.birds(); }
  }
  if (!shot) {
    updateRings(g, dt, rng);
    updateFishing(g, dt, holding, rng);
  } else if (g.phase === 'reeling') {
    g.fight.x = 642 + Math.sin(g.now * 1.9) * 18;
  }

  buttons = [];
  drawSkyAndWater(ctx, g, g.now);
  drawSpotScenery(ctx, g, g.now);
  drawRingsAndSplashes();
  drawAimMarker();
  const tip = drawAngler(ctx, g, g.now);
  drawFightFish();
  drawLineAndBobber(tip);
  drawSidePanel(ctx, g);
  drawTopBar(ctx, g, buttons);
  if (g.phase !== 'title') drawSpotTabs(ctx, g, buttons);
  drawCastPower(ctx, g);
  drawTensionMeter(ctx, g);
  drawBannerAndHint(ctx, g);
  drawCatchCard(ctx, g, buttons);
  drawShop(ctx, g, buttons);
  drawDayEnd(ctx, g, buttons);
  drawTitle(ctx, g, buttons);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
