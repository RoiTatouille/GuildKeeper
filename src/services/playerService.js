import { validateDiscordId } from '../utils/validateDiscordId.js';

export function createPlayerService(playerRepository) {
    function getOrCreatePlayer(discordGuildId, discordUserId) {
        validateDiscordId(discordGuildId, 'discordGuildId');
        validateDiscordId(discordUserId, 'discordUserId');

        return playerRepository.getOrCreate(
            discordGuildId,
            discordUserId
        );
    }

    function getPlayerStats(discordGuildId, discordUserId) {
        validateDiscordId(discordGuildId, 'discordGuildId');
        validateDiscordId(discordUserId, 'discordUserId');

        return playerRepository.findByDiscordIds(
            discordGuildId,
            discordUserId
        );
    }

    return {
        getOrCreatePlayer,
        getPlayerStats
    };
}