import * as turf from "@turf/turf";

import {
    customStations,
    helsinkiDataInitialized,
    hidingRadius,
    hidingRadiusUnits,
    includeDefaultStations,
    mapGeoJSON,
    mergeDuplicates,
    useCustomStations,
} from "@/lib/context";
import type { CustomStation } from "@/maps/api";
import compressedStations from "./helsinki-stations.deflate.b64?raw";

/**
 * Loads the pre-deduplicated HSL zone A station list and constructs the
 * Helsinki play-area polygon from the full 400 m buffer around each station.
 * This intentionally bypasses the app's OSM-boundary lookup and runtime
 * duplicate merging, which are not appropriate for this curated dataset.
 */
export async function initializeHelsinkiProject(): Promise<void> {
    if (helsinkiDataInitialized.get() && mapGeoJSON.get() !== null) return;

    let stations = customStations.get();
    // Reload when an existing browser still has the previous 148-station set.
    if (!helsinkiDataInitialized.get() || stations.length !== 122) {
        const binary = atob(compressedStations.trim());
        const bytes = Uint8Array.from(binary, (character) =>
            character.charCodeAt(0),
        );
        const stream = new Blob([bytes])
            .stream()
            .pipeThrough(new DecompressionStream("deflate"));
        const json = await new Response(stream).text();
        const parsed = JSON.parse(json) as
            | CustomStation[]
            | { customStations?: CustomStation[]; stations?: CustomStation[] };
        stations = Array.isArray(parsed)
            ? parsed
            : parsed.customStations ?? parsed.stations ?? [];

        if (stations.length !== 122) {
            throw new Error(
                `Expected 122 curated Helsinki stations, received ${stations.length}`,
            );
        }

        customStations.set(stations);
        useCustomStations.set(true);
        includeDefaultStations.set(false);
        mergeDuplicates.set(false);
        hidingRadius.set(400);
        hidingRadiusUnits.set("meters");
        helsinkiDataInitialized.set(true);
    }

    const buffers = stations.map((station) =>
        turf.circle([station.lng, station.lat], 400, {
            steps: 32,
            units: "meters",
            properties: { stationId: station.id, name: station.name },
        }),
    );
    const union = turf.union(turf.featureCollection(buffers));
    if (!union) throw new Error("Could not construct the Helsinki play area");

    mapGeoJSON.set(turf.featureCollection([union]));
}
