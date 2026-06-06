DROP TABLE IF EXISTS creator_metrics_history;
DROP TABLE IF EXISTS creator_sources;
DROP TABLE IF EXISTS creator_tags;
DROP TABLE IF EXISTS creator_categories;
DROP TABLE IF EXISTS creators;

CREATE TABLE creators (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT,
  country TEXT,
  profile_url TEXT,
  avatar_url TEXT,
  followers INTEGER NOT NULL DEFAULT 0,
  following INTEGER,
  posts_count INTEGER,
  engagement_rate REAL NOT NULL DEFAULT 0,
  email TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  avg_likes INTEGER,
  avg_comments INTEGER,
  recent_post_at TEXT,
  audience_country TEXT,
  audience_gender TEXT,
  audience_age_range TEXT,
  contact_email_source TEXT,
  engagement_quality_score INTEGER,
  fake_follower_risk TEXT,
  score INTEGER,
  last_synced_at TEXT,
  UNIQUE(platform, username)
);

CREATE TABLE creator_categories (
  creator_id TEXT NOT NULL,
  category TEXT NOT NULL,
  PRIMARY KEY (creator_id, category),
  FOREIGN KEY (creator_id) REFERENCES creators(id) ON DELETE CASCADE
);

CREATE TABLE creator_tags (
  creator_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (creator_id, tag),
  FOREIGN KEY (creator_id) REFERENCES creators(id) ON DELETE CASCADE
);

CREATE TABLE creator_sources (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT,
  raw_payload TEXT,
  fetched_at TEXT NOT NULL,
  FOREIGN KEY (creator_id) REFERENCES creators(id) ON DELETE CASCADE
);

CREATE TABLE creator_metrics_history (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  followers INTEGER,
  engagement_rate REAL,
  posts_count INTEGER,
  captured_at TEXT NOT NULL,
  FOREIGN KEY (creator_id) REFERENCES creators(id) ON DELETE CASCADE
);

CREATE INDEX idx_creators_platform_followers ON creators(platform, followers DESC);
CREATE INDEX idx_creators_platform_engagement ON creators(platform, engagement_rate DESC);
CREATE INDEX idx_creators_country ON creators(country);
CREATE INDEX idx_creator_categories_category ON creator_categories(category);
CREATE INDEX idx_creator_tags_tag ON creator_tags(tag);
