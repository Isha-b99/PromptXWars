import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'safeguard.db');
const db = new Database(dbPath);

// Enable foreign keys & WAL mode for high concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS trusted_contacts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    priority INTEGER DEFAULT 1,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS safety_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    destination TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expected_arrival DATETIME NOT NULL,
    check_in_interval INTEGER NOT NULL, -- in seconds
    next_check_in DATETIME NOT NULL,
    grace_period_seconds INTEGER DEFAULT 180, -- 3 minutes default
    last_location_latitude REAL,
    last_location_longitude REAL,
    last_location_accuracy REAL,
    last_location_at DATETIME,
    ended_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS session_contacts (
    session_id TEXT NOT NULL,
    contact_id TEXT NOT NULL,
    PRIMARY KEY (session_id, contact_id),
    FOREIGN KEY (session_id) REFERENCES safety_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES trusted_contacts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS location_updates (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    accuracy REAL,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES safety_sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS check_ins (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    responded_at DATETIME,
    status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, COMPLETED, MISSED
    FOREIGN KEY (session_id) REFERENCES safety_sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS emergency_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL, -- MANUAL_SOS, MISSED_CHECKIN
    latitude REAL,
    longitude REAL,
    accuracy REAL,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, RESOLVED
    triggered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME,
    resolution_notes TEXT,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES safety_sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS emergency_access_tokens (
    id TEXT PRIMARY KEY,
    emergency_event_id TEXT NOT NULL,
    contact_id TEXT,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_event_id) REFERENCES emergency_events(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES trusted_contacts(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    emergency_event_id TEXT NOT NULL,
    contact_id TEXT,
    channel TEXT NOT NULL DEFAULT 'EMAIL', -- EMAIL, SMS
    status TEXT NOT NULL DEFAULT 'QUEUED', -- QUEUED, SENT, FAILED
    recipient TEXT NOT NULL,
    subject TEXT,
    body_text TEXT,
    provider_message_id TEXT,
    sent_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_event_id) REFERENCES emergency_events(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES trusted_contacts(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS timeline_events (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    latitude REAL,
    longitude REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES safety_sessions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user_status ON safety_sessions(user_id, status);
  CREATE INDEX IF NOT EXISTS idx_locations_session ON location_updates(session_id, recorded_at);
  CREATE INDEX IF NOT EXISTS idx_tokens_hash ON emergency_access_tokens(token_hash);
  CREATE INDEX IF NOT EXISTS idx_timeline_session ON timeline_events(session_id, created_at);
`);

export default db;
