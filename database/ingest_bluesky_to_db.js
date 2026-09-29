const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function ingestBlueskyData() {
  const jsonPath = path.join(__dirname, '..', 'weather-ingestion-test', 'weather-ingestion', 'data', 'bluesky_reports.json');
  
  if (!fs.existsSync(jsonPath)) {
    console.error(`❌ JSON file not found at ${jsonPath}`);
    console.error('Please run the python scraper first to generate the data.');
    process.exit(1);
  }

  const fileData = fs.readFileSync(jsonPath, 'utf8');
  let reports = [];
  try {
    reports = JSON.parse(fileData);
  } catch (err) {
    console.error('❌ Failed to parse JSON file:', err);
    process.exit(1);
  }

  console.log(`📦 Found ${reports.length} reports in the JSON file. Ingesting into database...`);

  let successCount = 0;
  let errorCount = 0;

  for (const data of reports) {
    try {
      const source = data.source || 'bluesky';
      const source_id = String(data.source_id || data.id || `bsky_${Date.now()}`);
      const report_timestamp = data.report_timestamp || data.timestamp_utc || data.timestamp_ist || new Date().toISOString();
      const event_categories = Array.isArray(data.event_categories) ? data.event_categories : (Array.isArray(data.tags) ? data.tags : [data.weather_type || 'general']);
      const lon = parseFloat(data.longitude ?? data.lon ?? 77.2090);
      const lat = parseFloat(data.latitude ?? data.lat ?? 28.6139);
      const city = data.city || data.location_name || 'Unknown';
      const state = data.state || 'Unknown';
      const original_text = data.original_text || data.description || data.description_text || data.title || '';

      const query = `
        INSERT INTO weather_reports 
        (source, source_id, report_timestamp, event_categories, location, city, state, original_text)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326), $7, $8, $9)
        ON CONFLICT DO NOTHING
      `;
      
      const values = [
        source, 
        source_id, 
        report_timestamp, 
        event_categories, 
        lon, 
        lat, 
        city, 
        state, 
        original_text
      ];

      await pool.query(query, values);
      successCount++;
    } catch (dbError) {
      console.error(`❌ DB Error on report ${data.id || 'unknown'}:`, dbError.message);
      errorCount++;
    }
  }

  console.log(`\n✅ Ingestion complete! Successfully inserted: ${successCount}. Errors: ${errorCount}.`);
  process.exit(0);
}

ingestBlueskyData();
