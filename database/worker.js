const amqp = require('amqplib');
const { Pool } = require('pg');

require('dotenv').config();

// Configure your PostgreSQL connection from environment
const pool = new Pool({
  user: process.env.DB_USER || 'weather_admin',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'weather_platform',
  password: process.env.DB_PASSWORD || 'supersecretpassword',
  port: parseInt(process.env.DB_PORT || '5432', 10),
});

async function startWorker() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    const channel = await connection.createChannel();
    const queue = 'weather_data_queue';

    await channel.assertQueue(queue, { durable: true });
    console.log(`👷 Worker started. Listening for messages in ${queue}...`);

    channel.consume(queue, async (msg) => {
      if (msg !== null) {
        const data = JSON.parse(msg.content.toString());
        
        try {
          const source = data.source || 'unknown';
          const source_id = String(data.source_id || data.report_id || data.id || `rep_${Date.now()}`);
          const report_timestamp = data.report_timestamp || data.timestamp_utc || data.created_at || new Date().toISOString();
          const event_categories = Array.isArray(data.event_categories) ? data.event_categories : (Array.isArray(data.tags) ? data.tags : [data.weather_type || 'general']);
          const lon = parseFloat(data.longitude ?? data.lon ?? 77.2090);
          const lat = parseFloat(data.latitude ?? data.lat ?? 28.6139);
          const city = data.city || data.location_name || 'Unknown';
          const state = data.state || 'Unknown';
          const original_text = data.original_text || data.description || data.description_text || data.title || '';
          const media_urls = data.photo_url ? JSON.stringify([data.photo_url]) : null;

          // Insert into PostgreSQL with PostGIS spatial point
          const query = `
            INSERT INTO weather_reports 
            (source, source_id, report_timestamp, event_categories, location, city, state, original_text, media_urls)
            VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326), $7, $8, $9, $10)
            ON CONFLICT DO NOTHING
          `;
          
          // Note: PostGIS ST_MakePoint takes Longitude first, then Latitude!
          const values = [
            source, 
            source_id, 
            report_timestamp, 
            event_categories, 
            lon, 
            lat, 
            city, 
            state, 
            original_text,
            media_urls
          ];

          await pool.query(query, values);
          console.log(`✅ Saved report ${source_id} from ${city} to database.`);
          
          // Tell RabbitMQ the job is done so it removes the message
          channel.ack(msg);
        } catch (dbError) {
          console.error(`❌ DB Error on report ${data.source_id}:`, dbError);
          // If it fails, we don't acknowledge, so RabbitMQ can retry or route to a dead-letter queue
        }
      }
    });
  } catch (error) {
    console.error('RabbitMQ Worker connection failed:', error);
  }
}

startWorker();