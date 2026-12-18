// Screenshot staging: builds exact mid-game states through the
// engine's own state shape so screenshots are real renders of
// the shipped code at its most complete (duel, title, draft,
// victory). Used via ?shot=cover|title|draft|victory&seed=7.

import { buildStartingDeck, buildRewardCards, buildSuitCards } from './cards.js';
import { eventByKey } from './events.js';
import { createRun, computeScore } from './engine.js';
import { createUiState } from './input.js';

function suitCard(suit, value) {
  return buildSuitCards().find((c) => c.suit === suit && c.value === value);
}

function rewardCard(key) {
  return buildRewardCards().find((c) => c.reward === key);
}

function actionCard(key) {
  return buildStartingDeck().find((c) => c.action === key);
}

function deckOfSize(state, size, excludeIds) {
  const pool = buildStartingDeck().filter((c) => !excludeIds.includes(c.id));
  state.deck = pool.slice(0, size);
  state.discard = pool.slice(size, size + 6);
  state.burned = 5;
}

export function stageCoverShot(seed) {
  const state = createRun(seed);
  state.phase = 2;
  state.event = eventByKey('wind');
  state.phaseTurn = 2;
  state.turn = 6;
  state.playerHp = 18;
  state.shield = 4;
  state.shieldTurns = 1;
  state.bossHp = 18;
  state.bossShield = 0;
  const chain = [suitCard('Flame', 9), suitCard('Flame', 7), suitCard('Flame', 8), suitCard('Flame', 6)];
  state.chainCards = chain;
  state.streakSuit = 'Flame';
  state.streakCount = 4;
  state.reachedX5ThisTurn = true;
  state.playsThisTurn = 3;
  state.hand = [
    suitCard('Spark', 9),
    suitCard('Coal', 8),
    suitCard('Flame', 5),
    actionCard('bellows'),
    actionCard('ember-heart'),
  ];
  const used = [...chain, ...state.hand].map((c) => c.id);
  deckOfSize(state, 23, used);
  state.stats = { totalDamage: 64, bestStreakCount: 4, bestMultiplier: 5, turnsTaken: 5 };
  state.log = [
    'Phase 2: EMBER TAMER wakes. Event: WIND.',
    'Flame 8 hits for 40 (streak x5). Streak burns deck: 2 cards burned.',
    'Pawang attacks 6 (4 shielded).',
    'Embers cool: streak down to 3.',
  ];
  state.fx = [{ type: 'boss-hit', amount: 30, absorbed: 0 }];
  const ui = createUiState();
  ui.screen = 'game';
  return { state, ui };
}

export function stageTitleShot(seed) {
  const state = createRun(seed);
  const ui = createUiState();
  ui.screen = 'title';
  return { state, ui };
}

export function stageDraftShot(seed) {
  const state = createRun(seed);
  state.status = 'draft';
  state.phase = 1;
  state.event = eventByKey('festival');
  state.playerHp = 19;
  state.bossHp = 0;
  state.draftOptions = [rewardCard('wild-ember'), rewardCard('twin-flame'), rewardCard('phoenix-ash')];
  state.hand = [suitCard('Smoke', 7), suitCard('Spark', 4), actionCard('kindle')];
  deckOfSize(state, 41, state.hand.map((c) => c.id));
  state.stats = { totalDamage: 27, bestStreakCount: 3, bestMultiplier: 3, turnsTaken: 3 };
  state.log = ['Phase 1 cleared. Draft 1 of 3.'];
  const ui = createUiState();
  ui.screen = 'game';
  return { state, ui };
}

export function stageVictoryShot(seed) {
  const state = createRun(seed);
  state.status = 'won';
  state.phase = 3;
  state.event = eventByKey('ember-storm');
  state.playerHp = 7;
  state.bossHp = 0;
  state.hand = [suitCard('Coal', 6), suitCard('Smoke', 3)];
  deckOfSize(state, 7, state.hand.map((c) => c.id));
  state.stats = { totalDamage: 128, bestStreakCount: 5, bestMultiplier: 5, turnsTaken: 11 };
  state.log = ['The Ember Giant falls. The ledger balances.'];
  const ui = createUiState();
  ui.screen = 'game';
  return { state, ui };
}

export function stageShot(name, seed) {
  if (name === 'cover') return stageCoverShot(seed);
  if (name === 'draft') return stageDraftShot(seed);
  if (name === 'victory') return stageVictoryShot(seed);
  return stageTitleShot(seed);
}

export function stagedScore(state) {
  return computeScore(state);
}
