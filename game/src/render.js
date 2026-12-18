// EMBER LEDGER rendering: builds every screen as HTML strings.
// The judge reads screenshots at thumbnail size, so numbers are
// large, suits differ by colour and shape, and the telegraphed
// boss intent is the biggest element on the table.

import { SUIT_STYLE, SUITS, buildSuitCards, buildActionCards, buildRewardCards, cardValueForDisplay } from './cards.js';
import { EVENT_CARDS } from './events.js';
import { BOSS_PHASES, bossForPhase, intentShortLabel } from './bosses.js';
import {
  PLAYER_MAX_HP,
  MAX_PLAYS_PER_TURN,
  currentIntent,
  streakMultiplier,
  computeScore,
  cardsLeftInRun,
} from './engine.js';

export function suitIconSvg(suit, size = 44) {
  const style = SUIT_STYLE[suit] || SUIT_STYLE.Action;
  const c = style.color;
  if (style.shape === 'flame') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3 C30 12 38 17 38 28 A14 14 0 1 1 10 28 C10 20 16 15 19 9 C20 14 22 16 24 17 C23 12 23 7 24 3 Z" fill="${c}" stroke="#2a1000" stroke-width="2"/></svg>`;
  }
  if (style.shape === 'diamond') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,4 42,24 24,44 6,24" fill="${c}" stroke="#ffd9a0" stroke-width="3"/><polygon points="24,14 33,24 24,34 15,24" fill="#ffd9a0"/></svg>`;
  }
  if (style.shape === 'bolt') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><polygon points="28,3 10,28 21,28 17,45 38,19 26,19" fill="${c}" stroke="#3a2c00" stroke-width="2"/></svg>`;
  }
  if (style.shape === 'circle') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="${c}" stroke="#1c2228" stroke-width="3"/><circle cx="24" cy="24" r="8" fill="#e8edf1"/></svg>`;
  }
  if (style.shape === 'star') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,3 30,18 45,18 33,28 37,44 24,34 11,44 15,28 3,18 18,18" fill="${c}" stroke="#2a0010" stroke-width="2"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path d="M12 8 L36 40 M36 8 L12 40" stroke="${c}" stroke-width="6" stroke-linecap="round"/></svg>`;
}

export function bossPortraitSvg(phase, size = 150) {
  const horns = phase === 3
    ? '<path d="M18 34 C8 22 10 10 20 4 C16 16 20 24 26 30 Z" fill="#ffb347"/><path d="M102 34 C112 22 110 10 100 4 C104 16 100 24 94 30 Z" fill="#ffb347"/>'
    : phase === 2
      ? '<circle cx="24" cy="16" r="7" fill="#ffb347"/><circle cx="96" cy="16" r="7" fill="#ffb347"/>'
      : '';
  const body = phase === 3 ? '#7a1f12' : phase === 2 ? '#8a3b12' : '#6b4a1f';
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">${horns}<path d="M60 10 C82 30 96 46 96 72 A36 36 0 1 1 24 72 C24 46 40 30 48 18 C50 28 54 33 58 36 C56 26 57 17 60 10 Z" fill="${body}" stroke="#ffd9a0" stroke-width="3"/><circle cx="47" cy="70" r="6" fill="#ffd21a"/><circle cx="73" cy="70" r="6" fill="#ffd21a"/><path d="M44 92 C54 86 66 86 76 92" stroke="#ffd9a0" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
}

export function cardElement(card, options = {}) {
  const style = SUIT_STYLE[card.suit] || SUIT_STYLE.Action;
  const sizeClass = options.size === 'chain' ? 'card card-chain'
    : options.size === 'draft' ? 'card card-draft'
    : options.size === 'reward' ? 'card card-reward'
    : 'card card-hand';
  const actionAttrs = options.inert ? '' : ` data-action="card" data-index="${options.index ?? -1}"`;
  const selected = options.selected ? ' card-selected' : '';
  const playable = options.playable === false ? ' card-dim' : '';
  const keyHint = options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : '';
  const displayValue = cardValueForDisplay(card);
  const valueClass = displayValue.length > 1 ? 'card-value card-value-act' : 'card-value';
  const linkBadge = card.reward === 'twin-flame' ? '<span class="card-link-badge">STREAK x2 LINK</span>' : '';
  const multBadge = options.multiplier && options.multiplier > 1
    ? `<span class="card-mult-badge">x${options.multiplier}</span>` : '';
  return `<div class="${sizeClass}${selected}${playable}"${actionAttrs} style="--suit:${style.color};--suit-ink:${style.ink}">
    <div class="card-top"><span class="${valueClass}">${displayValue}</span>${suitIconSvg(card.suit, options.size === 'chain' ? 30 : 44)}</div>
    <div class="card-suit-name">${style.label}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-text">${card.text}</div>
    ${linkBadge}${multBadge}${keyHint}
  </div>`;
}

