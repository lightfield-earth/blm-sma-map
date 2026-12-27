// The basemap design: restyles the basemap so it supports the land management colors instead of
// competing with them. Reading order: land classes, terrain, places, then roads. Roads are for
// getting your bearings, not for navigation.
//
//   applyDesign(layers) -> layers      (called by build_style.mjs on the visible layers)
//
// Two ideas do most of the work:
//   - the hillshade draws over every line, so terrain runs through the roads
//   - over the land colors, main roads and place names are darker; elsewhere (white background) they
//     are lighter versions of the same hues. DATA_AREA decides which.

// Rough outline of where the land data exists: the lower 48 and Alaska. The source has no Hawaii or
// territories. It only sets how dark roads and names are, so it does not need to be exact.
const DATA_AREA = { type: "MultiPolygon", coordinates: [
  [[[-125, 48.4], [-123.3, 48.3], [-122.8, 49], [-95.2, 49], [-95, 49.4], [-89.5, 48], [-84.8, 46.7],
    [-82.5, 45.3], [-82.4, 43], [-83.1, 42.1], [-82.7, 41.7], [-79, 42.8], [-79, 43.3], [-76.5, 44],
    [-74.8, 45], [-71.5, 45], [-70.3, 46.2], [-69.2, 47.4], [-68, 47.2], [-67.8, 45.7], [-66.8, 44.7],
    [-69, 41], [-75, 35], [-79, 31], [-79.5, 25], [-82.5, 24.3], [-84, 29.5], [-97, 25.9], [-99.2, 26.4],
    [-99.5, 27.5], [-100.5, 28.8], [-101.4, 29.77], [-102.4, 29.77], [-103.1, 28.98], [-104.5, 29.6],
    [-106.5, 31.75], [-108.2, 31.78], [-108.2, 31.33], [-111.07, 31.33], [-114.8, 32.5],
    [-117.13, 32.53], [-125, 32.5], [-125, 48.4]]],
  [[[-172, 72], [-141, 72], [-141, 60.3], [-135.5, 59.8], [-130, 56], [-130, 54.7], [-172, 51], [-172, 72]]],
] };

const gray = (l) => `hsl(0, 0%, ${l}%)`;
const zoom = (...stops) => ["interpolate", ["linear"], ["zoom"], ...stops];
const overData = (yes, no) => ["case", ["within", DATA_AREA], yes, no];
// one color over the land data and one elsewhere at regional zooms, a single color from z9.5
const regional = (yes, no, close) => zoom(8.8, overData(yes, no), 9.5, close);

// Keyed by the first word of the layer id ("Highway road", "Highway road link", "Highway road outline"...)
const ROADS = {
  Highway: {
    color: regional("hsl(350, 22%, 50%)", "hsl(350, 24%, 55%)", "hsl(350, 22%, 52%)"),
    width: zoom(5, .5, 7, 1.1, 8, 1.5, 9, 1.8, 11, 2.4, 12, 3, 14, 5.5, 18, 24),
    opacity: zoom(5, .45, 8, .68, 9.5, .75, 12, .75),
  },
  Trunk: {
    color: regional("hsl(14, 45%, 36%)", "hsl(16, 42%, 55%)", "hsl(16, 42%, 53%)"),
    width: zoom(5, .3, 7, .8, 9, 1.3, 11, 1.9, 12, 2.8, 14, 5.5, 18, 23),
    opacity: zoom(6, .35, 8, .72, 8.8, .72, 9.5, .62, 12, .7),
  },
  Primary: {
    color: regional("hsl(22, 38%, 31%)", "hsl(28, 38%, 50%)", "hsl(28, 38%, 42%)"),
    width: zoom(7, .7, 8, 1.15, 9, 1.1, 11, 1.4, 12, 2.2, 14, 5, 18, 22),
    opacity: zoom(7, .35, 8, .62, 8.8, .62, 9.5, .44, 10.5, .4, 12, .55),
  },
  Secondary: {
    color: gray(58), width: zoom(8, .4, 11, 1.1, 12, 1.8, 14, 5, 18, 22), opacity: zoom(9, 0, 10.5, .4, 12, .6),
  },
  Tertiary: {
    color: gray(64), width: zoom(9, .3, 11, .7, 12, 1.2, 14, 4, 18, 20), opacity: zoom(10, 0, 11.5, .4, 13, .65),
  },
  Minor: {
    color: gray(68), width: zoom(12, .5, 13, .9, 14, 1.8, 18, 13), opacity: zoom(12, 0, 13, .5, 15, .8),
  },
  Service: {
    color: gray(68), width: zoom(13, .4, 14, .8, 16, 3, 18, 8), opacity: zoom(13, 0, 14.5, .6),
  },
};
const RAMP_WIDTH = zoom(8, .4, 11, .6, 12, .9, 14, 3, 18, 14);
const RAMP_OPACITY = zoom(10, 0, 11.5, .3, 13, .5, 15, .7);   // ramps overlap, so they add up at interchanges
const ROAD_EDGE = { color: "hsla(0, 0%, 100%, 0.75)", opacity: zoom(12, 0, 14, .7) };   // white edges only close in

