# Dominator's portfolio

A multi-page GitHub Pages portfolio featuring Android, music, web and open-source projects. Built with static HTML, CSS and JavaScript, plus a small Three.js scene and a Rust/WebAssembly motion fallback. The GitHub archive and stats use GitHub's public API with local JSON snapshots as a fallback. The first 100 public repositories are loaded; fork status follows GitHub's API and does not necessarily reflect project ancestry described in a repository's README.

## Run locally

Install Node.js, then run `npm ci` and `npm run build`. Run `npm start` to build and serve the site. The Rust module is optional for local previews: a JavaScript fallback runs when it isn't present.

## Deploy

See `UPLOAD-INSTRUCTIONS.txt` and `upload-to-github.sh`. In GitHub repository Settings → Pages, choose **GitHub Actions** as the build source. On pushes to `master` or `main`, the workflow builds the site and its Rust WebAssembly module, then deploys it. If using another branch, change the workflow branch trigger or run it manually. The upload script requests the GitHub token securely at runtime; never put a token in source files.

## Customize

Edit the page HTML files to update the biography and projects. `style.css` contains the design, `script.js` powers shared interactions and repository browsing, and `github.js` renders profile stats. Update `repos.json` and `profile.json` when you want a newer offline snapshot. The portfolio milestones are custom and are not official GitHub trophies.
