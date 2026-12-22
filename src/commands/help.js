import {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType
} from 'discord.js';
import { t } from '../utils/translate.js';

const categories = [
    'players',
    'characters',
    'availability',
    'quests',
    'sessions',
    'administration',
    'information'
];

function buildPages() {
    return {
        home: [
            t('help.pages.home.intro'),
            t('help.pages.home.description'),
            t('help.pages.home.assistance'),
            '',
            t('help.pages.home.question')
        ].join('\n'),

        players: [
            `**${t('help.categories.players')}**`,
            '',
            t('help.pages.players.stats')
        ].join('\n'),

        characters: [
            `**${t('help.categories.characters')}**`,
            '',
            t('help.pages.characters.add'),
            t('help.pages.characters.list'),
            t('help.pages.characters.edit'),
            t('help.pages.characters.delete')
        ].join('\n'),

        availability: [
            `**${t('help.categories.availability')}**`,
            '',
            t('help.pages.availability.list'),
            t('help.pages.availability.add'),
            t('help.pages.availability.edit'),
            t('help.pages.availability.remove'),
            '',
            t('help.pages.availability.examples'),
            '`12/12/2026 20h40-23h30`',
            '`13/12/2026 20-23`',
            '`14/12/2026 14h15-22`',
            '`12/12/2026 20h40-13/12/2026 01h`'
        ].join('\n'),

        quests: [
            `**${t('help.categories.quests')}**`,
            '',
            `**${t('help.pages.quests.active_title')}**`,
            t('help.pages.quests.active.list'),
            t('help.pages.quests.active.create'),
            t('help.pages.quests.active.edit'),
            t('help.pages.quests.active.cancel'),
            t('help.pages.quests.active.clean'),
            '',
            `**${t('help.pages.quests.passive_title')}**`,
            t('help.pages.quests.passive.create'),
            t('help.pages.quests.passive.edit'),
            t('help.pages.quests.passive.progress'),
            t('help.pages.quests.passive.delete')
        ].join('\n'),

        sessions: [
            `**${t('help.categories.sessions')}**`,
            '',
            t('help.pages.sessions.propose'),
            t('help.pages.sessions.list'),
            t('help.pages.sessions.cancel'),
            t('help.pages.sessions.edit'),
            t('help.pages.sessions.complete')
        ].join('\n'),

        administration: [
            `**${t('help.categories.administration')}**`,
            '',
            `**${t('help.pages.administration.configuration_title')}**`,
            t('help.pages.administration.configuration.quest_channel'),
            t('help.pages.administration.configuration.passive_quest_channel'),
            t('help.pages.administration.configuration.general_channel'),
            t('help.pages.administration.configuration.max_level'),
            '',
            `**${t('help.pages.administration.guildmasters_title')}**`,
            t('help.pages.administration.guildmasters.add'),
            t('help.pages.administration.guildmasters.remove'),
            t('help.pages.administration.guildmasters.list'),
            '',
            `**${t('help.pages.administration.restriction')}**`
        ].join('\n'),

        information: [
            `**${t('help.categories.information')}**`,
            '',
            t('help.pages.information.intendant_hello'),
            t('help.pages.information.intendant_psychotherapy'),
            '',
            t('help.pages.information.register'),
            t('help.pages.information.dice')
        ].join('\n')
    };
}

function buildComponents() {
    const buttons = [
        new ButtonBuilder()
            .setCustomId('help:home')
            .setLabel(t('help.buttons.home'))
            .setStyle(ButtonStyle.Secondary),
        ...categories.map(category =>
            new ButtonBuilder()
                .setCustomId(`help:${category}`)
                .setLabel(t(`help.categories.${category}`))
                .setStyle(ButtonStyle.Primary)
        )
    ];

    return [
        new ActionRowBuilder().addComponents(buttons.slice(0, 5)),
        new ActionRowBuilder().addComponents(buttons.slice(5))
    ];
}

export default {
    data: new SlashCommandBuilder()
        .setName('registre')
        .setDescription('Display GuildKeeper help')
        .setDescriptionLocalizations({
            'fr': 'Afficher l\'aide de GuildKeeper'
        }),

    async execute(interaction) {
        const pages = buildPages();

        await interaction.reply({
            content: pages.home,
            components: buildComponents(),
            ephemeral: true
        });

        const message = await interaction.fetchReply();

        const collector = message.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: 180000
        });

        collector.on('collect', async buttonInteraction => {
            const pageId = buttonInteraction.customId.replace('help:', '');

            await buttonInteraction.update({
                content: pages[pageId] ?? pages.home,
                components: buildComponents()
            });
        });

        collector.on('end', async () => {
            await message.edit({
                components: []
            }).catch(() => {});
        });
    }
};