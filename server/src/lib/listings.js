
export function filterListings(
  listings,
  { area, type, maxRent, amenities } = {}
) {
  return listings.filter((listing) => {
    const listingAmenities = listing.amenities ?? [];

    const matchesArea = area === undefined || listing.area === area;
    const matchesType = type === undefined || listing.type === type;
    const matchesRent =
      maxRent === undefined || listing.rent <= maxRent;

    const matchesAmenities =
      amenities === undefined ||
      amenities.every((amenity) =>
        listingAmenities.includes(amenity)
      );

    return (
      matchesArea &&
      matchesType &&
      matchesRent &&
      matchesAmenities
    );
  });
}

export function sortByRent(listings, direction = "asc") {
  return listings.toSorted((a, b) => {
    return direction === "desc"
      ? b.rent - a.rent
      : a.rent - b.rent;
  });
}

export function groupByArea(listings) {
  return listings.reduce((groups, listing) => {
    const area = listing.area;

    if (!groups[area]) {
      groups[area] = [];
    }

    groups[area].push(listing);

    return groups;
  }, {});
}

export function averageRent(listings) {
  if (listings.length === 0) {
    return null;
  }

  const total = listings.reduce(
    (sum, listing) => sum + listing.rent,
    0
  );

  return Math.round(total / listings.length);
}

export function updateListing(listings, id, changes) {
  return listings.map((listing) =>
    listing.id === id
      ? { ...listing, ...changes }
      : listing
  );
}
