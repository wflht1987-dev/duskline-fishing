// Duskline rules: charge a cast, read the bobber, hook the bite, fight the
// tension, land the fish, sell the creel, and beat the three-day coin goal.
import { CAST, DAY, SPOTS, TENSION, phaseAt, zoneForPower } from './config.js';
import { makeRng, range, chance } from './random.js';
import { rollSpecies, makeCatch, speciesById } from './species.js';
import { castPowerMultiplier, baitRarityBoost, baitSpeedMultiplier, safeTensionMax, hookWindowBonus, creelValue } from './shop.js';

export function createWorld(seed = 1) {
  const world = {
    seed, rng: makeRng(seed), t: 0, mode: 'title', phase: 'idle',
    day: 1, minute: DAY.startMinute, spotIndex: 0,
    coins: 60, earnedTotal: 0, gear: { rod: 0, bait: 0, line: 0, lantern: 0 },
    creel: [], log: [], dex: {}, casts: 0, caught: 0, escaped: 0, bestValue: 0,
    charge: 0, chargeDir: 1, power: 0, zone: null,
    bobber: { x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 0, dip: 0 },
    wait: null, fight: null, lastCatch: null, toast: '', toastT: 0,
    held: false, events: [], ripples: [], particles: [], shadows: [],
    message: 'Hold SPACE or mouse to charge your cast.',
  };
  seedShadows(world);
  return world;
}

export const spot = (world) => SPOTS[world.spotIndex];
export const phase = (world) => phaseAt(world.minute);
export const dayWorth = (world) => creelValue(world) + world.log.filter((e) => e.sold).reduce((s, e) => s + e.value, 0);

function seedShadows(world) {
  world.shadows = Array.from({ length: 7 }, (_, i) => ({
    x: 620 + world.rng() * 560, y: 500 + world.rng() * 150,
    len: 34 + world.rng() * 54, speed: range(world.rng, 6, 20) * (i % 2 ? 1 : -1),
    wobble: world.rng() * Math.PI * 2,
  }));
}

export function setSpot(world, index) {
  if (world.phase !== 'idle' && world.phase !== 'charging') return;
  world.spotIndex = ((index % SPOTS.length) + SPOTS.length) % SPOTS.length;
  seedShadows(world);
  world.message = `${spot(world).name} — ${spot(world).blurb}`;
  world.events.push('spot');
}

function toast(world, text) { world.toast = text; world.toastT = 3.2; }

// --- Casting ---------------------------------------------------------------
export function press(world) {
  if (world.mode === 'title') { world.mode = 'play'; world.events.push('start'); return; }
  if (world.mode !== 'play') return;
  if (world.phase === 'idle') {
    world.phase = 'charging'; world.charge = 0; world.chargeDir = 1;
    world.message = 'Release to cast — farther reaches deeper, rarer water.';
  } else if (world.phase === 'waiting' || world.phase === 'bite') {
    strike(world);
  } else if (world.phase === 'caught') {
    world.phase = 'idle'; world.lastCatch = null;
    world.message = 'Hold SPACE or mouse to charge your next cast.';
    maybeEndDay(world);
  }
}

export function release(world) {
  if (world.mode !== 'play') return;
  if (world.phase === 'charging') castLine(world);
}

function castLine(world) {
  const wobble = [0.09, 0.06, 0.035, 0.015][world.gear.rod];
  const power = Math.min(1, Math.max(0.06, world.charge * castPowerMultiplier(world) + range(world.rng, -wobble, wobble)));
  world.power = power;
  world.zone = zoneForPower(power);
  const toX = CAST.minX + power * (CAST.maxX - CAST.minX);
  const toY = CAST.nearY - power * (CAST.nearY - CAST.farY);
  world.bobber = { x: 512, y: 296, fromX: 512, fromY: 296, toX, toY, t: 0, dip: 0 };
  world.phase = 'casting';
  world.casts += 1;
  world.message = `Cast to the ${world.zone.name.toLowerCase()}…`;
  world.events.push('cast');
}

