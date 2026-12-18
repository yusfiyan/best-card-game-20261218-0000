// EMBER LEDGER engine: pure game rules with no DOM access.
// The same module runs in the browser and in Node simulations,
// so balance numbers measured headless match the shipped game.

import { buildStartingDeck, buildRewardCards } from './cards.js';
import { bossForPhase, intentForTurn, startingShieldForPhase } from './bosses.js';
import { eventForPhase } from './events.js';

export const PLAYER_MAX_HP = 24;
export const MAX_PLAYS_PER_TURN = 3;
export const MAX_HAND = 10;

export function makeRng(seed) {
  let a = (Math.floor(Math.abs(seed)) || 1) >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWith(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function handSizeForEvent(eventKey) {
  return eventKey === 'long-night' ? 6 : 5;
}

export function drawsPerTurnForEvent(eventKey) {
  return eventKey === 'long-night' ? 1 : 2;
}

export function streakMultiplier(streakCount, eventKey) {
  if (streakCount <= 1) return 1;
  if (eventKey === 'cold-snap') return streakCount >= 3 ? 3 : 2;
  if (eventKey === 'wind') return streakCount >= 3 ? 5 : 2;
  if (streakCount >= 4) return 5;
  if (streakCount === 3) return 3;
  return 2;
}

export function streakBurnForEvent(eventKey) {
  if (eventKey === 'cold-snap') return 0;
  if (eventKey === 'wind') return 2;
  return 1;
}

export function effectiveCardValue(state, card) {
  let value = card.value;
  if (state.event.key === 'rain') {
    if (card.suit === 'Flame') value = Math.max(1, value - 2);
    if (card.suit === 'Smoke') value += 2;
  }
  if (state.event.key === 'last-light' && state.playerHp < 8) value += 2;
  return Math.max(0, value);
}

export function shieldValueOf(state, card) {
  const base = effectiveCardValue(state, card);
  return base > 0 ? base : 2;
}

function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 8) state.log.shift();
}

export function createRun(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    status: 'playing',
    loseReason: '',
    phase: 1,
    event: eventForPhase(seed, 1),
    bossHp: bossForPhase(1).maxHp,
    bossShield: startingShieldForPhase(1),
    phaseTurn: 0,
    turn: 1,
    playerHp: PLAYER_MAX_HP,
    shield: 0,
    shieldTurns: 0,
    deck: shuffleWith(rng, buildStartingDeck()),
    rewardPool: shuffleWith(rng, buildRewardCards()),
    hand: [],
    table: [],
    discard: [],
    burned: 0,
    streakSuit: null,
    streakCount: 0,
    chainCards: [],
    reachedX5ThisTurn: false,
    playsThisTurn: 0,
    bellowsPending: false,
    slowBurnPending: 0,
    freeSwapUsed: false,
    draftOptions: [],
    fx: [],
    log: [],
    stats: { totalDamage: 0, bestStreakCount: 0, bestMultiplier: 1, turnsTaken: 0 },
  };
  drawCards(state, handSizeForEvent(state.event.key), true);
  logLine(state, `Phase 1: ${bossForPhase(1).title} wakes. Event: ${state.event.name}.`);
  return state;
}

// Draws cards from the deck into the hand. A required draw from an
// empty deck loses the run; optional bonus draws may pass soft=true.
export function drawCards(state, count, required = true) {
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (state.hand.length >= MAX_HAND) break;
    if (state.deck.length === 0) {
      if (required) {
        state.status = 'lost';
        state.loseReason = 'The deck ran dry. The ledger closes.';
      }
      break;
    }
    state.hand.push(state.deck.pop());
    drawn += 1;
  }
  return drawn;
}

function millDeck(state, count, why) {
  let milled = 0;
  for (let i = 0; i < count && state.deck.length > 0; i += 1) {
    state.discard.push(state.deck.pop());
    state.burned += 1;
    milled += 1;
  }
  if (milled > 0) logLine(state, `${why}: ${milled} deck card${milled > 1 ? 's' : ''} burned.`);
  return milled;
}

function applyDamageToBoss(state, rawDamage, sourceLabel) {
  const absorbed = Math.min(state.bossShield, rawDamage);
  state.bossShield -= absorbed;
  const hpDamage = rawDamage - absorbed;
  state.bossHp = Math.max(0, state.bossHp - hpDamage);
  state.stats.totalDamage += rawDamage;
  state.fx.push({ type: 'boss-hit', amount: rawDamage, absorbed });
  logLine(state, `${sourceLabel} hits for ${rawDamage}${absorbed ? ` (${absorbed} shielded)` : ''}.`);
  return hpDamage;
}

