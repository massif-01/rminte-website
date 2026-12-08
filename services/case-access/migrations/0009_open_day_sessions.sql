CREATE TABLE open_day_sessions (
 id TEXT PRIMARY KEY,
 event_date TEXT NOT NULL CHECK(length(event_date)=10),
 start_time TEXT NOT NULL CHECK(length(start_time)=5),
 end_time TEXT NOT NULL CHECK(length(end_time)=5),
 location_zh TEXT NOT NULL,
 location_en TEXT NOT NULL,
 map_url_cn TEXT,
 map_url_global TEXT,
 created_by TEXT REFERENCES users(id),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX idx_open_day_sessions_date ON open_day_sessions(event_date, start_time, id);
