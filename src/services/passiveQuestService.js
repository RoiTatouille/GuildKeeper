export function createPassiveQuestService(passiveQuestRepository) {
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

    function create(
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
        validateXpReward(xpReward);

        return passiveQuestRepository.create(
            discordGuildId,
            title.trim(),
            description.trim(),
            type,
            targetQuantity,
            xpReward,
            createdByDiscordId
        );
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

    function update(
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
            throw new Error('Cette quête passive n’est plus modifiable');
        }

        if (
            type === 'OBJECTIVE' &&
            targetQuantity < quest.currentQuantity
        ) {
            throw new Error('La quantité finale ne peut pas être inférieure à la progression actuelle');
        }

        return passiveQuestRepository.update(
            discordGuildId,
            questId,
            title.trim(),
            description.trim(),
            type,
            targetQuantity,
            xpReward
        );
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

    function close(discordGuildId, questId) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(questId) || questId < 1) {
            throw new Error('Identifiant de quête invalide');
        }

        return passiveQuestRepository.close(discordGuildId, questId);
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
        close,
        setDiscordThreadId
    };
}