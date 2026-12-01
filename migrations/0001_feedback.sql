CREATE TABLE IF NOT EXISTS feedback (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 name TEXT,
 email TEXT,
 subject TEXT NOT NULL,
 message TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS feedback_rate (
 key TEXT PRIMARY KEY,
 created_at TEXT NOT NULL,
 count INTEGER NOT NULL
);
