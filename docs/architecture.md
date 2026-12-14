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
