// Balance simulation: plays full EMBER LEDGER runs with the AI
// player over many seeds and reports the win rate, average run
// length, and any run that fails to finish.

import { createRun } from '../game/src/engine.js';
import { playAiRun } from '../game/src/ai-player.js';

const RUNS = 200;
const MAX_TURNS = 200;

let wins = 0;
let lossesByHp = 0;
let lossesByDeck = 0;
let unfinished = 0;
let errors = 0;
let totalTurns = 0;
let totalDamage = 0;
let bestMultiplierSum = 0;

for (let seed = 1; seed <= RUNS; seed += 1) {
  try {
    const state = playAiRun(createRun(seed), MAX_TURNS);
    totalTurns += state.stats.turnsTaken;
    totalDamage += state.stats.totalDamage;
    bestMultiplierSum += state.stats.bestMultiplier;
    if (state.status === 'won') wins += 1;
    else if (state.status === 'lost') {
      if (state.loseReason.includes('deck')) lossesByDeck += 1;
      else lossesByHp += 1;
    } else unfinished += 1;
  } catch (err) {
    errors += 1;
    console.error(`seed ${seed} error: ${err.message}`);
  }
}

const winPct = ((wins / RUNS) * 100).toFixed(1);
console.log(`runs: ${RUNS}`);
console.log(`wins: ${wins} (${winPct}%)`);
console.log(`losses by HP: ${lossesByHp}`);
console.log(`losses by deck-out: ${lossesByDeck}`);
console.log(`unfinished: ${unfinished}`);
console.log(`errors: ${errors}`);
console.log(`avg turns: ${(totalTurns / RUNS).toFixed(1)}`);
console.log(`avg total damage: ${(totalDamage / RUNS).toFixed(1)}`);
console.log(`avg best multiplier: ${(bestMultiplierSum / RUNS).toFixed(2)}`);
