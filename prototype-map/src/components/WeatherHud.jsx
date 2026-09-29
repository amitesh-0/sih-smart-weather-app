import React from 'react';

export default function WeatherHud({ weather, onClose }) {
  if (!weather) return null;

  const {
    temperature,
    humidity,
    condition,
    wind_speed,
    lat,
    lon,
    fullName,
    queryName,
    aqi
  } = weather;

  const displayName = fullName || queryName || 'Selected Location';

  // Determine Condition Icon
  const getConditionIcon = (cond) => {
    const c = (cond || '').toLowerCase();
    if (c.includes('rain')) return '🌧️';
    if (c.includes('cloud')) return '☁️';
    if (c.includes('storm')) return '⛈️';
    if (c.includes('clear')) return '🌙';
    return '☀️';
  };

  // Determine AQI Health Tier
  const getAqiTier = (pm25) => {
    if (pm25 == null) return null;
    if (pm25 <= 30) return { label: 'Good AQI', className: 'aqi-good' };
    if (pm25 <= 60) return { label: 'Moderate', className: 'aqi-moderate' };
    return { label: 'Unhealthy', className: 'aqi-poor' };
  };

  const aqiTier = aqi ? getAqiTier(aqi.pm2_5) : null;

  return (
    <div className="weather-hud-card" role="region" aria-label="Weather Telemetry HUD">
      {/* Location Meta Header */}
      <div className="hud-top-meta">
        <div>
          <h2 className="hud-location-title">{displayName}</h2>
          <div className="hud-coords-pill">
            LAT {lat ? lat.toFixed(2) : '--'}° | LON {lon ? lon.toFixed(2) : '--'}°
          </div>
        </div>
        <button
          type="button"
          className="hud-close-btn"
          onClick={onClose}
          title="Dismiss HUD"
        >
          ✕
        </button>
      </div>

      {/* Hero Weather Metric */}
      <div className="hud-hero-metrics">
        <div className="hud-temp-display">
          <span className="hud-temp-val">
            {temperature != null ? Math.round(temperature) : '--'}
          </span>
          <span className="hud-temp-unit">°C</span>
        </div>
        <div className="hud-condition-block">
          <div className="hud-condition-icon">{getConditionIcon(condition)}</div>
          <div className="hud-condition-name">{condition || 'Normal'}</div>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="hud-grid-stats">
        <div className="hud-stat-cell">
          <div className="hud-stat-label">Humidity</div>
          <div className="hud-stat-val">{humidity != null ? `${humidity}%` : '--'}</div>
        </div>
        <div className="hud-stat-cell">
          <div className="hud-stat-label">Wind Speed</div>
          <div className="hud-stat-val">{wind_speed != null ? `${wind_speed} km/h` : '--'}</div>
        </div>
        <div className="hud-stat-cell">
          <div className="hud-stat-label">Telemetry</div>
          <div className="hud-stat-val" style={{ color: '#10b981', fontSize: '0.78rem' }}>● Real-time</div>
        </div>
      </div>

      {/* AQI Telemetry Strip */}
      {aqi && (
        <div className="hud-aqi-strip">
          <div className="aqi-header-row">
            <span className="aqi-title">Atmospheric Air Quality</span>
            {aqiTier && (
              <span className={`aqi-pill ${aqiTier.className}`}>
                {aqiTier.label}
              </span>
            )}
          </div>
          <div className="aqi-particles-row">
            <span>PM2.5: <strong>{aqi.pm2_5 != null ? aqi.pm2_5 : '--'}</strong> µg/m³</span>
            <span>PM10: <strong>{aqi.pm10 != null ? aqi.pm10 : '--'}</strong> µg/m³</span>
          </div>
        </div>
      )}
    </div>
  );
}
