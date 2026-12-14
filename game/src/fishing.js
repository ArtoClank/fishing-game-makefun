// The cast, the wait, the bite and the fight. Reading the water matters:
// nibbles are lies, the real bite plunges the bobber, and a hooked fish
// runs in surges — reel between runs, ease off while it pulls.

import { pickSpecies, rollCatch } from './species.js';
import { gearStats } from './shop.js';
import { sfx } from './audio.js';
import { VIEW } from './world.js';

export const WATER = { nearX: 330, farX: 918, surfaceY: 452 };

export function newGameState() {
  return {
    phase: 'title', day: 1, minutes: 362, spot: 0,
    coins: 25, earnedToday: 0, gear: { rod: 0, line: 0, bait: 0 },
    creel: [], log: [], caughtToday: 0, bestToday: null,
    aimX: 640, power: 0, powerDir: 1,
    bobber: null, castAnim: null, wait: null, bite: null, fight: null,
    caught: null, banner: null, bannerUntil: 0, rings: [], splashes: [],
    message: 'Hold SPACE or mouse to charge your cast.',
  };
}

export function say(g, text, now, seconds = 2.6) {
  g.banner = text;
  g.bannerUntil = now + seconds;
}

// Rising-fish rings mark where they are feeding; land near one, bite sooner.
export function updateRings(g, dt, rng) {
  g.ringTimer = (g.ringTimer ?? 0) - dt;
  if (g.ringTimer <= 0 && g.rings.length < 3) {
    g.rings.push({
      x: 380 + rng() * 500, y: 400 + rng() * 190,
      born: g.now, life: 5 + rng() * 4,
    });
    g.ringTimer = 2.4 + rng() * 3;
  }
  g.rings = g.rings.filter((r) => g.now - r.born < r.life);
}

export function startCharge(g) {
  if (g.phase !== 'idle') return;
  g.phase = 'charging';
  g.power = 0;
  g.powerDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const stats = gearStats(g);
  const reach = WATER.nearX + (WATER.farX - WATER.nearX) * Math.min(1.12, g.power * stats.cast);
  const targetX = Math.max(WATER.nearX, Math.min(WATER.farX, (reach + g.aimX) / 2 + (reach - 624) * 0.28));
  const targetY = 408 + (targetX - WATER.nearX) / (WATER.farX - WATER.nearX) * 150;
  g.castAnim = { t: 0, dur: 0.85, fromX: 398, fromY: 300, toX: targetX, toY: targetY };
  g.phase = 'casting';
  sfx.cast();
}

function landBobber(g, rng) {
  const { toX, toY } = g.castAnim;
  g.castAnim = null;
  g.bobber = { x: toX, y: toY, dip: 0 };
  g.splashes.push({ x: toX, y: toY, born: g.now, big: false });
  sfx.plop();
  const nearRing = g.rings.some((r) => Math.hypot(r.x - toX, (r.y - toY) * 1.8) < 92);
  const stats = gearStats(g);
  const base = (5.5 + rng() * 6) / stats.biteRate;
  g.wait = {
    biteAt: g.now + (nearRing ? base * 0.45 : base),
    nextNibble: g.now + 1.4 + rng() * 2.4,
    nearRing,
  };
  g.phase = 'waiting';
  g.message = nearRing
    ? 'Right on a feeding ring — watch the bobber…'
    : 'Watch the bobber. Nibbles lie; the plunge is real.';
}

export function pressAction(g, rng) {
  if (g.phase === 'waiting') {
    // Struck at a nibble: the fish spooks, the wait restarts longer.
    g.wait.biteAt += 2.6;
    g.wait.nextNibble = g.now + 1.8;
    g.bobber.dip = -8;
    say(g, 'Too soon — that was only a nibble.', g.now, 1.8);
    sfx.nibble();
  } else if (g.phase === 'bite') {
    hookFish(g, rng);
  }
}

function hookFish(g, rng) {
  // A strike in the first blink of the plunge sets the hook deep:
  // the fight starts calmer and the fish tires sooner.
  const perfect = g.bite && g.now - g.bite.startedAt < 0.28;
  const species = pickSpecies(g.spot, g.minutes, rng);
  const fish = rollCatch(species, rng);
  const startDist = 46 + (g.bobber.x - WATER.nearX) / 9;
  g.fight = {
    fish, dist: startDist, startDist,
    x: g.bobber.x, y: g.bobber.y, heading: -1,
    runUntil: 0, nextRun: g.now + 1.6 + rng() * 1.8,
    slack: 0, jumpAt: 0, seed: rng() * 100,
  };
  g.tension = perfect ? 22 : 38;
  if (perfect) g.fight.dist *= 0.82;
  g.bite = null;
  g.phase = 'reeling';
  g.message = 'Hold to reel. Ease off when it runs!';
  say(g, perfect
    ? 'Perfect strike! The hook is set deep.'
    : `Hooked! Something ${fish.kg > 2 ? 'heavy' : 'lively'} is on…`, g.now, 2.0);
  sfx.hook();
  sfx.splash(true);
}