const WATER = "hsl(210, 45%, 47%)";
const WATER_FILL = "hsl(208, 32%, 66%)";
const WATERWAY_OPACITY = zoom(5, .75, 8, .6, 12, .7);

// Besides one centered point, the tiles carry dozens of coastal fragments of these bays, each labeled
// "Hudson Bay" or "Baffin Bay" in English. Drop the fragments by their French name (same fix as the
// Copernicus terrain and ecoregions maps).
const DUPLICATE_WATER_NAMES = ["Baie d'Hudson", "Baie de Baffin"];

const MAJOR_PARKS = ["in", ["get", "class"],
  ["literal", ["national_park", "national_monument", "national_forest", "national_recreation_area"]]];
const TOP_RANKED = ["<=", ["get", "rank"], 2];

function styleRoad(layer) {
  const { id, paint } = layer;
  const construction = /construction/.test(id);
  const road = ROADS[id.split(" ")[0]];
  if (construction && !/dash/.test(id)) paint["line-color"] = gray(60);
  if (!road) return;
  if (/outline/.test(id)) {
    paint["line-color"] = ROAD_EDGE.color;
    paint["line-opacity"] = ROAD_EDGE.opacity;
    return;
  }
  paint["line-opacity"] = road.opacity;
  if (construction) return;
  paint["line-color"] = road.color;
  paint["line-width"] = road.width;
  if (/link/.test(id)) {
    paint["line-width"] = RAMP_WIDTH;
    paint["line-opacity"] = RAMP_OPACITY;
  }
}

function styleWaterway({ id, paint }) {
  paint["line-opacity"] = WATERWAY_OPACITY;
  if (/intermittent/.test(id)) {
    paint["line-color"] = "hsl(212, 45%, 52%)";
    paint["line-width"] = zoom(9, .2, 12, .5, 14, .8, 20, 3);
  } else {
    paint["line-color"] = WATER;
    paint["line-width"] = id.startsWith("River") ? zoom(4, .4, 8, .9, 12, 1.6, 20, 6) : zoom(9, .3, 12, .6, 20, 6);
  }
}

function stylePlace({ id, layout, paint }) {
  const kind = id.split(" ")[0];
  // one weight for every place from z9; semi-bold cities at wider zooms, where the land colors need it
  if (["City", "Village", "Other"].includes(kind)) {
    layout["text-font"] = ["step", ["zoom"], ["literal", layout["text-font"]],
                           9, ["literal", ["Lato Regular", "Noto Sans Regular"]]];
  }
  const quiet = "hsl(205, 11%, 47%)";
  paint["text-color"] = kind === "Capital" ? gray(14)
    : kind === "Country" ? gray(30)
    : kind === "City" ? overData("hsl(205, 18%, 30%)", quiet)
    : overData("hsl(205, 15%, 36%)", quiet);
  setHalo(paint, 0.9, 1.4);
}

