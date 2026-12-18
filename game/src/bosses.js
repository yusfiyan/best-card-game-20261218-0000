// Three boss phases with deterministic, telegraphed intent cycles.
// The next intent is always visible one turn ahead so the player
// can choose to attack, shield, or trade against it.

export const BOSS_PHASES = [
  {
    phase: 1,
    name: 'Penjaga',
    title: 'HEARTH WARDEN',
    maxHp: 20,
    intents: [
      { type: 'attack', amount: 4, label: 'ATTACK 4' },
      { type: 'attack', amount: 5, label: 'ATTACK 5' },
      { type: 'defend', amount: 3, label: 'DEFEND +3' },
      { type: 'attack', amount: 6, label: 'ATTACK 6' },
    ],
  },
  {
    phase: 2,
    name: 'Pawang',
    title: 'EMBER TAMER',
    maxHp: 30,
    intents: [
      { type: 'attack', amount: 6, label: 'ATTACK 6' },
      { type: 'reset-streak', amount: 0, label: 'RESET STREAK' },
      { type: 'attack', amount: 7, label: 'ATTACK 7' },
      { type: 'defend', amount: 5, label: 'DEFEND +5' },
      { type: 'attack', amount: 8, label: 'ATTACK 8' },
    ],
  },
  {
    phase: 3,
    name: 'Raksasa Bara',
    title: 'EMBER GIANT',
    maxHp: 45,
    intents: [
      { type: 'attack', amount: 9, label: 'ATTACK 9' },
      { type: 'burn-deck', amount: 2, label: 'BURN 2 DECK' },
      { type: 'attack', amount: 11, label: 'ATTACK 11' },
      { type: 'defend', amount: 6, label: 'DEFEND +6' },
      { type: 'attack', amount: 13, label: 'ATTACK 13' },
      { type: 'rest', amount: 0, label: 'TIRED' },
    ],
  },
];

export function bossForPhase(phase) {
  return BOSS_PHASES[phase - 1];
}

// Each boss opens its phase behind a small shield, two less than
// its defend intent, so the first hits of a phase are absorbed.
export function startingShieldForPhase(phase) {
  const defend = bossForPhase(phase).intents.find((i) => i.type === 'defend');
  return defend ? Math.max(0, defend.amount - 2) : 0;
}

export function intentForTurn(phase, turnIndex) {
  const boss = bossForPhase(phase);
  return boss.intents[turnIndex % boss.intents.length];
}

export function intentShortLabel(intent) {
  if (!intent) return '—';
  if (intent.type === 'attack') return `ATTACK ${intent.amount}`;
  if (intent.type === 'defend') return `DEFEND +${intent.amount}`;
  if (intent.type === 'reset-streak') return 'RESET STREAK';
  if (intent.type === 'burn-deck') return `BURN ${intent.amount} DECK`;
  return 'TIRED';
}
