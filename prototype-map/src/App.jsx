import React, { useState, useEffect } from 'react';
import Map from 'react-map-gl/maplibre';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, ScatterplotLayer } from '@deck.gl/layers';
import HeaderBar from './components/HeaderBar';
import WeatherHud from './components/WeatherHud';
import LegendCard from './components/LegendCard';
import LayerControlPanel from './components/LayerControlPanel';
import DisasterDrawer from './components/DisasterDrawer';
import { fetchWeatherForLocation, fetchWeatherForCoords } from './services/weatherApi';
import { getColorForTemperature, getColorForRain, getCentroid } from './utils/geoUtils';
import { getMockDatabase, verifySocialMediaReport, verifyLiveReport } from './services/verificationService';

const INDIA_DISTRICTS_GEOJSON_URL = 'https://raw.githubusercontent.com/geohacker/india/master/district/india_district.geojson';
const INDIA_STATES_GEOJSON_URL = 'https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson';

function App() {
  const [districtGeoJSON, setDistrictGeoJSON] = useState(null);
  const [stateGeoJSON, setStateGeoJSON] = useState(null);
  const [highlightedFeature, setHighlightedFeature] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [imdData, setImdData] = useState(null);
  const [selectedDate, setSelectedDate] = useState('2026-09-07');
  const [dataType, setDataType] = useState('temp'); // 'temp' or 'rain'
  const [isFetchingData, setIsFetchingData] = useState(false);

  // Disaster Intelligence & Drawer
  const [verifiedReports, setVerifiedReports] = useState([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDisasterDrawerOpen, setIsDisasterDrawerOpen] = useState(false);

  // Layer Controls & Map Appearance
  const [isLayerPanelOpen, setIsLayerPanelOpen] = useState(false);
  const [basemapStyle, setBasemapStyle] = useState('https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json');
  const [pointRadius, setPointRadius] = useState(25000);
  const [layerVisibility, setLayerVisibility] = useState({
    imdGrid: true,
    stateBoundaries: true,
    socialReports: true,
    cityPoint: true
  });

  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const [viewState, setViewState] = useState({
    longitude: 78.9629,
    latitude: 21.5937,
    zoom: 4.2,
    pitch: 25,
    bearing: 0
  });

  useEffect(() => {
    // Load States for boundary outlines & mask
    fetch(INDIA_STATES_GEOJSON_URL)
      .then(res => res.json())
      .then(data => setStateGeoJSON(data))
      .catch(e => console.error("Failed to load static state boundaries file", e));

    // Load Districts
    fetch(INDIA_DISTRICTS_GEOJSON_URL)
      .then(res => res.json())
      .then(data => {
        setDistrictGeoJSON(data);
      })
      .catch(e => console.error("Failed to load static district boundaries file", e));
  }, []);

  // Fetch the selected date's IMD data
  useEffect(() => {
    setIsFetchingData(true);
    const directory = dataType === 'temp' ? 'data' : 'rain_data';
    const prefix = dataType === 'temp' ? 'temp' : 'rain';

    fetch(`/${directory}/${prefix}_${selectedDate}.json`)
      .then(res => {
        if (!res.ok) throw new Error("Data not found for this date");
        return res.json();
      })
      .then(data => {
        setImdData(data);
        setIsFetchingData(false);
      })
      .catch(e => {
        console.error(`Failed to load local IMD ${dataType} data`, e);
        setImdData([]);
        setIsFetchingData(false);
      });
  }, [selectedDate, dataType]);

  // Social Media Cross-Referencing & Verification
  const handleVerifyMockData = async () => {
    setIsVerifying(true);
    setIsDisasterDrawerOpen(true);
    setVerifiedReports([]);
    try {
      // Fetch live reports
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/reports`);
      if (!res.ok) throw new Error("Failed to fetch reports");
      const geoData = await res.json();
      
      const uniqueReports = [];
      const seen = new Set();
      
      geoData.features.forEach(f => {
        const lat = f.geometry.coordinates[1];
        const lon = f.geometry.coordinates[0];
        const disasterType = (f.properties.events && f.properties.events.length > 0) ? f.properties.events[0] : 'Unknown';
        const locationName = `${f.properties.city}, ${f.properties.state}`;
        const key = `${locationName}-${disasterType}`;
        
        if (!seen.has(key)) {
          seen.add(key);
          uniqueReports.push({
            lat,
            lon,
            locationName,
            disasterType,
            reportCount: 1
          });
        } else {
          const existing = uniqueReports.find(r => r.locationName === locationName && r.disasterType === disasterType);
          if (existing) existing.reportCount += 1;
        }
      });
      
      const limitedReports = uniqueReports.slice(0, 20);

      const results = await Promise.all(
        limitedReports.map(r => verifyLiveReport(r).catch(e => {
          console.error(`Failed to verify ${r.locationName}`, e);
          return null;
        }))
      );
      
      setVerifiedReports(results.filter(Boolean));
    } catch (err) {
      console.error("Verification failed", err);
    } finally {
      setIsVerifying(false);
    }
  };

  // Fly camera to a specific disaster incident
  const handleSelectIncident = (incident) => {
    if (incident.lon && incident.lat) {
      setViewState({
        longitude: incident.lon,
        latitude: incident.lat,
        zoom: 7.5,
        pitch: 35,
        bearing: 0,
        transitionDuration: 1800
      });
      if (incident.weatherContext) {
        setCurrentWeather({
          ...incident.weatherContext,
          fullName: `${incident.locationName} (${incident.disasterType} Zone)`,
          queryName: incident.locationName
        });
      }
    }
  };

  const handleSearch = async (query) => {
    setSearchError(null);
    setIsLoadingSearch(true);
    setHighlightedFeature(null);
    setCurrentWeather(null);

    try {
      let match = null;
      let searchQuery = query.toLowerCase().trim();

      if (searchQuery === 'mumbai') searchQuery = 'bombay';
      if (searchQuery === 'bengaluru') searchQuery = 'bangalore';
      if (searchQuery === 'kolkata') searchQuery = 'calcutta';
      if (searchQuery === 'odisha') searchQuery = 'orissa';
      if (searchQuery === 'bhubaneswar') searchQuery = 'khordha';
      if (searchQuery === 'rourkela') searchQuery = 'sundargarh';

      if (stateGeoJSON) {
        match = stateGeoJSON.features.find(f =>
          f.properties.NAME_1 && f.properties.NAME_1.toLowerCase().includes(searchQuery)
        );
      }
      if (!match && districtGeoJSON) {
        match = districtGeoJSON.features.find(f =>
          f.properties.NAME_2 && f.properties.NAME_2.toLowerCase().includes(searchQuery)
        );
      }

      let weatherData;

      if (match) {
        setHighlightedFeature(match);
        const centroid = getCentroid(match.geometry);
        if (centroid) {
          weatherData = await fetchWeatherForCoords(centroid.lat, centroid.lon);
          const stateName = match.properties.NAME_1 || '';
          const districtName = match.properties.NAME_2 || '';
          weatherData.fullName = districtName ? `${districtName}, ${stateName}, India` : `${stateName}, India`;
        } else {
          weatherData = await fetchWeatherForLocation(query);
        }
      } else {
          weatherData = await fetchWeatherForLocation(query);
      }

      setCurrentWeather({ ...weatherData, queryName: query });

      if (weatherData.lon && weatherData.lat) {
        setViewState({
          longitude: weatherData.lon,
          latitude: weatherData.lat,
          zoom: match ? (match.properties.NAME_2 ? 7.2 : 5.5) : 7,
          bearing: 0,
          pitch: 30,
          transitionDuration: 1600
        });
      }
    } catch (err) {
      setSearchError(err.message || 'Location not found');
    } finally {
      setIsLoadingSearch(false);
    }
  };

  const handleMapClick = async (info) => {
    if (info && info.coordinate) {
      setSearchError(null);
      const [lon, lat] = info.coordinate;

      try {
        const weatherData = await fetchWeatherForCoords(lat, lon);
        setCurrentWeather({ ...weatherData, queryName: `Coord (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)` });
      } catch (err) {
        console.error("Failed to fetch weather for clicked location", err);
      }
    }
  };

  const layers = [
    // 1. MASK LAYER
    stateGeoJSON && new GeoJsonLayer({
      id: 'india-mask-layer',
      data: stateGeoJSON,
      operation: 'mask'
    }),

    // 2. SCATTERPLOT LAYER - IMD Data Grid
    layerVisibility.imdGrid && imdData && new ScatterplotLayer({
      id: 'imd-data-grid',
      data: imdData,
      getPosition: d => [d.lon, d.lat],
      getFillColor: d => dataType === 'temp' ? getColorForTemperature(d.temp) : getColorForRain(d.rain),
      getRadius: pointRadius,
      radiusScale: 1,
      radiusMinPixels: 3,
      radiusMaxPixels: 100,
      pickable: true,
      filled: true
    }),

    // Permanent state boundary outlines
    layerVisibility.stateBoundaries && stateGeoJSON && new GeoJsonLayer({
      id: 'state-boundaries',
      data: stateGeoJSON,
      filled: false,
      getLineColor: [255, 255, 255, 55],
      lineWidthMinPixels: 1.2,
      pickable: false
    }),

    // Highlighted Boundary on search
    highlightedFeature && new GeoJsonLayer({
      id: 'highlighted-boundary',
      data: [highlightedFeature],
      getFillColor: [6, 182, 212, 60],
      getLineColor: [6, 182, 212, 255],
      lineWidthMinPixels: 2.5,
      pickable: true
    }),

    // Current Weather selected pin
    layerVisibility.cityPoint && currentWeather && currentWeather.lat && currentWeather.lon && new ScatterplotLayer({
      id: 'city-point',
      data: [currentWeather],
      getPosition: d => [d.lon, d.lat],
      getFillColor: [6, 182, 212, 220],
      getLineColor: [255, 255, 255, 255],
      lineWidthMinPixels: 2.5,
      getRadius: 14000,
      radiusMinPixels: 9,
      radiusMaxPixels: 28,
      pickable: true
    }),

    // Verified Disaster Reports Layer
    layerVisibility.socialReports && verifiedReports.length > 0 && new ScatterplotLayer({
      id: 'verified-reports-layer',
      data: verifiedReports,
      getPosition: d => [d.lon, d.lat],
      getFillColor: d => {
        if (d.trustScore >= 70) return [16, 185, 129, 220]; // Emerald High
        if (d.trustScore >= 40) return [245, 158, 11, 220]; // Amber Med
        return [244, 63, 94, 220]; // Rose Low
      },
      getLineColor: [255, 255, 255, 255],
      lineWidthMinPixels: 2,
      getRadius: 18000,
      radiusMinPixels: 14,
      radiusMaxPixels: 50,
      pickable: true
    })
  ].filter(Boolean);

  const getTooltip = ({ object, layer }) => {
    if (!object) return null;

    // Tooltip for IMD Grid
    if (layer && layer.id === 'imd-data-grid') {
      const value = dataType === 'temp' ? `${object.temp.toFixed(1)} °C` : `${object.rain.toFixed(1)} mm`;
      return {
        html: `
          <div class="cmd-tooltip-box">
            <div class="tooltip-header">
              <span>IMD ${dataType.toUpperCase()} TELEMETRY</span>
              <span>${selectedDate}</span>
            </div>
            <div class="tooltip-main-val">${value}</div>
            <div class="tooltip-coords">LAT ${object.lat.toFixed(2)}° | LON ${object.lon.toFixed(2)}°</div>
          </div>`,
        className: 'deck-tooltip-custom',
        style: { backgroundColor: 'transparent', padding: 0, boxShadow: 'none' }
      };
    }

    // Tooltip for Weather Station Pin
    if (layer && layer.id === 'city-point') {
      return {
        html: `
          <div class="cmd-tooltip-box">
            <div class="tooltip-header">
              <span>ACTIVE WEATHER TELEMETRY</span>
              <span style="color: #06b6d4;">LIVE</span>
            </div>
            <div class="tooltip-main-val">${Math.round(currentWeather.temperature)}°C</div>
            <div style="font-size: 12px; margin-bottom: 4px; color: #cbd5e1; font-weight: 600;">
              ${(currentWeather.fullName || currentWeather.queryName).toUpperCase()}
            </div>
            <div class="tooltip-coords">
              Condition: ${currentWeather.condition} | Humidity: ${currentWeather.humidity}% | Wind: ${currentWeather.wind_speed} km/h
            </div>
          </div>`,
        className: 'deck-tooltip-custom',
        style: { backgroundColor: 'transparent', padding: 0, boxShadow: 'none' }
      };
    }

    // Tooltip for Verified Reports
    if (layer && layer.id === 'verified-reports-layer') {
      const tsColor = object.trustScore >= 70 ? '#34d399' : (object.trustScore >= 40 ? '#fbbf24' : '#f87171');
      return {
        html: `
          <div class="cmd-tooltip-box" style="border-color: rgba(244, 63, 94, 0.4);">
            <div class="tooltip-header" style="color: #f43f5e;">
              <span>CRISIS INCIDENT REPORT</span>
              <span style="color: ${tsColor}; font-weight: 700;">TRUST ${object.trustScore}%</span>
            </div>
            <div class="tooltip-main-val" style="font-size: 1.15rem; color: #fff;">
              ${object.disasterType} @ ${object.locationName}
            </div>
            <div class="tooltip-coords">
              Mentions: ${object.reportCount} | Weather: ${object.weatherContext.condition} (${Math.round(object.weatherContext.temperature)}°C)
            </div>
          </div>`,
        className: 'deck-tooltip-custom',
        style: { backgroundColor: 'transparent', padding: 0, boxShadow: 'none' }
      };
    }

    return null;
  };

  return (
    <div className="app-container">
      {/* Top Command Navigation */}
      <HeaderBar
        dataType={dataType}
        setDataType={setDataType}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        onSearch={handleSearch}
        isLoadingSearch={isLoadingSearch}
        searchError={searchError}
        onSyncSocial={handleVerifyMockData}
        isVerifying={isVerifying}
        verifiedCount={verifiedReports.length}
        onToggleDisasterDrawer={() => setIsDisasterDrawerOpen(!isDisasterDrawerOpen)}
        isDisasterDrawerOpen={isDisasterDrawerOpen}
        onToggleLayers={() => setIsLayerPanelOpen(!isLayerPanelOpen)}
        isLayerPanelOpen={isLayerPanelOpen}
      />

      {/* Main Geospatial Map Stage */}
      <main className="main-stage">
        {/* Loading Indicator for Data Grid */}
        {isFetchingData && (
          <div className="data-loading-indicator">
            <span className="spinner-icon">↻</span>
            <span>Fetching IMD {dataType === 'temp' ? 'Temperature' : 'Rainfall'} Grid ({selectedDate})...</span>
          </div>
        )}

        {/* Deck.gl Canvas */}
        <div className="map-viewport">
          <DeckGL
            viewState={viewState}
            onViewStateChange={({ viewState }) => setViewState(viewState)}
            controller={true}
            layers={layers}
            getTooltip={getTooltip}
            onClick={handleMapClick}
          >
            <Map
              mapStyle={basemapStyle}
              reuseMaps
              preventStyleDiffing={true}
            />
          </DeckGL>
        </div>

        {/* Floating Layer Controls Panel (Top-Left) */}
        <LayerControlPanel
          isOpen={isLayerPanelOpen}
          onClose={() => setIsLayerPanelOpen(false)}
          basemapStyle={basemapStyle}
          setBasemapStyle={setBasemapStyle}
          layerVisibility={layerVisibility}
          setLayerVisibility={setLayerVisibility}
          pointRadius={pointRadius}
          setPointRadius={setPointRadius}
        />

        {/* Floating Weather & AQI Telemetry HUD (Bottom-Left) */}
        <WeatherHud
          weather={currentWeather}
          onClose={() => setCurrentWeather(null)}
        />

        {/* Dynamic Heatmap Color Legend (Bottom-Right) */}
        <LegendCard dataType={dataType} />

        {/* Disaster & Crisis Intelligence Drawer (Slide-Over Right) */}
        <DisasterDrawer
          isOpen={isDisasterDrawerOpen}
          onClose={() => setIsDisasterDrawerOpen(false)}
          reports={verifiedReports}
          onSelectIncident={handleSelectIncident}
          isVerifying={isVerifying}
        />
      </main>
    </div>
  );
}

export default App;
