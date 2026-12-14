import { SlashCommandBuilder } from 'discord.js';

import { playerService } from '../container.js';
import { t } from '../utils/translate.js';

export default {
    data: new SlashCommandBuilder()
        .setName('player')
        .setNameLocalizations({
            fr: 'joueur'
        })
        .setDescription('Player information')
        .setDescriptionLocalizations({
            fr: 'Informations sur un joueur'
        })
        .addSubcommand(subcommand =>
            subcommand
                .setName('stats')
                .setNameLocalizations({
                    fr: 'statistiques'
                })
                .setDescription('Show player statistics')
                .setDescriptionLocalizations({
                    fr: 'Afficher les statistiques du joueur'
                })
                .addUserOption(option =>
                    option
                        .setName('player')
                        .setNameLocalizations({
                            fr: 'joueur'
                        })
                        .setDescription('Player whose statistics to display')
                        .setDescriptionLocalizations({
                            fr: 'Joueur dont afficher les statistiques'
                        })
                        .setRequired(false)
                )
        ),

    async execute(interaction) {
        try {
            const targetUser = interaction.options.getUser('player');
            const isPlayerRegistered = targetUser !== null;

            const targetPlayer = isPlayerRegistered
                ? playerService.getPlayerStats(interaction.guildId, targetUser.id)
                : playerService.getOrCreatePlayer(
                    interaction.guildId,
                    interaction.user.id
                );

            const targetMember = isPlayerRegistered
                ? await interaction.guild.members.fetch(targetUser.id)
                : interaction.member;

            const displayName = targetMember.displayName;

            if (!targetPlayer) {
                await interaction.reply({
                    content: t('player.not_active', { displayName }),
                    ephemeral: false
                });
                return;
            }

            await interaction.reply({
                content: [
                    t('player.stats.title', { displayName }),
                    '',
                    t('player.stats.sessions', {
                        count: targetPlayer.sessionsPlayed
                    }),
                    t('player.stats.xp', {
                        xp: targetPlayer.totalXp
                    })
                ].join('\n'),
                ephemeral: !isPlayerRegistered
            });
        } catch (error) {
            console.error('Player command error:', error);

            await interaction.reply({
                content: t('common.error'),
                ephemeral: true
            });
        }
    }
};