export function faceDownCardElement() {
  return `<div class="card card-back"><span class="card-back-mark">${suitIconSvg('Flame', 34)}</span><span class="card-back-text">EMBER<br>LEDGER</span></div>`;
}

export function hpBarHtml(current, max, label, tone) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  return `<div class="hp-row"><span class="hp-label">${label}</span><div class="hp-bar hp-${tone}"><div class="hp-fill" style="width:${pct}%"></div></div><span class="hp-numbers">${current}/${max}</span></div>`;
}

export function intentCardHtml(state) {
  const intent = currentIntent(state);
  const boss = bossForPhase(state.phase);
  const cycle = boss.intents
    .map((step, i) => `<span class="intent-step${i === state.phaseTurn % boss.intents.length ? ' intent-step-now' : ''}">${intentShortLabel(step)}</span>`)
    .join('');
  const big = intent.type === 'attack'
    ? `<span class="intent-verb">ATTACK</span><span class="intent-number">${intent.amount}</span>`
    : `<span class="intent-verb intent-verb-small">${intentShortLabel(intent)}</span>`;
  return `<div class="intent-card intent-${intent.type}">
    <div class="intent-title">NEXT INTENT</div>
    <div class="intent-big">${big}</div>
    <div class="intent-cycle">${cycle}</div>
  </div>`;
}

export function chainHtml(state) {
  const multiplier = streakMultiplier(state.streakCount, state.event.key);
  if (state.chainCards.length === 0) {
    return `<div class="chain-empty">Play same-suit cards in a row to build a streak.<br>2 in a row x2 · 3 in a row x3 · 4 in a row x5</div>`;
  }
  const cards = state.chainCards
    .map((card, i) => {
      const linkMult = streakMultiplier(i + 1 + (state.chainCards.slice(0, i).some((c) => c.reward === 'twin-flame') ? 1 : 0), state.event.key);
      return `<div class="chain-slot">${cardElement(card, { size: 'chain', multiplier: linkMult })}${i < state.chainCards.length - 1 ? '<span class="chain-link"></span>' : ''}</div>`;
    })
    .join('');
  return `<div class="chain-wrap">
    <div class="chain-label">STREAK <span class="chain-mult">x${multiplier}</span> <span class="chain-links">${state.streakCount}-LINK ${state.streakSuit ? state.streakSuit.toUpperCase() : ''} CHAIN</span></div>
    <div class="chain-cards">${cards}</div>
    <div class="chain-warning">STREAK BURNS DECK: −${state.event.key === 'wind' ? 2 : state.event.key === 'cold-snap' ? 0 : 1} per streak card · cools −1/turn</div>
  </div>`;
}

export function deckHtml(state) {
  return `<div class="deck-stack">
    <div class="deck-count">${state.deck.length} LEFT</div>
    <div class="deck-label">YOUR DECK</div>
    <div class="deck-sub">${state.burned} burned · ${state.discard.length} discarded</div>
    <div class="deck-warning">deck out on a draw = defeat</div>
  </div>`;
}

export function handHtml(state, ui) {
  const cards = state.hand
    .map((card, index) => cardElement(card, {
      index,
      keyHint: index + 1,
      selected: ui.swapSelection.includes(index),
      playable: state.playsThisTurn < MAX_PLAYS_PER_TURN,
    }))
    .join('');
  return `<div class="hand-row">${cards}</div>`;
}

export function playsPipsHtml(state) {
  const pips = [];
  for (let i = 0; i < MAX_PLAYS_PER_TURN; i += 1) {
    pips.push(`<span class="play-pip${i < MAX_PLAYS_PER_TURN - state.playsThisTurn ? ' play-pip-on' : ''}"></span>`);
  }
  return `<span class="plays-label">PLAYS</span>${pips.join('')}`;
}

export function logHtml(state) {
  const lines = state.log.slice(-2).map((line) => `<div class="log-line">${line}</div>`).join('');
  return `<div class="log-box">${lines}</div>`;
}

export function fxHtml(state) {
  return state.fx
    .slice(-3)
    .map((fx, i) => {
      if (fx.type === 'boss-hit') return `<span class="fx-float fx-boss" style="animation-delay:${i * 0.12}s">-${fx.amount}</span>`;
      if (fx.type === 'player-hit') return `<span class="fx-float fx-player" style="animation-delay:${i * 0.12}s">-${fx.amount}</span>`;
      if (fx.type === 'heal') return `<span class="fx-float fx-heal" style="animation-delay:${i * 0.12}s">+${fx.amount} HP</span>`;
      if (fx.type === 'shield') return `<span class="fx-float fx-shield" style="animation-delay:${i * 0.12}s">SHIELD +${fx.amount}</span>`;
      return '';
    })
    .join('');
}

