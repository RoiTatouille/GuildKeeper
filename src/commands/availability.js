import { SlashCommandBuilder } from 'discord.js';

import { availabilityService } from '../container.js';
import { splitMessages } from '../utils/splitMessages.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';
import { t } from '../utils/translate.js';

function parseAvailabilityLine(line, index, translate) {
    const match = line.match(
        /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2})(?:h(\d{2})?)?\s*-\s*(?:(\d{2})\/(\d{2})\/(\d{4})\s+)?(\d{1,2})(?:h(\d{2})?)?$/
    );

    if (!match) {
        throw new Error(translate('availability.errors.invalid_format', {
            line: index + 1
        }));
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
            throw new Error(translate('availability.errors.invalid_date', {
                line: index + 1
            }));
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
        throw new Error(translate('availability.errors.invalid_range', {
            line: index + 1
        }));
    }

    return {
        start: start.value,
        end: end.value
    };
}

export default {
    data: new SlashCommandBuilder()
        .setName('availability')
        .setNameLocalizations({
            fr: 'dispo'
        })
        .setDescription('Manage GM availability.')
        .setDescriptionLocalizations({
            fr: 'Gère les disponibilités du MJ.'
        })

        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setNameLocalizations({
                    fr: 'ajouter'
                })
                .setDescription('Add one or more availability slots')
                .setDescriptionLocalizations({
                    fr: 'Ajoute une ou plusieurs disponibilités'
                })
                .addStringOption(option =>
                    option
                        .setName('slots')
                        .setNameLocalizations({
                            fr: 'creneaux'
                        })
                        .setDescription('One availability slot per line (e.g. 12/12/2026 20h40-23h)')
                        .setDescriptionLocalizations({
                            fr: 'Une disponibilité par ligne (ex : 12/12/2026 20h40-23h)'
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
                .setDescription('Deactivate an availability slot')
                .setDescriptionLocalizations({
                    fr: 'Désactive un créneau'
                })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setNameLocalizations({
                            fr: 'identifiant'
                        })
                        .setDescription('Availability slot ID')
                        .setDescriptionLocalizations({
                            fr: 'Identifiant du créneau'
                        })
                        .setRequired(true)
                        .setMinValue(1)
                )
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setNameLocalizations({
                    fr: 'modifier'
                })
                .setDescription('Edit an availability slot')
                .setDescriptionLocalizations({
                    fr: 'Modifie un créneau'
                })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setNameLocalizations({
                            fr: 'identifiant'
                        })
                        .setDescription('Availability slot ID')
                        .setDescriptionLocalizations({
                            fr: 'Identifiant du créneau'
                        })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('slot')
                        .setNameLocalizations({
                            fr: 'creneau'
                        })
                        .setDescription('New availability slot (e.g. 12/12/2026 20h40-23h)')
                        .setDescriptionLocalizations({
                            fr: 'Nouvelle disponibilité (ex : 12/12/2026 20h40-23h)'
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
                .setDescription('Display active availability slots')
                .setDescriptionLocalizations({
                    fr: 'Affiche les créneaux actifs'
                })
        ),

    async execute(interaction) {
        try {
            const translate = (key, variables) => t(key, variables);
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
                        parseAvailabilityLine(line, index, translate)
                    );

                    const slots = availabilityService.addMultipleAvailability(
                        interaction.guildId,
                        entries,
                        interaction.user.id
                    );

                    const messages = splitMessages(
                        slots.map(slot => [
                            `**${translate('availability.slot', { id: slot.id })}**`,
                            `${translate('availability.start')} : ${slot.startsAtFormatted}`,
                            `${translate('availability.end')} : ${slot.endsAtFormatted}`
                        ].join('\n')),
                        {
                            header: `**${translate('availability.created', {
                                count: slots.length
                            })}**\n\n`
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

                    const { start, end } = parseAvailabilityLine(input, 0, translate);

                    const slot = availabilityService.editAvailability(
                        interaction.guildId,
                        slotId,
                        start,
                        end
                    );

                    if (!slot) {
                        await interaction.reply({
                            content: translate('availability.not_found', { id: slotId }),
                            ephemeral: true
                        });
                        break;
                    }

                    await interaction.reply({
                        content: [
                            `**${translate('availability.updated', { id: slot.id })}**`,
                            '',
                            `${translate('availability.start')} : ${slot.startsAtFormatted}`,
                            `${translate('availability.end')} : ${slot.endsAtFormatted}`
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
                            ? translate('availability.removed', { id: slotId })
                            : translate('availability.not_found', { id: slotId }),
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
                            content: translate('availability.empty'),
                            ephemeral: false
                        });
                        break;
                    }

                    const header = [
                        `**${translate('availability.title')}**`,
                        `${translate('availability.timezone', {
                            timezone: `\`${result.timezone}\``
                        })}`,
                        ''
                    ].join('\n');

                    const messages = splitMessages(
                        result.slots.map(slot => [
                            `**${translate('availability.slot', { id: slot.id })}**`,
                            `${translate('availability.start')} : ${slot.startsAtFormatted}`,
                            `${translate('availability.end')} : ${slot.endsAtFormatted}`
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

            const message = error.message || 'common.error';
            const match = message.match(/^(.+):(\d+)$/);

            const key = match ? match[1] : message;
            const translated = t(key, match ? { line: match[2] } : {});

            const content = translated === key
                ? t('common.error')
                : translated;

            await interaction.reply({
                content,
                ephemeral: true
            });
        }
    }
};