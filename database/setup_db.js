const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'weather_db',
  password: 'password',
  port: 5432,
});

async function setupDatabase() {
  try {
    console.log('🧱 Building database schema...');
    
    // 1. Enable the PostGIS spatial extension
    await pool.query(`CREATE EXTENSION IF NOT EXISTS postgis;`);
    console.log('🌍 PostGIS Spatial Engine Enabled.');
    
    // 2. Create the core weather_reports table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS weather_reports (
        id SERIAL PRIMARY KEY,
        source VARCHAR(50),
        source_id VARCHAR(100) UNIQUE,
        report_timestamp TIMESTAMP,
        event_categories TEXT[],
        location GEOMETRY(Point, 4326),
        city VARCHAR(100),
        state VARCHAR(100),
        original_text TEXT,
        verification_status VARCHAR(20) DEFAULT 'pending',
        trust_score INTEGER DEFAULT 0
      );
    `);
    
    console.log('✅ Table "weather_reports" created successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Setup Error:', err);
    process.exit(1);
  }
}

setupDatabase();