function healPlayer(state, amount, sourceLabel) {
  const before = state.playerHp;
  state.playerHp = Math.min(PLAYER_MAX_HP, state.playerHp + amount);
  const healed = state.playerHp - before;
  if (healed > 0) {
    state.fx.push({ type: 'heal', amount: healed });
    logLine(state, `${sourceLabel} restores ${healed} HP.`);
  }
  return healed;
}

function addShield(state, amount, sourceLabel) {
  state.shield += amount;
  state.shieldTurns = state.event.key === 'drought' ? 2 : 1;
  state.fx.push({ type: 'shield', amount });
  logLine(state, `${sourceLabel}: shield ${state.shield}.`);
}

function streakSuitOf(state, card) {
  if (card.suit === 'Wild') {
    return state.streakSuit && state.streakSuit !== 'Wild' ? state.streakSuit : 'Wild';
  }
  return card.suit;
}

function advanceStreak(state, card) {
  const suit = streakSuitOf(state, card);
  const increment = card.reward === 'twin-flame' ? 2 : 1;
  if (state.streakSuit === 'Wild' && suit !== 'Wild') {
    state.streakSuit = suit;
    state.streakCount += increment;
    state.chainCards.push(card);
  } else if (state.streakSuit === suit) {
    state.streakCount += increment;
    state.chainCards.push(card);
  } else {
    state.streakSuit = suit;
    state.streakCount = increment;
    state.chainCards = [card];
  }
  state.stats.bestStreakCount = Math.max(state.stats.bestStreakCount, state.streakCount);
  const multiplier = streakMultiplier(state.streakCount, state.event.key);
  state.stats.bestMultiplier = Math.max(state.stats.bestMultiplier, multiplier);
  if (multiplier === 5) state.reachedX5ThisTurn = true;
  return multiplier;
}

// Embers cool between turns: the streak loses one link at the end
// of each player turn, and a streak that reached x5 is spent.
// Keeping a chain alive means feeding it the same suit every turn.
function coolStreak(state) {
  if (state.streakCount <= 0) return;
  if (state.reachedX5ThisTurn) {
    state.streakSuit = null;
    state.streakCount = 0;
    state.chainCards = [];
    logLine(state, 'The x5 streak is spent. The chain breaks.');
    return;
  }
  state.streakCount -= 1;
  if (state.streakCount <= 0) {
    state.streakSuit = null;
    state.chainCards = [];
  } else {
    state.chainCards = state.chainCards.slice(state.chainCards.length - state.streakCount);
    logLine(state, `Embers cool: streak down to ${state.streakCount}.`);
  }
}

function playDamageCard(state, card) {
  let value = effectiveCardValue(state, card);
  if (state.bellowsPending) {
    value *= 2;
    state.bellowsPending = false;
    logLine(state, 'Bellows doubles the card value.');
  }
  const multiplier = advanceStreak(state, card);
  let damage = value * multiplier;
  if (state.streakCount >= 2) {
    millDeck(state, streakBurnForEvent(state.event.key), 'Streak burns deck');
    if (state.event.key === 'ember-storm') {
      const bonus = Math.floor(state.rng() * 4);
      damage += bonus;
      if (bonus > 0) logLine(state, `Ember Storm adds +${bonus}.`);
    }
  }
  state.table.push({ card, multiplier, damage });
  applyDamageToBoss(state, damage, card.name);
  if (card.reward === 'slow-burn') {
    state.slowBurnPending += 3;
    logLine(state, 'Slow Burn smoulders: boss burns 3 at turn end.');
  }
  if (card.reward === 'phoenix-ash' && multiplier === 5) {
    healPlayer(state, 5, 'Phoenix Ash');
  }
  if (state.event.key === 'updraft' && card.suit === 'Spark') {
    drawCards(state, 1, false);
    logLine(state, 'Updraft: Spark draws 1 extra card.');
  }
}

