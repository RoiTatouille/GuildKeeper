import { validateDiscordId } from '../utils/validateDiscordId.js';

export function createGuildService(guildRepository) {
    function setActiveQuestsChannel(discordGuildId, channelId) {
        validateDiscordId(discordGuildId);
        validateDiscordId(channelId);

        guildRepository.updateActiveQuestsChannel(
            discordGuildId,
            channelId
        );

        return true;
    }

    function setPassiveQuestsChannel(discordGuildId, channelId) {
        validateDiscordId(discordGuildId);
        validateDiscordId(channelId);

        guildRepository.updatePassiveQuestsChannel(
            discordGuildId,
            channelId
        );

        return true;
    }

    function getGuild(discordGuildId) {
        validateDiscordId(discordGuildId);

        return guildRepository.findByDiscordId(discordGuildId);
    }

    function setGeneralChannel(discordGuildId, channelId) {
        validateDiscordId(discordGuildId);
        validateDiscordId(channelId);

        guildRepository.updateGeneralChannel(
            discordGuildId,
            channelId
        );

        return true;
    }

    function setMaxLevel(discordGuildId, maxLevel) {
        validateDiscordId(discordGuildId);

        if (!Number.isInteger(maxLevel) || maxLevel < 1) {
            throw new Error('Le niveau maximum doit être supérieur ou égal à 1');
        }

        guildRepository.updateMaxLevel(discordGuildId, maxLevel);

        return true;
    }

    function getMaxLevel() {
        return guildRepository.getMaxLevel() ?? 20;
    }

    return {
        setActiveQuestsChannel,
        setPassiveQuestsChannel,
        setGeneralChannel,
        setMaxLevel,
        getMaxLevel,
        getGuild
    };
}