import React, { useState, useRef, useEffect } from 'react';

const PRESETS = [
  { label: 'Latest Live IMD 2026', date: '2026-09-07', tag: 'Sep 07, 2026' },
  { label: 'Monsoon Torrential 2026', date: '2026-07-25', tag: 'Jul 25, 2026' },
  { label: 'Summer Peak 2026', date: '2026-05-20', tag: 'May 20, 2026' },
  { label: 'Winter Cold Spell 2026', date: '2026-01-15', tag: 'Jan 15, 2026' },
  { label: 'Summer Peak Heatwave 2025', date: '2025-05-15', tag: 'May 15, 2025' },
  { label: 'Monsoon Torrential Rain 2025', date: '2025-07-20', tag: 'Jul 20, 2025' },
  { label: 'Autumn Transitional 2025', date: '2025-10-10', tag: 'Oct 10, 2025' },
  { label: 'Winter Cold Spell 2025', date: '2025-01-15', tag: 'Jan 15, 2025' },
];

export default function HeaderBar({
  dataType,
  setDataType,
  selectedDate,
  setSelectedDate,
  onSearch,
  isLoadingSearch,
  searchError,
  onSyncSocial,
  isVerifying,
  verifiedCount,
  onToggleDisasterDrawer,
  isDisasterDrawerOpen,
  onToggleLayers,
  isLayerPanelOpen
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const dropdownRef = useRef(null);

  const currentYear = selectedDate ? selectedDate.slice(0, 4) : '2026';

  const handleYearChange = (targetYear) => {
    if (!selectedDate) {
      setSelectedDate(`${targetYear}-05-15`);
      return;
    }
    const parts = selectedDate.split('-');
    const monthDay = `${parts[1]}-${parts[2]}`;
    let newDate = `${targetYear}-${monthDay}`;
    if (newDate > '2026-09-07') newDate = '2026-09-07';
    if (newDate < '2025-01-01') newDate = '2025-01-01';
    setSelectedDate(newDate);
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowPresets(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  const handleStepDate = (days) => {
    const current = new Date(selectedDate);
    if (isNaN(current.getTime())) return;
    current.setDate(current.getDate() + days);
    
    // Clamp to valid range: 2025-01-01 to 2026-09-07
    const minDate = new Date('2025-01-01');
    const maxDate = new Date('2026-09-07');
    if (current < minDate) current.setTime(minDate.getTime());
    if (current > maxDate) current.setTime(maxDate.getTime());

    const yyyy = current.getFullYear();
    const mm = String(current.getMonth() + 1).padStart(2, '0');
    const dd = String(current.getDate()).padStart(2, '0');
    setSelectedDate(`${yyyy}-${mm}-${dd}`);
  };

  return (
    <header className="command-header">
      {/* Brand Identity */}
      <div className="brand-group">
        <div className="radar-logo" title="IMD Radar Satellite Feed">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a10 10 0 0 1 10 10" />
            <path d="m4.93 4.93 4.24 4.24" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
          <span className="radar-blip" />
        </div>
        <div className="brand-text">
          <h1>
            VAYU <span className="brand-badge">IMD COMMAND</span>
          </h1>
          <p>National Meteorological Geospatial Intelligence</p>
        </div>
      </div>

      {/* Center Controls: Metric Switcher, Year Switcher & Date Navigation */}
      <div className="header-center-controls">
        {/* Metric Switcher */}
        <div className="metric-pill-switcher" role="group" aria-label="Metric Type">
          <button
            type="button"
            className={`metric-pill ${dataType === 'temp' ? 'active' : ''}`}
            onClick={() => setDataType('temp')}
            title="Surface Temperature (Celsius)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
            </svg>
            <span>Temperature</span>
          </button>
          <button
            type="button"
            className={`metric-pill ${dataType === 'rain' ? 'active rain-active' : ''}`}
            onClick={() => setDataType('rain')}
            title="Precipitation Rainfall (mm)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
              <path d="M16 14v6" />
              <path d="M8 14v6" />
              <path d="M12 16v6" />
            </svg>
            <span>Rainfall</span>
          </button>
        </div>

        {/* Year Switcher */}
        <div className="year-pill-switcher" role="group" aria-label="Observation Year">
          <button
            type="button"
            className={`year-pill ${currentYear === '2025' ? 'active' : ''}`}
            onClick={() => handleYearChange('2025')}
            title="Switch to 2025 Observation Archives"
          >
            2025
          </button>
          <button
            type="button"
            className={`year-pill ${currentYear === '2026' ? 'active' : ''}`}
            onClick={() => handleYearChange('2026')}
            title="Switch to 2026 Live Observations"
          >
            2026 <span className="live-dot" />
          </button>
        </div>

        {/* Date Stepper & Picker */}
        <div className="date-control-group">
          <button
            type="button"
            className="date-step-btn"
            onClick={() => handleStepDate(-1)}
            title="Previous Day"
          >
            ‹
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                if (val < '2025-01-01') setSelectedDate('2025-01-01');
                else if (val > '2026-09-07') setSelectedDate('2026-09-07');
                else setSelectedDate(val);
              }
            }}
            min="2025-01-01"
            max="2026-09-07"
            className="date-input-field"
            title="Select Timeline Date (2025-01-01 to 2026-09-07)"
          />
          <button
            type="button"
            className="date-step-btn"
            onClick={() => handleStepDate(1)}
            title="Next Day"
          >
            ›
          </button>
        </div>

        {/* Quick Presets Dropdown */}
        <div className="preset-dropdown-container" ref={dropdownRef}>
          <button
            type="button"
            className="preset-trigger-btn"
            onClick={() => setShowPresets(!showPresets)}
            title="Select Climate Scenario Preset"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span>Presets</span>
            <span style={{ fontSize: '9px', opacity: 0.7 }}>▼</span>
          </button>

          {showPresets && (
            <div className="preset-menu">
              {PRESETS.map((p) => (
                <button
                  key={p.date}
                  type="button"
                  className="preset-item"
                  onClick={() => {
                    setSelectedDate(p.date);
                    setShowPresets(false);
                  }}
                >
                  <span>{p.label}</span>
                  <span className="badge">{p.tag}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Section: Search & Crisis Verification & Layer Toggle */}
      <div className="header-right-actions">
        {/* Search */}
        <div className="header-search">
          <form onSubmit={handleSearchSubmit} className="search-input-wrapper">
            <span className="search-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </span>
            <input
              type="text"
              className="nav-search-input"
              placeholder="Search district or state..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isLoadingSearch}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
                title="Clear"
              >
                ✕
              </button>
            )}
          </form>
          {searchError && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              right: 0,
              background: 'rgba(239, 68, 68, 0.9)',
              padding: '4px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              whiteSpace: 'nowrap',
              zIndex: 50,
              color: '#fff'
            }}>
              {searchError}
            </div>
          )}
        </div>

        {/* Social Crisis Sync Button */}
        <button
          type="button"
          className="crisis-sync-btn"
          onClick={() => {
            if (verifiedCount === 0) {
              onSyncSocial();
            } else {
              onToggleDisasterDrawer();
            }
          }}
          disabled={isVerifying}
          title="Verify Social Media Disaster Reports"
        >
          <span className="pulse-dot" />
          <span>{isVerifying ? 'Verifying DB...' : 'Crisis Intel'}</span>
          {verifiedCount > 0 && (
            <span className="crisis-badge-count">{verifiedCount}</span>
          )}
        </button>

        {/* Layer Controls Drawer Toggle */}
        <button
          type="button"
          className={`icon-action-btn ${isLayerPanelOpen ? 'active' : ''}`}
          onClick={onToggleLayers}
          title="Toggle Layer Controls"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </button>
      </div>
    </header>
  );
}
