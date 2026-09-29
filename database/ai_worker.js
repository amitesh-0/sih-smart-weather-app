const pool = require('./db');

async function processPendingReports() {
  try {
    // Fetch pending reports
    const { rows } = await pool.query(`
      SELECT source_id, original_text 
      FROM weather_reports 
      WHERE verification_status = 'pending' 
      LIMIT 20
    `);

    if (rows.length === 0) {
      return;
    }

    console.log(`Processing ${rows.length} pending reports through AI...`);

    for (const row of rows) {
      try {
        const payload = {
          report_id: row.source_id,
          text: row.original_text || '',
          account_meta: {
            account_age_days: 180,
            is_verified: false,
            is_bot_behavior: false,
            claimed_location: null
          }
        };

        const aiUrl = process.env.AI_SUMMARY_URL || 'http://127.0.0.1:8000';
        const response = await fetch(`${aiUrl}/analyze-report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          console.error(`AI API Error for ${row.source_id}:`, response.statusText);
          continue;
        }

        const data = await response.json();
        const trustInfo = data.verification;
        
        let newStatus = 'pending';
        if (trustInfo.credibility_level === 'HIGH' || trustInfo.credibility_level === 'MODERATE') {
          newStatus = 'verified';
        } else {
          newStatus = 'fake';
        }

        await pool.query(`
          UPDATE weather_reports 
          SET verification_status = $1, trust_score = $2, primary_event = $3 
          WHERE source_id = $4
        `, [newStatus, trustInfo.trust_score, data.primary_event, row.source_id]);

        console.log(`Updated [${row.source_id}] -> Status: ${newStatus} | Score: ${trustInfo.trust_score} | Event: ${data.primary_event}`);

      } catch (err) {
        console.error(`Failed to process row ${row.source_id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('Error polling database:', err.message);
  }
}

console.log('🤖 AI Integration Worker Started. Polling sequentially...');

async function startPolling() {
  while (true) {
    await processPendingReports();
    // Wait 5 seconds before next polling cycle to prevent API overload
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
}

startPolling();
