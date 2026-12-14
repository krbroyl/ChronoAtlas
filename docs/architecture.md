# ChronoAtlas architecture (v0.8)

Static, dependency-free ES modules; no bundler or backend. Run `python -m http.server 8000` from the repository root and open http://localhost:8000. GitHub Pages serves the same files. Opening index.html directly from a file browser is no longer supported (module and JSON requests require HTTP).

## Ownership
- index.html: shell, controls and SVG layers only.
- assets/atlas.css: desktop/mobile styling.
- src/bootstrap.js: startup and failure reporting.
- src/data-loader.js: concurrent fetch and validation of data files.
- src/model.js: pure validation, stable identifiers, date conversion, evidence normalization.
- src/app.js: retained map/timeline controller and rendering. Shared state remains here for this migration; view extraction is incremental.
- data/figures.json: canonical people and location records. Existing sources and date windows retained. IDs persisted; imports without IDs are assigned deterministic ones. Treat IDs as opaque after assignment.
- data/history-events.json: canonical independent milestones, including scripts. No second embedded copy.
- data/religion-milestones.json: independent religious milestones.
- data/coastlines.json / modern-borders.geojson: geographic assets; no geographic claim inferred from map projection.
- data/figures.schema.json: basic persisted shape; model.js enforces semantic constraints too.

## Evidence
Source links are not verification. Event windows are not continuous presence, regional coordinates are illustrative, narrative sequence is separate from chronological order. Imported script ancestry is a claim from The Tree of Writing, not a proven genealogy. Do not silently convert missing coordinates to points.

## Regression checks
Run `npm test` (Node 20+; built-in node:test; no installation required). Run `npm run check` for syntax checks. The migration is not a source audit, and automated model tests do not replace browser testing. Preserve existing IDs on edits; run validation before importing additional datasets.

## v0.9 relationship view experiment

`src/graph-model.js` builds a source-attributed graph from the canonical historical context records. Each node references its historical event ID; edges record imported ancestry or stimulus claims and certainty. No synthetic universal root is displayed. `src/graph-view.js` owns only diagram presentation and selection, not time. The controller supplies the shared year and map callbacks. The genealogy and chronological branches layouts are two views of the same graph. Selecting a node pans to the attestation origin without changing time; Jump to attestation explicitly changes the global clock. The map origin overlay is independent of the 100-year historical context filter. The end year denotes approximate end of significant use, not proof of extinction; null does not imply continuing use. Future nodes are optional. Primary parent links only; multiple influences and other entity classes are future work. The graph is intentionally opt-in on mobile.