function landBobber(world) {
  world.minute = Math.min(DAY.endMinute, world.minute + DAY.castMinutes);
  world.phase = 'waiting';
  const nightPenalty = phase(world).id === 'night' && world.gear.lantern === 0 ? 1.5 : 1;
  const biteAt = range(world.rng, 2.2, 5.2) * baitSpeedMultiplier(world) * nightPenalty;
  const nibbles = [];
  let t = range(world.rng, 0.7, 1.4);
  while (t < biteAt - 0.55 && nibbles.length < 2) { nibbles.push(t); t += range(world.rng, 0.8, 1.6); }
  world.wait = { t: 0, biteAt, nibbles, nibbleIndex: 0, dipT: 0, species: null };
  world.message = 'Watch the bobber. Small dips are nibbles — strike only on the plunge!';
  splash(world, world.bobber.x, world.bobber.y, 10);
  world.events.push('plop');
}

// --- Bite and hook ---------------------------------------------------------
function strike(world) {
  if (world.phase === 'bite') {
    const species = world.wait.species;
    world.phase = 'reeling';
    world.fight = {
      species, distance: 1, tension: 0.34, stamina: 1, surgeT: range(world.rng, 1.1, 1.9),
      surging: false, telegraph: false, slackT: 0, leapT: 0, reelClickT: 0,
    };
    world.message = `Hooked a ${species.name}! Hold to reel — release when it surges!`;
    splash(world, world.bobber.x, world.bobber.y, 26);
    world.events.push('hook');
  } else {
    world.phase = 'idle'; world.wait = null; world.escaped += 1;
    toast(world, 'Too soon — that was only a nibble. The fish is gone.');
    world.message = 'Read the bobber: nibble = tiny dip, bite = full plunge with a splash.';
    world.events.push('scare');
    maybeEndDay(world);
  }
}

function startBite(world) {
  const lanternBoost = phase(world).id === 'night' && world.gear.lantern >= 2 ? 0.5 : 0;
  const species = rollSpecies(world.rng, spot(world).id, phase(world).id,
    world.zone.rarityBoost + baitRarityBoost(world) + lanternBoost);
  world.wait.species = species;
  world.wait.window = species.hookWindow + hookWindowBonus(world);
  world.phase = 'bite';
  world.message = 'IT PLUNGED — STRIKE NOW! (SPACE / click)';
  splash(world, world.bobber.x, world.bobber.y, 30);
  world.events.push('bite');
}

// --- The fight -------------------------------------------------------------
function updateFight(world, dt) {
  const f = world.fight;
  const strength = f.species.strength;
  f.surgeT -= dt;
  f.telegraph = !f.surging && f.surgeT < 0.45;
  if (f.surgeT <= 0) {
    f.surging = !f.surging;
    f.surgeT = f.surging ? range(world.rng, 0.7, 1.25) * (0.6 + strength * 0.45) : range(world.rng, 1.2, 2.2);
    if (f.surging) { world.events.push('surge'); f.leapT = 0.55; }
  }
  f.leapT = Math.max(0, f.leapT - dt);
  const safeMax = safeTensionMax(world);
  if (world.held) {
    const gain = (f.surging ? TENSION.surgeGain : TENSION.reelGain) * (0.55 + strength * 0.55);
    f.tension += gain * dt;
    if (f.tension <= safeMax) {
      f.distance -= dt * (0.30 / (0.55 + strength * 0.6)) * (f.surging ? 0.35 : 1);
      f.stamina = Math.max(0.25, f.stamina - dt * 0.13);
    }
    f.slackT = 0;
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { f.reelClickT = 0.14; world.events.push('reel'); }
  } else {
    f.tension -= TENSION.relaxRate * dt;
    if (f.surging) f.distance += dt * 0.045 * strength;
    f.slackT += dt;
  }
  f.tension = Math.max(0, Math.min(1.12, f.tension));
  f.distance = Math.min(1.08, f.distance);
  if (f.tension >= 1) return loseFish(world, 'The line snapped! Release during surges to bleed tension.');
  if (f.distance >= 1.08) return loseFish(world, 'It ran the spool empty and shook the hook.');
  if (f.slackT > 3.2) return loseFish(world, 'Too much slack — it spat the hook and left.');
  if (f.distance <= 0) landFish(world);
}

function loseFish(world, why) {
  world.phase = 'idle'; world.fight = null; world.wait = null; world.escaped += 1;
  toast(world, why);
  world.message = 'Hold SPACE or mouse to charge your next cast.';
  world.events.push('escape');
  maybeEndDay(world);
}

