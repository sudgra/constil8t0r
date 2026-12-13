# Christmas beta · 13 December 2026

Local branch development/christmas-stability from 328a080. No release. Read issue 1 and five comments through 7662308454, original v6.185 handoff and owner brief. Other local checkouts clean. Sequence text fix 365719c already in main. Reviewed v7 experiment bcf4639 separately. Use recovery work 37c698c next.

Baseline 328a080 passed validate-html.py (51 scripts). Playwright Chromium over loopback reproduced five voices to zero after null group and Solstice to Untitled constellation after reload + 11 seconds. Both regressions intentionally red at this checkpoint. Playwright engines installed in ../../work/browsers. Set PLAYWRIGHT_BROWSERS_PATH to its absolute path for this workspace. Run npm test. macOS headless launch required permission outside sandbox. Impeccable installed at project scope and source reviewed with the npm platform binary. No global installation or hook approval needed for manual checks.

## Recovery and imports
Harness c463c86. Reused upstream 37c698c as 4d04c68. Chromium passed periodic recovery and export/load. Validation now precedes both file and recovery restore. Use explicit portable parameter lists, keep clocks and nodes out of snapshots, and retain the original graph until candidate construction succeeds. Chromium passed null groups, twelve invalid variants, forced failure on oscillator four with identity and storage preserved, and preset round trip. Final direct parameter refresh and hold-time correction need the full suite. Next test rejected resume, missing capabilities and long captures.

## Audio and recording
Import checkpoint f8dc198. Removed Android gate, require stereo Web Audio and surface retry on setup/resume failure. Desktop opt-in only for 128. Encode stereo PCM during capture with at most 288 MB of retained sample payload plus Blob/browser overhead. No full-size float merges. At 48 kHz this retains the 25 minute limit. Long takes and native devices still need review.

Cross-engine imports and recovery passed. Chromium revealed a statechange race after a rejected resume. Ignore notifications until that context has successfully unlocked. Retest with real worklet and forced fallback, profile dense scenes.

## Shared DSP and frame boundaries
Audio startup and recorder c1d72e3. First browser pass was 17/18 before the unlock race correction. Single grain factory shared by worklet and compatibility adapter. Preserves fallback delay, random source and ring size. node tests/dsp.cjs compared both adapters with frozen v6.190 source in the same VM at 44.1/48 kHz. Eight six-second synthetic renders, maximum absolute difference 0, including size/rate, wrap and cloud freeze. See docs/dsp.txt. This does not resolve or disprove rare audible clicks. Separated advanceScene and paintScene, reschedule before rendering. Keep foreground rAF cadence and hidden-tab pause for now. Transport and the separate proximity controller still have DOM dependencies.

Local 1440 × 900 headless Mac ARM64 profile in docs/profile.txt. npm run dev then npm run profile. Three seconds per count after 1.2 s settling, cumulative increasing count. Process CPU in % of one core and summed RSS are approximate samples and may include shared pages. Chromium 128 had 765 reported underruns, audio clock 2.55 s, despite ~30 fps. Firefox lacks that counter. Firefox first interval 15.3 fps then ~28 fps, likely warmup needs randomized repeats. No inference about the older Mac. Next gate experimental use and check preferences and touch.

## Playing field and Christmas review
Shared DSP and profiler checkpoint 54ca1b1. Version 6.191 local candidate. Restored appearance, focus and size preferences. Stage and entrance now use independent layout. Kept timed Lyra attack. Unified coarse-pointer controls in both orientations, including Project, Undo and Redo. Visual review caught a zero-height field on landscape tablet caused by desktop flex sizing. Scoped the desktop rule to fine pointers. WebKit tablet emulation now shows 780 × 570 and 1050 × 427 playable fields. Phone, Android and scaled desktop also reviewed. No real-device claims.

Combined placement and preview geometry with stable solo and cluster seeds and the voice cap. Added three opt-in formations at the end of the picker. Instant edits remains on by default for sequencer steps. Manual mode waits for Apply. Existing playing notes change at the next trigger. Tutorial checks all four sides for a clear location. Display a dropout warning if an experimental scene exceeds 64 voices and the browser exposes increasing underrun counts.

First 36-case run passed 33. All engines caught identical placement drift on click after resizing. Removed event-count based decay. Now the offset changes only with pointer travel. Rerun targeted rotate, tutorial, fullscreen and multi-tab tests followed by full validation before packaging.

## Recovery follow-up · TECH-01 and TECH-06
Full 39f98a3 run passed 45/45 in 49.8 seconds. Standalone resume guide 37cf885. Attached review is identical to the v6.185 review already read. Rechecked the actual storage guard. A write error marked the store unreadable, a later read hid the cause and no option let a player resume with the current take. Keep read and write status separate, leave the last file recoverable, support cancel and explicit replacement, retain the mapped Project shortcut. Added quota and missing Web Audio scenarios. Six targeted tests passed across Chromium, WebKit and Firefox. Continue with the release validation gate and complete audit matrix.

## Release validation and Claude review
b3d2f35 covers quota and resume. See docs/REVIEW.md for the complete original TECH-01 through TECH-14 crosswalk, UI, platform, performance and deferred work. Added a separate candidate port, hash validation, local release gate and read-only workflow. bash -n deploy.sh passed. No deployment command, remote CI or publication ran. Running npm run check against the exported standalone v6.191 passed all 51 inline scripts, 8 reference renders and 51/51 browser cases in 58.0 s for the browser phase.

## Short audition
Review gate bb1f237. Chromium played five voices and recorded a 15.787 s stereo WAV including activation, high character and deactivation. 0 reported underruns, 0 clipped samples. The downsampled mono preview had conspicuous flutter with high character. No confirmed isolated click. Five voices loaded from the v6.190 export. See docs/AUDITION.md. Rechecked four upstream heads and issue through 7662308454. Main still 328a080.

## Handoff
bd39d81 records the audition and legacy check. Posted and read back [the issue 1 update](https://github.com/sudgra/constil8t0r/issues/1#issuecomment-7662612910). Branch commits remain local. See ../DEVELOPMENT_CHECKPOINT.md for bundle restore and exact next steps. Earlier next-action notes above record the sequence of work and are superseded by that checkpoint.
