import { SlashCommandBuilder } from 'discord.js';
import { sessionService } from '../container.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';

function parseParticipantIds(input) {
    const mentions = [...input.matchAll(/<@!?(\d+)>/g)];
    const remainingInput = input.replace(/<@!?\d+>/g, '').trim();

    if (mentions.length === 0 || remainingInput.length > 0) {
        return {
            error: 'Indique les participants avec mention'
        };
    }

    const participantIds = mentions.map(mention => mention[1]);

    if (new Set(participantIds).size !== participantIds.length) {
        return {
            error: 'Un participant est en double'
        };
    }

    return { participantIds };
}

export default {
    data: new SlashCommandBuilder()
        .setName('session')
        .setDescription('Gérer les sessions')
        .addSubcommand(subcommand =>
            subcommand
                .setName('propose')
                .setDescription('Réserver un créneau pour une quête')
                .addIntegerOption(option =>
                    option
                        .setName('quest')
                        .setDescription('Identifiant de la quête')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('availability')
                        .setDescription('Identifiant du créneau de disponibilité à réserver')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('participants')
                        .setDescription('mentions participants pour inscrire')
                        .setRequired(true)
                        .setMaxLength(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('Afficher les sessions réservées')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cancel')
                .setDescription('Annuler une session réservée')
                .addIntegerOption(option =>
                    option
                        .setName('session')
                        .setDescription('Identifiant de la session')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setDescription(`Modifier les participants d'une session réservée`)
                .addIntegerOption(option =>
                    option
                        .setName('session')
                        .setDescription('ID de la session')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('participants')
                        .setDescription('Liste des participants')
                        .setRequired(true)
                        .setMaxLength(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('complete')
                .setDescription('Terminer une session et attribuer les XP')
                .addIntegerOption(option =>
                    option
                        .setName('session')
                        .setDescription('Identifiant de la session')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('deaths')
                        .setDescription('Décès au format @Joueur: Personnage; @Joueur: Personnage')
                        .setRequired(false)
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
                        content: error,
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
                        `**#${reservation.id} - Session réservée : ${reservation.questTitle}**`,
                        `Créneau : <t:${startsAt}:F> → <t:${endsAt}:t>`,
                        `MJ : <@${reservation.gameMasterDiscordId}>`,
                        `Participants : ${participantMentions}`
                    ].join('\n');

                    if (reservation.warnings.length > 0) {
                        message += '\n\n**Attention aux personnages sous le niveau requis**';

                        for (const warning of reservation.warnings) {
                            const characters = warning.characters
                                .map(character => `${character.name} (niveau ${character.level})`)
                                .join(', ');

                            message += `\n<@${warning.discordUserId}> : ${characters}`;
                        }
                    }

                    if (reservation.discordWarning) {
                        message += `\n\n${reservation.discordWarning}`;
                    }

                    await interaction.reply({
                        content: message,
                        allowedMentions: {
                            users: [...new Set([interaction.user.id, ...participantIds])]
                        }
                    });
                } catch (error) {
                    await interaction.reply({
                        content: error.message,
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
                            content: 'Aucune session réservée',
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
                            `**#${session.id} - ${session.questTitle}**`,
                            `Date : <t:${startsAt}:F> → <t:${endsAt}:t>`,
                            `MJ : <@${session.gameMasterDiscordId}>`,
                            `Participants : ${participants}`
                        ].join('\n');
                    });

                    await interaction.reply({
                        content: `**Sessions réservées :**\n\n${sessionList.join('\n\n')}`
                    });
                } catch (error) {
                    await interaction.reply({
                        content: error.message,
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

                    let message = `Session #${cancellation.id} annulée : ${cancellation.questTitle}`;

                    if (cancellation.discordWarning) {
                        message += `\n\n${cancellation.discordWarning}`;
                    }

                    await interaction.reply({
                        content: message
                    });
                } catch (error) {
                    await interaction.reply({
                        content: error.message,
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
                        content: error,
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
                                return 'Membre introuvable';
                            }
                        })
                    );

                    await interaction.reply({
                        content: `Les aventuriers de cette quête #${result.id} sont désormais : ${participantNames.join(', ')}`
                    });
                } catch (error) {
                    await interaction.reply({
                        content: error.message,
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
                        `**Session #${completion.id} terminée : ${completion.questTitle}**`,
                        `XP attribués : **${completion.xpAmount} XP** par participant`,
                        `Participants récompensés : **${completion.participants.length}**`,
                        `Décès enregistrés : **${completion.deaths.length}**`
                    ].join('\n');

                    if (completion.warnings.length > 0) {
                        message += `\n\n**Avertissements :**\n${completion.warnings.join('\n')}`;
                    }

                    await interaction.editReply({
                        content: message
                    });
                } catch (error) {
                    console.error(`Error executing /${interaction.commandName}:`, error);

                    try {
                        const response = {
                            content: 'Une erreur est survenue',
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