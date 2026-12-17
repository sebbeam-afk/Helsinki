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
    [60.1627935, 24.939119], // Stora Robertsgatan / Iso Roobertinkatu
    [60.161023, 24.947501], // Skarpskyttegatan / Tarkk'ampujankatu
    [60.173434, 24.9493605], // Kajsaniemiparken / Kaisaniemenpuisto
    [60.185793, 24.979447], // Fiskehamnen/Leogatan / Kalasatama/Leonkatu
    [60.200669, 24.963969], // Nylandersparken / Nylanderinpuisto
    [60.204073, 24.8957035], // Brånakärrsvägen / Kytösuontie
    [60.195683, 24.87341], // Tegelbacken / Tiilimäki
    [60.19506766666666, 24.902261], // Granvägen / Kuusitie
    [60.1929765, 24.9437775], // Kotkagatan / Kotkankatu
    [60.196758, 24.9287665], // Löneboställsporten / Palkkatilanportti
    [60.161442, 24.924773], // Sandviken / Hietalahti
    [60.158222, 24.94525], // Kaptensgatan / Kapteeninkatu
    [60.1690075, 24.9501665], // Senatstorget / Senaatintori
    [60.170346, 24.937787], // Glaspalatset / Lasipalatsi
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

const additionalStations: CustomStation[] = [
    {
        id: "extra-herttoniemi-metro",
        name: "Hertonäs metrostation / Herttoniemen metroasema",
        lat: 60.19457,
        lng: 25.03023,
    },
    {
        id: "extra-keilaniemi-metro",
        name: "Kägeluddens metrostation / Keilaniemen metroasema",
        lat: 60.17565,
        lng: 24.82948,
    },
    {
        id: "extra-oulunkyla-rail",
        name: "Åggelby tågstation / Oulunkylän rautatieasema",
        lat: 60.2281,
        lng: 24.96648,
    },
    {
        id: "extra-huopalahti-rail",
        name: "Hoplax tågstation / Huopalahden rautatieasema",
        lat: 60.21834,
        lng: 24.8935,
    },
];

/**
 * Loads the curated Helsinki station list and constructs the Helsinki
 * play-area polygon from the full 400 m buffer around each remaining station.
 * Runtime duplicate merging is disabled because it is not appropriate for
 * this curated dataset.
 */
export async function initializeHelsinkiProject(): Promise<void> {
    let stations = customStations.get();
    if (
        helsinkiDataInitialized.get() &&
        mapGeoJSON.get() !== null &&
        stations.length === 100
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

    stations = [...filterRemovedStations(sourceStations), ...additionalStations];
    if (stations.length !== 100) {
        throw new Error(
            `Expected 100 Helsinki stations after removals and additions, received ${stations.length}`,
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
