import { validateDiscordId } from '../utils/validateDiscordId.js';

export function createSessionService(
    sessionRepository,
    questPublisher,
    guildService,
    passiveQuestService,
    guildMasterService
) {
    function validateId(value, errorKey) {
        if (!Number.isSafeInteger(value) || value <= 0) {
            throwSessionError(errorKey);
        }
    }

    function throwSessionError(key, variables = {}) {
        const error = new Error(key);
        error.variables = variables;
        throw error;
    }

    function validateDeaths(deathsInput, participantsRows) {
        if (deathsInput === null || deathsInput === undefined) {
            return [];
        }

        if (typeof deathsInput !== 'string') {
            throwSessionError('session.errors.invalid_deaths');
        }

        if (deathsInput.trim() === '') {
            return [];
        }

        const participants = new Map();

        for (const row of participantsRows) {
            if (row.playerId === null) continue;

            if (!participants.has(row.discordUserId)) {
                participants.set(row.discordUserId, {
                    playerId: row.playerId,
                    characters: []
                });
            }

            if (row.characterId !== null) {
                participants.get(row.discordUserId).characters.push({
                    id: row.characterId,
                    name: row.characterName
                });
            }
        }

        const deaths = [];
        const deceasedCharacterIds = new Set();

        for (const entry of deathsInput.split(';')) {
            const match = entry.trim().match(/^<@!?(\d+)>\s*:\s*(.+)$/);

            if (!match) {
                throwSessionError('session.errors.invalid_death_format', {
                    entry: entry.trim()
                });
            }

            const [, discordUserId, characterName] = match;
            const participant = participants.get(discordUserId);

            if (!participant) {
                throwSessionError('session.errors.death_player_not_participant', {
                    mention: `<@${discordUserId}>`
                });
            }

            const matchingCharacters = participant.characters.filter(
                character => character.name.toLowerCase() === characterName.trim().toLowerCase()
            );

            if (matchingCharacters.length === 0) {
                throwSessionError('session.errors.death_character_not_owned', {
                    character: characterName.trim(),
                    mention: `<@${discordUserId}>`
                });
            }

            if (matchingCharacters.length > 1) {
                throwSessionError('session.errors.death_character_ambiguous', {
                    character: characterName.trim(),
                    mention: `<@${discordUserId}>`
                });
            }

            const character = matchingCharacters[0];

            if (deceasedCharacterIds.has(character.id)) {
                throwSessionError('session.errors.death_character_duplicate', {
                    character: character.name
                });
            }

            deceasedCharacterIds.add(character.id);

            deaths.push({
                playerId: participant.playerId,
                discordUserId,
                characterId: character.id,
                characterName: character.name
            });
        }

        return deaths;
    }

    async function proposeSession(
        discordGuildId,
        questId,
        slotId,
        reservedByDiscordId,
        participantIds
    ) {
        validateDiscordId(discordGuildId);
        validateDiscordId(reservedByDiscordId);
        validateId(questId, 'session.errors.invalid_quest_id');
        validateId(slotId, 'session.errors.invalid_slot_id');

        if (!Array.isArray(participantIds) || participantIds.length === 0) {
            throwSessionError('session.errors.no_participants');
        }

        for (const participantId of participantIds) {
            validateDiscordId(participantId);
        }

        if (new Set(participantIds).size !== participantIds.length) {
            throwSessionError('session.errors.duplicate_participant');
        }

        const quest = sessionRepository.findQuestById(discordGuildId, questId);

        if (!quest || quest.status !== 'OPEN') {
            throwSessionError('session.errors.quest_unavailable');
        }

        const reactionUserIds = await questPublisher.getQuestReactionUserIds(
            discordGuildId,
            quest.activeQuestsChannelId,
            quest.discordMessageId
        );

        const suppliedIds = new Set(participantIds);
        const reactedIds = new Set(reactionUserIds);

        const missingReactions = participantIds.filter(
            id => !reactedIds.has(id)
        );

        const missingParticipants = reactionUserIds.filter(
            id => !suppliedIds.has(id)
        );

        //DEBUG
        console.log('Quête :', {
            id: questId,
            discordMessageId: quest.discordMessageId,
            channelId: quest.activeQuestsChannelId
        });

        console.log('Participants fournis :', participantIds);
        console.log('Réactions récupérées :', reactionUserIds);
        console.log('Réactions manquantes :', missingReactions);
        console.log('Participants supplémentaires :', missingParticipants);

        if (missingReactions.length > 0 || missingParticipants.length > 0) {
            throwSessionError('session.errors.participants_reactions_mismatch');
        }

        const participants = sessionRepository.findPlayersByDiscordUserIds(
            discordGuildId,
            participantIds
        );

        const players = new Map();

        for (const participant of participants) {
            if (!players.has(participant.playerId)) {
                players.set(participant.playerId, {
                    playerId: participant.playerId,
                    discordUserId: participant.discordUserId,
                    characters: []
                });
            }

            if (participant.characterId !== null) {
                players.get(participant.playerId).characters.push({
                    id: participant.characterId,
                    name: participant.characterName,
                    level: participant.characterLevel
                });
            }
        }

        if (players.size !== participantIds.length) {
            const registeredIds = new Set(
                [...players.values()].map(player => player.discordUserId)
            );

            const unregisteredIds = participantIds.filter(
                id => !registeredIds.has(id)
            );

            throwSessionError('session.errors.players_not_registered', {
                mentions: unregisteredIds.map(id => `<@${id}>`).join(', ')
            });
        }

        if (players.size < quest.minPlayers) {
            throwSessionError('session.errors.too_few_participants');
        }

        if (players.size > quest.maxPlayers) {
            throwSessionError('session.errors.too_many_participants');
        }

        const warnings = [];

        for (const player of players.values()) {
            const eligibleCharacters = player.characters.filter(
                character => character.level >= quest.minLevel
            );

            if (eligibleCharacters.length === 0) {
                throwSessionError('session.errors.no_eligible_character', {
                    mention: `<@${player.discordUserId}>`,
                    level: quest.minLevel
                });
            }

            const underleveledCharacters = player.characters.filter(
                character => character.level < quest.minLevel
            );

            if (underleveledCharacters.length > 0) {
                warnings.push({
                    discordUserId: player.discordUserId,
                    characters: underleveledCharacters
                });
            }
        }

        const slot = sessionRepository.findActiveSlotById(discordGuildId, slotId);

        if (!slot) {
            throwSessionError('session.errors.slot_unavailable');
        }

        try {
            const reservation = sessionRepository.createReservation(
                quest.guildId,
                questId,
                slotId,
                reservedByDiscordId,
                [...players.keys()]
            );

            if (!reservation) {
                throwSessionError('session.errors.reservation_conflict');
            }

            let discordWarning = null;

            try {
                await questPublisher.markQuestInProgress(
                    discordGuildId,
                    quest.activeQuestsChannelId,
                    quest.discordMessageId
                );
            } catch (error) {
                console.error('Impossible de mettre à jour le tag Discord :', error);
                discordWarning = {
                    key: 'session.warnings.quest_tag_update'
                };
            }

            return {
                ...reservation,
                questTitle: quest.title,
                startsAt: slot.startsAt,
                endsAt: slot.endsAt,
                gameMasterDiscordId: slot.gameMasterDiscordId,
                warnings,
                discordWarning
            };
        } catch (error) {
            if (
                error.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
                error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
            ) {
                throwSessionError('session.errors.reservation_conflict');
            }

            throw error;
        }
    }

    function editSession(discordGuildId, sessionId, participantIds) {
        validateDiscordId(discordGuildId);
        validateId(sessionId, 'session.errors.invalid_session_id');

        if (!Array.isArray(participantIds) || participantIds.length === 0) {
            throwSessionError('session.errors.no_participants');
        }

        for (const participantId of participantIds) {
            validateDiscordId(participantId);
        }

        if (new Set(participantIds).size !== participantIds.length) {
            throwSessionError('session.errors.duplicate_participant');
        }

        const participants = sessionRepository.findPlayersByDiscordUserIds(
            discordGuildId,
            participantIds
        );

        const registeredIds = new Set(
            participants.map(participant => participant.discordUserId)
        );

        const unregisteredIds = participantIds.filter(
            id => !registeredIds.has(id)
        );

        if (unregisteredIds.length > 0) {
            throwSessionError('session.errors.players_not_registered', {
                mentions: unregisteredIds.map(id => `<@${id}>`).join(', ')
            });
        }

        const session = sessionRepository.findSessionById(discordGuildId, sessionId);

        if (!session) {
            throwSessionError('session.errors.session_unavailable');
        }

        const updatedSession = sessionRepository.updateSessionParticipants(
            discordGuildId,
            sessionId,
            participants.map(participant => participant.playerId)
        );

        if (!updatedSession) {
            throwSessionError('session.errors.session_unavailable');
        }

        return updatedSession;
    }

    function listScheduledSessions(discordGuildId) {
        validateDiscordId(discordGuildId);

        const sessionsRows = sessionRepository.findAllScheduledSessions(discordGuildId);
        const sessions = new Map();

        for (const row of sessionsRows) {
            if (!sessions.has(row.id)) {
                sessions.set(row.id, {
                    id: row.id,
                    questTitle: row.questTitle,
                    startsAt: row.startsAt,
                    endsAt: row.endsAt,
                    gameMasterDiscordId: row.gameMasterDiscordId,
                    reservedByDiscordId: row.reservedByDiscordId,
                    status: 'SCHEDULED',
                    participants: []
                });
            }

            if (row.discordUserId !== null) {
                sessions.get(row.id).participants.push({
                    discordUserId: row.discordUserId,
                    status: row.playerStatus
                });
            }
        }

        return [...sessions.values()];
    }

    async function cancelSession(discordGuildId, sessionId) {
        validateDiscordId(discordGuildId);
        validateId(sessionId, 'session.errors.invalid_session_id');

        const session = sessionRepository.findSessionToCancel(discordGuildId, sessionId);

        if (!session) {
            throwSessionError('session.errors.session_unavailable');
        }

        const cancellation = sessionRepository.cancelReservation(discordGuildId, sessionId);

        if (!cancellation) {
            throwSessionError('session.errors.session_not_cancellable');
        }

        let discordWarning = null;

        try {
            await questPublisher.markQuestAvailable(
                discordGuildId,
                session.activeQuestsChannelId,
                session.discordMessageId
            );
        } catch (error) {
            console.error('Impossible de remettre à jour le post Discord :', error);
            discordWarning = {
                key: 'session.warnings.cancelled_quest_post_update'
            };
        }

        return {
            ...cancellation,
            questTitle: session.questTitle,
            discordWarning
        };
    }

    async function completeSession(discordGuildId, sessionId, deathsInput = '') {
        validateDiscordId(discordGuildId);
        validateId(sessionId, 'session.errors.invalid_session_id');

        const guild = guildService.getGuild(discordGuildId);

        if (!guild?.generalChannelId) {
            throwSessionError('session.errors.general_channel_not_configured');
        }

        const participantsRows = sessionRepository.findSessionForCompletion(
            discordGuildId,
            sessionId
        );

        if (participantsRows.length === 0) {
            throwSessionError('session.errors.session_unavailable');
        }

        const deaths = validateDeaths(deathsInput, participantsRows);

        const passiveQuests = passiveQuestService.findAllOpenByGuild(discordGuildId);
        const subscriptionsByQuest = [];
        const subscribedDiscordUserIds = new Set();

        if (passiveQuests.length > 0) {
            if (!guild.passiveQuestsChannelId) {
                throwSessionError('session.errors.passive_forum_not_configured');
            }

            for (const quest of passiveQuests) {
                if (!quest.discordThreadId) {
                    throwSessionError('session.errors.passive_post_not_found', {
                        title: quest.title
                    });
                }

                const userIds = await questPublisher.getQuestReactionUserIds(
                    discordGuildId,
                    guild.passiveQuestsChannelId,
                    quest.discordThreadId
                );

                subscriptionsByQuest.push({
                    passiveQuestId: quest.id,
                    playerIds: userIds
                });

                for (const userId of userIds) {
                    subscribedDiscordUserIds.add(userId);
                }
            }
        }

        const subscribedPlayers = sessionRepository.findPlayersByDiscordUserIds(
            discordGuildId,
            [...subscribedDiscordUserIds]
        );

        const players = new Map();

        for (const row of subscribedPlayers) {
            if (!players.has(row.discordUserId)) {
                players.set(row.discordUserId, {
                    playerId: row.playerId,
                    discordUserId: row.discordUserId,
                    characterIds: new Set()
                });
            }

            if (row.characterId !== null) {
                players.get(row.discordUserId).characterIds.add(row.characterId);
            }
        }

        const activeDiscordUserIds = new Set(
            participantsRows
                .filter(row => row.playerId !== null)
                .map(row => row.discordUserId)
        );

        const subscriptionCounts = new Map();

        for (const subscription of subscriptionsByQuest) {
            for (const discordUserId of subscription.playerIds) {
                subscriptionCounts.set(
                    discordUserId,
                    (subscriptionCounts.get(discordUserId) ?? 0) + 1
                );
            }
        }

        const invalidatedPlayers = [];
        const invalidatedDiscordUserIds = new Set();
        const warnings = [];

        for (const [discordUserId, subscriptionCount] of subscriptionCounts) {
            const player = players.get(discordUserId);

            if (!player) {
                warnings.push({
                    key: 'session.warnings.passive_player_not_registered',
                    variables: {
                        mention: `<@${discordUserId}>`
                    }
                });

                continue;
            }

            const characterCount = player.characterIds.size;
            const activeCharacterCount = activeDiscordUserIds.has(discordUserId) ? 1 : 0;
            const availableCharacterCount = Math.max(
                0,
                characterCount - activeCharacterCount
            );

            if (subscriptionCount > availableCharacterCount) {
                invalidatedDiscordUserIds.add(discordUserId);

                invalidatedPlayers.push({
                    playerId: player.playerId,
                    discordUserId,
                    characterCount,
                    activeCharacterCount,
                    availableCharacterCount,
                    subscriptionCount
                });
            }
        }

        const passiveContributions = subscriptionsByQuest.map(subscription => ({
            passiveQuestId: subscription.passiveQuestId,
            playerIds: subscription.playerIds
                .filter(discordUserId => {
                    const player = players.get(discordUserId);

                    return player
                        && !invalidatedDiscordUserIds.has(discordUserId);
                })
                .map(discordUserId => players.get(discordUserId).playerId)
        }));

        const completion = sessionRepository.completeSession(
            discordGuildId,
            sessionId,
            passiveContributions
        );

        if (!completion) {
            throwSessionError('session.errors.session_not_completable');
        }

        for (const passiveResult of completion.passiveQuestResults) {
            const passiveQuest = passiveQuests.find(
                quest => quest.id === passiveResult.questId
            );

            if (!passiveQuest) {
                continue;
            }

            const updatedQuest = {
                ...passiveQuest,
                currentQuantity: passiveResult.currentQuantity,
                status: passiveResult.completed ? 'CLOSED' : 'OPEN'
            };

            try {
                await questPublisher.updatePassiveQuestPost(
                    discordGuildId,
                    guild.passiveQuestsChannelId,
                    updatedQuest
                );
            } catch (error) {
                console.error('Échec de mise à jour du post de quête passive :', error);

                warnings.push({
                    key: 'session.warnings.passive_post_update',
                    variables: {
                        title: passiveResult.title
                    }
                });
            }

            const guildMasters = passiveResult.completed
                ? await guildMasterService.getAllGuildMasters()
                : [];

            try {
                await questPublisher.publishPassiveQuestProgress(
                    discordGuildId,
                    guild.passiveQuestsChannelId,
                    passiveQuest.discordThreadId,
                    updatedQuest,
                    passiveResult.contributors,
                    guildMasters
                );
            } catch (error) {
                console.error('Échec de publication de la progression passive :', error);

                warnings.push({
                    key: 'session.warnings.passive_progress_publish',
                    variables: {
                        title: passiveResult.title
                    }
                });
            }

            if (passiveResult.completed) {
                try {
                    await questPublisher.clearPassiveQuestReactions(
                        discordGuildId,
                        guild.passiveQuestsChannelId,
                        passiveQuest.discordThreadId
                    );
                } catch (error) {
                    console.error('Échec de suppression des réactions passives :', error);

                    warnings.push({
                        key: 'session.warnings.passive_reactions_clear',
                        variables: {
                            title: passiveResult.title
                        }
                    });
                }
            }
        }

        for (const player of invalidatedPlayers) {
            try {
                await questPublisher.sendPassiveQuestInvalidationDM(player);
            } catch (error) {
                console.error('Échec du MP de contribution passive invalide :', error);

                warnings.push({
                    key: 'session.warnings.passive_invalidation_dm',
                    variables: {
                        mention: `<@${player.discordUserId}>`
                    }
                });
            }
        }

        try {
            await questPublisher.markQuestCompleted(
                discordGuildId,
                completion.activeQuestsChannelId,
                completion.discordMessageId
            );
        } catch (error) {
            console.error('Échec de mise à jour du tag de la quête :', error);

            warnings.push({
                key: 'session.warnings.quest_tag_update'
            });
        }

        try {
            await questPublisher.publishSessionRecap(discordGuildId, completion);
        } catch (error) {
            console.error('Échec de publication du récapitulatif XP :', error);

            warnings.push({
                key: 'session.warnings.xp_recap_publish'
            });
        }

        try {
            await questPublisher.publishSessionAnnouncement(
                discordGuildId,
                {
                    ...completion,
                    generalChannelId: guild.generalChannelId
                },
                deaths
            );
        } catch (error) {
            console.error('Échec de publication de fin de session :', error);

            warnings.push({
                key: 'session.warnings.session_announcement_publish'
            });
        }

        return {
            ...completion,
            deaths,
            invalidatedPlayers,
            warnings
        };
    }

    return {
        proposeSession,
        editSession,
        listScheduledSessions,
        cancelSession,
        completeSession
    };
}
