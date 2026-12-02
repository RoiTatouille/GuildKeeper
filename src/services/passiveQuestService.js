export function createPassiveQuestService(
    passiveQuestRepository,
    guildRepository,
    questPublisher
) {
    function validateTitle(title) {
        if (typeof title !== 'string' || !title.trim()) {
            throw new Error('Le titre est obligatoire');
        }
    }

    function validateDescription(description) {
        if (typeof description !== 'string' || !description.trim()) {
            throw new Error('La description est obligatoire');
        }
    }

    function validateType(type, targetQuantity) {
        if (!['REPEATABLE', 'OBJECTIVE'].includes(type)) {
            throw new Error('Type de quête passive invalide');
        }

        if (type === 'REPEATABLE' && targetQuantity !== null) {
            throw new Error('Une quête répétable ne possède pas de quantité finale');
        }

        if (
            type === 'OBJECTIVE' &&
            (!Number.isInteger(targetQuantity) || targetQuantity < 1)
        ) {
            throw new Error('La quantité finale doit être un entier supérieur à zéro');
        }
    }

    function validateXpReward(xpReward) {
        if (!Number.isInteger(xpReward) || xpReward < 0) {
            throw new Error('La récompense XP doit être un entier positif ou nul');
        }
    }

    function validateDiscordId(discordId) {
        if (typeof discordId !== 'string' || !/^\d{17,20}$/.test(discordId)) {
            throw new Error('Identifiant Discord invalide');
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
            throw new Error(`Le forum des quêtes passives n'est pas configuré`);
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
            throw new Error(`Impossible d'enregistrer le post Discord de la quête`);
        }

        return {
            ...quest,
            discordThreadId: threadId
        };
    }

    function findById(discordGuildId, questId) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('Identifiant de quête invalide');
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
            throw new Error('Identifiant de quête invalide');
        }

        validateTitle(title);
        validateDescription(description);
        validateType(type, targetQuantity);
        validateXpReward(xpReward);

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('Cette quête passive est introuvable');
        }

        if (quest.status !== 'OPEN') {
            throw new Error(`Cette quête passive n'est plus modifiable`);
        }

        if (
            type === 'OBJECTIVE' &&
            targetQuantity < quest.currentQuantity
        ) {
            throw new Error('La quantité finale ne peut pas être inférieure à la progression actuelle');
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
            throw new Error('Impossible de mettre à jour la quête passive');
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
            throw new Error('Identifiant de quête invalide');
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            throw new Error('La progression doit être un entier supérieur à zéro');
        }

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('Cette quête passive est introuvable');
        }

        if (quest.status !== 'OPEN') {
            throw new Error('Cette quête passive est déjà terminée');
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
            throw new Error('Identifiant de quête invalide');
        }

        if (!Number.isInteger(quantity) || quantity < 0) {
            throw new Error('La progression doit être un entier positif ou nul');
        }

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('Cette quête passive est introuvable');
        }

        if (quest.status !== 'OPEN') {
            throw new Error('Cette quête passive est déjà terminée');
        }

        if (quest.type !== 'OBJECTIVE') {
            throw new Error('La progression ne peut être modifiée que pour une quête de type Objectif');
        }

        if (quantity > quest.targetQuantity) {
            throw new Error('La progression ne peut pas dépasser la quantité finale');
        }

        const updatedQuest = passiveQuestRepository.setProgress(
            discordGuildId,
            questId,
            quantity
        );

        if (!updatedQuest) {
            throw new Error('Impossible de modifier la progression de cette quête');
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
            throw new Error('Identifiant de quête invalide');
        }

        return passiveQuestRepository.close(discordGuildId, questId);
    }

    async function deleteQuest(discordGuildId, questId) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('Identifiant de quête invalide');
        }

        const quest = passiveQuestRepository.findById(discordGuildId, questId);

        if (!quest) {
            throw new Error('Cette quête passive est introuvable');
        }

        if (!quest.discordThreadId) {
            throw new Error('Le post Discord de cette quête est introuvable');
        }

        const guild = guildRepository.findByDiscordId(discordGuildId);

        if (!guild?.passiveQuestsChannelId) {
            throw new Error(`Le forum des quêtes passives n'est pas configuré`);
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
            throw new Error('Impossible de supprimer la quête passive de la base de données');
        }

        return quest;
    }

    function setDiscordThreadId(discordGuildId, questId, threadId) {
        validateDiscordId(discordGuildId);
        validateDiscordId(threadId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('Identifiant de quête invalide');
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