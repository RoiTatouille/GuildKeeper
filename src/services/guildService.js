import { validateDiscordId } from '../utils/validateDiscordId.js';

export function createGuildService(guildRepository) {
    let cachedLanguage;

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

    function setLanguage(discordGuildId, language) {
        validateDiscordId(discordGuildId);

        if (!['en', 'fr'].includes(language)) {
            throw new Error('Unsupported language');
        }

        guildRepository.updateLanguage(discordGuildId, language);
        cachedLanguage = language;

        return true;
    }

    function getLanguage(discordGuildId) {
        if (discordGuildId !== undefined) {
            validateDiscordId(discordGuildId);
        }

        if (cachedLanguage === undefined) {
            cachedLanguage = guildRepository.getLanguage(discordGuildId) ?? 'en';
        }

        return cachedLanguage;
    }

    return {
        setActiveQuestsChannel,
        setPassiveQuestsChannel,
        setGeneralChannel,
        setMaxLevel,
        getMaxLevel,
        setLanguage,
        getLanguage,
        getGuild
    };
}