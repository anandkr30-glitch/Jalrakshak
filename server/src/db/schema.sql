-- JalRakshak Database Schema (SQLite)

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'citizen')),
    full_name TEXT NOT NULL,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS regions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    state TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    river_name TEXT NOT NULL,
    danger_level_m REAL NOT NULL,
    warning_level_m REAL NOT NULL,
    weight_rainfall REAL NOT NULL DEFAULT 0.35,
    weight_river_level REAL NOT NULL DEFAULT 0.45,
    weight_rate_of_rise REAL NOT NULL DEFAULT 0.20,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sensor_readings (
    id TEXT PRIMARY KEY,
    region_id TEXT NOT NULL,
    rainfall_mm_24h REAL NOT NULL DEFAULT 0,
    rainfall_mm_6h REAL NOT NULL DEFAULT 0,
    river_level_m REAL NOT NULL DEFAULT 0,
    timestamp DATETIME NOT NULL,
    FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS risk_scores (
    id TEXT PRIMARY KEY,
    region_id TEXT NOT NULL,
    score REAL NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('Low', 'Medium', 'High', 'Critical')),
    rainfall_component REAL NOT NULL,
    level_component REAL NOT NULL,
    trend_component REAL NOT NULL,
    computed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    region_id TEXT NOT NULL,
    trigger_type TEXT NOT NULL CHECK(trigger_type IN ('AUTOMATIC', 'MANUAL_OVERRIDE')),
    override_reason TEXT,
    target_category TEXT NOT NULL CHECK(target_category IN ('Low', 'Medium', 'High', 'Critical')),
    status TEXT NOT NULL CHECK(status IN ('PENDING', 'DISPATCHED', 'SUPPRESSED')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subscribers (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    region_id TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    opt_in_consent INTEGER NOT NULL CHECK(opt_in_consent IN (0, 1)),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE,
    UNIQUE(phone, region_id)
);

CREATE TABLE IF NOT EXISTS user_locations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    region_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notification_log (
    id TEXT PRIMARY KEY,
    alert_id TEXT NOT NULL,
    subscriber_id TEXT,
    phone TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('SENT', 'FAILED', 'LOGGED_DEV')),
    provider_response TEXT,
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (alert_id) REFERENCES alerts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS consent_log (
    id TEXT PRIMARY KEY,
    user_id_or_phone TEXT NOT NULL,
    consent_type TEXT NOT NULL,
    ip_address TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sos_reports (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    location_name TEXT NOT NULL,
    flood_depth TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL CHECK(status IN ('PENDING', 'DISPATCHED', 'RESOLVED')) DEFAULT 'PENDING',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS donations (
    id TEXT PRIMARY KEY,
    donor_name TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    fund_name TEXT NOT NULL,
    transaction_ref TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
