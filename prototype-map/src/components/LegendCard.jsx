import React, { useState } from 'react';

export default function LegendCard({ dataType }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="floating-legend-card" role="region" aria-label="Heatmap Legend">
      <div className="legend-header">
        <div className="legend-title-group">
          <span style={{ fontSize: '14px' }}>
            {dataType === 'temp' ? '🌡️' : '🌧️'}
          </span>
          <span className="legend-title">
            {dataType === 'temp' ? 'Thermal Gradient' : 'Precipitation Volume'}
          </span>
          <span className="legend-unit">
            {dataType === 'temp' ? '°C' : 'mm'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            fontSize: '11px',
            padding: '2px 6px',
            borderRadius: '4px'
          }}
          title={collapsed ? 'Expand Legend' : 'Collapse Legend'}
        >
          {collapsed ? '▲' : '▼'}
        </button>
      </div>

      {!collapsed && (
        <>
          {dataType === 'temp' ? (
            <>
              <div className="gradient-bar temp-gradient" />
              <div className="legend-ticks">
                <span>&lt;25°</span>
                <span>28°</span>
                <span>32°</span>
                <span>36°</span>
                <span>40°</span>
                <span>45°+</span>
              </div>
              <div className="legend-categories">
                <span style={{ color: '#60a5fa' }}>Cool</span>
                <span style={{ color: '#34d399' }}>Mild</span>
                <span style={{ color: '#fde047' }}>Warm</span>
                <span style={{ color: '#fb923c' }}>Hot</span>
                <span style={{ color: '#f87171' }}>Extreme</span>
              </div>
            </>
          ) : (
            <>
              <div className="gradient-bar rain-gradient" />
              <div className="legend-ticks">
                <span>0mm</span>
                <span>2.5</span>
                <span>15</span>
                <span>35</span>
                <span>65mm+</span>
              </div>
              <div className="legend-categories">
                <span style={{ color: '#94a3b8' }}>Dry</span>
                <span style={{ color: '#7dd3fc' }}>Light</span>
                <span style={{ color: '#60a5fa' }}>Moderate</span>
                <span style={{ color: '#a855f7' }}>Heavy</span>
                <span style={{ color: '#f43f5e' }}>Severe</span>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
