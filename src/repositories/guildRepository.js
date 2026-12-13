import db from '../database/database.js';

export function findByDiscordId(discordGuildId) {
    return db.prepare(`
        SELECT
            id,
            discord_guild_id AS discordGuildId,
            active_quests_channel_id AS activeQuestsChannelId,
            passive_quests_channel_id AS passiveQuestsChannelId,
            general_channel_id AS generalChannelId,
            max_level AS maxLevel,
            language AS language,
            created_at AS createdAt
        FROM guilds
        WHERE discord_guild_id = ?
    `).get(discordGuildId) ?? null;
}

export function updateLanguage(discordGuildId, language) {
    db.prepare(`
        INSERT INTO guilds (discord_guild_id, language)
        VALUES (?, ?)
        ON CONFLICT(discord_guild_id)
        DO UPDATE SET language = excluded.language
    `).run(discordGuildId, language);
}

export function updateMaxLevel(discordGuildId, maxLevel) {
    db.prepare(`
        INSERT INTO guilds (discord_guild_id, max_level)
        VALUES (?, ?)
        ON CONFLICT(discord_guild_id)
        DO UPDATE SET max_level = excluded.max_level
    `).run(discordGuildId, maxLevel);
}

export function updateActiveQuestsChannel(discordGuildId, channelId) {
    db.prepare(`
        INSERT INTO guilds (discord_guild_id, active_quests_channel_id)
        VALUES (?, ?)
        ON CONFLICT(discord_guild_id)
        DO UPDATE SET active_quests_channel_id = excluded.active_quests_channel_id
    `).run(discordGuildId, channelId);
}

export function updateGeneralChannel(discordGuildId, channelId) {
    db.prepare(`
        INSERT INTO guilds (discord_guild_id, general_channel_id)
        VALUES (?, ?)
        ON CONFLICT(discord_guild_id)
        DO UPDATE SET general_channel_id = excluded.general_channel_id
    `).run(discordGuildId, channelId);
}

export function updatePassiveQuestsChannel(discordGuildId, channelId) {
    db.prepare(`
        INSERT INTO guilds (discord_guild_id, passive_quests_channel_id)
        VALUES (?, ?)
        ON CONFLICT(discord_guild_id)
        DO UPDATE SET passive_quests_channel_id = excluded.passive_quests_channel_id
    `).run(discordGuildId, channelId);
}

export function getMaxLevel() {
    return db.prepare(`
        SELECT max_level AS maxLevel
        FROM guilds
        LIMIT 1
    `).get()?.maxLevel ?? 20;
}

export function getLanguage(discordGuildId) {
    if (discordGuildId !== undefined) {
        return db.prepare(`
            SELECT language
            FROM guilds
            WHERE discord_guild_id = ?
        `).get(discordGuildId)?.language ?? null;
    }

    return db.prepare(`
        SELECT language
        FROM guilds
        LIMIT 1
    `).get()?.language ?? null;
}