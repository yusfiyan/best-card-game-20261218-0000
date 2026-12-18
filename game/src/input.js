// EMBER LEDGER input: mouse clicks and keyboard shortcuts.
// Click a card to play it; Shield mode turns the next card click
// into a shield discard; Swap Spark asks for two trade picks.

import {
  playCard,
  discardForShield,
  swapCards,
  endPlayerTurn,
  chooseDraft,
} from './engine.js';
import {
  playDealSound,
  playHitSound,
  playStreakSound,
  playShieldSound,
  playHealSound,
  playBossHitSound,
  playWinSound,
  playLoseSound,
  playDraftSound,
  setMuted,
} from './audio.js';

export function createUiState() {
  return {
    screen: 'title',
    mode: 'play',
    swapSelection: [],
    swapFree: false,
    helpOpen: false,
    muted: false,
  };
}

function afterAction(state, beforeStatus) {
  if (state.status === 'won' && beforeStatus !== 'won') playWinSound();
  else if (state.status === 'lost' && beforeStatus !== 'lost') playLoseSound();
  else if (state.status === 'draft' && beforeStatus !== 'draft') playDraftSound();
}

export function handleCardClick(state, ui, handIndex) {
  const beforeStatus = state.status;
  if (state.status === 'draft') {
    const result = chooseDraft(state, handIndex);
    if (result.ok) playDealSound();
    afterAction(state, beforeStatus);
    return;
  }
  if (state.status !== 'playing') return;
  if (ui.mode === 'shield') {
    const result = discardForShield(state, handIndex);
    if (result.ok) playShieldSound();
    ui.mode = 'play';
    afterAction(state, beforeStatus);
    return;
  }
  if (ui.mode === 'swap') {
    if (!ui.swapSelection.includes(handIndex)) ui.swapSelection.push(handIndex);
    if (ui.swapSelection.length === 2) {
      const [a, b] = ui.swapSelection;
      const result = swapCards(state, a, b, { free: ui.swapFree });
      if (result.ok) playDealSound();
      ui.swapSelection = [];
      ui.swapFree = false;
      ui.mode = 'play';
    }
    afterAction(state, beforeStatus);
    return;
  }
  const card = state.hand[handIndex];
  if (card && card.action === 'swap-spark') {
    ui.mode = 'swap';
    ui.swapFree = false;
    ui.swapSelection = [];
    return;
  }
  const streakBefore = state.streakCount;
  const result = playCard(state, handIndex);
  if (result.ok) {
    if (card && card.action === 'ember-heart') playHealSound();
    else if (state.streakCount > streakBefore && state.streakCount >= 3) playStreakSound();
    else if (card && card.kind !== 'action') playHitSound(state.stats.bestMultiplier);
    else playDealSound();
  }
  afterAction(state, beforeStatus);
}

export function handleActionClick(state, ui, action) {
  const beforeStatus = state.status;
  if (action === 'play') {
    ui.screen = 'game';
    playDealSound();
    return 'restart';
  }
  if (action === 'restart') return 'restart';
  if (action === 'help') {
    ui.helpOpen = !ui.helpOpen;
    return null;
  }
  if (action === 'mute') {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    return null;
  }
  if (action === 'shield-mode') {
    ui.mode = ui.mode === 'shield' ? 'play' : 'shield';
    ui.swapSelection = [];
    return null;
  }
  if (action === 'free-swap') {
    ui.mode = 'swap';
    ui.swapFree = true;
    ui.swapSelection = [];
    return null;
  }
  if (action === 'end-turn' && state.status === 'playing') {
    const result = endPlayerTurn(state);
    if (result.ok) playBossHitSound();
    ui.mode = 'play';
    ui.swapSelection = [];
    afterAction(state, beforeStatus);
  }
  return null;
}

export function handleKey(state, ui, key) {
  const beforeStatus = state.status;
  if (key === 'h' || key === 'H') {
    ui.helpOpen = !ui.helpOpen;
    return null;
  }
  if (key === 'm' || key === 'M') {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    return null;
  }
  if (ui.screen === 'title' && (key === 'Enter' || key === ' ')) {
    ui.screen = 'game';
    return 'restart';
  }
  if ((state.status === 'won' || state.status === 'lost') && key === 'Enter') return 'restart';
  if (key >= '1' && key <= '6') {
    handleCardClick(state, ui, Number(key) - 1);
    return null;
  }
  if ((key === ' ' || key === 'Enter') && state.status === 'playing') {
    const result = endPlayerTurn(state);
    if (result.ok) playBossHitSound();
    ui.mode = 'play';
    ui.swapSelection = [];
    afterAction(state, beforeStatus);
  }
  return null;
}
