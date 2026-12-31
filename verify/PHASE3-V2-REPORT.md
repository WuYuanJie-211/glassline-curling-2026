# GLASSLINE v2 implementation and verification

Worktree: `E:\makefun-build\best-curling-game-20261228\repo`
Baseline: `38d015b198f40f8c10b3231945273b49695aa460`
Branch: `main`; all changes are in the scoped v2 implementation, tests, and evidence. The required owner file, license, vendor kit, `main.ts` contract, and first three README badge lines match the baseline.

## Implemented

Added twelve selectable named halls with distinct palette and surface parameters; twenty-four color-coded rival skips across four divisions; eight called shots; a sixteen-team cup field; and thirty-two deterministic puzzle boards. The sweep-glaze simulation now applies bounded lateral rail attraction and tangent assist to later stones. The UI exposes hall selection, rival cycling, eight call keys, four/eight end format selection, measure, puzzle navigation, and recorded-input replay. The offline renderer includes distinct hall palettes and scene dressing, caliper and replay overlays, and synthesized Web Audio with a silent fallback. New one-job modules separate hall, skip, call, puzzle, commentary, and collision logic.

## Verification

- Unit suite: `node --test tests/*.test.js` — 13 passed, 0 failed.
- Required deterministic output check: ran `node --experimental-strip-types main.ts` twice with separate `MAKEFUN_OUTPUT_DIR` paths. Both runs produced 27 files with byte-identical paths and SHA-256 contents. `dossier.json`: 438,554 bytes. `game/` files: 76,420 bytes, below 150 KiB.
- Real Chrome/Playwright check: `node verify/browser-check.mjs` — halls, skips, calls, measure, eight-end mode, puzzle 14 (501 physics ticks, 4 sweep-input changes), and replay exercised. Console errors 0; page errors 0; external requests 0; failed requests 0.
- Screenshots captured in Chrome at 1280×800, each below 256 KiB; `screenshots/` contains exactly these four PNGs:
  - `E:\makefun-build\best-curling-game-20261228\repo\screenshots\1-cover.png` — 83,777 bytes
  - `E:\makefun-build\best-curling-game-20261228\repo\screenshots\2-measure.png` — 89,781 bytes
  - `E:\makefun-build\best-curling-game-20261228\repo\screenshots\3-halls-cup.png` — 30,689 bytes
  - `E:\makefun-build\best-curling-game-20261228\repo\screenshots\4-puzzle-replay.png` — 64,539 bytes
- Generated visual evidence:
  - `E:\makefun-build\best-curling-game-20261228\verify\contact-sheet-v2-sim.png` — 768×630, 376,429 bytes
  - `E:\makefun-build\best-curling-game-20261228\verify\cover-v2-253x158.png` — 253×158, 45,875 bytes
  - `E:\makefun-build\best-curling-game-20261228\verify\cover-v2-160.png` — 160×100, 22,859 bytes
- Capture and browser machine-readable evidence is in `verify/capture-report.json` and `verify/playwright-report.json`.

## Files in the implementation change

`README.md`; `game/index.html`; `game/src/ai.js`; `game/src/ai-skip.js`; `game/src/arena-render.js`; `game/src/audio.js`; `game/src/collisions.js`; `game/src/commentary.js`; `game/src/config.js`; `game/src/content-calls.js`; `game/src/content-core.js`; `game/src/content-halls.js`; `game/src/content-puzzles.js`; `game/src/content-skips.js`; `game/src/content.js`; `game/src/glaze.js`; `game/src/hud.js`; `game/src/input.js`; `game/src/main.js`; `game/src/physics.js`; `game/src/rules.js`; `screenshots/1-cover.png`; `screenshots/2-measure.png`; `screenshots/3-halls-cup.png`; `screenshots/4-puzzle-replay.png`; `tests/physics-glaze.test.js`; `tests/rules-puzzles.test.js`; `verify/browser-check.mjs`; `verify/capture.mjs`; `verify/make-contact.mjs`; `verify/capture-report.json`; `verify/playwright-report.json`; and this report.

The local commit SHA and post-commit clean status are recorded in the worker handoff. No remote operation was run. Fresh Codex rollout snapshot at report generation: `C:\Users\Administrator\.codex\sessions\2026\12\31\rollout-2026-12-31T09-27-31-01a2c9b5-982b-71a1-bd4d-0c581725c697.jsonl`, 692 JSONL lines and 47 function-call records at the snapshot.

## Surgical visual polish pass

Polish commit baseline was `dc095b59f6726f538467c6f8c5045f5b3c01d4f8`. Updated only `game/src/arena-render.js`, `game/src/hud.js`, the four generated screenshots, and `verify/capture-report.json`. The bottom HUD now has a ticker band, three spaced control columns, and a full-width 13px scope footer; cover rails/badges/left-sheet dressing, measure caliper/verdict, hall matrix/cup scouting card, and puzzle replay spacing were corrected within the allowed visual scope.

Verification after polish:

- `node --test tests/*.test.js`: 13 passed, 0 failed.
- `node verify/browser-check.mjs`: console errors 0; page errors 0; external requests 0; failed requests 0.
- Two `node --experimental-strip-types main.ts` runs with `MAKEFUN_OUTPUT_DIR=E:\tmp\glassline-polish-a` and `E:\tmp\glassline-polish-b`: 27 files each, byte-identical; `game/` 81,145 bytes; `dossier.json` 481,212 bytes. Temporary directories were removed.
- PNGs (all 1280x800 and <=256 KiB): `1-cover.png` 96,386 bytes; `2-measure.png` 91,846 bytes; `3-halls-cup.png` 43,933 bytes; `4-puzzle-replay.png` 65,005 bytes.
- Contact sheet: `E:\makefun-build\best-curling-game-20261228\verify\contact-sheet-v2-sim.png`; thumbnails: `E:\makefun-build\best-curling-game-20261228\verify\cover-v2-253x158.png` and `E:\makefun-build\best-curling-game-20261228\verify\cover-v2-160.png`.
- Fresh rollout snapshot `C:\Users\Administrator\.codex\sessions\2026\12\31\rollout-2026-12-31T09-27-31-01a2c9b5-982b-71a1-bd4d-0c581725c697.jsonl`: 930 JSONL lines and 69 `function_call` records at final verification.
