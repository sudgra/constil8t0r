# constil8t0R · development checkpoint · 13 December 2026

Resume on **development/christmas-stability** in this repository. Local v6.191 candidate based on production v6.190 at 328a080. No production changes. Do not run deploy.sh, merge or publish without explicit release approval. index.html is the actual standalone instrument. Preserve the sound, Lyra default, harmonic gravity, graffiti identity, Observatory and Monograph.

## Where the work lives

This branch is local. The handoff ZIP contains the source tree, both standalone versions, a patch, a stereo audition and a Git bundle. If the original checkout is missing, extract the ZIP, open its root and run the following in a fresh directory. Do not apply the patch over the restored branch.

```sh
git clone -b development/christmas-stability history/constil8t0R_v6_191.bundle resumed
cd resumed
git remote rename origin handoff
git remote add origin https://github.com/sudgra/constil8t0r.git
git branch --unset-upstream
```

The terminal checkpoint commit records the issue link. Run git rev-parse HEAD to match the ID in the package manifest.

## Resume independently

1. Read [master backlog and all comments](https://github.com/sudgra/constil8t0r/issues/1), this file and docs/WORK_STATUS.md. Run git status -sb, git log -10 --oneline, git ls-remote --heads origin. Protect any concurrent edits. At this checkpoint main is 328a080. [Development update on issue 1](https://github.com/sudgra/constil8t0r/issues/1#issuecomment-7662612910) posted and verified through bd39d81. Read subsequent comments first. Leave development/v7-workspaces bcf4639 separate. It uses positional grouping, fragile when menus change.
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

- bb1f237 added the release gate and [complete TECH-01 through TECH-14 plan](docs/REVIEW.md). The optional [audition](docs/AUDITION.md) recorded 15.787 seconds of 48 kHz stereo in Chromium, verified wet output with no clipped samples or reported underruns and loaded five voices from a v6.190 file. Downsampled mono review revealed flutter at high character. A rare click remains unconfirmed. Keep the original stereo WAV for comparison.

## Next steps in order

1. Confirm upstream and issue state. See docs/REVIEW.md for original acceptance criteria, platform priorities and the feature roadmap. Avoid repeating verified setup. Inspect git log and the status of the local branch before making changes.
2. Start npm run dev. In a separate shell run node tests/audition.cjs and listen to test-results/audition/grain-field.wav. Extend tests/dsp.cjs with seeded transitions at grain recycle, wrap, hold and rate changes. Save exact event indices and compare isolated discontinuities on both adapters. Establish a failing fixture before changing sound. Repeat the eight reference comparisons.
3. Exercise rollback on later UI failures, active sequence imports and redo history. Separate the remaining DOM reads in transport and proximity from advanceScene. Test hidden tabs and frame stalls without changing existing background behaviour by accident.
4. Repeat randomized voice profiles on the affected older Firefox Mac. Check maximum WAV capture, real iPad and iPhone orientation, interruptions, touch mapping, MIDI, keyboard and Windows scaling. Review small controls, tight dock spacing and tutorial placement. Emulated layouts and headless WebKit do not verify native Safari or device stability.
5. For each completed batch run npm run check -- /absolute/path/to/candidate.html on an updated copy, compare to index.html, record results and commit. No production publish, remote CI run or release approval so far.
