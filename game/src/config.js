// Duskline tuning: canvas, clock, cast zones and the three fishing spots.
export const VIEW = { width: 1280, height: 720 };
export const HORIZON = 408;
export const ANGLER = { x: 292, feetY: 566, rodBaseX: 330, rodBaseY: 452 };
export const DAY = { startMinute: 16 * 60 + 30, endMinute: 21 * 60, castMinutes: 18, goalCoins: 1800, goalDays: 3 };
export const CAST = { minX: 600, maxX: 1170, nearY: 628, farY: 472, chargeSeconds: 1.15 };
export const TENSION = { safeMax: 0.72, dangerMax: 0.92, reelGain: 0.55, surgeGain: 0.85, relaxRate: 0.75 };

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1', depth: 'Shallow · warm',
    blurb: 'Small fish feed fast among the reeds. Forgiving bites, modest coin.',
    skyShift: 0, water: '#1d6f7a', accent: '#ffd166',
  },
  {
    id: 'pines', name: 'Sunken Pines', key: '2', depth: 'Mid-depth · snags',
    blurb: 'Trout and pike hunt the drowned trunks. Stronger runs, better prices.',
    skyShift: 1, water: '#175d72', accent: '#8be0c8',
  },
  {
    id: 'deep', name: 'Moonlit Deep', key: '3', depth: 'Deep · cold',
    blurb: 'Slow, heavy, valuable. The rare ones only rise as light fails.',
    skyShift: 2, water: '#123f63', accent: '#b7a6ff',
  },
];

export const PHASES = [
  { id: 'afternoon', name: 'Afternoon', until: 17 * 60 + 45 },
  { id: 'golden', name: 'Golden hour', until: 19 * 60 },
  { id: 'dusk', name: 'Dusk', until: 20 * 60 + 15 },
  { id: 'night', name: 'Night', until: 24 * 60 },
];

export function phaseAt(minute) {
  return PHASES.find((p) => minute < p.until) || PHASES[PHASES.length - 1];
}

export function clockLabel(minute) {
  const h = Math.floor(minute / 60);
  const m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Where a cast lands decides which water it fishes: short casts stay in the
// shallows, full-power casts reach the deep channel on the right.
export function zoneForPower(power) {
  if (power < 0.38) return { id: 'near', name: 'Near shallows', rarityBoost: 0 };
  if (power < 0.75) return { id: 'mid', name: 'Open water', rarityBoost: 0.6 };
  return { id: 'far', name: 'Deep channel', rarityBoost: 0.9 };
}

export const PALETTE = {
  ink: '#17202e', paper: '#fff6e3', cream: '#ffe9bd', gold: '#ffc857',
  coral: '#ff7a59', teal: '#2ec4b6', panel: 'rgba(18,24,38,0.88)',
  panelEdge: 'rgba(255,214,150,0.55)', good: '#57d977', warn: '#ffb340', bad: '#ff5252',
};
