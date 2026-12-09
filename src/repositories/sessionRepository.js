import db from '../database/database.js';

export function findQuestById(discordGuildId, questId) {
    return db.prepare(`
        SELECT
            active_quests.id,
            active_quests.guild_id AS guildId,
            active_quests.title,
            active_quests.min_level AS minLevel,
            active_quests.min_players AS minPlayers,
            active_quests.max_players AS maxPlayers,
            active_quests.discord_message_id AS discordMessageId,
            guilds.active_quests_channel_id AS activeQuestsChannelId,
            active_quests.status
        FROM active_quests
        INNER JOIN guilds ON guilds.id = active_quests.guild_id
        WHERE guilds.discord_guild_id = ?
          AND active_quests.id = ?
    `).get(discordGuildId, questId) ?? null;
}

export function findPlayersByDiscordUserIds(discordGuildId, discordUserIds) {
    if (discordUserIds.length === 0) {
        return [];
    }

    const placeholders = discordUserIds.map(() => '?').join(', ');

    return db.prepare(`
        SELECT
            players.id AS playerId,
            players.discord_user_id AS discordUserId,
            characters.id AS characterId,
            characters.name AS characterName,
            characters.level AS characterLevel
        FROM players
        INNER JOIN guilds ON guilds.id = players.guild_id
        LEFT JOIN characters ON characters.player_id = players.id
            AND characters.guild_id = players.guild_id
        WHERE guilds.discord_guild_id = ?
          AND players.discord_user_id IN (${placeholders})
        ORDER BY players.id, characters.name COLLATE NOCASE
    `).all(discordGuildId, ...discordUserIds);
}

export function findActiveSlotById(discordGuildId, slotId) {
    return db.prepare(`
        SELECT
            available_slots.id,
            available_slots.guild_id AS guildId,
            available_slots.created_by_discord_id AS gameMasterDiscordId,
            available_slots.starts_at AS startsAt,
            available_slots.ends_at AS endsAt
        FROM available_slots
        INNER JOIN guilds ON guilds.id = available_slots.guild_id
        WHERE guilds.discord_guild_id = ?
          AND available_slots.id = ?
          AND available_slots.is_active = 1
    `).get(discordGuildId, slotId) ?? null;
}

export function findAllScheduledSessions(discordGuildId) {
    return db.prepare(`
        SELECT
            sessions.id,
            sessions.reserved_by_discord_id AS reservedByDiscordId,
            active_quests.title AS questTitle,
            available_slots.starts_at AS startsAt,
            available_slots.ends_at AS endsAt,
            available_slots.created_by_discord_id AS gameMasterDiscordId,
            players.discord_user_id AS discordUserId,
            session_players.status AS playerStatus
        FROM sessions
        INNER JOIN guilds ON guilds.id = sessions.guild_id
        INNER JOIN active_quests ON active_quests.id = sessions.active_quest_id
            AND active_quests.guild_id = sessions.guild_id
        INNER JOIN available_slots ON available_slots.id = sessions.available_slot_id
            AND available_slots.guild_id = sessions.guild_id
        LEFT JOIN session_players ON session_players.session_id = sessions.id
            AND session_players.guild_id = sessions.guild_id
        LEFT JOIN players ON players.id = session_players.player_id
            AND players.guild_id = sessions.guild_id
        WHERE guilds.discord_guild_id = ?
          AND sessions.status = 'SCHEDULED'
        ORDER BY available_slots.starts_at ASC, sessions.id ASC
    `).all(discordGuildId);
}

export function findSessionForCompletion(discordGuildId, sessionId) {
    return db.prepare(`
        SELECT
            sessions.id,
            players.id AS playerId,
            players.discord_user_id AS discordUserId,
            characters.id AS characterId,
            characters.name AS characterName
        FROM sessions
        INNER JOIN guilds ON guilds.id = sessions.guild_id
        LEFT JOIN session_players ON session_players.session_id = sessions.id
            AND session_players.guild_id = sessions.guild_id
        LEFT JOIN players ON players.id = session_players.player_id
            AND players.guild_id = sessions.guild_id
        LEFT JOIN characters ON characters.player_id = players.id
        WHERE guilds.discord_guild_id = ?
          AND sessions.id = ?
          AND sessions.status = 'SCHEDULED'
        ORDER BY players.id, characters.id
    `).all(discordGuildId, sessionId);
}

export function findSessionToCancel(discordGuildId, sessionId) {
    return db.prepare(`
        SELECT
            sessions.id,
            active_quests.title AS questTitle,
            active_quests.discord_message_id AS discordMessageId,
            guilds.active_quests_channel_id AS activeQuestsChannelId
        FROM sessions
        INNER JOIN guilds ON guilds.id = sessions.guild_id
        INNER JOIN active_quests ON active_quests.id = sessions.active_quest_id
            AND active_quests.guild_id = sessions.guild_id
        WHERE guilds.discord_guild_id = ?
          AND sessions.id = ?
          AND sessions.status = 'SCHEDULED'
    `).get(discordGuildId, sessionId) ?? null;
}

