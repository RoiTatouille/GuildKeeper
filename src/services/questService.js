import { formatQuestContent } from '../utils/formatQuestContent.js';
import { validateDiscordId } from '../utils/validateDiscordId.js';

export function createQuestService(
    questRepository,
    guildRepository,
    questPublisher
) {
    function validateQuestId(questId) {
        if (!Number.isSafeInteger(questId) || questId <= 0) {
            throw new Error('quest.errors.invalid_id');
        }
    }

    function validateQuestData({
        title,
        description,
        requirements,
        xpReward,
        minLevel,
        minPlayers,
        maxPlayers
    }) {
        if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
            throw new Error('quest.errors.invalid_title');
        }

        if (
            typeof description !== 'string' ||
            !description.trim() ||
            description.trim().length > 4000
        ) {
            throw new Error('quest.errors.invalid_description');
        }

        if (
            requirements !== null &&
            requirements !== undefined &&
            (typeof requirements !== 'string' || requirements.trim().length > 1000)
        ) {
            throw new Error('quest.errors.requirements_too_long');
        }

        if (formatQuestContent({
            description,
            requirements,
            minLevel,
            minPlayers,
            maxPlayers,
            xpReward
        }).length > 2000) {
            throw new Error('quest.errors.content_too_long');
        }

        if (!Number.isSafeInteger(xpReward) || xpReward < 0) {
            throw new Error('quest.errors.invalid_xp');
        }

        if (!Number.isSafeInteger(minLevel) || minLevel < 1) {
            throw new Error('quest.errors.invalid_min_level');
        }

        if (!Number.isSafeInteger(maxPlayers) || maxPlayers < 1) {
            throw new Error('quest.errors.invalid_max_players');
        }

        if (!Number.isSafeInteger(minPlayers) || minPlayers < 1) {
            throw new Error('quest.errors.invalid_min_players');
        }

        if (minPlayers > maxPlayers) {
            throw new Error('quest.errors.min_players_exceeds_max');
        }
    }

    async function createQuest(discordGuildId, createdByDiscordId, data) {
        validateDiscordId(discordGuildId);
        validateDiscordId(createdByDiscordId);
        validateQuestData(data);

        const quest = questRepository.create(
            discordGuildId,
            data.title.trim(),
            data.description.trim(),
            data.requirements?.trim() || null,
            data.xpReward,
            data.minLevel,
            data.minPlayers,
            data.maxPlayers,
            createdByDiscordId
        );

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.activeQuestsChannelId) {
            questRepository.cancel(discordGuildId, quest.id);
            throw new Error('quest.errors.channel_not_configured');
        }

        let discordMessageId = null;

        try {
            discordMessageId = await questPublisher.publishQuest(
                discordGuildId,
                guild.activeQuestsChannelId,
                quest
            );

            const saved = questRepository.setDiscordMessageId(
                discordGuildId,
                quest.id,
                discordMessageId
            );

            if (!saved) {
                throw new Error('quest.errors.save_post_failed');
            }

            return questRepository.findById(discordGuildId, quest.id);
        } catch (error) {
            if (discordMessageId) {
                try {
                    await questPublisher.deleteQuestPost(
                        guild.activeQuestsChannelId,
                        discordMessageId
                    );
                } catch (cleanupError) {
                    console.error('Impossible de supprimer le post Discord :', cleanupError);
                }
            }

            questRepository.cancel(discordGuildId, quest.id);

            throw new Error('quest.errors.publish_failed');
        }
    }

    async function editQuest(discordGuildId, questId, data) {
        validateDiscordId(discordGuildId);
        validateQuestId(questId);

        const quest = questRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('quest.errors.not_found');
        }

        if (!['OPEN', 'RESERVED'].includes(quest.status)) {
            throw new Error('quest.errors.not_open');
        }

        const updatedData = {
            title: data.title ?? quest.title,
            description: data.description ?? quest.description,
            requirements: data.requirements ?? quest.requirements,
            xpReward: data.xpReward ?? quest.xpReward,
            minLevel: data.minLevel ?? quest.minLevel,
            minPlayers: data.minPlayers ?? quest.minPlayers,
            maxPlayers: data.maxPlayers ?? quest.maxPlayers
        };

        validateQuestData(updatedData);

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.activeQuestsChannelId || !quest.discordMessageId) {
            throw new Error('quest.errors.post_not_found');
        }

        const normalizedData = {
            ...updatedData,
            title: updatedData.title.trim(),
            description: updatedData.description.trim(),
            requirements: updatedData.requirements?.trim() || null
        };

        await questPublisher.updateQuestPost(
            discordGuildId,
            guild.activeQuestsChannelId,
            quest.discordMessageId,
            {
                ...quest,
                ...normalizedData
            }
        );

        questRepository.update(
            discordGuildId,
            questId,
            normalizedData.title,
            normalizedData.description,
            normalizedData.requirements,
            normalizedData.xpReward,
            normalizedData.minLevel,
            normalizedData.minPlayers,
            normalizedData.maxPlayers
        );

        return questRepository.findById(discordGuildId, questId);
    }

    async function cancelQuest(discordGuildId, questId) {
        validateDiscordId(discordGuildId);
        validateQuestId(questId);

        const quest = questRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('quest.errors.not_found');
        }

        if (quest.status !== 'OPEN') {
            throw new Error('quest.errors.not_open');
        }

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.activeQuestsChannelId || !quest.discordMessageId) {
            throw new Error('quest.errors.post_not_found');
        }

        await questPublisher.cancelQuestPost(
            discordGuildId,
            guild.activeQuestsChannelId,
            quest.discordMessageId
        );

        return questRepository.cancel(discordGuildId, questId);
    }

    function listQuests(discordGuildId) {
        validateDiscordId(discordGuildId);

        return questRepository.findAllByGuild(discordGuildId);
    }

    function getCleanupPreview(discordGuildId) {
        validateDiscordId(discordGuildId);

        const quests = questRepository.findAllEligibleForCleanup(discordGuildId);

        return {
            quests,
            total: quests.length,
            completed: quests.filter(quest => quest.status === 'COMPLETED').length,
            cancelled: quests.filter(quest => quest.status === 'CANCELLED').length
        };
    }

    async function cleanQuests(discordGuildId) {
        validateDiscordId(discordGuildId);

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.activeQuestsChannelId) {
            throw new Error('quest.errors.channel_not_configured');
        }

        const quests = questRepository.findAllEligibleForCleanup(discordGuildId);
        const results = {
            deleted: 0,
            failed: []
        };

        for (const quest of quests) {
            try {
                await questPublisher.deleteQuestPost(
                    guild.activeQuestsChannelId,
                    quest.discordMessageId
                );

                questRepository.clearDiscordMessageId(
                    discordGuildId,
                    quest.id
                );

                results.deleted++;
            } catch (error) {
                results.failed.push({
                    questId: quest.id,
                    title: quest.title,
                    error: error.message
                });
            }
        }

        return results;
    }

    return {
        createQuest,
        editQuest,
        cancelQuest,
        listQuests,
        getCleanupPreview,
        cleanQuests
    };
}