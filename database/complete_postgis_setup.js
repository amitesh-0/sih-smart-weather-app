const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'weather_db',
  password: 'password',
  port: 5432,
});

async function runCompleteSetup() {
  try {
    console.log('🚀 Starting Complete PostGIS Database Setup...');

    await pool.query(`CREATE EXTENSION IF NOT EXISTS postgis;`);
    console.log('✅ PostGIS Engine Enabled.');

    // 1. Setup Weather Reports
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
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_weather_location ON weather_reports USING GIST (location);`);
    console.log('✅ Weather Reports setup complete.');

    // 2. FORCE DELETE the old regions table and recreate it
    await pool.query(`DROP TABLE IF EXISTS indian_regions CASCADE;`);
    
    await pool.query(`
      CREATE TABLE indian_regions (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        region_type VARCHAR(50),
        boundary GEOMETRY(MultiPolygon, 4326)
      );
    `);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_indian_regions_boundary ON indian_regions USING GIST (boundary);`);
    console.log('✅ Indian Regions table completely reset and recreated.');

    // 3. Insert Dummy Boundaries (Removed the strict ON CONFLICT rule!)
    console.log('🗺️ Injecting sample state boundaries...');
    await pool.query(`
      INSERT INTO indian_regions (name, region_type, boundary)
      VALUES (
        'Odisha', 'state', 
        ST_Multi(ST_GeomFromText('POLYGON((81.3 17.8, 87.5 17.8, 87.5 22.6, 81.3 22.6, 81.3 17.8))', 4326))
      );
    `);

    await pool.query(`
      INSERT INTO indian_regions (name, region_type, boundary)
      VALUES (
        'Maharashtra', 'state', 
        ST_Multi(ST_GeomFromText('POLYGON((72.6 15.6, 80.9 15.6, 80.9 22.0, 72.6 22.0, 72.6 15.6))', 4326))
      );
    `);
    
    console.log('✅ Sample boundaries for Odisha and Maharashtra loaded!');
    console.log('🎉 ALL POSTGIS SETUP IS 100% COMPLETE!');

    process.exit(0);
  } catch (err) {
    console.error('❌ Database Setup Failed:', err);
    process.exit(1);
  }
}

runCompleteSetup();