// Build the BLM Surface Management Agency map style: the white-canvas OSM basemap (restyled by
// basemap_design.mjs) + the land management raster + global hillshade.
//
//   node build_style.mjs
//
// Reads base_style.json, adds the land management layer and the hillshade, applies the basemap design,
// and writes style.json. The page (index.html) just loads style.json and adds the controls, legend and logo.
import fs from "node:fs";
import { applyDesign } from "./basemap_design.mjs";

const HERE = new URL(".", import.meta.url).pathname;
const base = JSON.parse(fs.readFileSync(HERE + "base_style.json", "utf8"));

// Built by the data-layers/blm-sma-layer repo (decision D6). Every class, including Alaska Native lands, is
// already colored in the tiles, so there are no agency codes to match here.
const SMA_TILES = "https://tiles.lightfield.earth/blm_sma_classes_z12_2026-11-09_pastel1-sage/{z}/{x}/{y}.png";
const HILL_TILES = "https://tiles.lightfield.earth/hillshade_tiles_planet_z12_webp/{z}/{x}/{y}.webp";

// Land management classes. The legend in index.html lists the colors baked into the tiles; keep the two
// in step (colormaps/pastel1-sage.csv in data-layers/blm-sma-layer).
const sma = { id: "land-management", type: "raster", source: "land-management",
  paint: { "raster-resampling": "nearest", "raster-fade-duration": 0 } };

// The hillshade is black with the shade in alpha, so it must sit ON TOP of the land management layer
// to blend with it (it multiplies the colors instead of washing them out). The land goes directly above the
// background; the design then lifts the hillshade above the roads and water, under the labels.
const hillshade = { id: "hillshade", type: "raster", source: "hillshade",
  paint: { "raster-resampling": "nearest", "raster-fade-duration": 0 } };

const out = [];
for (const l of base.layers) {
  if (l.id === "Residential") out.push(sma, hillshade);
  out.push(l);
}
if (!out.includes(sma)) throw new Error('base style has no "Residential" layer to put the land management layer under');

// Bake each vector source's TileJSON into the style (tiles/zoom range/bounds/attribution). With a
// `url`, MapLibre must fetch the TileJSON before it can request a single vector tile: an extra
// round trip on every cold page load.
async function inlineTileJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TileJSON ${url}: HTTP ${res.status}`);
  const tj = await res.json();
  return { type: "vector", tiles: tj.tiles, minzoom: tj.minzoom, maxzoom: tj.maxzoom, bounds: tj.bounds,
           ...(tj.attribution && { attribution: tj.attribution }) };
}
const vectorSources = {};
for (const [id, src] of Object.entries(base.sources)) {
  vectorSources[id] = src.type === "vector" && src.url ? await inlineTileJSON(src.url) : src;
}

// Hidden layers (visibility: none) draw nothing but are still parsed; drop them from the built
// style (base_style.json keeps them for editing).
const isHidden = (l) => l.layout?.visibility === "none";

const style = {
  version: 8,
  name: "BLM Surface Management Agency",
  metadata: { "lightfield:generated-by": "build_style.mjs" },
  glyphs: base.glyphs, sprite: base.sprite,
  sources: {
    ...vectorSources,
    // Both rasters are 512 px tiles. The hillshade is declared as 256 on purpose: MapLibre then loads it one
    // zoom deeper, which keeps ridges sharp on high-resolution screens but takes more requests. 512 is
    // lighter and slightly softer; index.html switches to it on standard screens.
    // The land data covers the lower 48 and Alaska, hence the bounds.
    "land-management": { type: "raster", tiles: [SMA_TILES], tileSize: 512, minzoom: 0, maxzoom: 12,
                         bounds: [-180, 24, 180, 72], attribution: "Land management: BLM, November 2026" },
    hillshade: { type: "raster", tiles: [HILL_TILES], tileSize: 256, minzoom: 0, maxzoom: 12,
                 attribution: "Hillshade: Copernicus GLO-30" },
  },
  layers: applyDesign(out.filter((l) => !isHidden(l))),
};

fs.writeFileSync(HERE + "style.json", JSON.stringify(style, null, 2) + "\n");
console.log(`style.json written: ${style.layers.length} layers, sources: ${Object.keys(style.sources).join(", ")}`);
