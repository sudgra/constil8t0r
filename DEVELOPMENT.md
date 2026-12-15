# Development notes

The current beta is a single HTML file containing CSS, JavaScript, inline graphics and browser audio logic. Native APIs include Web Audio, AudioWorklet, Web Workers, Canvas, SVG, Web MIDI and MediaRecorder.

## Release approach
Freeze features, preserve a known-good revision, test audio and UI on supported browsers, collect musician feedback, and document regressions before public release.

## Future architecture (proposal)
Separate audio/DSP, spatial and harmony state, looper, rendering, input controls and session persistence gradually. Avoid a large rewrite immediately before release. Add regression tests and document signal flow.

## Audit limitations
The preliminary review covered index.html and selected root documentation paths, not every historical file or runtime behavior. License and provenance review remain open.
