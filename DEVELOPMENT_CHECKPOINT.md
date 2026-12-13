# constil8t0R · development checkpoint · 13 December 2026

Resume on **development/christmas-stability** in this repository. Local v6.191 candidate based on production v6.190 at 328a080. No production changes. Do not run deploy.sh, merge or publish without explicit release approval. index.html is the actual standalone instrument. Preserve the sound, Lyra default, harmonic gravity, graffiti identity, Observatory and Monograph.

## Resume independently

1. Read [master backlog and all comments](https://github.com/sudgra/constil8t0r/issues/1), this file and docs/WORK_STATUS.md. Run git status -sb, git log -10 --oneline, git ls-remote --heads origin. Protect any concurrent edits. At this checkpoint main is 328a080 and intake was read through comment 7662308454. Leave development/v7-workspaces bcf4639 separate. It uses positional grouping, fragile when menus change.
2. On a fresh checkout install Node, Python 3, then npm ci and npx playwright install chromium firefox webkit. In the existing workspace use the cache below instead. npm run dev serves http://127.0.0.1:5517/ on loopback. npm run check starts a temporary server. If dev is already running use LOCAL_SERVER=1 npm run check. Browser launch may need sandbox permission.
3. Before stopping, update this checkpoint, docs/WORK_STATUS.md and issue 1 with test evidence and the next action. Commit only scoped files on the development branch. Preserve production and the previous candidate.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/../../work/browsers"
export npm_config_cache="$PWD/../../work/npm-cache"
```

## Verified milestones

- c463c86 reproduced destructive null-group load and autosave overwrite after reload on 328a080. Added local harness. 4d04c68 reused recovery guard from 37c698c. Recovery remains protected until explicit choice. Cross-tab conflict detection is best effort.
- f8dc198 validates nested v1 data, restricts fields and retains original voices during candidate graph construction. Sequence text fix 365719c already in main. Regression checks include rejected variants, graph failure and preset round trip.
- c1d72e3 handles audio setup and unlock failure, enables capability-based Android entry and encodes bounded stereo PCM. 288 MB payload cap plus overhead. Real short WAV tested, long recordings outstanding.
- 54ca1b1 shares grain implementation and separates scene advancement from paint. Eight deterministic adapter comparisons identical against frozen v6.190. Foreground audio updates still depend on frame scheduling. See docs/dsp.txt and docs/profile.txt. At 128 voices Chromium reported 765 underruns over a 3 s sample. Keep opt-in. Older Firefox Mac unverified.
- 39f98a3 restores view preferences and touch controls, adjusts entry and tutorial, adds three optional festive formations, sequencer Instant edits and shared preview geometry. Initial 33/36 exposed drift after resizing. Corrected distance-based placement passed 12/12 targeted cases including tutorial, fullscreen and recovery in three engines. No physical-device or listening sign-off.

- b3d2f35 handles quota failure and deliberate resume with confirmation. 45/45 initial tests plus six targeted quota and missing-audio cases passed.
- Final standalone digest 92106f6ce725f5654a734ca6723a0528ecf41e1f8e641a1e97a017bf063e5bca. Explicit-file npm run check passed 51 inline script checks, 8 seeded DSP comparisons and 51/51 browser tests. Local release gate and development CI configuration added. No remote CI run or deployment.

## Next action

Read [all 14 review items and outstanding acceptance checks](docs/REVIEW.md). Collect the optional audition and legacy import results. Confirm the GitHub update and package the review files. Rare granular clicks, timing independence, hardware performance, touch and keyboard accessibility remain open. See DESIGN.md and PRODUCT.md for the interaction rationale.
