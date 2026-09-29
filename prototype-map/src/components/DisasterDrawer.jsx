import React, { useState } from 'react';

export default function DisasterDrawer({
  isOpen,
  onClose,
  reports,
  onSelectIncident,
  isVerifying
}) {
  const [filter, setFilter] = useState('ALL');

  if (!isOpen) return null;

  const disasterTypes = ['ALL', 'Flood', 'Rain', 'Storm', 'Heatwave'];

  const filteredReports = reports.filter(r => {
    if (filter === 'ALL') return true;
    return (r.disasterType || '').toLowerCase().includes(filter.toLowerCase());
  });

  const getTagClass = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('flood') || t.includes('waterlog')) return 'tag-flood';
    if (t.includes('storm')) return 'tag-storm';
    if (t.includes('rain')) return 'tag-rain';
    if (t.includes('heat')) return 'tag-heatwave';
    if (t.includes('cyclone')) return 'tag-cyclone';
    if (t.includes('tsunami')) return 'tag-tsunami';
    return 'tag-extreme';
  };

  return (
    <aside className="crisis-drawer-overlay" aria-label="Crisis Intelligence Feed">
      {/* Drawer Header */}
      <div className="drawer-header">
        <div>
          <h2>
            <span style={{ color: '#f43f5e' }}>●</span>
            Crisis Intelligence Feed
          </h2>
          <div className="drawer-subtitle">
            {reports.length} incidents verified against Open-Meteo & IMD
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            fontSize: '18px',
            padding: '4px'
          }}
          title="Close Feed"
        >
          ✕
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="drawer-filter-tabs">
        {disasterTypes.map(t => (
          <button
            key={t}
            type="button"
            className={`filter-chip ${filter === t ? 'active' : ''}`}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Incident Cards List */}
      <div className="incident-list">
        {isVerifying ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
            <div className="spinner-icon" style={{ fontSize: '24px', marginBottom: '8px' }}>↻</div>
            <p style={{ fontSize: '13px' }}>Cross-referencing live meteorological telemetry...</p>
          </div>
        ) : filteredReports.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-tertiary)' }}>
            <p style={{ fontSize: '13px' }}>No crisis reports match this filter.</p>
          </div>
        ) : (
          filteredReports.map((report, idx) => {
            const { disasterType, locationName, trustScore, reportCount, weatherContext } = report;
            const isHigh = trustScore >= 70;
            const isMedium = trustScore >= 40 && trustScore < 70;
            const trustClass = isHigh ? 'trust-high' : (isMedium ? 'trust-medium' : 'trust-low');
            const fillClass = isHigh ? 'fill-high' : (isMedium ? 'fill-medium' : 'fill-low');
            const tagClass = getTagClass(disasterType);

            return (
              <div
                key={`${locationName}-${disasterType}-${idx}`}
                className="incident-card"
                onClick={() => onSelectIncident(report)}
                title="Click to fly to incident on map"
              >
                <div className="incident-top-row">
                  <span className={`incident-disaster-tag ${tagClass}`}>
                    {disasterType}
                  </span>
                  <div className={`incident-trust-badge ${trustClass}`}>
                    <span>Trust: {trustScore}%</span>
                  </div>
                </div>

                <div className="incident-location">{locationName}</div>

                <div className="incident-meta-info">
                  <span>Simulated Social Mentions: {reportCount}</span>
                  <span className="fly-prompt">
                    Locate on map ↗
                  </span>
                </div>

                {/* Trust Meter Bar */}
                <div className="trust-meter-track">
                  <div
                    className={`trust-meter-fill ${fillClass}`}
                    style={{ width: `${Math.max(trustScore, 8)}%` }}
                  />
                </div>

                {/* Weather Context Details */}
                {weatherContext && (
                  <div className="incident-weather-context">
                    <span>
                      {weatherContext.condition}, {Math.round(weatherContext.temperature)}°C
                    </span>
                    <span>
                      Rain: {weatherContext.precipitation || 0}mm | Wind: {weatherContext.wind_speed || 0}km/h
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