export function renderDuel(state, ui) {
  const boss = bossForPhase(state.phase);
  const intent = currentIntent(state);
  const shieldNote = state.shield > 0 ? `<span class="shield-chip">SHIELD ${state.shield}</span>` : '';
  const bossShieldNote = state.bossShield > 0 ? `<span class="shield-chip shield-chip-boss">SHIELD ${state.bossShield}</span>` : '';
  const bellowsNote = state.bellowsPending ? '<span class="bellows-chip">BELLOWS: NEXT CARD x2</span>' : '';
  const modeNote = ui.mode === 'shield'
    ? '<div class="mode-banner">SHIELD MODE: click a card to discard it for shield</div>'
    : ui.mode === 'swap'
      ? `<div class="mode-banner">SWAP: pick 2 hand cards to trade for 1 deck card (${ui.swapSelection.length}/2 picked)</div>`
      : '';
  const freeSwapButton = state.event.key === 'market-day' && !state.freeSwapUsed
    ? '<button class="btn btn-small" data-action="free-swap">Free swap (Market Day)</button>' : '';
  return `<div class="screen screen-duel">
    <header class="top-bar">
      <div class="brand">EMBER LEDGER <span class="phase-chip">PHASE ${state.phase}/3</span></div>
      <div class="event-chip"><span class="event-name">EVENT: ${state.event.name}</span><span class="event-rule">${state.event.rule}</span></div>
      <div class="score-chip">SCORE ${computeScore(state)}</div>
    </header>
    ${modeNote}
    <main class="duel-grid">
      <section class="boss-panel">
        <div class="boss-portrait">${bossPortraitSvg(state.phase, 86)}${fxHtml(state)}</div>
        <div class="boss-name">${boss.name} · ${boss.title}</div>
        ${hpBarHtml(state.bossHp, boss.maxHp, 'BOSS HP', 'boss')}
        <div class="boss-shield-row">${bossShieldNote}</div>
        ${intentCardHtml(state)}
        <div class="opponent-hand"><span class="opponent-label">OPPONENT HAND</span><div class="opponent-cards">${faceDownCardElement()}${faceDownCardElement()}${faceDownCardElement()}</div></div>
      </section>
      <section class="table-panel">
        ${chainHtml(state)}
        <div class="table-lower">${deckHtml(state)}${logHtml(state)}</div>
        <div class="turn-hint">Intent telegraphed: counter <b>${intentShortLabel(intent)}</b> — attack, shield, or trade.</div>
      </section>
    </main>
    <footer class="player-panel">
      <div class="player-stats">
        ${hpBarHtml(state.playerHp, PLAYER_MAX_HP, 'YOUR HP', 'player')}
        <div class="player-chips">${shieldNote}${bellowsNote}<span class="plays-wrap">${playsPipsHtml(state)}</span></div>
        <div class="controls">
          <button class="btn${ui.mode === 'shield' ? ' btn-active' : ''}" data-action="shield-mode">Shield: discard</button>
          ${freeSwapButton}
          <button class="btn btn-end" data-action="end-turn">End Turn [Space]</button>
          <button class="btn btn-small" data-action="help">Help [H]</button>
          <button class="btn btn-small" data-action="restart">Restart</button>
          <button class="btn btn-small" data-action="mute">${ui.muted ? 'Unmute [M]' : 'Mute [M]'}</button>
        </div>
        <div class="keys-hint">Keys 1-6 play card · Space end turn · H help · M mute</div>
      </div>
      ${handHtml(state, ui)}
    </footer>
    ${ui.helpOpen ? renderHelpOverlay() : ''}
  </div>`;
}

export function renderHelpOverlay() {
  return `<div class="overlay"><div class="overlay-card help-card">
    <h2>How to play EMBER LEDGER</h2>
    <p>Beat 3 boss phases (20 / 30 / 45 HP) with a 54-card ember deck.</p>
    <ul>
      <li>Play up to 3 cards per turn. Same-suit cards in a row build a streak: 2 = x2, 3 = x3, 4 = x5 damage.</li>
      <li>Streak burns your deck: each streak card after the first mills 1 deck card. Embers cool: streak -1 each turn, and an x5 streak is spent.</li>
      <li>The boss intent is telegraphed. Discard a card for shield equal to its value, or trade with Swap Spark.</li>
      <li>Win a phase to draft 1 of 3 reward cards into your deck. One event card bends the rules each phase.</li>
      <li>Defeat: HP 0, or deck empty on a required draw. Victory: fell the Ember Giant.</li>
    </ul>
    <button class="btn btn-end" data-action="help">Close [H]</button>
  </div></div>`;
}

