# blm-sma-map

The BLM national Surface Management Agency layer (who administers each parcel of land), shaded
with Copernicus GLO-30 hillshade, over an OpenStreetMap basemap. Live at
https://land-management.lightfield.earth.

## Files

- `base_style.json`: the white-canvas OpenMapTiles basemap style (edit this for basemap changes)
- `basemap_design.mjs`: the basemap design (road, water, border and label colors, widths and zooms),
  applied to the basemap by the build so it supports the land colors instead of competing with them
- `build_style.mjs`: builds `style.json` from `base_style.json`: adds the land management
  raster and the hillshade (which shades the land, roads and water), applies the design and bakes the basemap's
  TileJSON into the style
- `style.json`: generated; do not edit by hand
- `index.html`: the page; loads `style.json` and adds the controls, legend and logo. The legend's
  colors mirror the ones baked into the land management tiles: keep the two in step
- `tile-retry.js`: retries failed tile, glyph and sprite requests so the map never keeps holes
  (shared with the other published maps)
- `vendor/maplibre-gl-4.7.1/`: self-hosted MapLibre GL JS
- `vendor/lato-6.0.0/`: self-hosted Lato, for the text around the map (from the `@fontsource/lato` package)
- `CHANGELOG.md`: what changed in each release

## Updating the style

```sh
node build_style.mjs          # rewrites style.json
python3 -m http.server 8001   # preview at http://127.0.0.1:8001
```

Commit `base_style.json`, `basemap_design.mjs`, `build_style.mjs` and the regenerated `style.json` together, then
push to `main` (GitHub Pages serves the repo root).

The land management tiles (`blm_sma_classes_z12_2026-11-09_pastel1-sage`: BLM's release date, then the
colormap) are built by the private `lightfield-earth/blm-sma-layer` repo and must be in the cloud before a
style that uses them is pushed to `main`. New data or colors get a new tile name; update it, the legend and the
date in the land management credit (`build_style.mjs`) together.

The data covers the lower 48 states and Alaska. It has nothing for Hawaii or the territories.

Thin white strips beside some state lines, visible at high zoom, are gaps in BLM's data where the two states' areas do
not meet. The long ones are on the Arizona–New Mexico and Colorado–New Mexico lines. They are left as published.

Tiles are served from `tiles.lightfield.earth` (see the private `lightfield-earth/tiles-worker` repo).
