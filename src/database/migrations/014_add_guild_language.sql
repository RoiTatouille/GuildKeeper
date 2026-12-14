ALTER TABLE guilds
ADD COLUMN language TEXT NOT NULL DEFAULT 'en'
CHECK (language IN ('en', 'fr'));