export function isSlotReserved(slotId) {
    return Boolean(db.prepare(`
        SELECT 1
        FROM sessions
        WHERE available_slot_id = ?
          AND status = 'SCHEDULED'
    `).get(slotId));
}

const cancelReservationTransaction = db.transaction((discordGuildId, sessionId) => {
    const session = db.prepare(`
        SELECT
            sessions.id,
            sessions.guild_id AS guildId,
            sessions.active_quest_id AS questId
        FROM sessions
        INNER JOIN guilds ON guilds.id = sessions.guild_id
        WHERE guilds.discord_guild_id = ?
          AND sessions.id = ?
          AND sessions.status = 'SCHEDULED'
    `).get(discordGuildId, sessionId);

    if (!session) {
        return null;
    }

    const updateQuest = db.prepare(`
        UPDATE active_quests
        SET status = 'OPEN',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND guild_id = ?
          AND status = 'RESERVED'
    `).run(session.questId, session.guildId);

    if (updateQuest.changes !== 1) {
        throw new Error(`Cette quête n'est plus réservée`);
    }

    const updateSession = db.prepare(`
        UPDATE sessions
        SET status = 'CANCELLED'
        WHERE id = ?
          AND guild_id = ?
          AND status = 'SCHEDULED'
    `).run(session.id, session.guildId);

    if (updateSession.changes !== 1) {
        throw new Error('Cette session ne peut plus être annulée');
    }

    db.prepare(`
        DELETE FROM quest_participants
        WHERE guild_id = ?
          AND active_quest_id = ?
    `).run(session.guildId, session.questId);

    return {
        id: session.id,
        questId: session.questId
    };
});

export function cancelReservation(discordGuildId, sessionId) {
    return cancelReservationTransaction(discordGuildId, sessionId);
}

