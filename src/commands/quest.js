import {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} from 'discord.js';
import { questService } from '../container.js';
import { splitMessages } from '../utils/splitMessages.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';
import { t } from '../utils/translate.js';

export default {
    data: new SlashCommandBuilder()
        .setName('quest')
        .setNameLocalizations({ fr: 'quete' })
        .setDescription('Manage active quests')
        .setDescriptionLocalizations({ fr: 'Gerer les quetes' })

        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setNameLocalizations({ fr: 'creer' })
                .setDescription('Create an active quest')
                .setDescriptionLocalizations({ fr: 'Creer une quete active' })
                .addStringOption(option =>
                    option
                        .setName('title')
                        .setNameLocalizations({ fr: 'titre' })
                        .setDescription('Quest title')
                        .setDescriptionLocalizations({ fr: 'Titre de la quete' })
                        .setRequired(true)
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option
                        .setName('description')
                        .setDescription('Quest description')
                        .setDescriptionLocalizations({ fr: 'Description de la quete' })
                        .setRequired(true)
                        .setMaxLength(4000)
                )
                .addIntegerOption(option =>
                    option
                        .setName('xp')
                        .setNameLocalizations({ fr: 'xp' })
                        .setDescription('XP reward')
                        .setDescriptionLocalizations({ fr: 'Recompense en XP' })
                        .setRequired(true)
                        .setMinValue(0)
                )
                .addIntegerOption(option =>
                    option
                        .setName('max_players')
                        .setNameLocalizations({ fr: 'joueurs_max' })
                        .setDescription('Maximum number of players')
                        .setDescriptionLocalizations({ fr: 'Nombre maximum de joueurs' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('min_players')
                        .setNameLocalizations({ fr: 'joueurs_min' })
                        .setDescription('Minimum number of players')
                        .setDescriptionLocalizations({ fr: 'Nombre minimum de joueurs' })
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('requirements')
                        .setNameLocalizations({ fr: 'prerequis' })
                        .setDescription('Quest requirements')
                        .setDescriptionLocalizations({ fr: 'Prerequis de la quete' })
                        .setMaxLength(1000)
                )
                .addIntegerOption(option =>
                    option
                        .setName('min_level')
                        .setNameLocalizations({ fr: 'niveau_min' })
                        .setDescription('Minimum required level')
                        .setDescriptionLocalizations({ fr: 'Niveau minimum requis' })
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setNameLocalizations({ fr: 'modifier' })
                .setDescription('Edit an active quest')
                .setDescriptionLocalizations({ fr: 'Modifier une quete active' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Quest ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la quete' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('title')
                        .setNameLocalizations({ fr: 'titre' })
                        .setDescription('New title')
                        .setDescriptionLocalizations({ fr: 'Nouveau titre' })
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option
                        .setName('description')
                        .setDescription('New description')
                        .setDescriptionLocalizations({ fr: 'Nouvelle description' })
                        .setMaxLength(4000)
                )
                .addStringOption(option =>
                    option
                        .setName('requirements')
                        .setNameLocalizations({ fr: 'prerequis' })
                        .setDescription('Quest requirements')
                        .setDescriptionLocalizations({ fr: 'Prerequis de la quete' })
                        .setMaxLength(1000)
                )
                .addIntegerOption(option =>
                    option
                        .setName('xp')
                        .setNameLocalizations({ fr: 'xp' })
                        .setDescription('New XP reward')
                        .setDescriptionLocalizations({ fr: 'Nouvelle recompense en XP' })
                        .setMinValue(0)
                )
                .addIntegerOption(option =>
                    option
                        .setName('max_players')
                        .setNameLocalizations({ fr: 'joueurs_max' })
                        .setDescription('New maximum number of players')
                        .setDescriptionLocalizations({ fr: 'Nouveau nombre maximum de joueurs' })
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('min_players')
                        .setNameLocalizations({ fr: 'joueurs_min' })
                        .setDescription('Minimum number of players')
                        .setDescriptionLocalizations({ fr: 'Nombre minimum de joueurs' })
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('min_level')
                        .setNameLocalizations({ fr: 'niveau_min' })
                        .setDescription('New minimum level')
                        .setDescriptionLocalizations({ fr: 'Nouveau niveau minimum' })
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cancel')
                .setNameLocalizations({ fr: 'annuler' })
                .setDescription('Cancel an active quest')
                .setDescriptionLocalizations({ fr: 'Annuler une quete active' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Quest ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la quete' })
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setNameLocalizations({ fr: 'liste' })
                .setDescription('List active quests')
                .setDescriptionLocalizations({ fr: 'Afficher les quetes actives' })
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('clean')
                .setNameLocalizations({ fr: 'nettoyer' })
                .setDescription('Clean up old quest posts')
                .setDescriptionLocalizations({ fr: 'Nettoyer les anciens posts de quetes' })
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (['create', 'edit', 'cancel', 'clean'].includes(subcommand)) {
            if (!await requireGuildMaster(interaction)) return;
        }

        try {
            if (subcommand === 'create') {
                const quest = await questService.createQuest(
                    interaction.guildId,
                    interaction.user.id,
                    {
                        title: interaction.options.getString('title'),
                        description: interaction.options.getString('description'),
                        requirements: interaction.options.getString('requirements'),
                        xpReward: interaction.options.getInteger('xp'),
                        minLevel: interaction.options.getInteger('min_level') ?? 1,
                        minPlayers: interaction.options.getInteger('min_players') ?? 1,
                        maxPlayers: interaction.options.getInteger('max_players')
                    }
                );

                await interaction.reply({
                    content: [
                        t('quest.create.success', { title: quest.title }),
                        t('quest.details.id', { id: quest.id }),
                        t('quest.details.xp', { xp: quest.xpReward }),
                        t('quest.details.min_level', { level: quest.minLevel }),
                        t('quest.details.players', {
                            min: quest.minPlayers,
                            max: quest.maxPlayers
                        })
                    ].join('\n')
                });

                return;
            }

            if (subcommand === 'edit') {
                const questId = interaction.options.getInteger('id');

                const quest = await questService.editQuest(
                    interaction.guildId,
                    questId,
                    {
                        title: interaction.options.getString('title'),
                        description: interaction.options.getString('description'),
                        requirements: interaction.options.getString('requirements'),
                        xpReward: interaction.options.getInteger('xp'),
                        minLevel: interaction.options.getInteger('min_level'),
                        minPlayers: interaction.options.getInteger('min_players'),
                        maxPlayers: interaction.options.getInteger('max_players')
                    }
                );

                await interaction.reply({
                    content: t('quest.edit.success', {
                        title: quest.title,
                        id: quest.id
                    })
                });

                return;
            }

            if (subcommand === 'cancel') {
                const questId = interaction.options.getInteger('id');

                await questService.cancelQuest(interaction.guildId, questId);

                await interaction.reply({
                    content: t('quest.cancel.success', { id: questId })
                });

                return;
            }

            if (subcommand === 'list') {
                const quests = questService.listQuests(interaction.guildId);

                if (quests.length === 0) {
                    await interaction.reply({
                        content: t('quest.list.empty'),
                        ephemeral: true
                    });

                    return;
                }

                const messages = splitMessages(
                    quests.map(quest => [
                        `**#${quest.id} — ${quest.title}**`,
                        t('quest.details.status', {
                            status: t(`quest.status.${quest.status.toLowerCase()}`)
                        }),
                        t('quest.details.xp', { xp: quest.xpReward }),
                        t('quest.details.min_level', { level: quest.minLevel }),
                        t('quest.details.players', {
                            min: quest.minPlayers,
                            max: quest.maxPlayers
                        }),
                        t('quest.details.requirements', {
                            requirements: quest.requirements ?? t('quest.details.none')
                        }),
                        t('quest.details.description', {
                            description: quest.description
                        })
                    ].join('\n'))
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

                return;
            }

            if (subcommand === 'clean') {
                const preview = questService.getCleanupPreview(interaction.guildId);

                if (preview.total === 0) {
                    await interaction.reply({
                        content: t('quest.clean.empty'),
                        ephemeral: true
                    });

                    return;
                }

                const confirmButton = new ButtonBuilder()
                    .setCustomId(`quest-clean-confirm-${interaction.id}`)
                    .setLabel(t('quest.clean.confirm'))
                    .setStyle(ButtonStyle.Danger);

                const cancelButton = new ButtonBuilder()
                    .setCustomId(`quest-clean-cancel-${interaction.id}`)
                    .setLabel(t('quest.clean.cancel'))
                    .setStyle(ButtonStyle.Secondary);

                const row = new ActionRowBuilder()
                    .addComponents(confirmButton, cancelButton);

                await interaction.reply({
                    content: [
                        t('quest.clean.title'),
                        t('quest.clean.preview.total', { total: preview.total }),
                        t('quest.clean.preview.completed', { count: preview.completed }),
                        t('quest.clean.preview.cancelled', { count: preview.cancelled }),
                        '',
                        t('quest.clean.warning'),
                        t('quest.clean.ask_confirmation')
                    ].join('\n'),
                    components: [row],
                    ephemeral: true
                });

                const response = await interaction.fetchReply();

                let confirmation;

                try {
                    confirmation = await response.awaitMessageComponent({
                        filter: button =>
                            button.user.id === interaction.user.id &&
                            [
                                `quest-clean-confirm-${interaction.id}`,
                                `quest-clean-cancel-${interaction.id}`
                            ].includes(button.customId),
                        time: 60000
                    });
                } catch {
                    await interaction.editReply({
                        content: t('quest.clean.expired'),
                        components: []
                    });

                    return;
                }

                if (confirmation.customId === `quest-clean-cancel-${interaction.id}`) {
                    await confirmation.update({
                        content: t('quest.clean.cancelled'),
                        components: []
                    });

                    return;
                }

                await confirmation.update({
                    content: t('quest.clean.in_progress'),
                    components: []
                });

                const result = await questService.cleanQuests(interaction.guildId);

                await interaction.editReply({
                    content: [
                        t('quest.clean.success.title'),
                        t('quest.clean.success.deleted', { count: result.deleted }),
                        t('quest.clean.success.failed', { count: result.failed.length }),
                        result.failed.length > 0
                            ? t('quest.clean.success.failure_details', {
                                details: result.failed
                                    .map(quest => `#${quest.questId} ${quest.title}`)
                                    .join('\n')
                            })
                            : null
                    ].filter(Boolean).join('\n')
                });

                return;
            }
        } catch (error) {
            console.error('Quest command error:', error);

            const message = error.message.startsWith('quest.errors.')
                ? t(error.message)
                : t('common.error');

            const reply = {
                content: message,
                ephemeral: true
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply(reply);
            } else {
                await interaction.reply(reply);
            }
        }
    }
};