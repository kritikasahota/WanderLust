
// ============================================================
// GEOCODING UTILITY
// ============================================================

// Converts a location into geographical coordinates
// using the OpenStreetMap Nominatim API.

module.exports = async (location, country) => {

  // 1. Check whether location and country are provided.
  if (!location || !country) {
    return null;
  }

  // 2. Combine location and country into a search query.
  const query = encodeURIComponent(`${location}, ${country}`);

  // 3. Nominatim API URL.
  const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=jsonv2&limit=1`;

  // 4. Send request to OpenStreetMap.
  const response = await fetch(url, {
    headers: {
      "User-Agent": "WanderLustApp/1.0",
      "Accept-Language": "en",
    },
  });

  // 5. Check API response.
  if (!response.ok) {
    throw new Error(`Geocoding failed: ${response.status}`);
  }

  // 6. Convert response into JSON.
  const data = await response.json();

  // 7. Return null if location is not found.
  if (data.length === 0) {
    return null;
  }

  // 8. Return coordinates in GeoJSON format.
  // Order must be [longitude, latitude].
  return {
    type: "Point",
    coordinates: [
      parseFloat(data[0].lon),
      parseFloat(data[0].lat),
    ],
  };
};
