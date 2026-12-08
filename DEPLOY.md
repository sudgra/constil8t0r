# Deploy a version

From this repository on a clean, up-to-date `main` branch, run:

```sh
./deploy.sh /path/to/constil8t0R_v6_182.html
```

Keep the input file outside the repository so the clean-tree check can pass. Name every new file with a new version number. The script checks HTML document structure and the syntax of inline JavaScript using Python 3 and Node.js; these checks do not prove the instrument works in a browser. It checks the origin and branch, fetches main, saves the new version under `versions/`, updates `index.html`, commits and pushes, and verifies the remote commit. Existing versions remain in Git history and `versions/`.

Git must already be authenticated and have a configured author. If a push fails after the commit, the commit remains locally: resolve authentication or the remote conflict, then push and verify it manually. Install and authenticate GitHub CLI (`gh`) to see the latest Pages build status; that status can refer to an earlier commit. A successful push alone does not confirm that Pages has published the new version. No credentials are stored by the script.