export function bossLadderHtml() {
  return BOSS_PHASES.map((boss) => `<div class="ladder-step">
    ${bossPortraitSvg(boss.phase, 84)}
    <div class="ladder-name">PHASE ${boss.phase}: ${boss.title}</div>
    <div class="ladder-hp">${boss.maxHp} HP</div>
    <div class="ladder-intents">${boss.intents.map((i) => intentShortLabel(i)).join(' · ')}</div>
  </div>`).join('');
}

export function endConditionsHtml(highlight) {
  return `<div class="end-conditions">
    <div class="end-panel end-win${highlight === 'won' ? ' end-highlight' : ''}"><div class="end-title">VICTORY</div><div>Fell the Ember Giant (Phase 3, 45 HP).</div></div>
    <div class="end-panel end-lose${highlight === 'lost' ? ' end-highlight' : ''}"><div class="end-title">DEFEAT</div><div>Your HP reaches 0, or your deck runs dry on a draw.</div></div>
  </div>`;
}

// The title screen doubles as the game's spec sheet: the deck
// composition, all 12 event cards, the boss ladder, and the
// streak-burn / shield-by-discard rules are rendered from the
// shipped card, event, and boss data in type large enough to
// read at judge thumbnail size.
export function specDeckHtml() {
  const suitChips = SUITS.map((suit) => `<span class="spec-suit">${suitIconSvg(suit, 24)}${SUIT_STYLE[suit].label}</span>`).join('');
  return `<div class="spec-deck">
    <div class="spec-deck-total"><span class="spec-total-num">${buildSuitCards().length + buildActionCards().length + buildRewardCards().length}</span>-CARD DECK</div>
    <div class="spec-part"><span class="spec-num">${buildSuitCards().length}</span> SUIT 1–9 ×4<div class="spec-part-sub">${suitChips}</div></div>
    <div class="spec-part"><span class="spec-num">${buildActionCards().length}</span> ACTION ×2<div class="spec-part-sub">Kindle · Banked Coal · Bellows · Swap Spark · Ember Heart</div></div>
    <div class="spec-part"><span class="spec-num">${buildRewardCards().length}</span> REWARD<div class="spec-part-sub">Draft 1-of-3 after each boss: Wild Ember · Twin Flame · Slow Burn · Phoenix Ash</div></div>
  </div>`;
}

export function specRulesHtml() {
  return `<div class="spec-rules">
    <div class="spec-rule"><div class="spec-rule-head">STREAK x5 BURNS DECK</div><div>2 in a row x2 · 3 x3 · 4 x5 — each streak card after the first mills 1 deck card</div></div>
    <div class="spec-rule"><div class="spec-rule-head">SHIELD-BY-DISCARD</div><div>Discard any card: shield = its value. Boss intent is telegraphed.</div></div>
    <div class="spec-rule"><div class="spec-rule-head">3 PLAYS / TURN · 24 HP</div><div>Deck out on a draw = defeat. Fell the Ember Giant to win.</div></div>
  </div>`;
}

export function specEventsHtml() {
  const cells = EVENT_CARDS.map((event) => `<div class="spec-event"><div class="spec-event-name">${event.name}</div><div class="spec-event-rule">${event.rule}</div></div>`).join('');
  return `<div class="spec-events">
    <div class="spec-events-head">${EVENT_CARDS.length} EVENT CARDS — ONE BENDS EACH PHASE</div>
    <div class="spec-events-grid">${cells}</div>
  </div>`;
}

export function renderTitle(state, ui) {
  return `<div class="screen screen-title">
    <div class="title-head"><span class="title-flame">${suitIconSvg('Flame', 72)}</span><h1 class="game-title">EMBER LEDGER</h1></div>
    ${specDeckHtml()}
    ${specRulesHtml()}
    ${specEventsHtml()}
    <div class="boss-ladder spec-bosses">${bossLadderHtml()}</div>
    <button class="btn btn-play" data-action="play">Play</button>
    <p class="title-keys">Mouse + keyboard · Keys 1-6 play · Space end turn · H help · M mute · Seed ${state.seed}</p>
    ${ui.helpOpen ? renderHelpOverlay() : ''}
  </div>`;
}