const completeSessionTransaction = db.transaction((
    discordGuildId,
    sessionId,
    passiveContributions = []
) => {
    const session = db.prepare(`
        SELECT
            sessions.id,
            sessions.guild_id AS guildId,
            sessions.active_quest_id AS questId,
            active_quests.title AS questTitle,
            active_quests.xp_reward AS xpReward,
            active_quests.max_players AS maxPlayers,
            active_quests.discord_message_id AS discordMessageId,
            guilds.active_quests_channel_id AS activeQuestsChannelId,
            guilds.general_channel_id AS generalChannelId
        FROM sessions
        INNER JOIN guilds ON guilds.id = sessions.guild_id
        INNER JOIN active_quests ON active_quests.id = sessions.active_quest_id
            AND active_quests.guild_id = sessions.guild_id
        WHERE guilds.discord_guild_id = ?
            AND sessions.id = ?
            AND sessions.status = 'SCHEDULED'
            AND active_quests.status = 'RESERVED'
    `).get(discordGuildId, sessionId);

    if (!session) {
        return null;
    }

    const participants = db.prepare(`
        SELECT
            players.id AS playerId,
            players.discord_user_id AS discordUserId
        FROM session_players
        INNER JOIN players ON players.id = session_players.player_id
            AND players.guild_id = session_players.guild_id
        WHERE session_players.guild_id = ?
            AND session_players.session_id = ?
    `).all(session.guildId, session.id);

    if (participants.length === 0) {
        throw new Error('Cette session ne possède aucun participant');
    }

    const multiplier = participants.length > session.maxPlayers ? 0.5 : 1;
    const xpAmount = Math.floor(session.xpReward * multiplier);

    const updatePlayer = db.prepare(`
        UPDATE players
        SET total_xp = total_xp + ?,
            sessions_played = sessions_played + 1
        WHERE id = ?
            AND guild_id = ?
    `);

    const insertActiveXpHistory = db.prepare(`
        INSERT INTO xp_history (
            guild_id,
            session_id,
            player_id,
            source_type,
            passive_quest_id,
            amount
        )
        VALUES (?, ?, ?, 'ACTIVE_QUEST', NULL, ?)
    `);

    for (const participant of participants) {
        const result = updatePlayer.run(
            xpAmount,
            participant.playerId,
            session.guildId
        );

        if (result.changes !== 1) {
            throw new Error('Impossible de mettre à jour les statistiques');
        }

        insertActiveXpHistory.run(
            session.guildId,
            session.id,
            participant.playerId,
            xpAmount
        );
    }

    const findPassiveQuest = db.prepare(`
        SELECT
            id,
            title,
            type,
            target_quantity AS targetQuantity,
            current_quantity AS currentQuantity,
            xp_reward AS xpReward
        FROM passive_quests
        WHERE id = ?
            AND status = 'OPEN'
    `);

    const findPassiveContributors = db.prepare(`
        SELECT
            id AS playerId,
            discord_user_id AS discordUserId
        FROM players
        WHERE id IN (
            SELECT value
            FROM json_each(?)
        )
    `);

    const updatePassiveQuest = db.prepare(`
        UPDATE passive_quests
        SET current_quantity = ?,
            status = ?,
            completed_at = CASE
                WHEN ? = 1 THEN CURRENT_TIMESTAMP
                ELSE completed_at
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
            AND status = 'OPEN'
    `);

    const updatePassivePlayerXp = db.prepare(`
        UPDATE players
        SET total_xp = total_xp + ?
        WHERE id = ?
    `);

    const insertPassiveXpHistory = db.prepare(`
        INSERT INTO xp_history (
            guild_id,
            session_id,
            player_id,
            source_type,
            passive_quest_id,
            amount
        )
        VALUES (?, ?, ?, 'PASSIVE_QUEST', ?, ?)
    `);

    const passiveQuestResults = [];

    for (const contribution of passiveContributions) {
        const playerIds = [...new Set(contribution.playerIds)];

        if (playerIds.length === 0) {
            continue;
        }

        const quest = findPassiveQuest.get(contribution.passiveQuestId);

        if (!quest) {
            continue;
        }

        const contributors = findPassiveContributors.all(
            JSON.stringify(playerIds)
        );

        if (contributors.length !== playerIds.length) {
            throw new Error('Un contributeur de quête passive est introuvable');
        }

        const previousQuantity = quest.currentQuantity;
        const newQuantity = quest.type === 'OBJECTIVE'
            ? Math.min(
                quest.currentQuantity + contributors.length,
                quest.targetQuantity
            )
            : quest.currentQuantity + contributors.length;

        const completed = quest.type === 'OBJECTIVE'
            && newQuantity >= quest.targetQuantity;

        const updateResult = updatePassiveQuest.run(
            newQuantity,
            completed ? 'CLOSED' : 'OPEN',
            completed ? 1 : 0,
            quest.id
        );

        if (updateResult.changes !== 1) {
            throw new Error('Impossible de mettre à jour la quête passive');
        }

        const rewardedPlayerIds = [];

        const shouldReward = quest.type === 'REPEATABLE' || completed;

        if (shouldReward) {
            for (const contributor of contributors) {
                const result = updatePassivePlayerXp.run(
                    quest.xpReward,
                    contributor.playerId
                );

                if (result.changes !== 1) {
                    throw new Error('Impossible de distribuer les XP passifs');
                }

                insertPassiveXpHistory.run(
                    session.guildId,
                    session.id,
                    contributor.playerId,
                    quest.id,
                    quest.xpReward
                );

                rewardedPlayerIds.push(contributor.playerId);
            }
        }

        passiveQuestResults.push({
            questId: quest.id,
            title: quest.title,
            type: quest.type,
            previousQuantity,
            currentQuantity: newQuantity,
            targetQuantity: quest.targetQuantity,
            completed,
            xpReward: quest.xpReward,
            contributors,
            rewardedPlayerIds
        });
    }

    const updateSession = db.prepare(`
        UPDATE sessions
        SET status = 'COMPLETED',
            completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
            AND guild_id = ?
            AND status = 'SCHEDULED'
    `).run(session.id, session.guildId);

    if (updateSession.changes !== 1) {
        throw new Error('Cette session ne peut plus être terminée');
    }

    const updateQuest = db.prepare(`
        UPDATE active_quests
        SET status = 'COMPLETED',
            completed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
            AND guild_id = ?
            AND status = 'RESERVED'
    `).run(session.questId, session.guildId);

    if (updateQuest.changes !== 1) {
        throw new Error('Cette quête ne peut plus être terminée');
    }

    return {
        id: session.id,
        questId: session.questId,
        questTitle: session.questTitle,
        xpReward: session.xpReward,
        xpAmount,
        maxPlayers: session.maxPlayers,
        discordMessageId: session.discordMessageId,
        activeQuestsChannelId: session.activeQuestsChannelId,
        generalChannelId: session.generalChannelId,
        participants,
        passiveQuestResults
    };
});

export function completeSession(
    discordGuildId,
    sessionId,
    passiveContributions = []
) {
    return completeSessionTransaction(
        discordGuildId,
        sessionId,
        passiveContributions
    );
}

