
const fetchNearbyPlaces = async (coordinates) => {

  // GeoJSON coordinates are stored as [longitude, latitude].
  const [longitude, latitude] = coordinates;

  // Search within a 5 km radius.
  const radius = 5000;

  // Overpass API query to find nearby attractions.
  const query = `
    [out:json][timeout:25];
    (
      nwr(around:${radius},${latitude},${longitude})["tourism"~"attraction|museum|viewpoint|zoo|theme_park"];
      nwr(around:${radius},${latitude},${longitude})["historic"];
      nwr(around:${radius},${latitude},${longitude})["leisure"="park"];
    );
    out center tags;
  `;

  // Send the query to OpenStreetMap Overpass API.
  
const response = await fetch(
  "https://ovp.dresel.systems/api-as/interpreter",
  {
    method: "POST",
    headers: {
  "Content-Type": "application/x-www-form-urlencoded",
  "User-Agent": "WanderLust/1.0 (nearby attractions feature)",
  "Accept": "application/json",
},
    body: new URLSearchParams({ data: query }),
  }
);


  if (!response.ok) {
  const errorMessage = await response.text();

  console.log("Overpass Status:", response.status);
  console.log("Overpass Error Response:", errorMessage);

  throw new Error(`Nearby places API failed: ${response.status}`);
}
  const data = await response.json();

  // Calculate distance between two geographical points.
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const toRadians = (degree) => degree * Math.PI / 180;

    const R = 6371; // Earth's radius in kilometres.

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  // Convert API results into a simpler array.
  const places = data.elements.map((place) => {
    // Ignore places that don't have a name.
if (!place.tags?.name) {
  return null;
}
    const placeLat = place.lat ?? place.center?.lat;
    const placeLon = place.lon ?? place.center?.lon;

    if (placeLat == null || placeLon == null) {
      return null;
    }

    return {
      name: place.tags?.name || "Unnamed attraction",
      type:
        place.tags?.tourism ||
        place.tags?.historic ||
        place.tags?.leisure ||
        "Attraction",
      latitude: placeLat,
      longitude: placeLon,
      distance: calculateDistance(
        latitude,
        longitude,
        placeLat,
        placeLon
      ),
    };
  });

  // Remove invalid results, sort by distance and return the nearest 10.
  return places
  .filter((place) => place !== null)
  .sort((a, b) => a.distance - b.distance)
  .slice(0, 10);
};

module.exports = fetchNearbyPlaces;
