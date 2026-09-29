import { fetchWeatherForCoords } from './weatherApi';

// Mock PostgreSQL Database (In-Memory)
const mockSocialMediaDB = [
  { id: 1, location: "Mumbai", disasterType: "Flood", timestamp: "2025-05-15T10:00:00Z" },
  { id: 2, location: "Mumbai", disasterType: "Flood", timestamp: "2025-05-15T10:05:00Z" },
  { id: 3, location: "Mumbai", disasterType: "Flood", timestamp: "2025-05-15T10:15:00Z" },
  { id: 4, location: "Mumbai", disasterType: "Flood", timestamp: "2025-05-15T10:20:00Z" },
  { id: 5, location: "Bhubaneswar", disasterType: "Storm", timestamp: "2025-05-15T11:00:00Z" },
  { id: 6, location: "Bhubaneswar", disasterType: "Storm", timestamp: "2025-05-15T11:30:00Z" },
  { id: 7, location: "Delhi", disasterType: "Tsunami", timestamp: "2025-05-15T12:00:00Z" }, // Fake scenario
  { id: 8, location: "Chennai", disasterType: "Flood", timestamp: "2025-05-15T14:00:00Z" }
];

export function getMockDatabase() {
  return mockSocialMediaDB;
}

export async function verifySocialMediaReport(locationName, disasterType) {
  try {
    // 1. Exact Location Resolution via Geocoding API
    const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(locationName)}&count=10&language=en&format=json`);
    if (!geoResponse.ok) throw new Error("Failed to geocode location");
    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("Location not found");
    }

    // Prioritize India
    let bestMatch = geoData.results.find(r => r.country_code === 'IN');
    if (!bestMatch) bestMatch = geoData.results[0];

    const { latitude, longitude, name, admin1, country } = bestMatch;

    // 2. Fetch Meteorological Data
    const weatherData = await fetchWeatherForCoords(latitude, longitude);

    // 3. Count similar reports in DB to simulate volume
    const similarReports = mockSocialMediaDB.filter(
      r => r.location.toLowerCase() === locationName.toLowerCase() &&
        r.disasterType.toLowerCase() === disasterType.toLowerCase()
    );
    const reportCount = similarReports.length;

    // 4. Calculate Trust Score
    const trustScore = calculateTrustScore(disasterType, weatherData, reportCount, latitude, longitude);

    return {
      lat: latitude,
      lon: longitude,
      locationName: `${name}, ${admin1 || ''}`,
      disasterType,
      reportCount,
      trustScore,
      weatherContext: weatherData
    };
  } catch (err) {
    console.error("Verification failed:", err);
    throw err;
  }
}

function calculateTrustScore(disasterType, weatherData, reportCount, lat, lon) {
  let score = 0;

  // A. Report Volume Score (Max 50 points)
  // 1 report = 10 pts, 2 = 20, 3 = 30, 4 = 40, 5+ = 50
  // Note: if reportCount is 0, we still give 10 pts because this *is* the first report
  const effectiveCount = Math.max(1, reportCount);
  const volumeScore = Math.min(effectiveCount * 10, 50);
  score += volumeScore;

  // B. Meteorological Verification Score (Max 50 points)
  let weatherScore = 0;
  const temp = weatherData.temperature;
  // Fallbacks in case precipitation isn't populated nicely in our api
  const rain = weatherData.precipitation || 0;
  const wind = weatherData.wind_speed || 0;
  const condition = weatherData.condition;

  switch (disasterType.toLowerCase()) {
    case 'flood':
      if (condition === 'Raining' || rain > 5) weatherScore = 50;
      else if (rain > 0) weatherScore = 25;
      else weatherScore = 0; // Zero points if sunny and no rain
      break;

    case 'storm':
    case 'cyclone':
      if (wind > 30) weatherScore = 50;
      else if (wind > 15) weatherScore = 25;
      else weatherScore = 0;
      break;

    case 'tsunami':
      // Basic check: is it near the coast?
      // Very rough bounding boxes/checks for central India (fake tsunamis like Delhi)
      if (lat > 25 && lon < 85 && lon > 70) {
        // Deep inland like Delhi/Rajasthan -> Impossible
        weatherScore = -50; // Penalty
      } else {
        // Assume coastal possible
        weatherScore = 30; // Hard to verify without seismic data
      }
      break;

    case 'heatwave':
      if (temp > 40) weatherScore = 50;
      else if (temp > 35) weatherScore = 25;
      else weatherScore = 0;
      break;

    default:
      weatherScore = 25; // Unknown disaster type, neutral score
  }

  score += weatherScore;

// Ensure score is between 0 and 100
  return Math.max(0, Math.min(score, 100));
}

export async function verifyLiveReport(reportData) {
  try {
    const { lat, lon, locationName, disasterType, reportCount } = reportData;
    
    // Fetch Meteorological Data based on real coordinates
    const weatherData = await fetchWeatherForCoords(lat, lon);
    
    // Calculate Trust Score using the same logic
    const trustScore = calculateTrustScore(disasterType, weatherData, reportCount, lat, lon);
    
    return {
      lat,
      lon,
      locationName,
      disasterType,
      reportCount,
      trustScore,
      weatherContext: weatherData
    };
  } catch (err) {
    console.error("Live verification failed:", err);
    throw err;
  }
}