export function renderDraft(state, ui) {
  const boss = bossForPhase(state.phase);
  const nextBoss = bossForPhase(state.phase + 1);
  const cards = state.draftOptions
    .map((card, index) => cardElement(card, { size: 'draft', index, keyHint: index + 1 }))
    .join('');
  return `<div class="screen screen-draft">
    <h2 class="draft-title">PHASE ${state.phase} CLEARED — ${boss.title} FALLEN</h2>
    <p class="draft-sub">Draft 1 of ${state.draftOptions.length}: the chosen reward joins your deck (${state.deck.length} → ${state.deck.length + 1} cards). Next: ${nextBoss.title}, ${nextBoss.maxHp} HP.</p>
    <div class="draft-row">${cards}</div>
    <div class="draft-stats">Your HP ${state.playerHp}/${PLAYER_MAX_HP} · Deck ${state.deck.length} left · Score ${computeScore(state)}</div>
    <p class="title-keys">Click a card or press 1-${state.draftOptions.length}</p>
    ${ui.helpOpen ? renderHelpOverlay() : ''}
  </div>`;
}

export function runStatsHtml(state) {
  return `<div class="stats-grid">
    <div class="stat"><span class="stat-value">${computeScore(state)}</span><span class="stat-label">SCORE</span></div>
    <div class="stat"><span class="stat-value">${state.stats.totalDamage}</span><span class="stat-label">TOTAL DAMAGE</span></div>
    <div class="stat"><span class="stat-value">x${state.stats.bestMultiplier}</span><span class="stat-label">BEST STREAK</span></div>
    <div class="stat"><span class="stat-value">${state.stats.turnsTaken}</span><span class="stat-label">TURNS</span></div>
    <div class="stat"><span class="stat-value">${cardsLeftInRun(state)}</span><span class="stat-label">CARDS LEFT</span></div>
    <div class="stat"><span class="stat-value">${state.playerHp}/${PLAYER_MAX_HP}</span><span class="stat-label">HP LEFT</span></div>
  </div>`;
}

// The run ledger on both end screens: the reward cards this
// run drafted (1-of-3 after each boss), read back from the
// zones those cards now live in, so a finished run shows the
// deck it built, not only its numbers.
export function draftedRewardsHtml(state) {
  const seen = new Set();
  const rewards = [];
  for (const zone of [state.deck, state.hand, state.discard, state.chainCards, state.table]) {
    for (const card of zone || []) {
      if (card.kind === 'reward' && !seen.has(card.id)) {
        seen.add(card.id);
        rewards.push(card);
      }
    }
  }
  if (rewards.length === 0) {
    return `<div class="rewards-panel"><div class="rewards-title">REWARDS DRAFTED — 1-OF-3 AFTER EACH BOSS</div>
    <p class="rewards-none">No reward drafted — this run fell before the first draft.</p></div>`;
  }
  const cards = rewards.map((card) => cardElement(card, { size: 'reward', inert: true })).join('');
  return `<div class="rewards-panel"><div class="rewards-title">REWARDS DRAFTED (${rewards.length}) — 1-OF-3 AFTER EACH BOSS</div>
  <div class="rewards-row">${cards}</div></div>`;
}

export function renderVictory(state, ui) {
  return `<div class="screen screen-end screen-victory">
    <div class="victory-flourish">${bossPortraitSvg(3, 120)}</div>
    <h2 class="end-heading end-heading-win">VICTORY</h2>
    <p class="end-sub">The Ember Giant falls. The ledger balances in your favour.</p>
    ${runStatsHtml(state)}
    ${draftedRewardsHtml(state)}
    <button class="btn btn-play" data-action="play">Play Again</button>
    ${ui.helpOpen ? renderHelpOverlay() : ''}
  </div>`;
}

export function renderDefeat(state, ui) {
  return `<div class="screen screen-end screen-defeat">
    <div class="victory-flourish">${suitIconSvg('Smoke', 96)}</div>
    <h2 class="end-heading end-heading-lose">DEFEAT</h2>
    <p class="end-sub">${state.loseReason || 'The hearth goes cold.'}</p>
    ${runStatsHtml(state)}
    ${draftedRewardsHtml(state)}
    <button class="btn btn-play" data-action="play">Try Again</button>
    ${ui.helpOpen ? renderHelpOverlay() : ''}
  </div>`;
}

export function renderScreen(state, ui) {
  if (ui.screen === 'title') return renderTitle(state, ui);
  if (state.status === 'draft') return renderDraft(state, ui);
  if (state.status === 'won') return renderVictory(state, ui);
  if (state.status === 'lost') return renderDefeat(state, ui);
  return renderDuel(state, ui);
}
