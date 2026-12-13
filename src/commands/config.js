import { SlashCommandBuilder, ChannelType } from 'discord.js';

import { guildService } from '../container.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';
import { t } from '../utils/translate.js';

export default {
    data: new SlashCommandBuilder()
        .setName('config')
        .setNameLocalizations({
            fr: 'config'
        })
        .setDescription('Configure GuildKeeper')
        .setDescriptionLocalizations({
            fr: 'Configurer GuildKeeper'
        })
        .addSubcommand(subcommand =>
            subcommand
                .setName('quest_channel')
                .setNameLocalizations({
                    fr: 'forum_quetes'
                })
                .setDescription('Set the active quests forum')
                .setDescriptionLocalizations({
                    fr: 'Définir le forum des quêtes'
                })
                .addChannelOption(option =>
                    option
                        .setName('channel')
                        .setNameLocalizations({
                            fr: 'salon'
                        })
                        .setDescription('Quest forum channel')
                        .setDescriptionLocalizations({
                            fr: 'Salon forum des quêtes'
                        })
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildForum)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('passive_quest_channel')
                .setNameLocalizations({
                    fr: 'forum_quetes_passives'
                })
                .setDescription('Set the passive quests forum')
                .setDescriptionLocalizations({
                    fr: 'Définir le forum des quêtes passives'
                })
                .addChannelOption(option =>
                    option
                        .setName('channel')
                        .setNameLocalizations({
                            fr: 'salon'
                        })
                        .setDescription('Passive quests forum channel')
                        .setDescriptionLocalizations({
                            fr: 'Salon forum des quêtes passives'
                        })
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildForum)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('general_channel')
                .setNameLocalizations({
                    fr: 'salon_annonces'
                })
                .setDescription('Set the announcements channel')
                .setDescriptionLocalizations({
                    fr: 'Définir le salon des annonces'
                })
                .addChannelOption(option =>
                    option
                        .setName('channel')
                        .setNameLocalizations({
                            fr: 'salon'
                        })
                        .setDescription('Announcements channel')
                        .setDescriptionLocalizations({
                            fr: 'Salon des annonces'
                        })
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildText)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('max_level')
                .setNameLocalizations({
                    fr: 'niveau_max'
                })
                .setDescription('Set the maximum character level')
                .setDescriptionLocalizations({
                    fr: 'Définir le niveau maximum des personnages'
                })
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setNameLocalizations({
                            fr: 'niveau'
                        })
                        .setDescription('Maximum level')
                        .setDescriptionLocalizations({
                            fr: 'Niveau maximum'
                        })
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('language')
                .setNameLocalizations({
                    fr: 'langue'
                })
                .setDescription('Set GuildKeeper language')
                .setDescriptionLocalizations({
                    fr: 'Définir la langue de GuildKeeper'
                })
                .addStringOption(option =>
                    option
                        .setName('language')
                        .setNameLocalizations({
                            fr: 'langue'
                        })
                        .setDescription('Language used by GuildKeeper')
                        .setDescriptionLocalizations({
                            fr: 'Langue utilisée par GuildKeeper'
                        })
                        .setRequired(true)
                        .addChoices(
                            {
                                name: 'English',
                                nameLocalizations: {
                                    fr: 'Anglais'
                                },
                                value: 'en'
                            },
                            {
                                name: 'Français',
                                value: 'fr'
                            }
                        )
                )
        ),

    async execute(interaction) {
        if (!await requireGuildMaster(interaction)) return;

        const subcommand = interaction.options.getSubcommand();
        const channel = interaction.options.getChannel('channel');
        const maxLevel = interaction.options.getInteger('level');
        const language = interaction.options.getString('language');

        try {
            switch (subcommand) {
                case 'quest_channel':
                    if (channel.type !== ChannelType.GuildForum) {
                        throw new Error('config.errors.invalid_quest_channel');
                    }

                    guildService.setActiveQuestsChannel(
                        interaction.guildId,
                        channel.id
                    );

                    await interaction.reply({
                        content: t('config.quest_channel.updated', {
                            channel
                        })
                    });
                    break;

                case 'passive_quest_channel':
                    if (channel.type !== ChannelType.GuildForum) {
                        throw new Error('config.errors.invalid_passive_quest_channel');
                    }

                    guildService.setPassiveQuestsChannel(
                        interaction.guildId,
                        channel.id
                    );

                    await interaction.reply({
                        content: t('config.passive_quest_channel.updated', {
                            channel
                        })
                    });
                    break;

                case 'general_channel':
                    if (channel.type !== ChannelType.GuildText) {
                        throw new Error('config.errors.invalid_general_channel');
                    }

                    guildService.setGeneralChannel(
                        interaction.guildId,
                        channel.id
                    );

                    await channel.send({
                        content: t('config.welcome.message')
                    });

                    await interaction.reply({
                        content: t('config.general_channel.updated', {
                            channel
                        })
                    });
                    break;

                case 'max_level':
                    guildService.setMaxLevel(
                        interaction.guildId,
                        maxLevel
                    );

                    await interaction.reply({
                        content: t('config.max_level.updated', {
                            level: maxLevel
                        })
                    });
                    break;

                case 'language':
                    guildService.setLanguage(interaction.guildId, language);

                    await interaction.reply({
                        content: t('config.language.updated', {
                            language: t(`config.language.${language}`)
                        })
                    });
                    break;
            }
        } catch (error) {
            const key = error.message || 'common.error';
            const translated = t(key);

            await interaction.reply({
                content: translated === key
                    ? t('common.error')
                    : translated,
                ephemeral: true
            });
        }
    }
};