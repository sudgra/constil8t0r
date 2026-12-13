# Review, release and rollback

## Local review

Keep production main unchanged. Follow README.md to install test dependencies. From the development checkout, create and verify a local review build with

```sh
cp index.html ../constil8t0R_v6_191.html
npm run check -- ../constil8t0R_v6_191.html
cmp index.html ../constil8t0R_v6_191.html
```

The check uses a fresh loopback server and records a SHA-256 digest. The read-only GitHub workflow runs on development and fix branch pushes and pull requests once present on GitHub. It has no deployment step. A workflow file alone does not enforce branch protection. Keep human listening, real iPhone/iPad and older Mac tests separate from automated acceptance.

## Rollback for testing

Export the performance project before switching builds. For the pre-development standalone version use the included v6.190 review file or run

```sh
git show 328a080:index.html > ../constil8t0R_v6_190.html
```

Open the extracted file separately. This leaves the working tree and branch untouched. Use a separate browser profile to avoid sharing recovery across versions. Earlier builds may lack the current recovery guard and new templates.

## Production only after owner approval

The existing deploy.sh is a publishing command. It expects a clean authenticated main at the configured origin and an external versioned file. The development copy now stages that file and runs the same syntax, DSP and browser checks before any fetch, commit or push. Install the exact test dependencies before use. The main copy has not been changed. Once authorised, verify the reviewed digest and version, repository state and intended publication separately. The script copies the artifact into versions and index.html, commits and pushes main, then checks the remote commit. Pages publication needs its own verification. If a push fails, inspect the local commit and remote head before any retry.

A production rollback requires separate approval. Restore a reviewed prior index.html in a new change and repeat the supported checks for that version. Do not rewrite shared history. Preserve historical versions until usage and licensing are decided.
