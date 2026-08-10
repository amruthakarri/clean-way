const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./cleanway.db");

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'citizen'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT,
    latitude REAL,
    longitude REAL,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);

  db.get("SELECT id FROM users WHERE email=?", ["admin@cleanway.com"], (err, row) => {
    if (!row) {
      db.run(
        "INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)",
        ["Admin", "admin@cleanway.com", "admin123", "admin"]
      );
    }
  });
});

module.exports = db;
