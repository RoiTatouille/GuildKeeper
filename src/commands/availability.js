import { SlashCommandBuilder } from 'discord.js';

import { availabilityService } from '../container.js';
import { splitMessages } from '../utils/splitMessages.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';

function parseAvailabilityLine(line, index) {
    const match = line.match(
        /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2})(?:h(\d{2})?)?\s*-\s*(?:(\d{2})\/(\d{2})\/(\d{4})\s+)?(\d{1,2})(?:h(\d{2})?)?$/
    );

    if (!match) {
        throw new Error(`Ligne ${index + 1} : format invalide`);
    }

    const [
        ,
        startDay,
        startMonth,
        startYear,
        startHour,
        startMinute,
        endDay,
        endMonth,
        endYear,
        endHour,
        endMinute
    ] = match;

    function buildDate(day, month, year, hour, minute) {
        const numericDay = Number(day);
        const numericMonth = Number(month);
        const numericYear = Number(year);
        const numericHour = Number(hour);
        const numericMinute = Number(minute ?? 0);

        const date = new Date(Date.UTC(
            numericYear,
            numericMonth - 1,
            numericDay
        ));

        if (
            date.getUTCDate() !== numericDay ||
            date.getUTCMonth() !== numericMonth - 1 ||
            date.getUTCFullYear() !== numericYear ||
            numericHour > 23 ||
            numericMinute > 59
        ) {
            throw new Error(`Ligne ${index + 1} : date ou heure invalide`);
        }

        return {
            value: `${year}-${month}-${day} ${String(numericHour).padStart(2, '0')}:${String(numericMinute).padStart(2, '0')}`,
            timestamp: Date.UTC(
                numericYear,
                numericMonth - 1,
                numericDay,
                numericHour,
                numericMinute
            )
        };
    }

    const start = buildDate(
        startDay,
        startMonth,
        startYear,
        startHour,
        startMinute
    );

    const end = buildDate(
        endDay ?? startDay,
        endMonth ?? startMonth,
        endYear ?? startYear,
        endHour,
        endMinute
    );

    if (end.timestamp <= start.timestamp) {
        throw new Error(
            `Ligne ${index + 1} : la fin doit être après le début. Précise une date de fin pour passer minuit`
        );
    }

    return {
        start: start.value,
        end: end.value
    };
}

export default {
    data: new SlashCommandBuilder()
        .setName('availability')
        .setDescription('Gère les disponibilités du MJ.')

        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Ajoute une ou plusieurs disponibilités')
                .addStringOption(option =>
                    option
                        .setName('slots')
                        .setDescription('Une disponibilité par ligne (ex : 12/12/2026 20h40-23h)')
                        .setRequired(true)
                )
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Désactive un créneau')
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Identifiant du créneau')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setDescription('Modifie un créneau')
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Identifiant du créneau')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('slot')
                        .setDescription('Nouvelle disponibilité (ex : 12/12/2026 20h40-23h)')
                        .setRequired(true)
                )
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('Affiche les créneaux actifs')
        ),

    async execute(interaction) {
        try {
            const subcommand = interaction.options.getSubcommand();

            if (['add', 'edit', 'remove'].includes(subcommand)) {
                if (!await requireGuildMaster(interaction)) return;
            }

            switch (subcommand) {
                case 'add': {
                    const input = interaction.options.getString('slots');

                    const lines = input
                        .split('\n')
                        .map(line => line.trim())
                        .filter(Boolean);

                    const entries = lines.map((line, index) =>
                        parseAvailabilityLine(line, index)
                    );

                    const slots = availabilityService.addMultipleAvailability(
                        interaction.guildId,
                        entries,
                        interaction.user.id
                    );

                    const messages = splitMessages(
                        slots.map(slot => [
                            `**Créneau #${slot.id}**`,
                            `Début : ${slot.startsAtFormatted}`,
                            `Fin : ${slot.endsAtFormatted}`
                        ].join('\n')),
                        {
                            header: `**${slots.length} créneau(x) ajouté(s) !**\n\n`
                        }
                    );

                    await interaction.reply({
                        content: messages[0],
                        ephemeral: true
                    });

                    for (const message of messages.slice(1)) {
                        await interaction.followUp({
                            content: message,
                            ephemeral: true
                        });
                    }

                    break;
                }

                case 'edit': {
                    const slotId = interaction.options.getInteger('id');
                    const input = interaction.options.getString('slot');

                    const { start, end } = parseAvailabilityLine(input, 0);

                    const slot = availabilityService.editAvailability(
                        interaction.guildId,
                        slotId,
                        start,
                        end
                    );

                    if (!slot) {
                        await interaction.reply({
                            content: `Aucun créneau actif #${slotId} n'a été trouvé`,
                            ephemeral: true
                        });
                        break;
                    }

                    await interaction.reply({
                        content: [
                            `**Créneau #${slot.id} modifié !**`,
                            '',
                            `Début : ${slot.startsAtFormatted}`,
                            `Fin : ${slot.endsAtFormatted}`
                        ].join('\n'),
                        ephemeral: true
                    });

                    break;
                }

                case 'remove': {
                    const slotId = interaction.options.getInteger('id');

                    const removed = availabilityService.removeAvailability(
                        interaction.guildId,
                        slotId
                    );

                    await interaction.reply({
                        content: removed
                            ? `Le créneau **#${slotId}** a été désactivé`
                            : `Aucun créneau actif **#${slotId}** n'a été trouvé`,
                        ephemeral: true
                    });

                    break;
                }

                case 'list': {
                    const result = availabilityService.listAvailability(
                        interaction.guildId
                    );

                    if (result.slots.length === 0) {
                        await interaction.reply({
                            content: 'Aucun créneau de disponibilité actif',
                            ephemeral: false
                        });
                        break;
                    }

                    const header = [
                        `**Disponibilités du MJ**`,
                        `Fuseau horaire : \`${result.timezone}\``,
                        ''
                    ].join('\n');

                    const messages = splitMessages(
                        result.slots.map(slot => [
                            `**Créneau #${slot.id}**`,
                            `Début : ${slot.startsAtFormatted}`,
                            `Fin : ${slot.endsAtFormatted}`
                        ].join('\n')),
                        { header }
                    );

                    await interaction.reply({
                        content: messages[0],
                        ephemeral: false
                    });

                    for (const message of messages.slice(1)) {
                        await interaction.followUp({
                            content: message,
                            ephemeral: false
                        });
                    }

                    break;
                }
            }
        } catch (error) {
            console.error('Availability command error:', error);

            await interaction.reply({
                content: `${error.message || 'Une erreur est survenue'}`,
                ephemeral: true
            });
        }
    }
};