const createReservationTransaction = db.transaction((
    guildId,
    questId,
    slotId,
    reservedByDiscordId,
    playerIds
) => {
    const quest = db.prepare(`
        SELECT id
        FROM active_quests
        WHERE id = ? AND guild_id = ? AND status = 'OPEN'
    `).get(questId, guildId);

    if (!quest) {
        return null;
    }

    const slot = db.prepare(`
        SELECT
            id,
            created_by_discord_id AS gameMasterDiscordId
        FROM available_slots
        WHERE id = ?
            AND guild_id = ?
            AND is_active = 1
    `).get(slotId, guildId);

    if (!slot) {
        return null;
    }

    const reservedSlot = db.prepare(`
        SELECT 1
        FROM sessions
        WHERE available_slot_id = ?
        AND status = 'SCHEDULED'
    `).get(slotId);

    if (reservedSlot) {
        return null;
    }

    const session = db.prepare(`
        INSERT INTO sessions (
            guild_id,
            active_quest_id,
            available_slot_id,
            reserved_by_discord_id
        )
        VALUES (?, ?, ?, ?)
    `).run(guildId, questId, slotId, reservedByDiscordId);

    const insertQuestParticipant = db.prepare(`
        INSERT INTO quest_participants (
            guild_id,
            active_quest_id,
            player_id
        )
        VALUES (?, ?, ?)
    `);

    for (const playerId of playerIds) {
        insertQuestParticipant.run(guildId, questId, playerId);
    }

    const insertSessionPlayer = db.prepare(`
        INSERT INTO session_players (
            guild_id,
            session_id,
            player_id
        )
        VALUES (?, ?, ?)
    `);

    for (const playerId of playerIds) {
        insertSessionPlayer.run(guildId, session.lastInsertRowid, playerId);
    }

    const updateQuest = db.prepare(`
        UPDATE active_quests
        SET status = 'RESERVED',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        AND guild_id = ?
        AND status = 'OPEN'
    `).run(questId, guildId);

    if (updateQuest.changes !== 1) {
        throw new Error(`Cette quête n'est plus disponible`);
    }

    return {
        id: Number(session.lastInsertRowid),
        questId,
        slotId,
        playerCount: playerIds.length,
        gameMasterDiscordId: slot.gameMasterDiscordId
    };
});

export function createReservation(
    guildId,
    questId,
    slotId,
    reservedByDiscordId,
    playerIds
) {
    return createReservationTransaction(
        guildId,
        questId,
        slotId,
        reservedByDiscordId,
        playerIds
    );
}

const editSessionParticipantsTransaction = db.transaction((
    discordGuildId,
    sessionId,
    playerIds
) => {
    const session = db.prepare(`
        SELECT
            sessions.id,
            sessions.guild_id AS guildId,
            sessions.active_quest_id AS questId
        FROM sessions
        INNER JOIN guilds ON guilds.id = sessions.guild_id
        WHERE guilds.discord_guild_id = ?
          AND sessions.id = ?
          AND sessions.status = 'SCHEDULED'
    `).get(discordGuildId, sessionId);

    if (!session) {
        return null;
    }

    const currentPlayers = db.prepare(`
        SELECT player_id AS playerId
        FROM session_players
        WHERE guild_id = ?
          AND session_id = ?
    `).all(session.guildId, session.id);

    const requestedPlayerIds = new Set(playerIds);

    const deleteSessionPlayer = db.prepare(`
        DELETE FROM session_players
        WHERE guild_id = ?
          AND session_id = ?
          AND player_id = ?
    `);

    const deleteQuestParticipant = db.prepare(`
        DELETE FROM quest_participants
        WHERE guild_id = ?
          AND active_quest_id = ?
          AND player_id = ?
    `);

    for (const player of currentPlayers) {
        if (!requestedPlayerIds.has(player.playerId)) {
            deleteSessionPlayer.run(
                session.guildId,
                session.id,
                player.playerId
            );

            deleteQuestParticipant.run(
                session.guildId,
                session.questId,
                player.playerId
            );
        }
    }

    const insertSessionPlayer = db.prepare(`
        INSERT OR IGNORE INTO session_players (
            guild_id,
            session_id,
            player_id
        )
        VALUES (?, ?, ?)
    `);

    const insertQuestParticipant = db.prepare(`
        INSERT OR IGNORE INTO quest_participants (
            guild_id,
            active_quest_id,
            player_id
        )
        VALUES (?, ?, ?)
    `);

    for (const playerId of playerIds) {
        insertSessionPlayer.run(
            session.guildId,
            session.id,
            playerId
        );

        insertQuestParticipant.run(
            session.guildId,
            session.questId,
            playerId
        );
    }

    return {
        id: session.id,
        playerCount: playerIds.length
    };
});

export function editSessionParticipants(discordGuildId, sessionId, playerIds) {
    return editSessionParticipantsTransaction(
        discordGuildId,
        sessionId,
        playerIds
    );
}