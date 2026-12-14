import { t } from '../utils/translate.js';
import { SlashCommandBuilder } from 'discord.js';
import { sessionService } from '../container.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';

function parseParticipantIds(input) {
    const mentions = [...input.matchAll(/<@!?(\d+)>/g)];
    const remainingInput = input.replace(/<@!?\d+>/g, '').trim();

    if (mentions.length === 0 || remainingInput.length > 0) {
        return {
            error: 'session.errors.participants_required'
        };
    }

    const participantIds = mentions.map(mention => mention[1]);

    if (new Set(participantIds).size !== participantIds.length) {
        return {
            error: 'session.errors.duplicate_participant'
        };
    }

    return { participantIds };
}

function getSessionErrorMessage(error) {
    return error.message.startsWith('session.errors.')
        ? t(error.message, error.variables)
        : t('common.error');
}

function formatSessionWarning(warning) {
    return t(warning.key, warning.variables);
}

export default {
    data: new SlashCommandBuilder()
        .setName('session')
        .setDescription('Manage sessions')
        .setDescriptionLocalizations({ fr: 'Gérer les sessions' })
        .addSubcommand(subcommand =>
            subcommand
                .setName('propose')
                .setNameLocalizations({ fr: 'proposer' })
                .setDescription('Reserve an availability slot for a quest')
                .setDescriptionLocalizations({ fr: 'Réserver un créneau pour une quête' })
                .addIntegerOption(option =>
                    option
                        .setName('quest')
                        .setNameLocalizations({ fr: 'quete' })
                        .setDescription('Quest ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la quête' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('availability')
                        .setNameLocalizations({ fr: 'creneau' })
                        .setDescription('Availability slot ID to reserve')
                        .setDescriptionLocalizations({ fr: 'Identifiant du créneau de disponibilité à réserver' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('participants')
                        .setDescription('Participant mentions')
                        .setDescriptionLocalizations({ fr: 'Mentions des participants à inscrire' })
                        .setRequired(true)
                        .setMaxLength(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setNameLocalizations({ fr: 'liste' })
                .setDescription('Display reserved sessions')
                .setDescriptionLocalizations({ fr: 'Afficher les sessions réservées' })
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cancel')
                .setNameLocalizations({ fr: 'annuler' })
                .setDescription('Cancel a reserved session')
                .setDescriptionLocalizations({ fr: 'Annuler une session réservée' })
                .addIntegerOption(option =>
                    option
                        .setName('session')
                        .setDescription('Session ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la session' })
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setNameLocalizations({ fr: 'modifier' })
                .setDescription('Edit the participants of a reserved session')
                .setDescriptionLocalizations({ fr: "Modifier les participants d'une session réservée" })
                .addIntegerOption(option =>
                    option
                        .setName('session')
                        .setDescription('Session ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la session' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('participants')
                        .setDescription('List of participants')
                        .setDescriptionLocalizations({ fr: 'Liste des participants' })
                        .setRequired(true)
                        .setMaxLength(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('complete')
                .setNameLocalizations({ fr: 'terminer' })
                .setDescription('Complete a session and award XP')
                .setDescriptionLocalizations({ fr: 'Terminer une session et attribuer les XP' })
                .addIntegerOption(option =>
                    option
                        .setName('session')
                        .setDescription('Session ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la session' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('deaths')
                        .setNameLocalizations({ fr: 'deces' })
                        .setDescription('Deaths in the format @Player: Character; @Player: Character')
                        .setDescriptionLocalizations({ fr: 'Décès au format @Joueur: Personnage ; @Joueur: Personnage' })
                        .setMaxLength(1000)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (['edit', 'complete'].includes(subcommand)) {
            if (!await requireGuildMaster(interaction)) return;
        }

        switch (subcommand) {
            case 'propose': {
                const questId = interaction.options.getInteger('quest');
                const slotId = interaction.options.getInteger('availability');
                const participantsInput = interaction.options.getString('participants');

                const { participantIds, error } = parseParticipantIds(participantsInput);

                if (error) {
                    return interaction.reply({
                        content: t(error),
                        ephemeral: true
                    });
                }

                try {
                    const reservation = await sessionService.proposeSession(
                        interaction.guildId,
                        questId,
                        slotId,
                        interaction.user.id,
                        participantIds
                    );

                    const startsAt = Math.floor(new Date(reservation.startsAt).getTime() / 1000);
                    const endsAt = Math.floor(new Date(reservation.endsAt).getTime() / 1000);

                    const participantMentions = participantIds
                        .map(id => `<@${id}>`)
                        .join(', ');

                    let message = [
                        t('session.propose.title', {
                            id: reservation.id,
                            questTitle: reservation.questTitle
                        }),
                        t('session.fields.slot', {
                            startsAt,
                            endsAt
                        }),
                        t('session.fields.game_master', {
                            mention: `<@${reservation.gameMasterDiscordId}>`
                        }),
                        t('session.fields.participants', {
                            participants: participantMentions
                        })
                    ].join('\n');

                    if (reservation.warnings.length > 0) {
                        message += `\n\n${t('session.propose.level_warning')}`;

                        for (const warning of reservation.warnings) {
                            const characters = warning.characters
                                .map(character => t('session.propose.character_level', {
                                    name: character.name,
                                    level: character.level
                                }))
                                .join(', ');

                            message += `\n${t('session.propose.player_warning', {
                                mention: `<@${warning.discordUserId}>`,
                                characters
                            })}`;
                        }
                    }

                    if (reservation.discordWarning) {
                        message += `\n\n${formatSessionWarning(reservation.discordWarning)}`;
                    }

                    await interaction.reply({
                        content: message,
                        allowedMentions: {
                            users: [...new Set([interaction.user.id, ...participantIds])]
                        }
                    });
                } catch (error) {
                    await interaction.reply({
                        content: getSessionErrorMessage(error),
                        ephemeral: true
                    });
                }

                break;
            }
            case 'list': {
                try {
                    const sessions = sessionService.listScheduledSessions(
                        interaction.guildId
                    );

                    if (sessions.length === 0) {
                        return interaction.reply({
                            content: t('session.list.empty'),
                            ephemeral: true
                        });
                    }

                    const sessionList = sessions.map(session => {
                        const startsAt = Math.floor(new Date(session.startsAt).getTime() / 1000);
                        const endsAt = Math.floor(new Date(session.endsAt).getTime() / 1000);

                        const participants = session.participants
                            .map(participant => `<@${participant.discordUserId}>`)
                            .join(', ');

                        return [
                            t('session.list.title', {
                                id: session.id,
                                questTitle: session.questTitle
                            }),
                            t('session.fields.date', {
                                startsAt,
                                endsAt
                            }),
                            t('session.fields.game_master', {
                                mention: `<@${session.gameMasterDiscordId}>`
                            }),
                            t('session.fields.participants', {
                                participants
                            })
                        ].join('\n');
                    });

                    await interaction.reply({
                        content: `${t('session.list.heading')}\n\n${sessionList.join('\n\n')}`
                    });
                } catch (error) {
                    await interaction.reply({
                        content: getSessionErrorMessage(error),
                        ephemeral: true
                    });
                }

                break;
            }
            case 'cancel': {
                const sessionId = interaction.options.getInteger('session');

                try {
                    const cancellation = await sessionService.cancelSession(
                        interaction.guildId,
                        sessionId
                    );

                    let message = t('session.cancel.success', {
                        id: cancellation.id,
                        questTitle: cancellation.questTitle
                    });

                    if (cancellation.discordWarning) {
                        message += `\n\n${formatSessionWarning(cancellation.discordWarning)}`;
                    }

                    await interaction.reply({
                        content: message
                    });
                } catch (error) {
                    await interaction.reply({
                        content: getSessionErrorMessage(error),
                        ephemeral: true
                    });
                }

                break;
            }
            case 'edit': {
                const sessionId = interaction.options.getInteger('session');
                const participantsInput = interaction.options.getString('participants');

                const { participantIds, error } = parseParticipantIds(participantsInput);

                if (error) {
                    return interaction.reply({
                        content: t(error),
                        ephemeral: true
                    });
                }

                try {
                    const result = await sessionService.editSession(
                        interaction.guildId,
                        sessionId,
                        participantIds
                    );

                    const participantNames = await Promise.all(
                        participantIds.map(async id => {
                            try {
                                const member = await interaction.guild.members.fetch(id);
                                return member.displayName;
                            } catch {
                                return t('session.edit.member_not_found');
                            }
                        })
                    );

                    await interaction.reply({
                        content: t('session.edit.success', {
                            id: result.id,
                            participants: participantNames.join(', ')
                        })
                    });
                } catch (error) {
                    await interaction.reply({
                        content: getSessionErrorMessage(error),
                        ephemeral: true
                    });
                }

                break;
            }
            case 'complete': {
                const sessionId = interaction.options.getInteger('session');
                const deathsInput = interaction.options.getString('deaths') ?? '';

                await interaction.deferReply();

                try {
                    const completion = await sessionService.completeSession(
                        interaction.guildId,
                        sessionId,
                        deathsInput
                    );

                    let message = [
                        t('session.complete.title', {
                            id: completion.id,
                            questTitle: completion.questTitle
                        }),
                        t('session.complete.xp', {
                            amount: completion.xpAmount
                        }),
                        t('session.complete.participants', {
                            count: completion.participants.length
                        }),
                        t('session.complete.deaths', {
                            count: completion.deaths.length
                        })
                    ].join('\n');

                    if (completion.warnings.length > 0) {
                        message += `\n\n${t('session.complete.warnings')}\n${completion.warnings
                            .map(formatSessionWarning)
                            .join('\n')}`;
                    }

                    await interaction.editReply({
                        content: message
                    });
                } catch (error) {
                    console.error(`Error executing /${interaction.commandName}:`, error);

                    try {
                        const response = {
                            content: getSessionErrorMessage(error),
                            ephemeral: true
                        };

                        if (interaction.replied || interaction.deferred) {
                            await interaction.followUp(response);
                        } else {
                            await interaction.reply(response);
                        }
                    } catch (responseError) {
                        console.error(`Impossible de répondre à l'interaction :`, responseError);
                    }
                }

                break;
            }
        }
    }
};