# Short performance check · 13 December 2026

On the isolated local server, run node tests/audition.cjs with an optional output directory and optional path to a trusted v1 project. The run uses Playwright Chromium with normal motion. The initial five Lyra voices play into the instrument's own stereo recorder. At about 6.2 seconds enable Grain Field with 85% radius, 64% mix and 22% character. After three seconds raise character to 82% and mix to 86%. After 3.2 seconds disable the field and wait three seconds. No external samples or microphone.

Measured on the review build with AudioWorklet

- 48 kHz, stereo PCM, 15.787 s. Five voices. Wet gain reached 0.407. Chromium reported zero underrun events.
- Peak absolute sample 0.1983 full scale. Zero samples at the clipping threshold. Largest same-channel adjacent change 0.01581 full scale at 12.846 s.
- A downsampled mono listening copy had a sustained opening and pronounced flutter at high character, then returned to the sustained tone. No clear isolated pop stood out in that copy. It can mask short transients. The original stereo WAV is in the review package. This short run cannot clear the intermittent click report.
- Loaded a project exported from the v6.190 local baseline after recording. All five voices returned. No uncaught page or console error. The desktop screenshot showed the Lyra field and both side panels. Bottom dock and recorder are close at 1440 px. Check tighter widths.

Next, repeat with fixed input and seeds on both adapters. Log the sample indices of grain birth, recycling, read position wrap, hold transitions and parameter changes alongside isolated high derivative events. Compare at full sample rate and confirm by ear before changing any envelope or rate smoothing. Keep a failing fixture when reproduced.
