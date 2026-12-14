import { SlashCommandBuilder } from 'discord.js';
import { passiveQuestService } from '../container.js';
import { t } from '../utils/translate.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';

export default {
    data: new SlashCommandBuilder()
        .setName('passivequest')
        .setNameLocalizations({ fr: 'quete_passive' })
        .setDescription('Manage passive quests')
        .setDescriptionLocalizations({ fr: 'Gérer les quêtes passives' })

        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setNameLocalizations({ fr: 'creer' })
                .setDescription('Create a passive quest')
                .setDescriptionLocalizations({ fr: 'Créer une quête passive' })
                .addStringOption(option =>
                    option
                        .setName('title')
                        .setNameLocalizations({ fr: 'titre' })
                        .setDescription('Quest title')
                        .setDescriptionLocalizations({ fr: 'Titre de la quête' })
                        .setRequired(true)
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option
                        .setName('description')
                        .setDescription('Quest description')
                        .setDescriptionLocalizations({ fr: 'Description de la quête' })
                        .setRequired(true)
                        .setMaxLength(4000)
                )
                .addStringOption(option =>
                    option
                        .setName('type')
                        .setDescription('Quest type')
                        .setDescriptionLocalizations({ fr: 'Type de quête' })
                        .setRequired(true)
                        .addChoices(
                            {
                                name: 'Repeatable',
                                name_localizations: { fr: 'Répétable' },
                                value: 'REPEATABLE'
                            },
                            {
                                name: 'Objective',
                                name_localizations: { fr: 'Objectif' },
                                value: 'OBJECTIVE'
                            }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('target_quantity')
                        .setNameLocalizations({ fr: 'quantite_cible' })
                        .setDescription('Target quantity')
                        .setDescriptionLocalizations({ fr: 'Quantité à atteindre' })
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('xp')
                        .setDescription('XP reward')
                        .setDescriptionLocalizations({ fr: 'Récompense en XP' })
                        .setMinValue(0)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setNameLocalizations({ fr: 'modifier' })
                .setDescription('Edit a passive quest')
                .setDescriptionLocalizations({ fr: 'Modifier une quête passive' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Quest ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la quête' })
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
                        .setName('type')
                        .setDescription('New quest type')
                        .setDescriptionLocalizations({ fr: 'Nouveau type de quête' })
                        .addChoices(
                            {
                                name: 'Repeatable',
                                name_localizations: { fr: 'Répétable' },
                                value: 'REPEATABLE'
                            },
                            {
                                name: 'Objective',
                                name_localizations: { fr: 'Objectif' },
                                value: 'OBJECTIVE'
                            }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('target_quantity')
                        .setNameLocalizations({ fr: 'quantite_cible' })
                        .setDescription('New target quantity')
                        .setDescriptionLocalizations({ fr: 'Nouvelle quantité à atteindre' })
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('xp')
                        .setDescription('New XP reward')
                        .setDescriptionLocalizations({ fr: 'Nouvelle récompense en XP' })
                        .setMinValue(0)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('progress')
                .setNameLocalizations({ fr: 'progression' })
                .setDescription('Manually update a quest progress')
                .setDescriptionLocalizations({ fr: 'Modifier manuellement la progression d\'une quête' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Quest ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la quête' })
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('quantity')
                        .setNameLocalizations({ fr: 'quantite' })
                        .setDescription('New progress')
                        .setDescriptionLocalizations({ fr: 'Nouvelle progression' })
                        .setRequired(true)
                        .setMinValue(0)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setNameLocalizations({ fr: 'supprimer' })
                .setDescription('Delete a passive quest')
                .setDescriptionLocalizations({ fr: 'Supprimer une quête passive' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Quest ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant de la quête' })
                        .setRequired(true)
                        .setMinValue(1)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (['create', 'edit', 'delete', 'progress'].includes(subcommand)) {
            if (!await requireGuildMaster(interaction)) return;
        }

        await interaction.deferReply();

        try {
            if (subcommand === 'create') {
                const xpReward = interaction.options.getInteger('xp') ?? 0;

                const quest = await passiveQuestService.create(
                    interaction.guildId,
                    interaction.options.getString('title'),
                    interaction.options.getString('description'),
                    interaction.options.getString('type'),
                    interaction.options.getInteger('target_quantity'),
                    xpReward,
                    interaction.user.id
                );

                await interaction.editReply({
                    content: [
                        t('passiveQuest.create.success', { title: quest.title }),
                        t('passiveQuest.create.id', { id: quest.id }),
                        t('passiveQuest.create.type', {
                            type: quest.type === 'REPEATABLE'
                                ? t('passiveQuest.create.repeatable')
                                : t('passiveQuest.create.objective_type')
                        }),
                        quest.type === 'OBJECTIVE'
                            ? t('passiveQuest.create.objective', {
                                quantity: quest.targetQuantity
                            })
                            : null,
                        t('passiveQuest.create.reward', {
                            reward: quest.xpReward > 0
                                ? `${quest.xpReward} XP`
                                : t('passiveQuest.post.none')
                        })
                    ].filter(Boolean).join('\n')
                });

                return;
            }

            if (subcommand === 'edit') {
                const questId = interaction.options.getInteger('id');
                const currentQuest = await passiveQuestService.findById(
                    interaction.guildId,
                    questId
                );

                if (!currentQuest) {
                    throw new Error('passiveQuest.errors.not_found');
                }

                const type = interaction.options.getString('type') ?? currentQuest.type;

                let targetQuantity = interaction.options.getInteger('target_quantity');

                if (targetQuantity === null) {
                    targetQuantity = type === currentQuest.type
                        ? currentQuest.targetQuantity
                        : null;
                }

                if (type === 'REPEATABLE') {
                    targetQuantity = null;
                }

                const quest = await passiveQuestService.update(
                    interaction.guildId,
                    questId,
                    interaction.options.getString('title') ?? currentQuest.title,
                    interaction.options.getString('description') ?? currentQuest.description,
                    type,
                    targetQuantity,
                    interaction.options.getInteger('xp') ?? currentQuest.xpReward
                );

                await interaction.editReply({
                    content: t('passiveQuest.edit.success', {
                        title: quest.title,
                        id: quest.id
                    })
                });

                return;
            }

            if (subcommand === 'progress') {
                const quest = await passiveQuestService.setProgress(
                    interaction.guildId,
                    interaction.options.getInteger('id'),
                    interaction.options.getInteger('quantity')
                );

                await interaction.editReply({
                    content: [
                        t('passiveQuest.progress.success', {
                            title: quest.title
                        }),
                        t('passiveQuest.progress.value', {
                            current: quest.currentQuantity,
                            target: quest.targetQuantity
                        }),
                        quest.status === 'CLOSED'
                            ? t('passiveQuest.progress.completed')
                            : null
                    ].filter(Boolean).join('\n')
                });

                return;
            }

            if (subcommand === 'delete') {
                const quest = await passiveQuestService.deleteQuest(
                    interaction.guildId,
                    interaction.options.getInteger('id')
                );

                await interaction.editReply({
                    content: t('passiveQuest.delete.success', {
                        title: quest.title,
                        id: quest.id
                    })
                });
            }
        } catch (error) {
            console.error('Passive quest command error:', error);

            const message = error.message.startsWith('passiveQuest.errors.')
                ? t(error.message)
                : t('common.error');

            await interaction.editReply({
                content: message
            });
        }
    }
};