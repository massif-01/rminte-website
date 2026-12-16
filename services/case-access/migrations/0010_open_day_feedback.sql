-- Keep the submitted session ID even if the editable schedule is later deleted.
-- The event date is the Beijing calendar date of created_at (Unix milliseconds).
CREATE TABLE open_day_feedback (
  id INTEGER PRIMARY KEY,
  session_id TEXT NOT NULL,
  interests TEXT NOT NULL,
  identity INTEGER NOT NULL CHECK(identity BETWEEN 1 AND 6),
  preferences TEXT NOT NULL,
  email TEXT NOT NULL,
  subscribed INTEGER NOT NULL CHECK(subscribed IN (0, 1)),
  created_at INTEGER NOT NULL
);
