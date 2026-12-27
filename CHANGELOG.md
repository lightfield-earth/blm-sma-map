# Changelog

The version lives here and in the git tags (`vX.Y.Z`).

## [Unreleased]

## [1.3.0] — 2026-12-26

The legend folds on every screen, with a new look in the same typeface as the map.

### Added

- On larger screens, the legend can now be folded away too; it starts open, and "Hide" appears when the mouse is over it

### Changed

- The Legend button is smaller and shows the nine land colors as dots
- The legend, credits and scale use Lato, like the place names on the map, so they look the same on every device
- The legend's title stands out more, and its section headings are lighter
- The logo box matches the legend's rounder corners and softer shadow
- On phones held sideways, the legend shows its two sections side by side, so it fits without scrolling on most phones
- When the legend does need scrolling, its bottom edge fades to show there is more

### Fixed

- The fullscreen button no longer appears in browsers that don't allow fullscreen, such as on iPhones, where it did nothing

## [1.2.0] — 2026-12-26

The map now fits phones: the legend folds away, and the credits stay off the logo.

### Added

- On phones, the legend folds to a "Legend" button: closed at first, one tap to open or close

### Fixed

- On phones, the map credits no longer cover the logo and scale

## [1.1.0] — 2026-12-26

The legend now explains the water on the map.

### Added

- Legend entries for lakes and reservoirs, and for intermittent lakes (the dots)

### Changed

- The map credits now fold to the "i" button on the first zoom, not only on the first drag

## [1.0.0] — 2026-12-26

First tagged release of the redesigned map.

### Added

- Lakes and reservoirs in solid blue, and dry lake beds as dots
- Credit and date for the BLM data (November 2026)

### Changed

- Land management is now raster tiles to zoom 12, with pixels of about 19 m (previously about 38 m detail)
- New land colors: Defense is sage, and blue is used only for water
- Quieter basemap: roads, borders and labels support the land colors, and terrain shows through the roads
- The map stays flat with north up

### Fixed

- Alaska Native lands show as Tribal instead of gray
- Hudson Bay and Baffin Bay names no longer repeat

### Known limits

- No data for Hawaii or the territories
- Eastern national forests include private land inside their boundaries
- The page is not yet designed for phones
