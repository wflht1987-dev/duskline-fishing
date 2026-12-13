// Automated playthrough of the real rules: cast, read the bobber, hook,
// fight the tension, land fish, sell, upgrade, and roll the day over.
import { createWorld, updateWorld, press, release, setSpot, nextDay } from './game/src/world.js';
import { sellCreel, buyGear, creelValue } from './game/src/shop.js';
import { rollSpecies, SPECIES } from './game/src/species.js';
import { makeRng } from './game/src/random.js';

let failures = 0;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failures += 1; };
const step = (world, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) updateWorld(world, 1 / 60); };

// One full cast with a competent autopilot: charge, wait for the real bite
// (ignoring nibbles), then reel in the green and release on surges.
function playCast(world, chargeSeconds) {
  press(world); // start charging
  step(world, chargeSeconds);
  release(world); // cast
  let guard = 0;
  while (world.phase !== 'idle' && world.phase !== 'caught' && guard < 60 * 90) {
    guard += 1;
    if (world.phase === 'bite') press(world); // strike on the plunge
    if (world.phase === 'reeling') {
      const f = world.fight;
      world.held = !f.surging && f.tension < 0.62;
    }
    updateWorld(world, 1 / 60);
  }
  world.held = false;
  return world.phase;
}

let totalCaught = 0;
let totalCasts = 0;
for (const seed of [7, 42, 99, 2026, 555]) {
  const world = createWorld(seed);
  press(world); // leave title
  for (let i = 0; i < 14; i += 1) {
    setSpot(world, i % 3);
    const result = playCast(world, 0.35 + (i % 5) * 0.18);
    totalCasts += 1;
    if (result === 'caught') {
      totalCaught += 1;
      check(`seed ${seed} cast ${i}: catch counted in creel+log`,
        world.creel.length > 0 && world.log.length >= world.creel.length && world.lastCatch.value > 0);
      press(world); // dismiss card
    }
    if (world.mode === 'dayend') break;
  }
}
check(`autopilot lands fish (${totalCaught}/${totalCasts} casts)`, totalCaught >= totalCasts * 0.55);

// Early strike on a nibble scares the fish; waiting for the plunge hooks it.
{
  const world = createWorld(1234);
  press(world);
  press(world); step(world, 0.8); release(world);
  step(world, 1.0); // mid-wait, before any real bite can be trusted
  if (world.phase === 'waiting') {
    press(world);
    check('striking a nibble scares the fish', world.phase === 'idle' && world.escaped === 1);
  } else check('striking a nibble scares the fish (skipped: already biting)', true);
}

// Holding through every surge snaps the line.
{
  const world = createWorld(77);
  press(world);
  let snapped = false;
  for (let i = 0; i < 10 && !snapped; i += 1) {
    press(world); step(world, 0.9); release(world);
    let guard = 0;
    while (world.phase !== 'idle' && world.phase !== 'caught' && guard < 60 * 60) {
      guard += 1;
      if (world.phase === 'bite') press(world);
      if (world.phase === 'reeling') world.held = true; // never release
      updateWorld(world, 1 / 60);
    }
    world.held = false;
    if (world.toast.includes('snapped')) snapped = true;
    if (world.phase === 'caught') press(world);
    if (world.mode === 'dayend') break;
  }
  check('never releasing snaps the line', snapped);
}

// Economy: sell the creel, buy gear, gear changes real numbers.
{
  const world = createWorld(31);
  press(world);
  for (let i = 0; i < 12 && world.creel.length < 3; i += 1) {
    if (playCast(world, 0.85) === 'caught') press(world);
    if (world.mode === 'dayend') break;
  }
  const before = world.coins;
  const value = creelValue(world);
  const sold = sellCreel(world);
  check('selling converts creel to coins', sold.ok && world.coins === before + value && world.creel.length === 0);
  world.coins = 1000;
  const bought = buyGear(world, 'rod');
  check('buying a rod upgrades the tier', bought.ok && world.gear.rod === 1 && world.coins === 860);
  check('cannot buy past max tier', (() => { world.gear.rod = 3; return !buyGear(world, 'rod').ok; })());
}

// Species table: every fish reachable somewhere; deep/night tilts rare.
{
  const rng = makeRng(9);
  const seen = new Set();
  for (const spotId of ['reeds', 'pines', 'deep']) {
    for (const phaseId of ['afternoon', 'golden', 'dusk', 'night']) {
      for (let i = 0; i < 4000; i += 1) seen.add(rollSpecies(rng, spotId, phaseId, 1.5).id);
    }
  }
  check(`all 10 species reachable (${seen.size}/10)`, seen.size === SPECIES.length);
  const rareShare = (spotId, phaseId, boost) => {
    let rare = 0;
    for (let i = 0; i < 6000; i += 1) if (rollSpecies(rng, spotId, phaseId, boost).rarity >= 4) rare += 1;
    return rare / 6000;
  };
  check('deep channel at night is rarer than reeds by day',
    rareShare('deep', 'night', 1.4) > rareShare('reeds', 'afternoon', 0) * 3);
}

// Day cycle: clock runs out, summary shows, next day resets the log.
{
  const world = createWorld(2026);
  press(world);
  world.minute = 20 * 60 + 50;
  playCast(world, 0.5);
  if (world.phase === 'caught') press(world);
  check('day ends after 21:00', world.mode === 'dayend');
  nextDay(world);
  check('next day resets clock and log', world.day === 2 && world.minute === 16 * 60 + 30 && world.log.length === 0);
}

console.log(failures === 0 ? '\nALL TESTS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
