async function main() {
  const cities = ["Rourkela", "Bhubaneswar", "Mumbai", "Chennai", "Delhi"];
  
  for (const c of cities) {
    try {
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(c)}&count=5&language=en&format=json`);
      const geoData = await geoRes.json();
      
      const indianResult = geoData.results.find(r => r.country_code === 'IN');
      if (indianResult) {
        console.log(`\nCity: ${c}`);
        console.log(`admin1 (State): ${indianResult.admin1}`);
        console.log(`admin2 (District): ${indianResult.admin2}`);
        console.log(`admin3: ${indianResult.admin3}`);
        console.log(`admin4: ${indianResult.admin4}`);
      }
    } catch(e) {
      console.log("Error", e);
    }
  }
}
main();
