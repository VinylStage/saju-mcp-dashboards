CREATE TABLE IF NOT EXISTS consents (user_id TEXT NOT NULL, policy_version TEXT NOT NULL, consented_at TEXT NOT NULL, PRIMARY KEY (user_id, policy_version));