// "Ocean labels" holds bays and seas but also most lake names. Lakes need dark, outlined text to read on
// the water fill; bays and seas stay light on the white ocean.
function styleWaterNames({ layout, paint }) {
  const lake = (yes, no) => ["match", ["get", "class"], ["lake", "pond", "reservoir"], yes, no];
  layout["text-font"] = lake(["literal", ["Lato Regular", "Noto Sans Regular"]], ["literal", layout["text-font"]]);
  paint["text-color"] = lake("hsl(212, 65%, 30%)", paint["text-color"]);
  paint["text-halo-color"] = lake("hsla(0, 0%, 100%, 0.85)", "hsla(0, 0%, 100%, 0)");
  paint["text-halo-width"] = 1.2;
}

function setHalo(paint, alpha, width) {
  paint["text-halo-color"] = `hsla(0, 0%, 100%, ${alpha})`;
  paint["text-halo-width"] = width;
}

// Highway numbers: small plain text instead of a box that stretches to fit. Refs can be lists
// ("RADIAL 1;MEX 85"): show the first, and skip long ones.
function styleHighwayNumbers(layer) {
  const ref = ["let", "r", ["to-string", ["get", "ref"]],
    ["case", ["in", ";", ["var", "r"]], ["slice", ["var", "r"], 0, ["index-of", ";", ["var", "r"]]], ["var", "r"]]];
  layer.minzoom = 10;
  layer.filter = ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "class"], "motorway"],
                  ["has", "ref"], ["<=", ["length", ref], 8]];
  for (const key of Object.keys(layer.layout)) if (key.startsWith("icon")) delete layer.layout[key];
  Object.assign(layer.layout, { "text-field": ref, "text-size": 10, "symbol-spacing": 900, "text-padding": 20 });
  layer.paint = { "text-color": "hsl(350, 18%, 38%)" };
  setHalo(layer.paint, 0.85, 1.3);
}

// The base style draws bridges and tunnels in their own layers, which are hidden, leaving gaps in the
// roads. Drop those tests so they draw as ordinary road.
function dropBrunnelTests(filter) {
  if (!Array.isArray(filter)) return filter;
  const isBrunnelTest = (f) => Array.isArray(f) && (
    (["==", "!=", "in", "!in", "has", "!has"].includes(f[0]) && f[1] === "brunnel") ||
    (f[0] === "match" && Array.isArray(f[1]) && f[1][0] === "get" && f[1][1] === "brunnel"));
  return filter.filter((f) => !isBrunnelTest(f)).map(dropBrunnelTests);
}

