// Gear and the tackle shop: rods cast farther, lines hold more tension,
// bait brings quicker, surer bites. Selling the creel funds the upgrades.

export const GEAR = {
  rod: {
    label: 'Rod', tiers: [
      { name: 'Bamboo Pole', cast: 0.72, price: 0 },
      { name: 'Willow Rod', cast: 0.88, price: 60 },
      { name: 'Carbon Caster', cast: 1.0, price: 170 },
      { name: 'Dawnwater Pro', cast: 1.14, price: 380 },
    ],
    blurb: 'Longer casts reach the deep feeders',
  },
  line: {
    label: 'Line', tiers: [
      { name: 'Twine Line', tension: 100, price: 0 },
      { name: 'Braided Line', tension: 122, price: 55 },
      { name: 'Silksteel Line', tension: 148, price: 150 },
      { name: 'Moonthread Line', tension: 178, price: 330 },
    ],
    blurb: 'Holds more tension before it snaps',
  },
  bait: {
    label: 'Bait', tiers: [
      { name: 'Bread Crumb', bite: 1.0, window: 0.85, price: 0 },
      { name: 'Worm Tin', bite: 1.35, window: 1.0, price: 45 },
      { name: 'Sweetcorn Mix', bite: 1.7, window: 1.15, price: 120 },
      { name: 'Glow Grubs', bite: 2.15, window: 1.35, price: 260 },
    ],
    blurb: 'Faster bites, longer hook window',
  },
};

export function gearStats(g) {
  return {
    cast: GEAR.rod.tiers[g.gear.rod].cast,
    tensionCap: GEAR.line.tiers[g.gear.line].tension,
    biteRate: GEAR.bait.tiers[g.gear.bait].bite,
    hookWindow: GEAR.bait.tiers[g.gear.bait].window,
  };
}

export function nextTier(g, kind) {
  return GEAR[kind].tiers[g.gear[kind] + 1] ?? null;
}

export function creelValue(g) {
  return g.creel.reduce((sum, f) => sum + f.coins, 0);
}

// Returns a message for the shop banner, or null when nothing happened.
export function shopAction(g, action) {
  if (action === 'sell') {
    const value = creelValue(g);
    if (value <= 0) return 'The creel is empty — catch something first.';
    g.coins += value;
    g.earnedToday += value;
    const count = g.creel.length;
    g.creel = [];
    return `Sold ${count} fish for ${value} coins.`;
  }
  const kind = action;
  const next = GEAR[kind].tiers[g.gear[kind] + 1];
  if (!next) return `The ${GEAR[kind].label.toLowerCase()} is already the best on the lake.`;
  if (g.coins < next.price) return `Need ${next.price - g.coins} more coins for the ${next.name}.`;
  g.coins -= next.price;
  g.gear[kind]++;
  return `Bought the ${next.name}. ${GEAR[kind].blurb}.`;
}
