const express = require('express');
const cors = require('cors');
const pool = require('./db');
const redis = require('redis');
const amqp = require('amqplib');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Redis Client
const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});
redisClient.connect().catch(console.error);

// Initialize RabbitMQ Producer
let channel;
async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    channel = await connection.createChannel();
    await channel.assertQueue('weather_data_queue', { durable: true });
    console.log('🐇 Connected to RabbitMQ');
  } catch (err) {
    console.error('RabbitMQ Connection Error:', err);
  }
}
connectRabbitMQ();

// Root URL Safety Net
app.get('/', (req, res) => {
  res.send('✅ Server is running!');
});

// ENDPOINT 1: Ingest New Weather Reports (RABBITMQ PRODUCER)
app.post('/api/reports', async (req, res) => {
  try {
    const reportData = req.body;

    if (reportData && Array.isArray(reportData.reports)) {
      reportData.reports.forEach(report => {
        channel.sendToQueue(
          'weather_data_queue',
          Buffer.from(JSON.stringify(report)),
          { persistent: true }
        );
      });
    } else {
      channel.sendToQueue(
        'weather_data_queue',
        Buffer.from(JSON.stringify(reportData)),
        { persistent: true }
      );
    }

    res.status(202).json({ message: 'Weather report(s) accepted and queued for processing.' });
  } catch (error) {
    console.error('Error queuing report:', error);
    res.status(500).json({ error: 'Failed to queue report' });
  }
});

