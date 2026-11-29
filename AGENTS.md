# AGENTS.md instructions for hotwire-bay-2

<INSTRUCTIONS>
- Primary goal: Hotwire Bay 2, the sequel to Hotwire Bay (repo andre-larsson/hotwire-bay). A 2D top-down open-world browser game with a much larger procedural map, published at https://a403.space/hotwire-bay-2/ and linked from the Games hub (andre-larsson/games).
- Repository: project GitHub Pages site. Every path in `index.html` is relative, so the game works under `/hotwire-bay-2/` and from `file://`.
- Structure: plain JavaScript with no dependencies, no npm and no build step. `index.html` loads `src/*.js` as classic scripts in file-name order. All files share one global scope: no imports, no modules. A new file needs a `<script>` tag in `index.html`. Do not name a top-level variable after a window property (`top`, `location`, `name`, `status`).
- Preview/dev: open `index.html` directly in a browser. It must keep working from `file://`. `node tools/serve.mjs` serves it over HTTP when needed.
- Lint: no linter is configured. `for f in src/*.js; do node --check $f; done` catches syntax errors.
- Tests: `node tools/test-world.mjs` checks the world generator without a browser. With `google-chrome` on the path, `node tools/drive.mjs tools/smoke.mjs`, `tools/playthrough.mjs` (plays every job type, every contact's big job and every landmark event to the payout, takes a seed argument) and `tools/soak.mjs` (traffic health). Run all of them after changing generation, roads, AI or jobs. `tools/events.mjs` drives the landmark events with a bot in several vehicles: run it after changing vehicle physics or the medal times. Each `drive.mjs` run starts its own Chrome, so run the browser tools in parallel (`&` and `wait`) to save time.
- World units: 1 tile is 40 px, 10 px is 1 m, speeds are px/s (× 0.36 gives km/h). The map is 640 × 448 tiles.
- Road surface: `surfaceAt` decides road or off road. Rural roads are vector polylines (`edge.pts`), stamped into `rmap` for tiles. Keep the drawing, `rmap` and `nearestEdge` in agreement.
- Districts: `DKIND` in `02-terrain.js` holds, for each kind of district, the contact's trade, their big job and the bonus for holding it. `holds(key)` counts owned districts of a kind. Call `countHolds()` after ownership changes.
- Landmark events: `genEvents` in `05-world.js` builds the courses from its own random stream, after everything else, so it cannot change the rest of a county. Best times are saved per seed, so a change to a course invalidates them.
- Deploy: `.github/workflows/pages.yml` checks syntax, checks that `index.html` lists every file in `src/`, runs the world check and deploys `index.html`, `style.css` and `src/` on push to `main`.
- Saves: `localStorage` key `hotwire-bay-2-save-v1`. `initProgress` fills in fields that an older save lacks, so add new save fields to `newSave`.
</INSTRUCTIONS>
