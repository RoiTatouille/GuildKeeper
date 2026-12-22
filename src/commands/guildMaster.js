import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

import { requireGuildMaster } from '../utils/requireGuildMaster.js';
import { guildMasterService } from '../container.js';
import { t } from '../utils/translate.js';

export default {
    data: new SlashCommandBuilder()
        .setName('guildmaster')
        .setNameLocalizations({
            fr: 'maitre_guilde'
        })
        .setDescription('Manage Guild Masters')
        .setDescriptionLocalizations({
            fr: 'Gérer les maîtres de guilde'
        })
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setNameLocalizations({
                    fr: 'ajouter'
                })
                .setDescription('Promote a player to Guild Master')
                .setDescriptionLocalizations({
                    fr: 'Promouvoir un joueur maître de guilde'
                })
                .addUserOption(option =>
                    option
                        .setName('player')
                        .setNameLocalizations({
                            fr: 'joueur'
                        })
                        .setDescription('Player to promote')
                        .setDescriptionLocalizations({
                            fr: 'Joueur à promouvoir'
                        })
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setNameLocalizations({
                    fr: 'retirer'
                })
                .setDescription('Remove a Guild Master')
                .setDescriptionLocalizations({
                    fr: 'Retirer un maître de guilde'
                })
                .addUserOption(option =>
                    option
                        .setName('player')
                        .setNameLocalizations({
                            fr: 'joueur'
                        })
                        .setDescription('Player to remove')
                        .setDescriptionLocalizations({
                            fr: 'Joueur à retirer'
                        })
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setNameLocalizations({
                    fr: 'liste'
                })
                .setDescription('Show Guild Masters')
                .setDescriptionLocalizations({
                    fr: 'Afficher les maîtres de guilde'
                })
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const user = interaction.options.getUser('player');

        if (['remove', 'list'].includes(subcommand)) {
            if (!await requireGuildMaster(interaction)) return;
        }

        try {
            switch (subcommand) {
                case 'add': {
                    const added = guildMasterService.addGuildMaster(user.id);

                    await interaction.reply({
                        content: added
                            ? t('guildmaster.add.success', { user })
                            : t('guildmaster.add.already_exists', { user }),
                        allowedMentions: {
                            users: []
                        }
                    });
                    break;
                }

                case 'remove': {
                    const removed = guildMasterService.removeGuildMaster(user.id);

                    await interaction.reply({
                        content: removed
                            ? t('guildmaster.remove.success', { user })
                            : t('guildmaster.remove.not_found', { user }),
                        allowedMentions: {
                            users: []
                        }
                    });
                    break;
                }

                case 'list': {
                    const guildMasters = guildMasterService.getAllGuildMasters();

                    await interaction.reply({
                        content: guildMasters.length > 0
                            ? `**${t('guildmaster.list.title')}**\n${guildMasters.map(guildMaster => `<@${guildMaster.discordUserId}>`).join('\n')}`
                            : t('guildmaster.list.empty'),
                        allowedMentions: {
                            users: []
                        }
                    });
                    break;
                }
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