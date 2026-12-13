# constil8t0R · Spatial Harmonic Synthesizer

Open index.html in a modern browser or serve locally with Node and npm run dev. Visit http://127.0.0.1:5517/ and click the entry button to enable audio. Begin at a low listening level. The source and playable build are the same single HTML file. The local server provides a consistent origin for worklets and session recovery.

Use Project to download a portable project before switching browsers or origins. Browser recovery is local. After reload, recover the previous take or explicitly resume autosave for the new performance. Use the recorder for a stereo mix. A project and a recording serve different purposes.

## Development

Install Node.js 22 with npm and Python 3. From this directory run

```sh
npm ci
npx playwright install chromium firefox webkit
npm run check
```

The check covers inline syntax, deterministic grain renders and Playwright in three engines. With a local server running, use LOCAL_SERVER=1 npm run check. To check a separate file use npm run check -- /absolute/path/to/build.html. This starts its own temporary server on port 5518. Use a known project build, since browser tests execute its code.

With npm run dev active, run npm run screens for the layout matrix, node tests/audition.cjs for an instrument-generated WAV and screenshot, or npm run profile for process and frame samples on macOS. Run each separately. Outputs under test-results are temporary. Impeccable is optional. For a fresh project install use npx impeccable install --providers=codex --scope=project --no-hook.

Read [the checkpoint](DEVELOPMENT_CHECKPOINT.md), [technical plan](docs/REVIEW.md), [work log](docs/WORK_STATUS.md), [design principles](DESIGN.md), [product](PRODUCT.md) and [release notes](DEPLOY.md). See the [master backlog](https://github.com/sudgra/constil8t0r/issues/1) for ongoing intake.