function landFish(world) {
  const caught = makeCatch(world.rng, world.fight.species);
  const species = speciesById(caught.speciesId);
  const record = world.dex[caught.speciesId] || { count: 0, bestKg: 0 };
  const isNew = record.count === 0;
  const isRecord = caught.kg > record.bestKg;
  record.count += 1; record.bestKg = Math.max(record.bestKg, caught.kg);
  world.dex[caught.speciesId] = record;
  const entry = { ...caught, minute: world.minute, spotId: spot(world).id, sold: false };
  world.creel.push(entry);
  world.log.push(entry);
  world.caught += 1;
  world.bestValue = Math.max(world.bestValue, caught.value);
  world.lastCatch = { ...caught, isNew, isRecord };
  world.phase = 'caught'; world.fight = null; world.wait = null;
  world.message = `${species.name} landed! Press SPACE to keep fishing.`;
  splash(world, 470, 560, 34);
  world.events.push(caught.trophy || species.rarity >= 4 ? 'trophy' : 'catch');
}

// --- Day cycle -------------------------------------------------------------
function maybeEndDay(world) {
  if (world.minute >= DAY.endMinute && world.phase === 'idle') {
    world.mode = 'dayend';
    world.events.push('dayend');
  }
}

export function nextDay(world) {
  // Anything still in the creel sells at the dockside table overnight.
  for (const entry of world.creel) entry.sold = true;
  const total = creelValue(world);
  world.coins += total; world.earnedTotal += total;
  world.creel = [];
  world.day += 1;
  world.minute = DAY.startMinute;
  world.log = [];
  world.mode = 'play'; world.phase = 'idle';
  world.message = `Day ${world.day} on the lake. Goal: ${DAY.goalCoins} coins earned by day ${DAY.goalDays}.`;
  seedShadows(world);
}

export const goalMet = (world) => world.earnedTotal >= DAY.goalCoins;

// --- Particles and ripples (purely cosmetic, driven by real events) --------
export function splash(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y, vx: range(world.rng, -90, 90), vy: range(world.rng, -190, -40),
      life: range(world.rng, 0.35, 0.8), size: range(world.rng, 2, 5),
    });
  }
  world.ripples.push({ x, y, r: 6, life: 1 });
}

// --- Main step -------------------------------------------------------------
export function updateWorld(world, dt) {
  world.t += dt;
  world.toastT = Math.max(0, world.toastT - dt);
  for (const s of world.shadows) {
    s.x += s.speed * dt;
    if (s.x < 560) s.speed = Math.abs(s.speed);
    if (s.x > 1230) s.speed = -Math.abs(s.speed);
  }
  world.particles = world.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of world.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  world.ripples = world.ripples.filter((r) => (r.life -= dt * 0.7) > 0);
  for (const r of world.ripples) r.r += dt * 46;
  if (world.mode !== 'play') return;

  if (world.phase === 'charging') {
    world.charge += world.chargeDir * dt / CAST.chargeSeconds;
    if (world.charge >= 1) { world.charge = 1; world.chargeDir = -1; }
    if (world.charge <= 0.08 && world.chargeDir < 0) { world.charge = 0.08; world.chargeDir = 1; }
  } else if (world.phase === 'casting') {
    const b = world.bobber;
    b.t += dt / 0.72;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.toX - b.fromX) * t;
    b.y = b.fromY + (b.toY - b.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) { b.x = b.toX; b.y = b.toY; landBobber(world); }
  } else if (world.phase === 'waiting') {
    const w = world.wait;
    w.t += dt;
    w.dipT = Math.max(0, w.dipT - dt);
    if (w.nibbleIndex < w.nibbles.length && w.t >= w.nibbles[w.nibbleIndex]) {
      w.nibbleIndex += 1; w.dipT = 0.4;
      world.ripples.push({ x: world.bobber.x, y: world.bobber.y, r: 4, life: 0.8 });
      world.events.push('nibble');
    }
    if (w.t >= w.biteAt) startBite(world);
  } else if (world.phase === 'bite') {
    world.wait.window -= dt;
    if (world.wait.window <= 0) loseFish(world, 'It felt the hook and left. Strike on the plunge!');
  } else if (world.phase === 'reeling') {
    updateFight(world, dt);
  }
}

// Fish position while fighting: from the cast point toward the dock.
export function fightFishPos(world) {
  const f = world.fight;
  const startX = world.bobber.toX || 950;
  const startY = world.bobber.toY || 540;
  const x = 470 + (startX - 470) * Math.max(0, f.distance);
  const y = 566 + (startY - 566) * Math.max(0, f.distance);
  const leap = f.leapT > 0 ? Math.sin((0.55 - f.leapT) / 0.55 * Math.PI) * 86 : 0;
  return { x, y: y - leap, leap };
}

export { chance };
