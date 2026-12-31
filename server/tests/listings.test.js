
import { describe, it, expect } from "vitest";

import { listings } from "../src/data/listings.js";

import {
  filterListings,
  sortByRent,
  groupByArea,
  averageRent,
  updateListing
} from "../src/lib/listings.js";

describe("filterListings", () => {
  it("filters listings by area", () => {
    const result = filterListings(listings, {
      area: "Lakeside"
    });

    expect(result.length).toBe(3);
    expect(result.every((item) => item.area === "Lakeside")).toBe(true);
  });

  it("filters by maximum rent including zero", () => {
    const result = filterListings(listings, {
      maxRent: 0
    });

    expect(result).toEqual([]);
  });

  it("handles listings without amenities", () => {
    const result = filterListings(listings, {
      amenities: ["WiFi"]
    });

    expect(result.every((item) =>
      (item.amenities ?? []).includes("WiFi")
    )).toBe(true);
  });
});

describe("sortByRent", () => {
  it("sorts rent from lowest to highest", () => {
    const result = sortByRent(listings, "asc");

    expect(result[0].rent).toBe(5000);
    expect(result[result.length - 1].rent).toBe(40000);
  });

  it("sorts rent from highest to lowest", () => {
    const result = sortByRent(listings, "desc");

    expect(result[0].rent).toBe(40000);
    expect(result[result.length - 1].rent).toBe(5000);
  });

  it("does not change the original array", () => {
    const original = [...listings];

    sortByRent(listings, "asc");

    expect(listings).toEqual(original);
  });
});

describe("groupByArea", () => {
  it("groups listings by area", () => {
    const result = groupByArea(listings);

    expect(result.Lakeside.length).toBe(3);
    expect(result.Bagar.length).toBe(3);
  });

  it("returns an empty object for an empty list", () => {
    expect(groupByArea([])).toEqual({});
  });
});

describe("averageRent", () => {
  it("calculates the rounded average rent", () => {
    expect(averageRent([
      { rent: 5000 },
      { rent: 10000 },
      { rent: 15000 }
    ])).toBe(10000);
  });

  it("returns null for an empty list", () => {
    expect(averageRent([])).toBe(null);
  });
});

describe("updateListing", () => {
  it("updates a listing without changing the original", () => {
    const original = [...listings];

    const result = updateListing(listings, 1, {
      rent: 10000
    });

    expect(result[0].rent).toBe(10000);
    expect(listings[0].rent).toBe(8000);
    expect(listings).toEqual(original);
  });

  it("returns a new array when the ID does not exist", () => {
    const result = updateListing(listings, 999, {
      rent: 10000
    });

    expect(result).not.toBe(listings);
    expect(result).toEqual(listings);
  });
});
