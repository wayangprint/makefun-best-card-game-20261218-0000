# makefun-best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/wayangprint/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/wayangprint/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tidebound — Duel of the Nine Lanterns**: an open-table card duel for the
browser. Your rival's hand lies face-up on the table — read it, counter it.
Four suits chase each other in a cycle (Ember burns Verdant, Verdant drinks
Tide, Tide quenches Ember, Star is wild) and suit advantage deals +1 damage,
so every attack is a decision. Voyage through six duels across three realms
— Ember Coast, Verdant Hollow, Tide Vault — drafting cards and choosing
relics between stages, until the Lantern Keeper boss enrages at half health.
Also included: Endless Descent (rivals return stronger every loop) and a
Quick Duel. 24 original cards with Swift, Guard, Leech, Blast and Draw;
synth sound, keyboard + mouse, stars, coins, persistent records. No network,
no downloads, no libraries — plain static files.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
# hand-in build (writes game/, screenshots/ and dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: click a card (or press 1–9) to play it, click a glowing creature
then its target to attack, Space ends the turn, M mutes. Guard creatures
must be attacked first.

---

<sub>Entered on [make.fun](https://make.fun/?ref=tkv25np3&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
