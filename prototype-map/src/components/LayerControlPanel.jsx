import React from 'react';

export default function LayerControlPanel({
  isOpen,
  onClose,
  basemapStyle,
  setBasemapStyle,
  layerVisibility,
  setLayerVisibility,
  pointRadius,
  setPointRadius
}) {
  if (!isOpen) return null;

  const basemaps = [
    { id: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json', label: 'Dark Matter' },
    { id: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json', label: 'Voyager' },
    { id: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json', label: 'Positron' }
  ];

  const handleToggle = (key) => {
    setLayerVisibility(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  return (
    <div className="floating-layer-panel" role="region" aria-label="Deck.gl Layer Control">
      <div className="panel-header">
        <h3>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
          Map Overlays & Layers
        </h3>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          title="Close Panel"
        >
          ✕
        </button>
      </div>

      <div className="panel-body">
        {/* Basemap Switcher */}
        <div>
          <div className="control-section-label">Basemap Style</div>
          <div className="basemap-chips">
            {basemaps.map(b => (
              <button
                key={b.id}
                type="button"
                className={`basemap-chip ${basemapStyle === b.id ? 'active' : ''}`}
                onClick={() => setBasemapStyle(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Layer Visibility Toggles */}
        <div>
          <div className="control-section-label">Active Layers</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label className="layer-toggle-row">
              <div className="layer-toggle-info">
                <span className="layer-icon-indicator" style={{ background: 'var(--accent-cyan)' }} />
                <span>IMD Geospatial Grid</span>
              </div>
              <input
                type="checkbox"
                checked={layerVisibility.imdGrid}
                onChange={() => handleToggle('imdGrid')}
                style={{ display: 'none' }}
              />
              <span className="mini-switch" />
            </label>

            <label className="layer-toggle-row">
              <div className="layer-toggle-info">
                <span className="layer-icon-indicator" style={{ background: '#a855f7' }} />
                <span>State Boundaries</span>
              </div>
              <input
                type="checkbox"
                checked={layerVisibility.stateBoundaries}
                onChange={() => handleToggle('stateBoundaries')}
                style={{ display: 'none' }}
              />
              <span className="mini-switch" />
            </label>

            <label className="layer-toggle-row">
              <div className="layer-toggle-info">
                <span className="layer-icon-indicator" style={{ background: '#f43f5e' }} />
                <span>Crisis & Social Reports</span>
              </div>
              <input
                type="checkbox"
                checked={layerVisibility.socialReports}
                onChange={() => handleToggle('socialReports')}
                style={{ display: 'none' }}
              />
              <span className="mini-switch" />
            </label>

            <label className="layer-toggle-row">
              <div className="layer-toggle-info">
                <span className="layer-icon-indicator" style={{ background: '#3b82f6' }} />
                <span>Telemetry City Pin</span>
              </div>
              <input
                type="checkbox"
                checked={layerVisibility.cityPoint}
                onChange={() => handleToggle('cityPoint')}
                style={{ display: 'none' }}
              />
              <span className="mini-switch" />
            </label>
          </div>
        </div>

        {/* Heatmap Point Radius Slider */}
        <div className="slider-group">
          <div className="slider-header">
            <span className="control-section-label" style={{ margin: 0 }}>Point Radius</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent-cyan)' }}>
              {Math.round(pointRadius / 1000)} km
            </span>
          </div>
          <input
            type="range"
            min="10000"
            max="40000"
            step="2000"
            value={pointRadius}
            onChange={(e) => setPointRadius(Number(e.target.value))}
            className="hud-range-slider"
          />
        </div>
      </div>
    </div>
  );
}
