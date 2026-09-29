CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TYPE verify_status AS ENUM ('pending', 'verified', 'rejected', 'fake');

CREATE TABLE weather_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL,
    source_id TEXT,
    report_timestamp TIMESTAMPTZ NOT NULL,
    event_categories TEXT[] NOT NULL,
    location GEOMETRY(Point, 4326),
    city VARCHAR(100),
    state VARCHAR(100),
    original_text TEXT,
    media_urls JSONB,
    verification_status verify_status DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE india_boundaries (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    boundary_type VARCHAR(50),
    geom GEOMETRY(MultiPolygon, 4326)
);

CREATE INDEX idx_weather_reports_location ON weather_reports USING GIST (location);
CREATE INDEX idx_weather_reports_events ON weather_reports USING GIN (event_categories);
CREATE INDEX idx_weather_reports_time_status ON weather_reports (report_timestamp DESC, verification_status);
CREATE UNIQUE INDEX idx_unique_source_post ON weather_reports (source, source_id);