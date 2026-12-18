// ============================================================
// GEOCODING UTILITY
// ============================================================

// Geocoding means converting a human-readable location (such as "Manali, India") into geographical coordinates (longitude and latitude).
// We use the OpenStreetMap Nominatim API to find these coordinates.

// Export an asynchronous function so it can be imported and used in other files, such as listingController.js.
module.exports = async (location, country) => {
  // 1. CHECK REQUIRED INPUTS
  // Check whether both location and country are provided.
  // If either value is missing, return null because we cannot perform an accurate location search.
  if (!location || !country) {
    return null;
  }

  // 2. PREPARE SEARCH QUERY
  // Combine location and country into one search string.
  // encodeURIComponent() converts special characters and spaces into URL-safe characters.
  // Example: "Manali, India" becomes an encoded query.
  const query = encodeURIComponent(`${location}, ${country}`);

  // 3. CREATE NOMINATIM API URL
  // Build the API URL using the encoded search query.
  // q       = location to search for.
  // format  = jsonv2 means the response will be in JSON format.
  // limit=1 = return only the first matching result.
  const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=jsonv2&limit=1`;

  // 4. SEND REQUEST TO OPENSTREETMAP
  // fetch() sends an HTTP request to the Nominatim API.
  // await waits until the API responds.
  const response = await fetch(url, {
    // Headers provide additional information about our request.
    headers: {
      // Identify our application to the OpenStreetMap service.
      "User-Agent": "WanderLustApp/1.0",

      // Request the response in English.
      "Accept-Language": "en",
    },
  });

  // 5. CHECK API RESPONSE
  // response.ok is true when the HTTP status is successful (2xx).
  // If the API request fails, throw an error with its status code.
  if (!response.ok) {
    throw new Error(`Geocoding failed: ${response.status}`);
  }

  // 6. CONVERT API RESPONSE INTO JSON
  // Convert the API response body into JavaScript data.
  // Nominatim returns an array of matching location results.
  const data = await response.json();

  // 7. CHECK WHETHER LOCATION WAS FOUND
  // If the returned array is empty, no matching location was found.
  // Return null because coordinates are unavailable.
  if (data.length === 0) {
    return null;
  }

  // 8. RETURN COORDINATES IN GEOJSON FORMAT
  // Return the location in GeoJSON Point format.
  // MongoDB can store this structure for geographical queries.
  return {
    type: "Point",

    // GeoJSON requires coordinates in this order: [longitude, latitude]
    // parseFloat() converts the API's coordinate strings into numbers.
    coordinates: [parseFloat(data[0].lon), parseFloat(data[0].lat)],
  };
};
