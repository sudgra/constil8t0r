# 6.227 architecture
- index.html: markup and ordered script/style references
- css/: consecutive CSS blocks grouped without changing cascade order
- js/boot/: early platform-specific setup
- js/audio/: instrument core plus an independent shared granular DSP processor definition
- js/controllers/: existing ordered classic scripts (views, recording, harmony, sessions, guide, gestures, Looper)
- js/release-config.js: release settings; set donationURL to an approved HTTPS itch.io project URL after publication.
- RELEASE-MANIFEST.json: mapping of extracted files to original blocks
Shared global bindings remain intentional to preserve the functionality of 6.223. This is staged extraction, not a full ES-module or state-management rewrite. The next stage can isolate the state model and public API for AI/MIDI/OSC without altering playback.
Local testing: serve this folder via a static HTTP server (e.g. python -m http.server 8000). Do not combine classic scripts arbitrarily or reorder stylesheet bundles. For itch.io, ZIP the folder contents with index.html at the archive root.

Spatial monitoring lives in js/controllers/61-spatial.js with the processor in js/audio/spatial.js and interface in css/48-spatial.css. The separate stereo graph remains available for recording and route restoration.
