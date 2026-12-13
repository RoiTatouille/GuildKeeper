export function createPassiveQuestService(
    passiveQuestRepository,
    guildRepository,
    questPublisher
) {
    function validateTitle(title) {
        if (typeof title !== 'string' || !title.trim()) {
            throw new Error('passiveQuest.errors.invalid_title');
        }
    }

    function validateDescription(description) {
        if (typeof description !== 'string' || !description.trim()) {
            throw new Error('passiveQuest.errors.invalid_description');
        }
    }

    function validateType(type, targetQuantity) {
        if (!['REPEATABLE', 'OBJECTIVE'].includes(type)) {
            throw new Error('passiveQuest.errors.invalid_type');
        }

        if (type === 'REPEATABLE' && targetQuantity !== null) {
            throw new Error('passiveQuest.errors.repeatable_quantity');
        }

        if (
            type === 'OBJECTIVE' &&
            (!Number.isInteger(targetQuantity) || targetQuantity < 1)
        ) {
            throw new Error('passiveQuest.errors.invalid_target_quantity');
        }
    }

    function validateXpReward(xpReward) {
        if (!Number.isInteger(xpReward) || xpReward < 0) {
            throw new Error('passiveQuest.errors.invalid_xp');
        }
    }

    function validateDiscordId(discordId) {
        if (typeof discordId !== 'string' || !/^\d{17,20}$/.test(discordId)) {
            throw new Error('passiveQuest.errors.invalid_discord_id');
        }
    }

    async function create(
        discordGuildId,
        title,
        description,
        type,
        targetQuantity,
        xpReward,
        createdByDiscordId
    ) {
        validateDiscordId(discordGuildId);
        validateDiscordId(createdByDiscordId);
        validateTitle(title);
        validateDescription(description);
        validateType(type, targetQuantity);

        xpReward ??= 0;
        validateXpReward(xpReward);

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.passiveQuestsChannelId) {
            throw new Error(`passiveQuest.errors.channel_not_configured`);
        }

        const quest = passiveQuestRepository.create(
            discordGuildId,
            title.trim(),
            description.trim(),
            type,
            targetQuantity,
            xpReward,
            createdByDiscordId
        );

        let threadId;

        try {
            threadId = await questPublisher.publishPassiveQuest(
                discordGuildId,
                guild.passiveQuestsChannelId,
                quest
            );
        } catch (error) {
            passiveQuestRepository.deleteById(discordGuildId, quest.id);
            throw error;
        }

        const saved = passiveQuestRepository.setDiscordThreadId(
            discordGuildId,
            quest.id,
            threadId
        );

        if (!saved) {
            throw new Error(`passiveQuest.errors.save_post_failed`);
        }

        return {
            ...quest,
            discordThreadId: threadId
        };
    }

    function findById(discordGuildId, questId) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        return passiveQuestRepository.findById(discordGuildId, questId);
    }

    function findAllByGuild(discordGuildId) {
        validateDiscordId(discordGuildId);

        return passiveQuestRepository.findAllByGuild(discordGuildId);
    }

    function findAllOpenByGuild(discordGuildId) {
        validateDiscordId(discordGuildId);

        return passiveQuestRepository.findAllOpenByGuild(discordGuildId);
    }

    async function update(
        discordGuildId,
        questId,
        title,
        description,
        type,
        targetQuantity,
        xpReward
    ) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        validateTitle(title);
        validateDescription(description);
        validateType(type, targetQuantity);
        validateXpReward(xpReward);

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('passiveQuest.errors.not_found');
        }

        if (quest.status !== 'OPEN') {
            throw new Error(`passiveQuest.errors.not_open`);
        }

        if (
            type === 'OBJECTIVE' &&
            targetQuantity < quest.currentQuantity
        ) {
            throw new Error('passiveQuest.errors.target_below_progress');
        }

        const updatedQuest = passiveQuestRepository.update(
            discordGuildId,
            questId,
            title.trim(),
            description.trim(),
            type,
            targetQuantity,
            xpReward
        );

        if (!updatedQuest) {
            throw new Error('passiveQuest.errors.update_failed');
        }

        const guild = guildRepository.findByDiscordId(discordGuildId);

        await questPublisher.updatePassiveQuestPost(
            discordGuildId,
            guild.passiveQuestsChannelId,
            updatedQuest
        );

        return updatedQuest;
    }

    function addProgress(discordGuildId, questId, quantity) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            throw new Error('passiveQuest.errors.invalid_progress_increment');
        }

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('passiveQuest.errors.not_found');
        }

        if (quest.status !== 'OPEN') {
            throw new Error('passiveQuest.errors.already_closed');
        }

        return passiveQuestRepository.addProgress(
            discordGuildId,
            questId,
            quantity
        );
    }

    async function setProgress(discordGuildId, questId, quantity) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        if (!Number.isInteger(quantity) || quantity < 0) {
            throw new Error('passiveQuest.errors.invalid_progress');
        }

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('passiveQuest.errors.not_found');
        }

        if (quest.status !== 'OPEN') {
            throw new Error('passiveQuest.errors.already_closed');
        }

        if (quest.type !== 'OBJECTIVE') {
            throw new Error('passiveQuest.errors.progress_objective_only');
        }

        if (quantity > quest.targetQuantity) {
            throw new Error('passiveQuest.errors.progress_exceeds_target');
        }

        const updatedQuest = passiveQuestRepository.setProgress(
            discordGuildId,
            questId,
            quantity
        );

        if (!updatedQuest) {
            throw new Error('passiveQuest.errors.progress_update_failed');
        }

        const guild = guildRepository.findByDiscordId(discordGuildId);

        await questPublisher.updatePassiveQuestPost(
            discordGuildId,
            guild.passiveQuestsChannelId,
            updatedQuest
        );

        return updatedQuest;
    }

    function close(discordGuildId, questId) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        return passiveQuestRepository.close(discordGuildId, questId);
    }

    async function deleteQuest(discordGuildId, questId) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('passiveQuest.errors.not_found');
        }

        if (!quest.discordThreadId) {
            throw new Error('passiveQuest.errors.post_not_found');
        }

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.passiveQuestsChannelId) {
            throw new Error(`passiveQuest.errors.channel_not_configured`);
        }

        await questPublisher.deleteQuestPost(
            guild.passiveQuestsChannelId,
            quest.discordThreadId
        );

        const deleted = passiveQuestRepository.deleteById(
            discordGuildId,
            questId
        );

        if (!deleted) {
            throw new Error('passiveQuest.errors.delete_failed');
        }

        return quest;
    }

    function setDiscordThreadId(discordGuildId, questId, threadId) {
        validateDiscordId(discordGuildId);
        validateDiscordId(threadId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('passiveQuest.errors.invalid_id');
        }

        return passiveQuestRepository.setDiscordThreadId(
            discordGuildId,
            questId,
            threadId
        );
    }

    return {
        create,
        findById,
        findAllByGuild,
        findAllOpenByGuild,
        update,
        addProgress,
        setProgress,
        close,
        deleteQuest,
        setDiscordThreadId
    };
}