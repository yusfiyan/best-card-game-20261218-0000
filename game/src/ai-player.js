// A simple AI player used for balance simulations and for staging
// screenshots. It reads the telegraphed intent, keeps a streak
// alive when it can, shields against heavy attacks, and drafts
// the strongest reward on offer.

import {
  MAX_PLAYS_PER_TURN,
  currentIntent,
  effectiveCardValue,
  playCard,
  discardForShield,
  swapCards,
  endPlayerTurn,
  chooseDraft,
  draftChoices,
} from './engine.js';

function damageCardsInHand(state) {
  return state.hand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => card.kind !== 'action');
}

function bestStreakPlay(state) {
  const options = damageCardsInHand(state);
  if (options.length === 0) return null;
  const continuing = options.filter(
    ({ card }) => state.streakSuit && (card.suit === state.streakSuit || card.suit === 'Wild'),
  );
  const pool = continuing.length > 0 ? continuing : options;
  pool.sort((a, b) => effectiveCardValue(state, b.card) - effectiveCardValue(state, a.card));
  return pool[0];
}

function weakestHandCard(state) {
  let best = null;
  state.hand.forEach((card, index) => {
    const value = card.kind === 'action' ? 1 : effectiveCardValue(state, card);
    if (!best || value < best.value) best = { card, index, value };
  });
  return best;
}

export function chooseAiMove(state) {
  if (state.status === 'draft') {
    const options = draftChoices(state);
    let pick = 0;
    options.forEach((card, index) => {
      if (card.value > options[pick].value) pick = index;
    });
    return { type: 'draft', index: pick };
  }
  if (state.status !== 'playing') return { type: 'none' };
  if (state.playsThisTurn >= MAX_PLAYS_PER_TURN) return { type: 'end-turn' };

  const intent = currentIntent(state);
  const heartIndex = state.hand.findIndex((c) => c.action === 'ember-heart');
  if (state.playerHp <= 9 && heartIndex >= 0) return { type: 'play', index: heartIndex };

  const bellowsIndex = state.hand.findIndex((c) => c.action === 'bellows');
  const streakPlay = bestStreakPlay(state);
  if (bellowsIndex >= 0 && streakPlay && effectiveCardValue(state, streakPlay.card) >= 6 && !state.bellowsPending) {
    return { type: 'play', index: bellowsIndex };
  }

  const bankedIndex = state.hand.findIndex((c) => c.action === 'banked-coal');
  if (intent.type === 'attack' && intent.amount >= 7 && state.shield < intent.amount) {
    if (bankedIndex >= 0) return { type: 'play', index: bankedIndex };
    const weak = weakestHandCard(state);
    if (weak && state.playsThisTurn === MAX_PLAYS_PER_TURN - 1) {
      return { type: 'shield', index: weak.index };
    }
  }

  if (streakPlay) return { type: 'play', index: streakPlay.index };

  const kindleIndex = state.hand.findIndex((c) => c.action === 'kindle');
  if (kindleIndex >= 0) return { type: 'play', index: kindleIndex };
  if (bankedIndex >= 0) return { type: 'play', index: bankedIndex };
  if (heartIndex >= 0 && state.playerHp < 24) return { type: 'play', index: heartIndex };

  const swapIndex = state.hand.findIndex((c) => c.action === 'swap-spark');
  if (swapIndex >= 0 && state.hand.length >= 4) {
    const sorted = state.hand
      .map((card, index) => ({ card, index }))
      .filter(({ index }) => index !== swapIndex)
      .sort((a, b) => effectiveCardValue(state, a.card) - effectiveCardValue(state, b.card));
    return { type: 'swap', indexA: sorted[0].index, indexB: sorted[1].index };
  }
  return { type: 'end-turn' };
}

export function applyAiMove(state, move) {
  if (move.type === 'draft') return chooseDraft(state, move.index);
  if (move.type === 'play') return playCard(state, move.index);
  if (move.type === 'shield') return discardForShield(state, move.index);
  if (move.type === 'swap') return swapCards(state, move.indexA, move.indexB);
  if (move.type === 'end-turn') return endPlayerTurn(state);
  return { ok: false, reason: 'no-move' };
}

// Plays one full run with the AI. Returns when the run is won,
// lost, or the turn guard trips (which would signal a soft lock).
export function playAiRun(state, maxTurns = 200) {
  let guard = 0;
  while ((state.status === 'playing' || state.status === 'draft') && guard < maxTurns * 12) {
    guard += 1;
    const move = chooseAiMove(state);
    const result = applyAiMove(state, move);
    if (!result.ok) {
      if (state.status === 'playing') endPlayerTurn(state);
      else break;
    }
    if (state.stats.turnsTaken >= maxTurns && state.status === 'playing') break;
  }
  return state;
}
