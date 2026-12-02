import db from '../database/database.js';

const createPassiveQuestTransaction = db.transaction((
    discordGuildId,
    title,
    description,
    type,
    targetQuantity,
    xpReward,
    createdByDiscordId
) => {
    db.prepare(`
        INSERT INTO guilds (discord_guild_id)
        VALUES (?)
        ON CONFLICT(discord_guild_id) DO NOTHING
    `).run(discordGuildId);

    const guild = db.prepare(`
        SELECT id
        FROM guilds
        WHERE discord_guild_id = ?
    `).get(discordGuildId);

    const result = db.prepare(`
        INSERT INTO passive_quests (
            guild_id,
            title,
            description,
            type,
            target_quantity,
            xp_reward,
            created_by_discord_id
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        guild.id,
        title,
        description,
        type,
        targetQuantity,
        xpReward,
        createdByDiscordId
    );

    return findById(discordGuildId, Number(result.lastInsertRowid));
});

export function create(
    discordGuildId,
    title,
    description,
    type,
    targetQuantity,
    xpReward,
    createdByDiscordId
) {
    return createPassiveQuestTransaction(
        discordGuildId,
        title,
        description,
        type,
        targetQuantity,
        xpReward,
        createdByDiscordId
    );
}

export function findById(discordGuildId, questId) {
    return db.prepare(`
        SELECT
            passive_quests.id,
            passive_quests.guild_id AS guildId,
            passive_quests.title,
            passive_quests.description,
            passive_quests.type,
            passive_quests.target_quantity AS targetQuantity,
            passive_quests.current_quantity AS currentQuantity,
            passive_quests.xp_reward AS xpReward,
            passive_quests.status,
            passive_quests.discord_thread_id AS discordThreadId,
            passive_quests.created_by_discord_id AS createdByDiscordId,
            passive_quests.created_at AS createdAt,
            passive_quests.updated_at AS updatedAt,
            passive_quests.completed_at AS completedAt
        FROM passive_quests
        INNER JOIN guilds ON guilds.id = passive_quests.guild_id
        WHERE guilds.discord_guild_id = ?
          AND passive_quests.id = ?
    `).get(discordGuildId, questId) ?? null;
}

export function findAllByGuild(discordGuildId) {
    return db.prepare(`
        SELECT
            passive_quests.id,
            passive_quests.title,
            passive_quests.description,
            passive_quests.type,
            passive_quests.target_quantity AS targetQuantity,
            passive_quests.current_quantity AS currentQuantity,
            passive_quests.xp_reward AS xpReward,
            passive_quests.status,
            passive_quests.discord_thread_id AS discordThreadId,
            passive_quests.created_at AS createdAt
        FROM passive_quests
        INNER JOIN guilds ON guilds.id = passive_quests.guild_id
        WHERE guilds.discord_guild_id = ?
        ORDER BY passive_quests.created_at DESC
    `).all(discordGuildId);
}

export function findAllOpenByGuild(discordGuildId) {
    return db.prepare(`
        SELECT
            passive_quests.id,
            passive_quests.title,
            passive_quests.type,
            passive_quests.target_quantity AS targetQuantity,
            passive_quests.current_quantity AS currentQuantity,
            passive_quests.xp_reward AS xpReward,
            passive_quests.discord_thread_id AS discordThreadId
        FROM passive_quests
        INNER JOIN guilds ON guilds.id = passive_quests.guild_id
        WHERE guilds.discord_guild_id = ?
          AND passive_quests.status = 'OPEN'
        ORDER BY passive_quests.id
    `).all(discordGuildId);
}

export function update(
    discordGuildId,
    questId,
    title,
    description,
    type,
    targetQuantity,
    xpReward
) {
    const result = db.prepare(`
        UPDATE passive_quests
        SET
            title = ?,
            description = ?,
            type = ?,
            target_quantity = ?,
            xp_reward = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND guild_id = (
              SELECT id
              FROM guilds
              WHERE discord_guild_id = ?
          )
          AND status = 'OPEN'
    `).run(
        title,
        description,
        type,
        targetQuantity,
        xpReward,
        questId,
        discordGuildId
    );

    if (result.changes === 0) {
        return null;
    }

    return findById(discordGuildId, questId);
}

export function addProgress(discordGuildId, questId, quantity) {
    const result = db.prepare(`
        UPDATE passive_quests
        SET
            current_quantity = CASE
                WHEN type = 'OBJECTIVE'
                    THEN MIN(current_quantity + ?, target_quantity)
                ELSE current_quantity + ?
            END,
            status = CASE
                WHEN type = 'OBJECTIVE'
                    AND current_quantity + ? >= target_quantity
                    THEN 'CLOSED'
                ELSE status
            END,
            completed_at = CASE
                WHEN type = 'OBJECTIVE'
                    AND current_quantity + ? >= target_quantity
                    THEN CURRENT_TIMESTAMP
                ELSE completed_at
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND guild_id = (
              SELECT id
              FROM guilds
              WHERE discord_guild_id = ?
          )
          AND status = 'OPEN'
    `).run(
        quantity,
        quantity,
        quantity,
        quantity,
        questId,
        discordGuildId
    );

    if (result.changes === 0) {
        return null;
    }

    return findById(discordGuildId, questId);
}

export function setProgress(discordGuildId, questId, quantity) {
    const result = db.prepare(`
        UPDATE passive_quests
        SET
            current_quantity = ?,
            status = CASE
                WHEN ? >= target_quantity THEN 'CLOSED'
                ELSE status
            END,
            completed_at = CASE
                WHEN ? >= target_quantity THEN CURRENT_TIMESTAMP
                ELSE completed_at
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND guild_id = (
              SELECT id
              FROM guilds
              WHERE discord_guild_id = ?
          )
          AND status = 'OPEN'
          AND type = 'OBJECTIVE'
    `).run(
        quantity,
        quantity,
        quantity,
        questId,
        discordGuildId
    );

    if (result.changes === 0) {
        return null;
    }

    return findById(discordGuildId, questId);
}

export function close(discordGuildId, questId) {
    const result = db.prepare(`
        UPDATE passive_quests
        SET
            status = 'CLOSED',
            updated_at = CURRENT_TIMESTAMP,
            completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND guild_id = (
              SELECT id
              FROM guilds
              WHERE discord_guild_id = ?
          )
          AND status = 'OPEN'
    `).run(questId, discordGuildId);

    return result.changes > 0;
}

export function setDiscordThreadId(discordGuildId, questId, threadId) {
    const result = db.prepare(`
        UPDATE passive_quests
        SET
            discord_thread_id = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND guild_id = (
              SELECT id
              FROM guilds
              WHERE discord_guild_id = ?
          )
    `).run(threadId, questId, discordGuildId);

    return result.changes > 0;
}

export function deleteById(discordGuildId, questId) {
    const result = db.prepare(`
        DELETE FROM passive_quests
        WHERE id = ?
          AND guild_id = (
              SELECT id
              FROM guilds
              WHERE discord_guild_id = ?
          )
    `).run(questId, discordGuildId);

    return result.changes > 0;
}