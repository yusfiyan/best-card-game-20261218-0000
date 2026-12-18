// EMBER LEDGER card roster: 54 cards in total.
// 36 suit cards (4 ember suits x values 1-9), 10 action cards,
// 8 reward cards that only enter the deck through the draft.
// The starting deck of a run holds the 46 suit + action cards.

export const SUITS = ['Flame', 'Coal', 'Spark', 'Smoke'];

export const SUIT_STYLE = {
  Flame: { color: '#ff7a1a', ink: '#3a1400', label: 'FLAME', shape: 'flame' },
  Coal: { color: '#2b2b33', ink: '#ffd9a0', label: 'COAL', shape: 'diamond' },
  Spark: { color: '#ffd21a', ink: '#3a2c00', label: 'SPARK', shape: 'bolt' },
  Smoke: { color: '#9aa3ad', ink: '#1c2228', label: 'SMOKE', shape: 'circle' },
  Wild: { color: '#ff4d6d', ink: '#2a0010', label: 'WILD', shape: 'star' },
  Action: { color: '#5a3d99', ink: '#f2eaff', label: 'ACTION', shape: 'rune' },
};

export function buildSuitCards() {
  const cards = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= 9; value += 1) {
      cards.push({
        id: `suit-${suit.toLowerCase()}-${value}`,
        kind: 'suit',
        suit,
        value,
        name: `${suit} ${value}`,
        text: `Deal ${value} fire. Chain ${suit} for streak.`,
      });
    }
  }
  return cards;
}

export function buildActionCards() {
  const kinds = [
    { key: 'kindle', name: 'Kindle', value: 0, text: 'Draw 2. Streak holds.' },
    { key: 'banked-coal', name: 'Banked Coal', value: 4, text: '+4 shield. Streak holds.' },
    { key: 'bellows', name: 'Bellows', value: 0, text: 'Next card x2 value.' },
    { key: 'swap-spark', name: 'Swap Spark', value: 0, text: 'Trade 2 hand cards for 1 from deck.' },
    { key: 'ember-heart', name: 'Ember Heart', value: 3, text: 'Heal 3 HP. Discard 1 random card.' },
  ];
  const cards = [];
  for (const kind of kinds) {
    for (let copy = 1; copy <= 2; copy += 1) {
      cards.push({
        id: `action-${kind.key}-${copy}`,
        kind: 'action',
        action: kind.key,
        suit: 'Action',
        value: kind.value,
        name: kind.name,
        text: kind.text,
      });
    }
  }
  return cards;
}

export function buildRewardCards() {
  const kinds = [
    { key: 'wild-ember', name: 'Wild Ember', value: 5, suit: 'Wild', text: 'Any suit. Value 5.' },
    { key: 'twin-flame', name: 'Twin Flame', value: 7, suit: 'Flame', text: 'Value 7. Counts streak twice.' },
    { key: 'slow-burn', name: 'Slow Burn', value: 3, suit: 'Coal', text: 'Value 3. Boss burns 3 at end of turn.' },
    { key: 'phoenix-ash', name: 'Phoenix Ash', value: 4, suit: 'Flame', text: 'Value 4. At streak x5 heal 5 HP.' },
  ];
  const cards = [];
  for (const kind of kinds) {
    for (let copy = 1; copy <= 2; copy += 1) {
      cards.push({
        id: `reward-${kind.key}-${copy}`,
        kind: 'reward',
        reward: kind.key,
        suit: kind.suit,
        value: kind.value,
        name: kind.name,
        text: kind.text,
      });
    }
  }
  return cards;
}

export function buildStartingDeck() {
  return [...buildSuitCards(), ...buildActionCards()];
}

export function cardValueForDisplay(card) {
  if (card.kind === 'action' && card.value === 0) return 'ACT';
  return String(card.value);
}
