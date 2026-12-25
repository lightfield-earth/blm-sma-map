// Build the BLM Surface Management Agency map style: the white-canvas OSM basemap (restyled by
// basemap_design.mjs) + the land management fill + global hillshade.
//
//   node build_style.mjs
//
// Reads base_style.json, adds the land management layer and the hillshade, applies the basemap design,
// and writes style.json. The page (index.html) just loads style.json and adds the controls, legend and logo.
import fs from "node:fs";
import { applyDesign } from "./basemap_design.mjs";

const HERE = new URL(".", import.meta.url).pathname;
const base = JSON.parse(fs.readFileSync(HERE + "base_style.json", "utf8"));

const SMA_TILES = "https://tiles.lightfield.earth/blm_national_surface_management_data_z9_D11/{z}/{x}/{y}.mvt";
const HILL_TILES = "https://tiles.lightfield.earth/hillshade_tiles_planet_z12_webp/{z}/{x}/{y}.webp";

// Land management fill, colored by administering department (and agency, for BIA lands).
// The legend in index.html lists the same colors as hex; keep the two in step.
const sma = {
  id: "blm-sma-polygons", type: "fill", source: "blm-sma", "source-layer": "blm_national_surface_management_data",
  paint: {
    "fill-color": [
      "case",
      ["==", ["get", "ADMIN_DEPT_CODE"], "PVT"], "hsl(5, 91%, 83%)",
      ["in", ["get", "ADMIN_DEPT_CODE"], ["literal", ["ST", "LG"]]], "hsl(286, 32%, 85%)",
      ["==", ["get", "ADMIN_DEPT_CODE"], "DOD"], "hsl(208, 46%, 80%)",
      ["==", ["get", "ADMIN_DEPT_CODE"], "DOE"], "hsl(60, 100%, 90%)",
      ["all", ["==", ["get", "ADMIN_DEPT_CODE"], "DOI"], ["==", ["get", "ADMIN_AGENCY_CODE"], "BIA"]], "hsl(35, 98%, 82%)",
      ["==", ["get", "ADMIN_DEPT_CODE"], "DOI"], "hsl(41, 43%, 82%)",
      ["==", ["get", "ADMIN_DEPT_CODE"], "USDA"], "hsl(109, 49%, 85%)",
      ["in", ["get", "ADMIN_DEPT_CODE"], ["literal", ["OTHFE", "DOS", "DOT", "VA", "DHS", "HHS", "HUD", "IA", "DOC", "DOJ"]]], "hsl(329, 90%, 92%)",
      ["in", ["get", "ADMIN_DEPT_CODE"], ["literal", ["NVTALL", "NVTPIC"]]], "hsl(35, 98%, 82%)",
      "hsl(332, 0%, 90%)",   // everything else: undetermined
    ],
  },
};

// The hillshade is black with the shade in alpha, so it must sit ON TOP of the land management fill
// to blend with it (it multiplies the fill instead of washing it out). The fill goes directly above the
// background; the design then lifts the hillshade above the roads and water, under the labels.
const hillshade = { id: "hillshade", type: "raster", source: "hillshade",
  paint: { "raster-resampling": "nearest", "raster-fade-duration": 0 } };

const out = [];
for (const l of base.layers) {
  if (l.id === "Residential") out.push(sma, hillshade);
  out.push(l);
}
if (!out.includes(sma)) throw new Error('base style has no "Residential" layer to put the land management fill under');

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
    // the land management tiles stop at z9; MapLibre over-zooms them beyond that
    "blm-sma": { type: "vector", tiles: [SMA_TILES], minzoom: 2, maxzoom: 9 },
    hillshade: { type: "raster", tiles: [HILL_TILES], tileSize: 256, minzoom: 0, maxzoom: 12,
                 attribution: "Hillshade: Copernicus GLO-30" },
  },
  layers: applyDesign(out.filter((l) => !isHidden(l))),
};

fs.writeFileSync(HERE + "style.json", JSON.stringify(style, null, 2) + "\n");
console.log(`style.json written: ${style.layers.length} layers, sources: ${Object.keys(style.sources).join(", ")}`);
