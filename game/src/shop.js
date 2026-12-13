// Tackle shop and the day's ledger: sell the creel, upgrade the gear.
// Gear levels live on the world; every upgrade changes a real number in play.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: [
    { name: 'Bamboo Rod', price: 0, note: 'Cast power 100%' },
    { name: 'Cedar Rod', price: 140, note: 'Cast +18%' },
    { name: 'Carbon Rod', price: 380, note: 'Cast +36%, steady' },
    { name: 'Moonwood Rod', price: 850, note: 'Cast +55%' },
  ] },
  { id: 'bait', name: 'Bait', icon: '🪱', tiers: [
    { name: 'Bread Crumb', price: 0, note: 'Rare-fish luck +0%' },
    { name: 'Night Crawler', price: 90, note: 'Rare luck +45%' },
    { name: 'Glow Grub', price: 260, note: 'Rare luck +95%' },
    { name: 'Aurora Lure', price: 620, note: 'Rare luck +160%' },
  ] },
  { id: 'line', name: 'Line', icon: '🧵', tiers: [
    { name: 'Twine Line', price: 0, note: 'Safe to 72%' },
    { name: 'Braided Line', price: 110, note: 'Safe to 80%' },
    { name: 'Silksteel Line', price: 320, note: 'Safe to 87%' },
    { name: 'Starline', price: 700, note: 'Safe to 93%' },
  ] },
  { id: 'lantern', name: 'Lantern', icon: '🏮', tiers: [
    { name: 'No Lantern', price: 0, note: 'Night bites are shy' },
    { name: 'Dock Lantern', price: 120, note: 'Night bites sooner' },
    { name: 'Firefly Jar', price: 300, note: 'Night luck +hook' },
  ] },
];

export const gearTier = (world, id) => GEAR.find((g) => g.id === id).tiers[world.gear[id]];
export const nextTier = (world, id) => {
  const gear = GEAR.find((g) => g.id === id);
  return world.gear[id] + 1 < gear.tiers.length ? gear.tiers[world.gear[id] + 1] : null;
};

export function castPowerMultiplier(world) { return [1, 1.18, 1.36, 1.55][world.gear.rod]; }
export function baitRarityBoost(world) { return [0, 0.45, 0.95, 1.6][world.gear.bait]; }
export function baitSpeedMultiplier(world) { return [1, 0.85, 0.72, 0.58][world.gear.bait]; }
export function safeTensionMax(world) { return [0.72, 0.8, 0.87, 0.93][world.gear.line]; }
export function hookWindowBonus(world) { return world.gear.lantern >= 2 ? 0.15 : 0; }

// Buy the next tier of a gear line. Returns a message for the toast line.
export function buyGear(world, id) {
  const next = nextTier(world, id);
  if (!next) return { ok: false, message: 'Already the finest tackle on the lake.' };
  if (world.coins < next.price) return { ok: false, message: `Need ${next.price - world.coins} more coins for the ${next.name}.` };
  world.coins -= next.price;
  world.gear[id] += 1;
  return { ok: true, message: `Bought the ${next.name}! ${next.note}.` };
}

export const creelValue = (world) => world.creel.reduce((sum, f) => sum + f.value, 0);
export const creelWeight = (world) => Math.round(world.creel.reduce((sum, f) => sum + f.kg, 0) * 100) / 100;

// Sell everything in the creel into coins; the day log keeps the record.
export function sellCreel(world) {
  const total = creelValue(world);
  const count = world.creel.length;
  if (count === 0) return { ok: false, message: 'The creel is empty — catch something first!' };
  world.coins += total;
  world.earnedTotal += total;
  world.creel = [];
  return { ok: true, message: `Sold ${count} fish for ${total} coins. The ledger smiles.` };
}
