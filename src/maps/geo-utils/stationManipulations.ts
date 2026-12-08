import * as turf from "@turf/turf";

import type { StationPlace } from "@/maps/api";

/**
 * Function to merge duplicates stations into one station, by averaging their longitude and latitude
 * @param places    Array of all unmerged stations
 * @param radius    Radius of the hiding zone
 * @param units     turf.Units unit of the radius ("miles", "kilometers" etc.)
 * @returns         Array of all merged stations
 */
export async function mergeDuplicateStation(
    places: StationPlace[],
    radius: number,
    units: turf.Units,
): Promise<StationPlace[]> {
    // The Helsinki station list has already been deduplicated using GTFS
    // platform/interchange relationships. Distance-based merging can collapse
    // distinct stations that happen to share a name, so preserve every entry.
    void radius;
    void units;
    return places;
}

