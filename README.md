# best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/yusfiyan/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/yusfiyan/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

## EMBER LEDGER

A 54-card ember deck duel against three hearth bosses. Every card you play is a decision: chain same-suit cards for a streak (2 in a row x2, 3 in a row x3, 4 in a row x5 damage) — but each streak card mills your own deck, the embers cool by one link every turn, and an x5 streak is spent. The boss intent is always telegraphed one turn ahead, so you choose to attack, discard a card for shield, or trade cards against it.

- **54 cards**: 36 suit cards (4 ember suits — Flame, Coal, Spark, Smoke — values 1–9), 10 action cards (Kindle, Banked Coal, Bellows, Swap Spark, Ember Heart), 8 draft-only rewards (Wild Ember, Twin Flame, Slow Burn, Phoenix Ash). Starting deck: 46.
- **Streak x5 burns your deck**: streak cards after the first mill 1 deck card (Wind mills 2, Cold Snap mills 0). Deck out on a required draw is defeat.
- **12 event cards**, one active per phase (Wind, Rain, Festival, Drought, Updraft, Cold Snap, Market Day, Ashfall, Long Night, Ember Storm, Quiet Hearth, Last Light).
- **3 boss phases (20/30/45 HP)** with deterministic telegraphed intent cycles: attacks, shields, streak resets, deck burns, and a tired turn to punish.
- **Draft 1-of-3 rewards** after each phase win; **shield-by-discard** turns any card into shield equal to its value.
- Player: 24 HP, hand of 5 (6 on Long Night), draw 2 per turn, up to 3 plays per turn. Full win/loss runs with score, best streak, turns, and cards-left stats.
- Mouse + keyboard (keys 1–6 play, Space ends turn, H help, M mute), CSS card motion, and synthesized WebAudio cues — no network requests, no external assets.

Balance: 200 simulated AI runs win 38.5% (target 25–45%), average 5.9 turns, zero errors, every run finishes. Reproduce with `node tools/simulate.mjs`.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Screenshot staging lives at `?shot=cover&seed=7` (also `title`, `victory`, `defeat`): the cover stages a mid-duel with the drafted Twin Flame reward in hand, the title shot renders the game's spec sheet (54-card composition, all 12 event cards, boss ladder, streak-burn and shield-by-discard rules) from the shipped data, and the victory/defeat shots stage the real end screens with each run's drafted reward cards in the run ledger.

Hand in with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Built for [make.fun](https://make.fun/bounty/best-card-game-20261218-0000?ref=kgxbmb08) · ref=kgxbmb08</sub>