function endFight(g, outcome) {
  const fish = g.fight.fish;
  g.fight = null;
  g.bobber = null;
  g.tension = 0;
  if (outcome === 'landed') {
    g.creel.push(fish);
    g.log.unshift({ ...fish, when: g.minutes, spot: g.spot });
    g.caughtToday++;
    if (!g.bestToday || fish.kg > g.bestToday.kg) g.bestToday = fish;
    g.caught = { fish, at: g.now };
    g.phase = 'caught';
    sfx.landed();
    sfx.splash(true);
  } else {
    g.phase = 'idle';
    g.message = 'Hold SPACE or mouse to charge your cast.';
    say(g, outcome === 'snapped'
      ? 'The line snapped! A stronger line would hold.'
      : 'It shook the hook in the slack. Keep the line taut.', g.now, 2.8);
    if (outcome === 'snapped') sfx.snap();
  }
}

// holding: the reel button is down. dt in seconds.
export function updateFishing(g, dt, holding, rng) {
  if (g.phase === 'charging') {
    g.power += g.powerDir * dt * 1.15;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0 && g.powerDir < 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.phase === 'casting') {
    g.castAnim.t += dt;
    if (g.castAnim.t >= g.castAnim.dur) landBobber(g, rng);
  } else if (g.phase === 'waiting') {
    const w = g.wait;
    g.bobber.dip *= Math.pow(0.02, dt);
    if (g.now >= w.nextNibble && g.now < w.biteAt - 0.7) {
      g.bobber.dip = 7 + rng() * 5;
      w.nextNibble = g.now + 1.6 + rng() * 2.6;
      sfx.nibble();
    }
    if (g.now >= w.biteAt) {
      g.phase = 'bite';
      g.bite = { startedAt: g.now, until: g.now + gearStats(g).hookWindow };
      g.bobber.dip = 26;
      sfx.bite();
    }
  } else if (g.phase === 'bite') {
    g.bobber.dip = 24 + Math.sin(g.now * 26) * 5;
    if (g.now > g.bite.until) {
      g.bite = null;
      g.phase = 'waiting';
      g.wait.biteAt = g.now + 4 + rng() * 5;
      g.wait.nextNibble = g.now + 2;
      g.bobber.dip = 0;
      say(g, 'It spat the bait. Wait for the next plunge.', g.now, 2.2);
    }
  } else if (g.phase === 'reeling') {
    updateFight(g, dt, holding, rng);
  }
  g.splashes = g.splashes.filter((s) => g.now - s.born < 0.9);
}

function updateFight(g, dt, holding, rng) {
  const f = g.fight;
  const stats = gearStats(g);
  // A hooked fish tires: the longer the fight, the weaker its surges, so
  // patience is rewarded and even a Moon Eel can be walked to the dock.
  f.elapsed = (f.elapsed || 0) + dt;
  const tired = Math.max(0.6, 1 - f.elapsed / 90);
  const strength = f.fish.species.fight * (0.65 + Math.min(1.1, f.fish.kg / 3)) * tired;
  const running = g.now < f.runUntil;
  if (!running && g.now >= f.nextRun) {
    f.runUntil = g.now + 0.8 + rng() * 0.9;
    f.nextRun = f.runUntil + 1.5 + rng() * 2.2;
    f.heading = rng() < 0.72 ? 1 : -1;
    if (rng() < 0.55) { f.jumpAt = g.now; sfx.splash(false); }
  }
  // tension: reeling and runs load the line, resting lets it breathe
  let load = -30;
  if (holding) load += 29 + strength * 15;
  if (running) load += strength * 34;
  if (!holding && !running) load -= 8;
  g.tension = Math.max(0, Math.min(stats.tensionCap + 30, g.tension + load * dt));
  // distance: reel gains line, runs take it back
  if (holding) f.dist -= dt * (13.5 - strength * 2.0) * (g.tension > 88 ? 0.5 : 1);
  if (running) f.dist += dt * strength * 6.4 * (holding ? 0.3 : 1);
  if (!holding && !running) f.dist += dt * 1.2;
  f.dist = Math.min(f.startDist + 26, f.dist);
  // slack line lets it shake free
  if (g.tension < 9) {
    f.slack += dt;
    if (f.slack > 1.5) return endFight(g, 'escaped');
  } else f.slack = Math.max(0, f.slack - dt * 2);
  if (g.tension >= stats.tensionCap) return endFight(g, 'snapped');
  // fish position on the water, drawn toward the angler as dist falls
  const t = 1 - f.dist / (f.startDist + 10);
  f.x = 880 - t * 560 + Math.sin(g.now * 1.9 + f.seed) * 26 * f.heading;
  f.y = 428 + t * 128 + Math.sin(g.now * 2.6 + f.seed) * 7;
  if (f.dist <= 4) return endFight(g, 'landed');
}

export function castArcPoint(anim) {
  const t = Math.min(1, anim.t / anim.dur);
  const x = anim.fromX + (anim.toX - anim.fromX) * t;
  const y = anim.fromY + (anim.toY - anim.fromY) * t - Math.sin(t * Math.PI) * 150;
  return { x, y };
}

export { VIEW };
