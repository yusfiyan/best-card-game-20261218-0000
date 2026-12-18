// Twelve event cards. One event is active per boss phase and is
// picked deterministically from the run seed, so a seed always
// tells the same three-phase story.

export const EVENT_CARDS = [
  { key: 'wind', name: 'WIND', rule: 'Streak needs 3 cards. Deck burns 2x per streak card.' },
  { key: 'rain', name: 'RAIN', rule: 'Flame -2 (min 1). Smoke +2.' },
  { key: 'festival', name: 'FESTIVAL', rule: 'Draft this phase is 1-of-4.' },
  { key: 'drought', name: 'DROUGHT', rule: 'Shield lasts 2 turns.' },
  { key: 'updraft', name: 'UPDRAFT', rule: 'Spark cards draw 1 extra card.' },
  { key: 'cold-snap', name: 'COLD SNAP', rule: 'Streak caps at x3. Streak burns no deck.' },
  { key: 'market-day', name: 'MARKET DAY', rule: 'One free Swap Spark trade each turn.' },
  { key: 'ashfall', name: 'ASHFALL', rule: 'Both sides lose 1 HP each turn.' },
  { key: 'long-night', name: 'LONG NIGHT', rule: 'Hand size 6. Draw only 1 per turn.' },
  { key: 'ember-storm', name: 'EMBER STORM', rule: 'Each streak card adds +0-3 random damage.' },
  { key: 'quiet-hearth', name: 'QUIET HEARTH', rule: 'Ember Heart heals 6 HP.' },
  { key: 'last-light', name: 'LAST LIGHT', rule: 'Below 8 HP, all values +2.' },
];

export function eventByKey(key) {
  return EVENT_CARDS.find((e) => e.key === key) || EVENT_CARDS[0];
}

// Deterministic pick: seed and phase choose the event index.
export function eventForPhase(seed, phase) {
  const n = Math.abs(Math.floor(seed * 31 + phase * 17 + 7));
  return EVENT_CARDS[n % EVENT_CARDS.length];
}

export function eventForPhaseKey(key) {
  return eventByKey(key);
}
