import { SlashCommandBuilder } from 'discord.js';
import { passiveQuestService } from '../container.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';

export default {
    data: new SlashCommandBuilder()
        .setName('passivequest')
        .setDescription('Gérer les quêtes passives')
        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setDescription('Créer une quête passive')
                .addStringOption(option =>
                    option
                        .setName('title')
                        .setDescription('Titre')
                        .setRequired(true)
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option
                        .setName('description')
                        .setDescription('Description')
                        .setRequired(true)
                        .setMaxLength(4000)
                )
                .addStringOption(option =>
                    option
                        .setName('type')
                        .setDescription('Type de quête')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Répétable', value: 'REPEATABLE' },
                            { name: 'Objectif', value: 'OBJECTIVE' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('target_quantity')
                        .setDescription('Quantité à atteindre')
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('xp')
                        .setDescription('Récompense en XP')
                        .setMinValue(0)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setDescription('Modifier une quête passive')
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Identifiant de la quête')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('title')
                        .setDescription('Nouveau titre')
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option
                        .setName('description')
                        .setDescription('Nouvelle description')
                        .setMaxLength(4000)
                )
                .addStringOption(option =>
                    option
                        .setName('type')
                        .setDescription('Nouveau type de quête')
                        .addChoices(
                            { name: 'Répétable', value: 'REPEATABLE' },
                            { name: 'Objectif', value: 'OBJECTIVE' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('target_quantity')
                        .setDescription('Nouvelle quantité à atteindre')
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('xp')
                        .setDescription('Nouvelle récompense en XP')
                        .setMinValue(0)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('progress')
                .setDescription('Modifier manuellement la progression d’une quête')
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Identifiant de la quête')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option
                        .setName('quantity')
                        .setDescription('Nouvelle progression')
                        .setRequired(true)
                        .setMinValue(0)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setDescription('Supprimer une quête passive')
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Identifiant de la quête')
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
                        `**Quête passive créée : ${quest.title}**`,
                        `Identifiant : ${quest.id}`,
                        `Type : ${quest.type === 'REPEATABLE' ? 'Répétable' : 'Objectif'}`,
                        quest.type === 'OBJECTIVE'
                            ? `Objectif : ${quest.targetQuantity}`
                            : null,
                        `Récompense : ${quest.xpReward > 0 ? `${quest.xpReward} XP` : 'Aucune'}`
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
                    throw new Error('Cette quête passive est introuvable');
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
                    content: `**Quête passive modifiée : ${quest.title}** (ID : ${quest.id})`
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
                        `**Progression de la quête passive modifiée : ${quest.title}**`,
                        `Progression : ${quest.currentQuantity} / ${quest.targetQuantity}`,
                        quest.status === 'CLOSED'
                            ? 'La quête est maintenant terminée'
                            : null
                    ].filter(Boolean).join('\n')
                });

                return;
            }
            if (subcommand === 'delete') {
                await passiveQuestService.deleteQuest(
                    interaction.guildId,
                    interaction.options.getInteger('id')
                );

                return;
            }
        } catch (error) {
           await interaction.editReply({
                content: error.message
            });
        }
    }
};