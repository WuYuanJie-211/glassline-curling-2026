# GLASSLINE

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/WuYuanJie-211/glassline-curling-2026/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/WuYuanJie-211/glassline-curling-2026/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**GLASSLINE — every sweep carves a curved glass channel that pulls every later stone onto your line: 12 ice halls · 24 rival skips · 8 called shots · 32 puzzles · 4-div cup · 5-rock FGZ · input replay**

Built for [make.fun `best-curling-game-20261228-2125`](https://make.fun/bounty/best-curling-game-20261228-2125).

The offline game includes twelve selectable ice halls, a deterministic twenty-four-skip field, eight called shots, thirty-two tactical boards, four divisions and a sixteen-team cup. Sweeps engrave persistent shared channels that apply bounded rail pull to later stones. Match rules include four- or eight-end play, five-rock free-guard protection, measures, extra ends and input replay.

## Run locally

```bash
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
node --test tests/*.test.js
```
