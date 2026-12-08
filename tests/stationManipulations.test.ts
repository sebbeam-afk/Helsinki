import { describe, expect, it } from "vitest";

import type { StationPlace } from "@/maps/api";
import { mergeDuplicateStation } from "../src/maps/geo-utils/stationManipulations";

describe("mergeDuplicateStation", () => {
    it("preserves curated station entries even when names and buffers overlap", async () => {
        const places: StationPlace[] = [
            {
                type: "Feature",
                geometry: { type: "Point", coordinates: [24.9417, 60.1719] },
                properties: { id: "hsl:one", name: "Central station" },
            },
            {
                type: "Feature",
                geometry: { type: "Point", coordinates: [24.9420, 60.1720] },
                properties: { id: "hsl:two", name: "Central station" },
            },
        ];

        const result = await mergeDuplicateStation(places, 400, "meters");
        expect(result).toHaveLength(2);
        expect(result.map((place) => place.properties.id)).toEqual([
            "hsl:one",
            "hsl:two",
        ]);
        expect(result.map((place) => place.geometry.coordinates)).toEqual(
            places.map((place) => place.geometry.coordinates),
        );
    });

    it("preserves different stations with the same name far apart", async () => {
        const places: StationPlace[] = [
            {
                type: "Feature",
                geometry: { type: "Point", coordinates: [24.94, 60.17] },
                properties: { id: "hsl:a", name: "Station" },
            },
            {
                type: "Feature",
                geometry: { type: "Point", coordinates: [24.99, 60.20] },
                properties: { id: "hsl:b", name: "Station" },
            },
        ];

        expect(await mergeDuplicateStation(places, 400, "meters")).toEqual(
            places,
        );
    });
});
