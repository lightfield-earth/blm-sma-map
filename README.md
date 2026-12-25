# blm-sma-map

The BLM national Surface Management Agency layer (who administers each parcel of land), shaded
with Copernicus GLO-30 hillshade, over an OpenStreetMap basemap. Live at
https://land-management.lightfield.earth.

## Files

- `base_style.json`: the white-canvas OpenMapTiles basemap style (edit this for basemap changes)
- `basemap_design.mjs`: the basemap design (road, water, border and label colors, widths and zooms),
  applied to the basemap by the build so it supports the land colors instead of competing with them
- `build_style.mjs`: builds `style.json` from `base_style.json`: adds the land management fill and the
  hillshade (which shades the fill, roads and water), applies the design and bakes the basemap's
  TileJSON into the style
- `style.json`: generated; do not edit by hand
- `index.html`: the page; loads `style.json` and adds the controls, legend and logo. The legend's
  colors mirror the fill in `build_style.mjs`: keep the two in step
- `tile-retry.js`: retries failed tile, glyph and sprite requests so the map never keeps holes
  (shared with the other published maps)
- `vendor/maplibre-gl-4.7.1/`: self-hosted MapLibre GL JS

## Updating the style

```sh
node build_style.mjs          # rewrites style.json
python3 -m http.server 8001   # preview at http://127.0.0.1:8001
```

Commit `base_style.json`, `basemap_design.mjs`, `build_style.mjs` and the regenerated `style.json` together, then
push to `main` (GitHub Pages serves the repo root).

Tiles are served from `tiles.lightfield.earth` (see the private `lightfield-earth/tiles-worker` repo).