// ENDPOINT 2: AI Verification Endpoint (For Kumkum)
app.patch('/api/reports/:source_id/verify', async (req, res) => {
  try {
    const { source_id } = req.params;
    const { verification_status, trust_score } = req.body;

    if (!verification_status || trust_score === undefined) {
      return res.status(400).json({ error: 'Missing verification_status or trust_score' });
    }

    const query = `
      UPDATE weather_reports
      SET verification_status = $1, trust_score = $2
      WHERE source_id = $3
      RETURNING source_id, verification_status, trust_score;
    `;

    const values = [verification_status, trust_score, source_id];
    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json({
      message: '✅ Report verified successfully',
      updated_report: result.rows[0]
    });
  } catch (err) {
    console.error('Error verifying report:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ENDPOINT 3: Fetch weather reports (Spatial & Filterable for Frontend)
app.get('/api/reports', async (req, res) => {
  try {
    const { status, event } = req.query;

    // Base query
    let queryText = `
      SELECT id, source, report_timestamp, event_categories, verification_status, city, state, original_text, ST_AsGeoJSON(location)::json AS geometry
      FROM weather_reports
      WHERE 1=1
    `;
    const queryParams = [];
    let paramIndex = 1;

    // Add filtering for verification status (e.g., ?status=verified)
    if (status) {
      queryText += ` AND verification_status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    // Add filtering for event types (e.g., ?event=rain)
    if (event) {
      queryText += ` AND $${paramIndex} = ANY(event_categories)`;
      queryParams.push(event);
      paramIndex++;
    }

    queryText += ` ORDER BY report_timestamp DESC LIMIT 1000;`;

    const result = await pool.query(queryText, queryParams);

    const featureCollection = {
      type: 'FeatureCollection',
      features: result.rows.map(row => ({
        type: 'Feature',
        geometry: row.geometry,
        properties: {
          id: row.id,
          source: row.source,
          timestamp: row.report_timestamp,
          events: row.event_categories,
          status: row.verification_status,
          city: row.city,
          state: row.state,
          text: row.original_text
        }
      }))
    };

    res.json(featureCollection);
  } catch (err) {
    console.error('Error fetching reports:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ENDPOINT 4: Get Dashboard Summary Statistics (CACHED WITH REDIS)
app.get('/api/stats/summary', async (req, res) => {
  try {
    const cachedStats = await redisClient.get('dashboard_summary');
    if (cachedStats) {
      return res.json(JSON.parse(cachedStats));
    }
    const eventsPromise = pool.query(`SELECT unnest(event_categories) AS event, COUNT(*) FROM weather_reports GROUP BY event`);
    const statusPromise = pool.query(`SELECT verification_status, COUNT(*) FROM weather_reports GROUP BY verification_status`);
    const [eventsResult, statusResult] = await Promise.all([eventsPromise, statusPromise]);
    const responseData = { events_breakdown: eventsResult.rows, verification_breakdown: statusResult.rows };
    await redisClient.setEx('dashboard_summary', 60, JSON.stringify(responseData));
    res.json(responseData);
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ENDPOINT 5: Admin Dashboard Reports (For React UI)
app.get('/api/admin/reports', async (req, res) => {
  try {
    const { from, to, events, severities, status, search, maxTrustScore } = req.query;

    let queryText = `
      SELECT id, source, report_timestamp, event_categories, primary_event, verification_status, city, state, original_text, trust_score, source_id
      FROM weather_reports
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (from) { queryText += ` AND report_timestamp >= $${idx++}`; params.push(from); }
    if (to) {
      const endDate = new Date(to);
      endDate.setHours(23, 59, 59, 999);
      queryText += ` AND report_timestamp <= $${idx++}`;
      params.push(endDate.toISOString());
    }
    if (events) {
      const evList = events.split(',');
      queryText += ` AND primary_event = ANY($${idx++})`;
      params.push(evList);
    }
    if (status && status !== 'all') {
      // Map frontend status back to DB status
      let dbStatus = status;
      if (status === 'flagged') dbStatus = 'fake';
      else if (status === 'escalated') dbStatus = 'rejected';

      queryText += ` AND verification_status = $${idx++}`;
      params.push(dbStatus);
    }
    if (maxTrustScore) {
      queryText += ` AND trust_score <= $${idx++}`;
      params.push(maxTrustScore);
    }
    if (search) {
      queryText += ` AND (original_text ILIKE $${idx} OR city ILIKE $${idx} OR state ILIKE $${idx} OR source_id ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }

    queryText += ` ORDER BY report_timestamp DESC LIMIT 1000;`;
    const result = await pool.query(queryText, params);

    const reports = result.rows.map(r => {
      const pe = (r.primary_event || '').toLowerCase();

      let severity = 'low';
      if (pe.includes('severe') || pe.includes('cyclone')) severity = 'severe';
      else if (pe.includes('heavy') || pe.includes('flood')) severity = 'moderate';
      else if (pe.includes('extreme')) severity = 'extreme';

      let mappedEvent = 'heavy_rain';
      if (pe.includes('flood')) mappedEvent = 'flood';
      else if (pe.includes('cyclone')) mappedEvent = 'cyclone';
      else if (pe.includes('heatwave')) mappedEvent = 'heatwave';
      else if (pe.includes('thunderstorm')) mappedEvent = 'thunderstorm';
      else if (pe.includes('landslide')) mappedEvent = 'landslide';
      else if (pe.includes('cloudburst')) mappedEvent = 'cloudburst';
      else if (pe.includes('drought')) mappedEvent = 'drought';

      let uiStatus = 'pending';
      if (r.verification_status === 'verified') uiStatus = 'verified';
      else if (r.verification_status === 'fake') uiStatus = 'flagged';
      else if (r.verification_status === 'rejected') uiStatus = 'escalated';

      return {
        id: r.id,
        source: r.source || 'bluesky',
        reportedAt: r.report_timestamp,
        location: r.city || 'Unknown',
        state: r.state || 'Unknown',
        event: mappedEvent,
        severity: severity,
        description: r.original_text || '',
        reporter: r.source_id || 'anonymous',
        status: uiStatus,
        trustScore: r.trust_score || 0
      };
    });

    let finalReports = reports;
    if (severities) {
      const sevList = severities.split(',');
      finalReports = finalReports.filter(r => sevList.includes(r.severity));
    }

    let verified = 0, pending = 0, flagged = 0, escalated = 0, trustSum = 0;
    const bySeverity = { low: 0, moderate: 0, severe: 0, extreme: 0 };

    for (const r of finalReports) {
      if (bySeverity[r.severity] !== undefined) bySeverity[r.severity]++;
      trustSum += r.trustScore;
      if (r.status === 'verified') verified++;
      else if (r.status === 'pending' || r.status === 'unverified') pending++;
      else if (r.status === 'flagged') flagged++;
      else if (r.status === 'escalated') escalated++;
    }

    res.json({
      reports: finalReports,
      total: finalReports.length,
      stats: {
        total: finalReports.length,
        verified, pending, flagged, escalated,
        avgTrust: finalReports.length ? Math.round(trustSum / finalReports.length) : 0,
        bySeverity
      }
    });

  } catch (err) {
    console.error('Error fetching admin reports:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ENDPOINT 6: Admin Dashboard Moderate (For React UI)
app.post('/api/admin/reports/:id/moderate', async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    let dbStatus = 'pending';
    if (action === 'approve') dbStatus = 'verified';
    else if (action === 'flag') dbStatus = 'fake';
    else if (action === 'escalate') dbStatus = 'rejected';

    const result = await pool.query(`
      UPDATE weather_reports 
      SET verification_status = $1 
      WHERE id = $2 
      RETURNING *
    `, [dbStatus, id]);

    if (result.rowCount === 0) return res.status(404).json({ error: 'Not found' });

    res.json({ success: true });
  } catch (err) {
    console.error('Error moderating:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 CACHE ENABLED SERVER is running on http://localhost:${PORT}`);
});