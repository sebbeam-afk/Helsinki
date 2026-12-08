import { inflateSync } from "node:zlib";
import * as turf from "@turf/turf";
import { describe, expect, it } from "vitest";

import compressedStations from "@/lib/helsinki-stations.deflate.b64?raw";

describe("Helsinki station dataset", () => {
    it("contains 148 unique, valid station locations", () => {
        const binary = atob(compressedStations.trim());
        const bytes = Uint8Array.from(binary, (character) =>
            character.charCodeAt(0),
        );
        const parsed = JSON.parse(inflateSync(bytes).toString("utf8")) as
            | Array<{ id: string; name: string; lat: number; lng: number }>
            | {
                  customStations?: Array<{
                      id: string;
                      name: string;
                      lat: number;
                      lng: number;
                  }>;
                  stations?: Array<{
                      id: string;
                      name: string;
                      lat: number;
                      lng: number;
                  }>;
              };
        const stations = Array.isArray(parsed)
            ? parsed
            : parsed.customStations ?? parsed.stations ?? [];

        expect(stations).toHaveLength(148);
        expect(new Set(stations.map((station) => station.name)).size).toBe(148);
        expect(
            stations.every(
                (station) =>
                    typeof station.id === "string" &&
                    typeof station.name === "string" &&
                    Number.isFinite(station.lat) &&
                    Number.isFinite(station.lng),
            ),
        ).toBe(true);

        const buffers = stations.map((station) =>
            turf.circle([station.lng, station.lat], 400, {
                steps: 32,
                units: "meters",
            }),
        );
        const playArea = turf.union(turf.featureCollection(buffers));
        expect(playArea).not.toBeNull();
        expect(["Polygon", "MultiPolygon"]).toContain(
            playArea?.geometry.type,
        );
    });
});
