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

const removedStationCoordinates: Array<[number, number]> = [
    [60.166758, 24.972192], // Utrikesministeriet / Ulkoministeriö
    [60.1943555, 24.9451685], // Fredriksb. verkstad / Pasilan konepaja
    [60.165167, 24.943862], // Trekanten / Kolmikulma
    [60.17025, 24.9535155], // Regeringsgatan / Hallituskatu
    [60.162816, 24.92488], // Kalevankatu
    [60.16241, 24.931506], // Sandvikstorget / Hietalahdentori
    [60.1578, 24.9358655], // Styrmansgatan / Perämiehenkatu
    [60.1588425, 24.915149], // Medelhavsgatan / Välimerenkatu
    [60.1683945, 24.9418335], // Studenthuset / Ylioppilastalo
    [60.1921795, 24.9611245], // Vallgårds bibliotek / Vallilan kirjasto
    [60.167472, 24.951921], // Salutorget / Kauppatori
    [60.1836365, 24.952523], // Björnparken / Karhupuisto
];

function filterRemovedStations(stations: CustomStation[]): CustomStation[] {
    return stations.filter(
        (station) =>
            !removedStationCoordinates.some(
                ([lat, lng]) =>
                    Math.abs(station.lat - lat) < 0.000002 &&
                    Math.abs(station.lng - lng) < 0.000002,
            ),
    );
}

/**
 * Loads the curated HSL zone A station list and constructs the Helsinki
 * play-area polygon from the full 400 m buffer around each remaining station.
 * Runtime duplicate merging is disabled because it is not appropriate for
 * this curated dataset.
 */
export async function initializeHelsinkiProject(): Promise<void> {
    let stations = customStations.get();
    if (
        helsinkiDataInitialized.get() &&
        mapGeoJSON.get() !== null &&
        stations.length === 110
    ) {
        return;
    }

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
    const sourceStations = Array.isArray(parsed)
        ? parsed
        : parsed.customStations ?? parsed.stations ?? [];

    if (sourceStations.length !== 122) {
        throw new Error(
            `Expected 122 source stations before the additional removals, received ${sourceStations.length}`,
        );
    }

    stations = filterRemovedStations(sourceStations);
    if (stations.length !== 110) {
        throw new Error(
            `Expected 110 Helsinki stations after the additional removals, received ${stations.length}`,
        );
    }

    customStations.set(stations);
    useCustomStations.set(true);
    includeDefaultStations.set(false);
    mergeDuplicates.set(false);
    hidingRadius.set(400);
    hidingRadiusUnits.set("meters");
    helsinkiDataInitialized.set(true);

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
