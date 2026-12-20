const Database = require("better-sqlite3");

// Create database
const db = new Database("lifelink.db");

// Enable foreign keys
db.pragma("foreign_keys = ON");

// USERS TABLE
db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// HELP REQUESTS TABLE
db.exec(`
CREATE TABLE IF NOT EXISTS help_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    help_type TEXT NOT NULL,
    description TEXT NOT NULL,
    location TEXT NOT NULL,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

// VOLUNTEERS TABLE
db.exec(`
CREATE TABLE IF NOT EXISTS volunteers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    phone TEXT NOT NULL,
    skills TEXT,
    availability TEXT DEFAULT 'Available',
    FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

// Add missing volunteer columns
const volunteerColumns = db.prepare("PRAGMA table_info(volunteers)").all();

if (!volunteerColumns.some(column => column.name === "name")) {
    db.exec("ALTER TABLE volunteers ADD COLUMN name TEXT");
}

if (!volunteerColumns.some(column => column.name === "email")) {
    db.exec("ALTER TABLE volunteers ADD COLUMN email TEXT");
}

// DONATIONS TABLE
db.exec(`
CREATE TABLE IF NOT EXISTS donations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    blood_group TEXT NOT NULL,
    location TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

// Password Reset OTP Table
db.exec(`
    CREATE TABLE IF NOT EXISTS password_resets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        otp_hash TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        attempts INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )
`);

// Emergency Contacts Table
db.exec(`
    CREATE TABLE IF NOT EXISTS emergency_contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        relationship TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )
`);

// Add SMS Consent Column if Missing
const emergencyContactColumns = db.prepare(
    "PRAGMA table_info(emergency_contacts)"
).all();

if (!emergencyContactColumns.some(column => column.name === "sms_consent")) {
    db.exec(`
        ALTER TABLE emergency_contacts
        ADD COLUMN sms_consent INTEGER NOT NULL DEFAULT 0
    `);
}

console.log("LifeLink Database Created Successfully!");

module.exports = db;