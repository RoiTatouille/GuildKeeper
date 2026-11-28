export function createCharacterService(characterRepository, guildService) {
    /**
     * Adds a character to a player.
     */
    function addCharacter(
        playerId,
        name,
        level = 1,
        characterClass = null,
        rank = null
    ) {
        validatePlayerId(playerId);

        const characterName = validateCharacterName(name);
        validateCharacterLevel(level, guildService.getMaxLevel());

        const validatedClass = validateCharacterText(characterClass);
        const validatedRank = validateCharacterText(rank);

        const character = characterRepository.create(
            playerId,
            characterName,
            level,
            validatedClass,
            validatedRank
        );

        if (!character) throw new Error('Player not found');

        return character;
    }

    /**
     * Updates a character's name and/or level.
     */
    function editCharacter(playerId, characterId, updates) {
        validatePlayerId(playerId);
        validateCharacterId(characterId);

        if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
            throw new TypeError('Updates must be an object');
        }

        const currentCharacter = getCharacterByIds(
            playerId,
            characterId
        );

        if (!currentCharacter) return null;

        const name = updates.name === undefined
            ? currentCharacter.name
            : validateCharacterName(updates.name);

        const level = updates.level === undefined
            ? currentCharacter.level
            : updates.level;

        const characterClass = updates.class === undefined
            ? currentCharacter.class
            : validateCharacterText(updates.class);

        const rank = updates.rank === undefined
            ? currentCharacter.rank
            : validateCharacterText(updates.rank);

        if (updates.level !== undefined) {
            validateCharacterLevel(level, guildService.getMaxLevel());
        }

        return characterRepository.update(
            playerId,
            characterId,
            name,
            level,
            characterClass,
            rank
        );
    }

    /**
     * Lists all characters of a player.
     */
    function listCharacters(playerId) {
        validatePlayerId(playerId);

        return characterRepository.findAllByPlayerId(playerId);
    }

    /**
     * Deletes a character of a player.
     */
    function deleteCharacter(playerId, characterId) {
        validatePlayerId(playerId);
        validateCharacterId(characterId);

        return characterRepository.deleteById(
            playerId,
            characterId
        );
    }

    function getCharacterByIds(playerId, characterId) {
      return characterRepository.findById(
            playerId,
            characterId
        );
    }

    return {
        addCharacter,
        editCharacter,
        getCharacterByIds,
        listCharacters,
        deleteCharacter
    };
}

function validatePlayerId(playerId) {
    if (!Number.isInteger(playerId) || playerId <= 0) {
        throw new TypeError('playerId must be an integer');
    }
}

function validateCharacterId(characterId) {
    if (!Number.isInteger(characterId) || characterId <= 0) {
        throw new TypeError('characterId must be an integer');
    }
}

function validateCharacterName(name) {
    if (typeof name !== 'string') {
        throw new TypeError('Character name must be a string');
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
        throw new Error('Character name cant be empty');
    }

    if (trimmedName.length > 100) {
        throw new Error('Character name ant exceed 100 characters');
    }

    return trimmedName;
}

function validateCharacterLevel(level, maxLevel) {
    if (!Number.isInteger(level) || level < 1 || level > maxLevel) {
        throw new Error(
            `Character level must be an integer between 1 and ${maxLevel}`
        );
    }
}

function validateCharacterText(value) {
    if (value === null || value === undefined) {
        return null;
    }

    if (typeof value !== 'string') {
        throw new TypeError('Character property must be a string');
    }

    return value.trim() || null;
}