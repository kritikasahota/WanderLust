
const sampleListings = [
  {
    title: "Luxury Beach Villa in North Goa",
    description:
      "Enjoy a relaxing beach vacation in this beautiful villa near Anjuna Beach. Features a private pool, spacious interiors and easy beach access.",
    image: {
      url: "https://images.unsplash.com/photo-1571896349842-33c89424de2d",
      filename: "sampleListings/goa-villa",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1571896349842-33c89424de2d",
        filename: "sampleListings/goa-villa-1",
      },
      {
        url: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9",
        filename: "sampleListings/goa-villa-2",
      },
    ],
    price: 6500,
    location: "Anjuna, Goa",
    country: "India",
    geometry: { type: "Point", coordinates: [73.7409, 15.5736] },
    propertyType: "Villa",
    amenities: ["Swimming Pool", "WiFi", "AC", "Parking", "Kitchen"],
    highlights: ["Near Anjuna Beach", "Private Pool", "Sea View"],
  },

  {
    title: "Mountain View Wooden Cottage",
    description:
      "A peaceful wooden cottage surrounded by beautiful Himalayan mountains. Perfect for couples and nature lovers looking for a relaxing getaway.",
    image: {
      url: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8",
      filename: "sampleListings/manali-cottage",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8",
        filename: "sampleListings/manali-cottage-1",
      },
      {
        url: "https://images.unsplash.com/photo-1510798831971-661eb04b3739",
        filename: "sampleListings/manali-cottage-2",
      },
    ],
    price: 3200,
    location: "Old Manali, Himachal Pradesh",
    country: "India",
    geometry: { type: "Point", coordinates: [77.1892, 32.2574] },
    propertyType: "Cottage",
    amenities: ["WiFi", "Heating", "Parking", "Mountain View"],
    highlights: ["Himalayan Views", "Wooden Interiors", "Peaceful Location"],
  },

  {
    title: "Royal Heritage Haveli",
    description:
      "Experience traditional Rajasthani hospitality in this beautifully designed heritage-style haveli with traditional interiors and modern comforts.",
    image: {
      url: "https://images.unsplash.com/photo-1566073771259-6a8506099945",
      filename: "sampleListings/jaipur-haveli",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1566073771259-6a8506099945",
        filename: "sampleListings/jaipur-haveli-1",
      },
      {
        url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb",
        filename: "sampleListings/jaipur-haveli-2",
      },
    ],
    price: 4800,
    location: "Amer, Jaipur",
    country: "India",
    geometry: { type: "Point", coordinates: [75.8513, 26.9855] },
    propertyType: "Heritage Stay",
    amenities: ["WiFi", "AC", "Restaurant", "Swimming Pool"],
    highlights: ["Traditional Architecture", "Royal Interiors", "Fort Views"],
  },

  {
    title: "Lake View Boutique Stay",
    description:
      "Wake up to beautiful views of Lake Pichola in this elegant boutique stay. Enjoy traditional architecture, peaceful surroundings and comfortable rooms.",
    image: {
      url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb",
      filename: "sampleListings/udaipur-stay",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb",
        filename: "sampleListings/udaipur-stay-1",
      },
      {
        url: "https://images.unsplash.com/photo-1582719508461-905c673771fd",
        filename: "sampleListings/udaipur-stay-2",
      },
    ],
    price: 5500,
    location: "Lake Pichola, Udaipur",
    country: "India",
    geometry: { type: "Point", coordinates: [73.6812, 24.5760] },
    propertyType: "Boutique Hotel",
    amenities: ["WiFi", "AC", "Restaurant", "Room Service"],
    highlights: ["Lake View", "Heritage Architecture", "Rooftop Dining"],
  },

  {
    title: "Tea Garden Homestay",
    description:
      "Stay amidst the lush green tea gardens of Munnar. This comfortable homestay offers fresh mountain air, scenic views and a peaceful atmosphere.",
    image: {
      url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e",
      filename: "sampleListings/munnar-homestay",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e",
        filename: "sampleListings/munnar-homestay-1",
      },
      {
        url: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8",
        filename: "sampleListings/munnar-homestay-2",
      },
    ],
    price: 2800,
    location: "Munnar, Kerala",
    country: "India",
    geometry: { type: "Point", coordinates: [77.0595, 10.0889] },
    propertyType: "Homestay",
    amenities: ["WiFi", "Parking", "Breakfast", "Garden"],
    highlights: ["Tea Garden Views", "Nature Retreat", "Fresh Mountain Air"],
  },

  {
    title: "Backwater Houseboat Experience",
    description:
      "Enjoy a unique stay on the beautiful Kerala backwaters. Experience traditional houseboat living with comfortable bedrooms and delicious local food.",
    image: {
      url: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21",
      filename: "sampleListings/kerala-houseboat",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21",
        filename: "sampleListings/kerala-houseboat-1",
      },
      {
        url: "https://images.unsplash.com/photo-1519046904884-53103b34b206",
        filename: "sampleListings/kerala-houseboat-2",
      },
    ],
    price: 7500,
    location: "Alleppey, Kerala",
    country: "India",
    geometry: { type: "Point", coordinates: [76.3388, 9.4981] },
    propertyType: "Houseboat",
    amenities: ["AC", "Meals Included", "Private Bathroom", "Room Service"],
    highlights: ["Backwater Views", "Traditional Houseboat", "Local Cuisine"],
  },

  {
    title: "Riverside Retreat in Rishikesh",
    description:
      "A peaceful riverside retreat surrounded by greenery. Ideal for travellers interested in yoga, adventure activities and relaxing by the Ganges.",
    image: {
      url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
      filename: "sampleListings/rishikesh-retreat",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
        filename: "sampleListings/rishikesh-retreat-1",
      },
      {
        url: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e",
        filename: "sampleListings/rishikesh-retreat-2",
      },
    ],
    price: 3500,
    location: "Tapovan, Rishikesh",
    country: "India",
    geometry: { type: "Point", coordinates: [78.3247, 30.1271] },
    propertyType: "Resort",
    amenities: ["WiFi", "Yoga Space", "Restaurant", "Parking"],
    highlights: ["Riverside Location", "Yoga Sessions", "Mountain Views"],
  },

  {
    title: "Luxury Desert Camp",
    description:
      "Experience the magic of the Thar Desert with a comfortable luxury tent, traditional Rajasthani food and beautiful desert surroundings.",
    image: {
      url: "https://images.unsplash.com/photo-1509316785289-025f5b846b35",
      filename: "sampleListings/jaisalmer-camp",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1509316785289-025f5b846b35",
        filename: "sampleListings/jaisalmer-camp-1",
      },
      {
        url: "https://images.unsplash.com/photo-1473580044384-7ba9967e16a0",
        filename: "sampleListings/jaisalmer-camp-2",
      },
    ],
    price: 4200,
    location: "Sam Sand Dunes, Jaisalmer",
    country: "India",
    geometry: { type: "Point", coordinates: [70.6975, 26.8310] },
    propertyType: "Camping",
    amenities: ["Meals Included", "Parking", "Outdoor Seating"],
    highlights: ["Desert Safari", "Cultural Performances", "Sunset Views"],
  },

  {
    title: "Cozy Apartment Near Marine Drive",
    description:
      "A modern and comfortable apartment in the heart of Mumbai. Conveniently located for exploring the city's attractions, restaurants and shopping areas.",
    image: {
      url: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267",
      filename: "sampleListings/mumbai-apartment",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267",
        filename: "sampleListings/mumbai-apartment-1",
      },
      {
        url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85",
        filename: "sampleListings/mumbai-apartment-2",
      },
    ],
    price: 5200,
    location: "Marine Drive, Mumbai",
    country: "India",
    geometry: { type: "Point", coordinates: [72.8235, 18.9432] },
    propertyType: "Apartment",
    amenities: ["WiFi", "AC", "Kitchen", "TV", "Elevator"],
    highlights: ["City Views", "Central Location", "Modern Interiors"],
  },

  {
    title: "Peaceful Beachside Homestay",
    description:
      "A charming homestay near the beaches of Gokarna. Enjoy a relaxed coastal atmosphere, comfortable rooms and beautiful sunsets.",
    image: {
      url: "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2",
      filename: "sampleListings/gokarna-homestay",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2",
        filename: "sampleListings/gokarna-homestay-1",
      },
      {
        url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
        filename: "sampleListings/gokarna-homestay-2",
      },
    ],
    price: 2400,
    location: "Gokarna, Karnataka",
    country: "India",
    geometry: { type: "Point", coordinates: [74.3188, 14.5479] },
    propertyType: "Homestay",
    amenities: ["WiFi", "Parking", "Garden", "Restaurant"],
    highlights: ["Near Kudle Beach", "Sunset Views", "Relaxed Atmosphere"],
  },

  {
    title: "Scenic Himalayan Mountain Lodge",
    description:
      "A charming mountain lodge in Dharamshala with peaceful surroundings, comfortable accommodation and beautiful views of the Dhauladhar range.",
    image: {
      url: "https://images.unsplash.com/photo-1510798831971-661eb04b3739",
      filename: "sampleListings/dharamshala-lodge",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1510798831971-661eb04b3739",
        filename: "sampleListings/dharamshala-lodge-1",
      },
      {
        url: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8",
        filename: "sampleListings/dharamshala-lodge-2",
      },
    ],
    price: 3000,
    location: "McLeod Ganj, Dharamshala",
    country: "India",
    geometry: { type: "Point", coordinates: [76.3234, 32.2426] },
    propertyType: "Lodge",
    amenities: ["WiFi", "Heating", "Restaurant", "Mountain View"],
    highlights: ["Dhauladhar Views", "Peaceful Surroundings", "Nature Walks"],
  },

  {
    title: "Modern City Stay in New Delhi",
    description:
      "A stylish and comfortable city apartment with modern amenities. Explore popular Delhi attractions, markets and restaurants from this convenient location.",
    image: {
      url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0",
      filename: "sampleListings/delhi-apartment",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0",
        filename: "sampleListings/delhi-apartment-1",
      },
      {
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c",
        filename: "sampleListings/delhi-apartment-2",
      },
    ],
    price: 3800,
    location: "Hauz Khas, New Delhi",
    country: "India",
    geometry: { type: "Point", coordinates: [77.1945, 28.5494] },
    propertyType: "Apartment",
    amenities: ["WiFi", "AC", "Kitchen", "TV", "Parking"],
    highlights: ["Modern Interiors", "Near Cafes", "City Exploration"],
  },

  {
    title: "Luxury Valley View Cottage",
    description:
      "Escape to the beautiful valleys of Kasol in this cozy cottage. Enjoy scenic mountain views, fresh air and a relaxing stay close to nature.",
    image: {
      url: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e",
      filename: "sampleListings/kasol-cottage",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e",
        filename: "sampleListings/kasol-cottage-1",
      },
      {
        url: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8",
        filename: "sampleListings/kasol-cottage-2",
      },
    ],
    price: 2700,
    location: "Kasol, Himachal Pradesh",
    country: "India",
    geometry: { type: "Point", coordinates: [77.3152, 32.0098] },
    propertyType: "Cottage",
    amenities: ["WiFi", "Parking", "Balcony", "Garden"],
    highlights: ["Parvati Valley Views", "Mountain Escape", "River Nearby"],
  },

  {
    title: "Elegant Palace Style Stay",
    description:
      "Discover the charm of Jodhpur in this elegant heritage-inspired property with traditional architecture, beautiful courtyards and comfortable rooms.",
    image: {
      url: "https://images.unsplash.com/photo-1582719508461-905c673771fd",
      filename: "sampleListings/jodhpur-stay",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1582719508461-905c673771fd",
        filename: "sampleListings/jodhpur-stay-1",
      },
      {
        url: "https://images.unsplash.com/photo-1566073771259-6a8506099945",
        filename: "sampleListings/jodhpur-stay-2",
      },
    ],
    price: 4600,
    location: "Jodhpur, Rajasthan",
    country: "India",
    geometry: { type: "Point", coordinates: [73.0243, 26.2855] },
    propertyType: "Heritage Stay",
    amenities: ["WiFi", "AC", "Restaurant", "Courtyard"],
    highlights: ["Traditional Architecture", "Cultural Experience", "Heritage Interiors"],
  },

  {
    title: "Luxury Tea Estate Retreat",
    description:
      "A beautiful retreat surrounded by lush tea plantations in Darjeeling. Enjoy peaceful mornings, scenic views and a comfortable mountain stay.",
    image: {
      url: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8",
      filename: "sampleListings/darjeeling-retreat",
    },
    images: [
      {
        url: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8",
        filename: "sampleListings/darjeeling-retreat-1",
      },
      {
        url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e",
        filename: "sampleListings/darjeeling-retreat-2",
      },
    ],
    price: 4100,
    location: "Darjeeling, West Bengal",
    country: "India",
    geometry: { type: "Point", coordinates: [88.2636, 27.0360] },
    propertyType: "Resort",
    amenities: ["WiFi", "Restaurant", "Garden", "Parking"],
    highlights: ["Tea Garden Views", "Mountain Scenery", "Peaceful Stay"],
  },
];

module.exports = { data: sampleListings };
