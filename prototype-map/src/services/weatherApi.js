export async function fetchWeatherForLocation(locationName) {
  console.log(`Fetching real weather data for: ${locationName}`);
  
  try {
    // 1. Geocoding: Get lat/lon for the location name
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
    
    // 2. Weather: Fetch current weather for the coordinate
    const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,is_day,precipitation,wind_speed_10m&timezone=auto`);
    if (!weatherResponse.ok) throw new Error("Failed to fetch weather data");
    const weatherData = await weatherResponse.json();
    const current = weatherData.current;
    
    // 3. Air Quality: Fetch current AQI for the coordinate (No API Key needed)
    const aqResponse = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto`);
    let aqData = null;
    if (aqResponse.ok) {
      const parsed = await aqResponse.json();
      aqData = parsed.current;
    }
    
    // Map condition based on precipitation and daylight (very basic mapping)
    let condition = current.is_day ? 'Sunny' : 'Clear';
    if (current.precipitation > 0) condition = 'Raining';
    else if (current.relative_humidity_2m > 80) condition = 'Cloudy';

    return {
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      condition: condition,
      wind_speed: current.wind_speed_10m,
      lat: latitude,
      lon: longitude,
      fullName: `${name}${admin1 ? ', ' + admin1 : ''}, ${country}`,
      aqi: aqData // Includes pm10, pm2_5, carbon_monoxide, etc.
    };
  } catch (err) {
    console.error("Weather API Error:", err);
    throw err;
  }
}

export async function fetchWeatherForCoords(latitude, longitude) {
  console.log(`Fetching real weather data for coords: ${latitude}, ${longitude}`);
  
  try {
    // 1. Weather: Fetch current weather for the coordinate
    const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,is_day,precipitation,wind_speed_10m&timezone=auto`);
    if (!weatherResponse.ok) throw new Error("Failed to fetch weather data");
    const weatherData = await weatherResponse.json();
    const current = weatherData.current;
    
    // 2. Air Quality: Fetch current AQI for the coordinate
    const aqResponse = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto`);
    let aqData = null;
    if (aqResponse.ok) {
      const parsed = await aqResponse.json();
      aqData = parsed.current;
    }
    
    // Map condition based on precipitation and daylight (very basic mapping)
    let condition = current.is_day ? 'Sunny' : 'Clear';
    if (current.precipitation > 0) condition = 'Raining';
    else if (current.relative_humidity_2m > 80) condition = 'Cloudy';

    return {
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      condition: condition,
      wind_speed: current.wind_speed_10m,
      lat: latitude,
      lon: longitude,
      fullName: `Selected Location`,
      aqi: aqData // Includes pm10, pm2_5, carbon_monoxide, etc.
    };
  } catch (err) {
    console.error("Weather API Error:", err);
    throw err;
  }
}
