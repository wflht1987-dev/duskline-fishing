// Screenshot scenes behind ?shot=cover|fight|catch|log. Each stages a real
// world state (real species, catches, gear and ledger) and lets the normal
// renderer draw it, so the frame is what the game itself looks like.
import { speciesById, makeCatch } from './species.js';

function addCatch(world, speciesId, minute, sold = false) {
  const species = speciesById(speciesId);
  let caught = makeCatch(world.rng, species);
  // Re-roll small fry so the staged ledger shows a day worth bragging about.
  for (let i = 0; i < 6 && caught.kg < (species.kg[0] + species.kg[1]) / 2; i += 1) {
    caught = makeCatch(world.rng, species);
  }
  const entry = { ...caught, minute, spotId: 'pines', sold };
  world.log.push(entry);
  if (!sold) world.creel.push(entry);
  const record = world.dex[speciesId] || { count: 0, bestKg: 0 };
  record.count += 1; record.bestKg = Math.max(record.bestKg, caught.kg);
  world.dex[speciesId] = record;
  world.caught += 1;
  return entry;
}

function seasonedAngler(world) {
  world.day = 2;
  world.coins = 412;
  world.earnedTotal = 1180;
  world.gear = { rod: 1, bait: 1, line: 1, lantern: 1 };
  world.spotIndex = 1;
  addCatch(world, 'perch', 17 * 60 + 6, true);
  addCatch(world, 'dace', 17 * 60 + 42, true);
  addCatch(world, 'trout', 18 * 60 + 18, true);
  addCatch(world, 'carp', 18 * 60 + 54);
  addCatch(world, 'pike', 19 * 60 + 12);
  addCatch(world, 'catfish', 19 * 60 + 30);
}

function startFight(world, speciesId, tension) {
  world.bobber = { x: 980, y: 528, fromX: 512, fromY: 296, toX: 980, toY: 528, t: 1, dip: 0 };
  world.zone = { id: 'far', name: 'Deep channel', rarityBoost: 0.9 };
  world.phase = 'reeling';
  world.fight = {
    species: speciesById(speciesId), distance: 0.8, tension, stamina: 0.68,
    surgeT: 1.4, surging: false, telegraph: false, slackT: 0, leapT: 0.34, reelClickT: 0,
  };
}

export function stageShot(world, name) {
  seasonedAngler(world);
  world.minute = 19 * 60 + 24; // dusk: the lake at its best
  if (name === 'cover') {
    world.mode = 'title';
    startFight(world, 'pike', 0.55);
  } else if (name === 'fight') {
    world.mode = 'play';
    startFight(world, 'trout', 0.58);
    world.message = 'Hooked a Copper Trout! Hold to reel — release when it surges!';
  } else if (name === 'catch') {
    world.mode = 'play';
    world.minute = 19 * 60 + 52;
    const entry = addCatch(world, 'koi', world.minute);
    world.phase = 'caught';
    world.lastCatch = { ...entry, isNew: true, isRecord: true, trophy: true };
    world.message = 'Moon Koi landed! Press SPACE to keep fishing.';
  } else if (name === 'log') {
    world.mode = 'journal';
    world.minute = 19 * 60 + 40;
    addCatch(world, 'koi', 19 * 60 + 36);
    addCatch(world, 'trout', 19 * 60 + 40);
  }
  world.t = 12.5; // settle animations at a photogenic moment
  return world;
}
