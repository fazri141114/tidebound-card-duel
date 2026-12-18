# tidebound-card-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fazri141114/tidebound-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fazri141114/tidebound-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tidebound — Duel of the Four Currents.** A complete browser card game: duel the Warden across three lanes with Ember, Tide, Gale and Stone cards. Chain one element for combo power, counter his current for a breakthrough bonus, read his telegraphed intent (strike / guard / gather), and spend energy on guards, draws, mends and surges. First to drain the other's 20 life wins; 12 rounds maximum.

Played with mouse or keyboard (1–5 select, Q/W/E play to a lane, Space ends the turn, M mutes). All art is CSS and glyphs, all sound is synthesized WebAudio — no assets, no network.

## Run it

```sh
# play: serve the game folder with any static server, or open game/index.html
python3 -m http.server -d game 8080
# hand-in build: copies game/ + screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
