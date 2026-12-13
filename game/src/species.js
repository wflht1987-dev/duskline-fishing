// The ten fish of Duskline lake: look, rarity, strength and where they bite.
// spots/times are weights; a zero means the fish never shows there or then.
import { range } from './random.js';

export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', rarity: 1, kg: [0.08, 0.35], coinPerKg: 18, strength: 0.25, hookWindow: 1.15,
    body: '#bfe8ef', belly: '#f4feff', fin: '#7fc7d9', pattern: 'none', spots: { reeds: 10, pines: 4, deep: 1 },
    times: { afternoon: 8, golden: 7, dusk: 4, night: 1 }, note: 'Nearly see-through; the lake in miniature.' },
  { id: 'perch', name: 'Ember Perch', rarity: 1, kg: [0.25, 0.9], coinPerKg: 26, strength: 0.4, hookWindow: 1.05,
    body: '#ff9e4f', belly: '#ffe3b3', fin: '#e0642f', pattern: 'stripes', spots: { reeds: 9, pines: 6, deep: 2 },
    times: { afternoon: 9, golden: 8, dusk: 5, night: 1 }, note: 'Orange as the hour it loves best.' },
  { id: 'dace', name: 'Silver Dace', rarity: 2, kg: [0.3, 1.1], coinPerKg: 32, strength: 0.5, hookWindow: 0.95,
    body: '#c9d6e8', belly: '#ffffff', fin: '#8fa8c8', pattern: 'stripe', spots: { reeds: 6, pines: 8, deep: 4 },
    times: { afternoon: 7, golden: 9, dusk: 7, night: 3 }, note: 'Flashes once, then it is gone.' },
  { id: 'carp', name: 'Moss Carp', rarity: 2, kg: [0.6, 1.9], coinPerKg: 24, strength: 0.65, hookWindow: 1.0,
    body: '#7d9b57', belly: '#d9e6b8', fin: '#55703c', pattern: 'scales', spots: { reeds: 8, pines: 5, deep: 3 },
    times: { afternoon: 6, golden: 7, dusk: 8, night: 5 }, note: 'Slow, heavy, unbothered. Mostly.' },
  { id: 'trout', name: 'Copper Trout', rarity: 3, kg: [0.6, 2.2], coinPerKg: 48, strength: 0.8, hookWindow: 0.85,
    body: '#c97b4a', belly: '#f7ddba', fin: '#8f4f2a', pattern: 'spots', spots: { reeds: 2, pines: 10, deep: 5 },
    times: { afternoon: 5, golden: 10, dusk: 8, night: 2 }, note: 'Leaps first and asks questions later.' },
  { id: 'catfish', name: 'Velvet Catfish', rarity: 3, kg: [1.0, 3.2], coinPerKg: 40, strength: 0.95, hookWindow: 0.9,
    body: '#5d5a8a', belly: '#b9b4dd', fin: '#3e3a63', pattern: 'whiskers', spots: { reeds: 3, pines: 6, deep: 8 },
    times: { afternoon: 2, golden: 5, dusk: 9, night: 10 }, note: 'Whiskers first, opinions second.' },
  { id: 'pike', name: 'Lantern Pike', rarity: 4, kg: [0.9, 3.0], coinPerKg: 64, strength: 1.15, hookWindow: 0.75,
    body: '#3f8f6f', belly: '#d8f3c9', fin: '#256b4e', pattern: 'spots', spots: { reeds: 1, pines: 9, deep: 6 },
    times: { afternoon: 4, golden: 8, dusk: 9, night: 4 }, note: 'A green torpedo with a grudge.' },
  { id: 'koi', name: 'Moon Koi', rarity: 4, kg: [0.9, 3.0], coinPerKg: 95, strength: 0.9, hookWindow: 0.8,
    body: '#f6f0e6', belly: '#ffffff', fin: '#e8b4a0', pattern: 'patches', spots: { reeds: 2, pines: 3, deep: 8 },
    times: { afternoon: 1, golden: 4, dusk: 9, night: 10 }, note: 'White as moonlight, priced like it too.' },
  { id: 'sturgeon', name: 'Abyss Sturgeon', rarity: 5, kg: [2.5, 7.0], coinPerKg: 85, strength: 1.45, hookWindow: 0.7,
    body: '#46586e', belly: '#a9bccd', fin: '#2c3a4c', pattern: 'plates', spots: { reeds: 0, pines: 2, deep: 10 },
    times: { afternoon: 0, golden: 2, dusk: 7, night: 10 }, note: 'Older than the dock. Acts like it.' },
  { id: 'eel', name: 'Aurora Eel', rarity: 5, kg: [0.7, 2.4], coinPerKg: 180, strength: 1.3, hookWindow: 0.62,
    body: '#37e0b0', belly: '#d2fff0', fin: '#7a5cff', pattern: 'glow', spots: { reeds: 0, pines: 1, deep: 9 },
    times: { afternoon: 0, golden: 1, dusk: 6, night: 12 }, note: 'It carries its own northern lights.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Weighted draw for a spot + time of day. rarityBoost (deep casts, good bait)
// tilts the table toward rare fish instead of just adding flat luck.
export function rollSpecies(rng, spotId, phaseId, rarityBoost = 0) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const base = (s.spots[spotId] || 0) * (s.times[phaseId] || 0);
    const w = base / Math.pow(s.rarity, 3.6) * Math.pow(1 + rarityBoost, s.rarity - 1);
    total += w;
    return w;
  });
  if (total <= 0) return SPECIES[0];
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[SPECIES.length - 1];
}

// A caught fish: species, weight (skewed small, trophies are rare), length, value.
export function makeCatch(rng, species) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const lengthCm = Math.round(14 + Math.cbrt(kg) * 26 + range(rng, -2, 2));
  const trophy = t > 0.86;
  const value = Math.max(3, Math.round(kg * species.coinPerKg * (trophy ? 1.5 : 1)));
  return { speciesId: species.id, kg: Math.round(kg * 100) / 100, lengthCm, value, trophy };
}

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const rarityStars = (rarity) => '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