function playActionCard(state, card) {
  state.table.push({ card, multiplier: 1, damage: 0 });
  if (card.action === 'kindle') {
    drawCards(state, 2, true);
    logLine(state, 'Kindle draws 2. Streak holds.');
  } else if (card.action === 'banked-coal') {
    addShield(state, 4, 'Banked Coal');
  } else if (card.action === 'bellows') {
    state.bellowsPending = true;
    logLine(state, 'Bellows: next card x2 value.');
  } else if (card.action === 'ember-heart') {
    healPlayer(state, state.event.key === 'quiet-hearth' ? 6 : 3, 'Ember Heart');
    if (state.hand.length > 0) {
      const idx = Math.floor(state.rng() * state.hand.length);
      const [lost] = state.hand.splice(idx, 1);
      state.discard.push(lost);
      logLine(state, `Ember Heart discards ${lost.name}.`);
    }
  }
}

// Plays the hand card at handIndex. Swap Spark is played through
// swapCards instead, because it needs two chosen hand cards.
export function playCard(state, handIndex) {
  if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
  if (state.playsThisTurn >= MAX_PLAYS_PER_TURN) return { ok: false, reason: 'no-plays-left' };
  const card = state.hand[handIndex];
  if (!card) return { ok: false, reason: 'no-card' };
  if (card.action === 'swap-spark') return { ok: false, reason: 'needs-swap' };
  state.hand.splice(handIndex, 1);
  state.playsThisTurn += 1;
  if (card.kind === 'action') playActionCard(state, card);
  else playDamageCard(state, card);
  state.discard.push(card);
  if (state.status === 'playing' && state.bossHp <= 0) onBossDefeated(state);
  return { ok: true, card };
}

// Trades two hand cards for one card from the deck. Playing the
// Swap Spark card costs a play; Market Day grants one free trade.
export function swapCards(state, indexA, indexB, options = {}) {
  if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
  const free = options.free === true && state.event.key === 'market-day' && !state.freeSwapUsed;
  if (!free && state.playsThisTurn >= MAX_PLAYS_PER_TURN) return { ok: false, reason: 'no-plays-left' };
  if (indexA === indexB) return { ok: false, reason: 'same-card' };
  const cardA = state.hand[indexA];
  const cardB = state.hand[indexB];
  if (!cardA || !cardB) return { ok: false, reason: 'no-card' };
  if (state.deck.length === 0) return { ok: false, reason: 'deck-empty' };
  const sparkIndex = state.hand.findIndex((c) => c.action === 'swap-spark');
  if (!free && sparkIndex === -1) return { ok: false, reason: 'no-swap-spark' };
  const removed = [indexA, indexB].sort((a, b) => b - a);
  for (const idx of removed) {
    state.discard.push(state.hand[idx]);
    state.hand.splice(idx, 1);
  }
  if (!free) {
    const sparkNow = state.hand.findIndex((c) => c.action === 'swap-spark');
    if (sparkNow >= 0) {
      state.discard.push(state.hand[sparkNow]);
      state.hand.splice(sparkNow, 1);
      state.table.push({ card: state.discard[state.discard.length - 1], multiplier: 1, damage: 0 });
    }
    state.playsThisTurn += 1;
  } else {
    state.freeSwapUsed = true;
  }
  const drawn = state.deck.pop();
  state.hand.push(drawn);
  logLine(state, `Swap: traded 2 cards for ${drawn.name}.`);
  return { ok: true, drawn };
}

export function discardForShield(state, handIndex) {
  if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
  if (state.playsThisTurn >= MAX_PLAYS_PER_TURN) return { ok: false, reason: 'no-plays-left' };
  const card = state.hand[handIndex];
  if (!card) return { ok: false, reason: 'no-card' };
  state.hand.splice(handIndex, 1);
  state.playsThisTurn += 1;
  state.discard.push(card);
  state.table.push({ card, multiplier: 1, damage: 0, shielded: true });
  addShield(state, shieldValueOf(state, card), `Shield discard ${card.name}`);
  return { ok: true, card };
}

export function currentIntent(state) {
  return intentForTurn(state.phase, state.phaseTurn);
}

