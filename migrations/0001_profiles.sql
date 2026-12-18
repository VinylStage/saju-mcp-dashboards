CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY,
  ciphertext TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
