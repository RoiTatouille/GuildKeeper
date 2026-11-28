DROP TABLE passive_subscriptions;

ALTER TABLE guilds
ADD COLUMN passive_quests_channel_id TEXT;

ALTER TABLE passive_quests
ADD COLUMN type TEXT NOT NULL DEFAULT 'REPEATABLE'
    CHECK (type IN ('REPEATABLE', 'OBJECTIVE'));

ALTER TABLE passive_quests
ADD COLUMN target_quantity INTEGER
    CHECK (target_quantity IS NULL OR target_quantity > 0);

ALTER TABLE passive_quests
ADD COLUMN current_quantity INTEGER NOT NULL DEFAULT 0
    CHECK (current_quantity >= 0);

ALTER TABLE passive_quests
ADD COLUMN discord_thread_id TEXT;

ALTER TABLE passive_quests
ADD COLUMN completed_at TEXT;

CREATE TRIGGER validate_passive_quest_type_insert
BEFORE INSERT ON passive_quests
WHEN
    (NEW.type = 'REPEATABLE' AND NEW.target_quantity IS NOT NULL)
    OR
    (NEW.type = 'OBJECTIVE' AND NEW.target_quantity IS NULL)
    OR
    (NEW.current_quantity > COALESCE(NEW.target_quantity, NEW.current_quantity))
BEGIN
    SELECT RAISE(ABORT, 'Invalid passive quest configuration');
END;

CREATE TRIGGER validate_passive_quest_type_update
BEFORE UPDATE OF type, target_quantity, current_quantity ON passive_quests
WHEN
    (NEW.type = 'REPEATABLE' AND NEW.target_quantity IS NOT NULL)
    OR
    (NEW.type = 'OBJECTIVE' AND NEW.target_quantity IS NULL)
    OR
    (NEW.current_quantity > COALESCE(NEW.target_quantity, NEW.current_quantity))
BEGIN
    SELECT RAISE(ABORT, 'Invalid passive quest configuration');
END;

DROP TABLE xp_history;

CREATE TABLE xp_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL,
    player_id INTEGER NOT NULL,

    source_type TEXT NOT NULL
        CHECK (source_type IN (
            'ACTIVE_QUEST',
            'PASSIVE_QUEST'
        )),

    passive_quest_id INTEGER,

    amount INTEGER NOT NULL
        CHECK (amount >= 0),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        (source_type = 'ACTIVE_QUEST'
            AND passive_quest_id IS NULL)
        OR
        (source_type = 'PASSIVE_QUEST'
            AND passive_quest_id IS NOT NULL)
    ),

    FOREIGN KEY (session_id, guild_id)
        REFERENCES sessions(id, guild_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (player_id, guild_id)
        REFERENCES players(id, guild_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (passive_quest_id, guild_id)
        REFERENCES passive_quests(id, guild_id)
        ON DELETE RESTRICT
);

CREATE UNIQUE INDEX idx_xp_history_active_unique
ON xp_history (session_id, player_id)
WHERE source_type = 'ACTIVE_QUEST';

CREATE UNIQUE INDEX idx_xp_history_passive_unique
ON xp_history (session_id, player_id, passive_quest_id)
WHERE source_type = 'PASSIVE_QUEST';