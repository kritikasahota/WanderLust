// ============================================================
// NEARBY PLACES / ATTRACTIONS UTILITY
// ============================================================

// This function finds nearby tourist attractions using the OpenStreetMap Overpass API.
// It accepts geographical coordinates and returns the 10 nearest attractions within a 5 km radius.

const fetchNearbyPlaces = async (coordinates) => {
  // 1. EXTRACT GEOGRAPHICAL COORDINATES

  // GeoJSON stores coordinates in this order: [longitude, latitude].
  // Destructure the coordinates array into separate variables.
  const [longitude, latitude] = coordinates;

  // 2. SET SEARCH RADIUS
  // Define the search radius as 5000 metres (5 kilometres).
  const radius = 5000;

  // 3. CREATE OVERPASS API QUERY
  // Overpass API uses its own query language to search for geographical objects in OpenStreetMap.
  // nwr = searches nodes, ways and relations.
  // around = searches objects within the specified radius.
  // tourism = finds tourist attractions, museums, viewpoints, zoos and theme parks.
  // historic = finds historically important places.
  // leisure = finds parks.
  // out center tags = returns object details, tags and centre coordinates for ways and relations.
  const query = `
    [out:json][timeout:25];
    (
      nwr(around:${radius},${latitude},${longitude})["tourism"~"attraction|museum|viewpoint|zoo|theme_park"];
      nwr(around:${radius},${latitude},${longitude})["historic"];
      nwr(around:${radius},${latitude},${longitude})["leisure"="park"];
    );
    out center tags;
  `;

  // 4. SEND REQUEST TO OPENSTREETMAP OVERPASS API
  // fetch() sends the query to the Overpass API.
  // await waits until the API responds.
  const response = await fetch(
    "https://ovp.dresel.systems/api-as/interpreter",
    {
      // POST method is used to send the Overpass query in the request body.
      method: "POST",

      // Headers provide information about the request.
      headers: {
        // Tell the server that the request body contains URL-encoded form data.
        "Content-Type": "application/x-www-form-urlencoded",

        // Identify the WanderLust application.
        "User-Agent": "WanderLust/1.0 (nearby attractions feature)",

        // Request the response in JSON format.
        Accept: "application/json",
      },

      // URLSearchParams converts the query into URL-encoded form data before sending it.
      body: new URLSearchParams({ data: query }),
    },
  );

  // 5. HANDLE API ERRORS

  // response.ok is true when the HTTP response status indicates success (2xx).
  if (!response.ok) {
    // Read the error response returned by the API.
    const errorMessage = await response.text();

    // Log the HTTP status code for debugging.
    console.log("Overpass Status:", response.status);

    // Log the actual error response from the API.
    console.log("Overpass Error Response:", errorMessage);

    // Throw an error if the API request was unsuccessful.
    throw new Error(`Nearby places API failed: ${response.status}`);
  }

  // 6. CONVERT API RESPONSE INTO JSON

  // Convert the successful API response into JavaScript data.
  // The returned data contains an elements array of nearby geographical objects.
  const data = await response.json();

  // 7. CALCULATE DISTANCE BETWEEN TWO LOCATIONS

  // This helper function calculates the geographical distance between the property and a nearby attraction.
  // It uses the Haversine formula to calculate the distance between two points on the Earth's surface.
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    // Convert degrees into radians because JavaScript trigonometric functions use radians.
    const toRadians = (degree) => (degree * Math.PI) / 180;

    // Earth's approximate radius in kilometres.
    const R = 6371;

    // Calculate the difference between the two latitudes and convert it into radians.
    const dLat = toRadians(lat2 - lat1);

    // Calculate the difference between the two longitudes and convert it into radians.
    const dLon = toRadians(lon2 - lon1);

    // Apply the Haversine formula to calculate the intermediate value used for distance calculation.
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    // Calculate the angular distance between the two points.
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    // Multiply by Earth's radius to get the distance in kilometres.
    return R * c;
  };

  // 8. CONVERT API RESULTS INTO A SIMPLER ARRAY

  // data.elements contains the geographical objects returned by the Overpass API.
  // map() processes each object and creates a simplified object containing only the information needed by WanderLust.
  const places = data.elements.map((place) => {
    // Ignore attractions that do not have a name.
    // Optional chaining (?.) prevents errors if tags are missing.
    if (!place.tags?.name) {
      return null;
    }

    // Extract the attraction's latitude and longitude.
    // Nodes usually contain lat and lon directly.
    // Ways and relations may contain coordinates inside center.
    // The nullish coalescing operator (??) uses the center coordinates when the direct coordinates are null or undefined.
    const placeLat = place.lat ?? place.center?.lat;
    const placeLon = place.lon ?? place.center?.lon;

    // Ignore attractions if geographical coordinates are missing.
    if (placeLat == null || placeLon == null) {
      return null;
    }

    // Return a simplified attraction object.
    return {
      // Store the attraction's name.
      // Use "Unnamed attraction" as a fallback value.
      name: place.tags?.name || "Unnamed attraction",

      // Determine the attraction type using its OpenStreetMap tags.
      // Check tourism first, then historic, then leisure.
      // If none exists, use "Attraction".
      type:
        place.tags?.tourism ||
        place.tags?.historic ||
        place.tags?.leisure ||
        "Attraction",

      // Store the attraction's geographical coordinates.
      latitude: placeLat,
      longitude: placeLon,

      // Calculate the distance between the property and this attraction using the Haversine formula.
      distance: calculateDistance(latitude, longitude, placeLat, placeLon),
    };
  });

  // 9. FILTER, SORT AND RETURN NEAREST ATTRACTIONS
  // filter() removes null values created for invalid results.
  // sort() arranges attractions from nearest to farthest.
  // slice(0, 10) returns only the first 10 attractions.
  return places
    .filter((place) => place !== null)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 10);
};


module.exports = fetchNearbyPlaces;