export function applyDesign(input) {
  const DROPPED = ["Primary road shield", "Secondary road shield", "Tertiary road shield"];
  const layers = structuredClone(input).filter((l) => !DROPPED.includes(l.id));
  const indexOf = (id) => {
    const i = layers.findIndex((l) => l.id === id);
    if (i < 0) throw new Error(`basemap design: no "${id}" layer in the style`);
    return i;
  };
  const get = (id) => layers[indexOf(id)];

  for (const layer of layers) {
    const { id, type, "source-layer": source } = layer;
    const paint = (layer.paint ??= {});
    if (type === "line" && source === "transportation") {
      if (layer.filter) layer.filter = dropBrunnelTests(layer.filter);
      if (/road|link/.test(id)) styleRoad(layer);   // "Highway link outline" has no "road" in its name
      if (/rail/.test(id)) paint["line-opacity"] = zoom(8, .3, 12, .5, 15, .8);
    }
    if (type === "line" && source === "waterway" && !/outline/.test(id)) styleWaterway(layer);
    if (type === "symbol" && source === "place") stylePlace(layer);
    if (type === "symbol" && source === "park") {
      paint["text-color"] = "hsl(25, 45%, 24%)";   // brown: green would read as the Agriculture class
      setHalo(paint, 0.85, 1.2);
    }
    if (type === "symbol" && source === "water_name") {
      layer.filter = [...layer.filter, ["!in", "name", ...DUPLICATE_WATER_NAMES]];
    }
    if (id === "Ocean labels") styleWaterNames(layer);
    // From z8, one name at the center of each lake: repeating names along the line skips small lakes and
    // prints some twice. Zoomed out, the repeating rule keeps the Great Lakes named.
    if (id === "Lakeline labels") layer.layout["symbol-placement"] = ["step", ["zoom"], "line", 8, "line-center"];
    if (type === "symbol" && (source === "waterway" || id.startsWith("Lake"))) {
      paint["text-color"] = "hsl(212, 65%, 30%)";
      setHalo(paint, 0.85, 1.2);
    }
  }

  Object.assign(get("Other border").paint, {
    "line-color": gray(48), "line-width": zoom(3, .4, 5, .6, 8, .9, 12, 1.4), "line-opacity": zoom(2, 0, 3, 1, 8, .9, 9.5, .55) });
  Object.assign(get("Country border").paint, { "line-color": gray(56), "line-width": zoom(3, .7, 5, 1, 8, 1.4, 12, 2) });
  Object.assign(get("Disputed border").paint, { "line-color": gray(56), "line-width": zoom(3, .5, 5, .8, 8, 1.2, 12, 1.8) });

  styleHighwayNumbers(get("Highway shield"));
  get("Road labels").minzoom = 13;
  get("Road labels").paint["text-color"] = gray(35);

  // Water: a solid blue, the only blue on the map (no land class uses it). It hides the land class
  // under a lake on purpose. The ocean is white, with a coastline; it is filled because the land data
  // runs into bays and sounds (Puget Sound showed as gray Undetermined land).
  // The fills draw over the river lines, so a river disappears where it runs through a lake.
  const water = get("Water");
  const isOcean = ["==", ["get", "class"], "ocean"];
  const isSeasonal = ["==", ["get", "intermittent"], 1];
  const waterLayer = (id, type, filter, paint) => ({
    id, type, source: water.source, "source-layer": water["source-layer"], filter: ["all", ...filter], paint });
  layers.splice(indexOf("Water"), 1);
  layers.splice(indexOf("Other waterway intermittent") + 1, 0,
    waterLayer("Water", "fill", [["!", isOcean], ["!", isSeasonal]], { "fill-color": WATER_FILL }),
    // intermittent lakes (many are playas): dots over the land class. index.html draws the "dots" image.
    waterLayer("Dry lakes", "fill", [["match", ["get", "class"], ["lake", "pond"], true, false], isSeasonal],
               { "fill-pattern": "dots" }),
    waterLayer("Ocean", "fill", [isOcean], { "fill-color": "#fff" }),
    waterLayer("Coastline", "line", [["==", ["geometry-type"], "Polygon"], isOcean],
               { "line-color": "hsl(208, 10%, 62%)", "line-width": zoom(3, .5, 7, .8, 12, 1.1) }));

  // Parks: the major designations first; wilderness, study areas, state parks and the rest from z10
  const parks = get("National park labels");
  const otherParks = structuredClone(parks);
  parks.filter = ["all", TOP_RANKED, MAJOR_PARKS];
  otherParks.id = "Other protected area labels";
  otherParks.minzoom = 10;
  // some areas are named only "1", "2"...: skip names that are just a number
  const isNamed = ["==", ["to-number", ["get", "name"], -1], -1];
  otherParks.filter = ["all", TOP_RANKED, ["!", MAJOR_PARKS], isNamed];
  otherParks.layout["text-size"] = 11;
  layers.splice(indexOf("National park labels"), 0, otherParks);

  // Island names from z12: tiny islands were named while the lakes around them were not
  const otherPlaces = get("Other labels");
  const islands = structuredClone(otherPlaces);
  const isIsland = ["match", ["get", "class"], ["island", "islet"], true, false];
  otherPlaces.filter = ["match", ["get", "class"], ["hamlet", "neighbourhood", "suburb"], true, false];
  islands.id = "Island labels";
  islands.minzoom = 12;
  islands.filter = isIsland;
  layers.splice(indexOf("Other labels"), 0, islands);

  // Terrain shading over every line, under every label
  const [hillshade] = layers.splice(indexOf("hillshade"), 1);
  layers.splice(layers.findIndex((l) => l.type === "symbol"), 0, hillshade);
  return layers;
}
