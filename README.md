# Helsinki / Helsingfors – Jet Lag Hide and Seek map data

This is a **separate Helsinki data project** prepared from the Porvoo app's data format.
The Porvoo repository itself has not been modified.

## Included files

- `data/helsinki_app_config.json` – Porvoo-compatible app configuration.
- `data/hsl_zone_A.geojson` – HSL fare-zone A polygon from the supplied GeoJSON.
- `data/helsinki_play_area.geojson` – union of complete 400 m buffers around all included station centres.
- `data/station_deduplication_audit.csv` – station names, coordinates, modes and merged GTFS stop IDs.
- `patches/mergeDuplicateStation_override.ts.txt` – replacement function body for the Helsinki app copy; prevents the old runtime merge rule from incorrectly combining distinct same-named stations.

## Selection and deduplication

- HSL GTFS route types used: `0` (tram), `1` (metro), and `109` (commuter rail).
- Only GTFS stops with `zone_id = A`, `location_type = 0`, and service by one of those route types were considered.
- All selected stop centres were also checked against the supplied HSL zone A polygon.
- GTFS `parent_station` and `stop_areas.txt` were used to merge platforms belonging to one station/transfer area.
- Exact same-name stops within 200 m were merged (including opposite-side-of-street platforms).
- Exact same-name cross-mode stops within 350 m were merged as a shared interchange.
- Similar names alone were never used as a merge criterion.
- The final station centres are the mean coordinates of the merged platforms.
- Each final centre receives a complete 400 m buffer. Buffers are unioned in EPSG:3067 and converted back to WGS84; they are not clipped to zone A.

## Result summary

- Unique game locations: **122**
- Tram-served locations: **136**
- Metro-served locations: **10**
- Commuter-rail-served locations: **4**
- Hiding radius: **400 m**

Mode totals overlap where a single location is served by more than one mode.

## Important implementation note

The original Porvoo app's `mergeDuplicateStation` function merges equal names whenever their hiding zones overlap. That behaviour is too broad for Helsinki. Replace the body of `mergeDuplicateStation` in the Helsinki copy of `src/maps/geo-utils/stationManipulations.ts` with the function in `patches/mergeDuplicateStation_override.ts.txt`. Do not change the Porvoo repository.

## Sources

- HSL GTFS archive supplied for this project (`hsl.zip`; includes `stops.txt`, `routes.txt`, `trips.txt`, `stop_times.txt`, `stop_areas.txt`, and `translations.txt`).
- HSL fare-zone GeoJSON supplied for this project.
- Base app/data schema: `sebbeam-afk/Porvoo` (used as reference only; not modified).

The GTFS archive is a dated snapshot. Refresh the archive and rerun preprocessing before using the map for a future game date.

## Current curated station set

The active Helsinki HSL zone A dataset contains 122 locations after the 26 requested removals (2026-12-17). Every remaining location retains its full 400 m hiding radius.
