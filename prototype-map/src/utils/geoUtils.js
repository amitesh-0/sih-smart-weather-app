/**
 * Calculates a rough centroid for a GeoJSON geometry.
 * For Polygons, it simply averages all the coordinate points.
 * For MultiPolygons, it flattens and averages all points.
 * Note: This is a fast, rough approximation suitable for pulling weather data,
 * rather than a strict mathematical centroid (like Turf.js would provide).
 */
export function getCentroid(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  
  let coords = [];
  
  if (geometry.type === 'Polygon') {
    coords = geometry.coordinates[0]; // Take outer ring
  } else if (geometry.type === 'MultiPolygon') {
    // Flatten down to a single array of points from the first polygon's outer ring
    coords = geometry.coordinates[0][0]; 
  }

  if (!coords || coords.length === 0) return null;

  let sumLon = 0;
  let sumLat = 0;
  
  for (let i = 0; i < coords.length; i++) {
    sumLon += coords[i][0];
    sumLat += coords[i][1];
  }
  
  return {
    lon: sumLon / coords.length,
    lat: sumLat / coords.length
  };
}

/**
 * Maps a temperature value in Celsius to an RGB color array [R, G, B].
 * Uses a piecewise gradient specifically designed to highlight differences
 * between 25 and 30 degrees.
 */
export function getColorForTemperature(temp) {
  if (temp == null) return [150, 150, 150, 100]; // Grey for missing data

  if (temp < 25) return [0, 0, 255, 180]; // Coldest (Blue)
  if (temp >= 45) return [128, 0, 0, 180]; // Hottest (Dark Red)

  let r, g, b;
  
  if (temp < 28) {
    // 25 to 28: Blue to Cyan
    const p = (temp - 25) / 3;
    r = 0; g = Math.round(255 * p); b = 255;
  } else if (temp < 32) {
    // 28 to 32: Cyan to Green
    const p = (temp - 28) / 4;
    r = 0; g = 255; b = Math.round(255 * (1 - p));
  } else if (temp < 36) {
    // 32 to 36: Green to Yellow
    const p = (temp - 32) / 4;
    r = Math.round(255 * p); g = 255; b = 0;
  } else if (temp < 40) {
    // 36 to 40: Yellow to Orange
    const p = (temp - 36) / 4;
    r = 255; g = Math.round(255 - 127 * p); b = 0;
  } else {
    // 40 to 45: Orange to Red
    const p = (temp - 40) / 5;
    r = 255; g = Math.round(128 * (1 - p)); b = 0;
  }

  return [r, g, b, 180]; // Alpha for transparency
}

/**
 * Maps a rainfall value in mm to an RGB color array [R, G, B].
 * Uses a piecewise gradient to represent light to heavy rainfall.
 */
export function getColorForRain(rain) {
  if (rain == null || rain < 0) return [150, 150, 150, 100]; // Grey for missing data (-999.0)
  if (rain === 0) return [0, 0, 0, 0]; // Transparent for no rain

  if (rain < 2.5) {
    // 0 to 2.5: Light blue
    const p = rain / 2.5;
    return [173, 216, 230, Math.round(100 + 80 * p)];
  } else if (rain < 15) {
    // 2.5 to 15: Light blue to medium blue
    const p = (rain - 2.5) / 12.5;
    return [
      Math.round(173 - 173 * p), 
      Math.round(216 - 116 * p), 
      Math.round(230 + 25 * p), 
      180
    ];
  } else if (rain < 35) {
    // 15 to 35: Medium blue to dark blue
    const p = (rain - 15) / 20;
    return [0, Math.round(100 - 100 * p), 255, 180];
  } else if (rain < 65) {
    // 35 to 65: Dark blue to purple
    const p = (rain - 35) / 30;
    return [Math.round(128 * p), 0, 255, 180];
  } else {
    // 65+: Purple to deep red/magenta
    const p = Math.min((rain - 65) / 35, 1);
    return [Math.round(128 + 127 * p), 0, Math.round(255 - 255 * p), 180];
  }
}

