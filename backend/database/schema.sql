-- ==================================================
-- GUVENLI KORIDOR
-- PostgreSQL + PostGIS Database Schema
-- Version: 1.0
-- ==================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS postgis;


-- ==================================================
-- 1. ROAD NODES
-- ==================================================

CREATE TABLE IF NOT EXISTS road_nodes (
    id BIGSERIAL PRIMARY KEY,
    osm_node_id BIGINT UNIQUE,
    location GEOMETRY(Point, 4326) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_road_nodes_location
ON road_nodes USING GIST (location);


-- ==================================================
-- 2. ROAD SEGMENTS
-- ==================================================

CREATE TABLE IF NOT EXISTS road_segments (
    id BIGSERIAL PRIMARY KEY,
    osm_way_id BIGINT,
    source_node_id BIGINT NOT NULL
        REFERENCES road_nodes(id),
    target_node_id BIGINT NOT NULL
        REFERENCES road_nodes(id),
    road_name VARCHAR(255),
    road_type VARCHAR(100),
    geometry GEOMETRY(LineString, 4326) NOT NULL,
    length_m DOUBLE PRECISION NOT NULL
        CHECK (length_m > 0),
    risk_score DOUBLE PRECISION
        CHECK (risk_score BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_road_segments_geometry
ON road_segments USING GIST (geometry);

CREATE INDEX IF NOT EXISTS idx_road_segments_source
ON road_segments (source_node_id);

CREATE INDEX IF NOT EXISTS idx_road_segments_target
ON road_segments (target_node_id);


-- ==================================================
-- 3. STREET LIGHTS
-- ==================================================

CREATE TABLE IF NOT EXISTS street_lights (
    id BIGSERIAL PRIMARY KEY,
    external_id VARCHAR(100),
    location GEOMETRY(Point, 4326) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'unknown'
        CHECK (status IN (
            'active',
            'inactive',
            'unknown'
        )),
    lux_value DOUBLE PRECISION
        CHECK (lux_value >= 0),
    data_source VARCHAR(100) NOT NULL,
    last_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (data_source, external_id)
);

CREATE INDEX IF NOT EXISTS idx_street_lights_location
ON street_lights USING GIST (location);


-- ==================================================
-- 4. SAFE POINTS
-- ==================================================

CREATE TABLE IF NOT EXISTS safe_points (
    id BIGSERIAL PRIMARY KEY,
    external_id VARCHAR(100),
    name VARCHAR(255),
    point_type VARCHAR(50) NOT NULL
        CHECK (point_type IN (
            'pharmacy',
            'wifi',
            'business',
            'public_transport',
            'police',
            'hospital',
            'public_square',
            'other'
        )),
    location GEOMETRY(Point, 4326) NOT NULL,
    address TEXT,
    opening_hours TEXT,
    is_open_24h BOOLEAN,
    is_active BOOLEAN,
    data_source VARCHAR(100) NOT NULL,
    last_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (data_source, external_id)
);

CREATE INDEX IF NOT EXISTS idx_safe_points_location
ON safe_points USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_safe_points_type
ON safe_points (point_type);


-- ==================================================
-- 5. USERS
-- ==================================================

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user'
        CHECK (role IN ('user', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email
ON users (LOWER(email));


-- ==================================================
-- 6. DANGER REPORTS
-- ==================================================

CREATE TABLE IF NOT EXISTS danger_reports (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT
        REFERENCES users(id) ON DELETE SET NULL,
    report_type VARCHAR(50) NOT NULL
        CHECK (report_type IN (
            'broken_light',
            'dark_area',
            'isolated_area',
            'suspicious_activity',
            'harassment',
            'road_obstacle',
            'other'
        )),
    description TEXT,
    location GEOMETRY(Point, 4326) NOT NULL,
    severity SMALLINT NOT NULL DEFAULT 3
        CHECK (severity BETWEEN 1 AND 5),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'verified',
            'rejected',
            'resolved'
        )),
    verified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_danger_reports_location
ON danger_reports USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_danger_reports_user
ON danger_reports (user_id);

CREATE INDEX IF NOT EXISTS idx_danger_reports_status
ON danger_reports (status);

COMMIT;