export function resolveBossIntent(state) {
  const intent = currentIntent(state);
  const boss = bossForPhase(state.phase);
  if (intent.type === 'attack') {
    const absorbed = Math.min(state.shield, intent.amount);
    state.shield -= absorbed;
    const hpDamage = intent.amount - absorbed;
    state.playerHp = Math.max(0, state.playerHp - hpDamage);
    state.fx.push({ type: 'player-hit', amount: intent.amount, absorbed });
    logLine(state, `${boss.name} attacks ${intent.amount}${absorbed ? ` (${absorbed} shielded)` : ''}.`);
  } else if (intent.type === 'defend') {
    state.bossShield += intent.amount;
    logLine(state, `${boss.name} defends: shield ${state.bossShield}.`);
  } else if (intent.type === 'reset-streak') {
    state.streakSuit = null;
    state.streakCount = 0;
    state.chainCards = [];
    state.fx.push({ type: 'streak-reset' });
    logLine(state, `${boss.name} scatters the embers: streak reset.`);
  } else if (intent.type === 'burn-deck') {
    millDeck(state, intent.amount, `${boss.name} burns deck`);
  } else {
    logLine(state, `${boss.name} is tired and does not attack.`);
  }
  if (state.slowBurnPending > 0 && state.bossHp > 0) {
    state.bossHp = Math.max(0, state.bossHp - state.slowBurnPending);
    state.stats.totalDamage += state.slowBurnPending;
    state.fx.push({ type: 'boss-hit', amount: state.slowBurnPending, absorbed: 0 });
    logLine(state, `Slow Burn sears ${boss.name} for ${state.slowBurnPending}.`);
    state.slowBurnPending = 0;
  }
  if (state.event.key === 'ashfall') {
    state.playerHp = Math.max(0, state.playerHp - 1);
    state.bossHp = Math.max(0, state.bossHp - 1);
    logLine(state, 'Ashfall: both sides lose 1 HP.');
  }
  return intent;
}

function onBossDefeated(state) {
  if (state.phase >= 3) {
    state.status = 'won';
    logLine(state, 'The Ember Giant falls. The ledger balances.');
    return;
  }
  state.status = 'draft';
  const count = state.event.key === 'festival' ? 4 : 3;
  state.draftOptions = state.rewardPool.slice(0, count);
  logLine(state, `Phase ${state.phase} cleared. Draft 1 of ${count}.`);
}

export function draftChoices(state) {
  return state.draftOptions;
}

export function chooseDraft(state, choiceIndex) {
  if (state.status !== 'draft') return { ok: false, reason: 'not-drafting' };
  const chosen = state.draftOptions[choiceIndex];
  if (!chosen) return { ok: false, reason: 'no-choice' };
  state.rewardPool = state.rewardPool.filter((c) => c.id !== chosen.id);
  state.deck = shuffleWith(state.rng, [...state.deck, chosen]);
  state.draftOptions = [];
  state.phase += 1;
  state.event = eventForPhase(state.seed, state.phase);
  state.bossHp = bossForPhase(state.phase).maxHp;
  state.bossShield = startingShieldForPhase(state.phase);
  state.phaseTurn = 0;
  state.streakSuit = null;
  state.streakCount = 0;
  state.chainCards = [];
  state.reachedX5ThisTurn = false;
  state.playsThisTurn = 0;
  state.table = [];
  state.slowBurnPending = 0;
  state.freeSwapUsed = false;
  state.status = 'playing';
  drawCards(state, drawsPerTurnForEvent(state.event.key), true);
  logLine(state, `${chosen.name} joins the deck. Phase ${state.phase}: ${bossForPhase(state.phase).title}. Event: ${state.event.name}.`);
  return { ok: true, chosen };
}

export function endPlayerTurn(state) {
  if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
  resolveBossIntent(state);
  state.stats.turnsTaken += 1;
  if (state.playerHp <= 0) {
    state.status = 'lost';
    state.loseReason = 'Your HP reached 0. The hearth goes cold.';
    return { ok: true };
  }
  if (state.bossHp <= 0) {
    onBossDefeated(state);
    return { ok: true };
  }
  if (state.shieldTurns > 0) {
    state.shieldTurns -= 1;
    if (state.shieldTurns === 0) state.shield = 0;
  }
  coolStreak(state);
  state.reachedX5ThisTurn = false;
  state.phaseTurn += 1;
  state.turn += 1;
  state.playsThisTurn = 0;
  state.table = [];
  state.freeSwapUsed = false;
  drawCards(state, drawsPerTurnForEvent(state.event.key), true);
  return { ok: true };
}

export function cardsLeftInRun(state) {
  return state.deck.length + state.hand.length;
}

export function computeScore(state) {
  const cardsLeft = cardsLeftInRun(state);
  return Math.max(
    0,
    state.stats.totalDamage * 10
      + state.playerHp * 25
      + cardsLeft * 15
      + state.stats.bestMultiplier * 100
      - state.stats.turnsTaken * 5,
  );
}
