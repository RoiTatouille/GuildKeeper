import {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType
} from 'discord.js';

const categories = [
    { id: 'players', label: 'Joueurs' },
    { id: 'characters', label: 'Personnages' },
    { id: 'availability', label: 'Disponibilités' },
    { id: 'quests', label: 'Quêtes' },
    { id: 'sessions', label: 'Sessions' },
    { id: 'administration', label: 'Administration MJ' },
    { id: 'information', label: 'Informations' }
];

const pages = {
    home: [
        'Besoin d\'un renseignement ? Vous êtes au bon endroit !',
        'Je suis l\'intendant de cette guilde. Registres, missions, membres et activités de la guilde : je veille à ce que tout soit en ordre.',
        'Vous trouverez ci-dessous les différents registres mis à votre disposition. Consultez-les à votre convenance, et n\'hésitez pas à faire appel à moi si vous avez besoin d\'assistance.',
        '',
        '**Que souhaitez-vous consulter ?**'
    ].join('\n'),

    players: [
        '**Joueurs**',
        '',
        '`/player stats` - Afficher les stats d\'un joueur'
    ].join('\n'),

    characters: [
        '**Personnages**',
        '',
        '`/character add` - Ajouter un personnage',
        '`/character list` - Afficher les personnages',
        '`/character edit` - Modifier un personnage',
        '`/character delete` - Supprimer un personnage'
    ].join('\n'),

    availability: [
        '**Disponibilités**',
        '',
        '`/availability list` - Afficher les créneaux disponibles',
        '`/availability add` - Ajouter une ou plusieurs disponibilités (MJ uniquement)',
        '`/availability edit` - Modifier un créneau (MJ uniquement)',
        '`/availability remove` - Désactiver un créneau (MJ uniquement)',
        '',
        'Exemples de formats pour écrire une disponibilité:',
        '`12/12/2026 20h40-23h30`',
        '`13/12/2026 20-23`',
        '`14/12/2026 14h15-22`',
        '`12/12/2026 20h40-13/12/2026 01h`'
    ].join('\n'),

    quests: [
        '**Quêtes**',
        '',
        '**Quêtes actives**',
        '`/quest list` - Afficher les quêtes actives',
        '`/quest create` - Créer une quête active (MJ uniquement)',
        '`/quest edit` - Modifier une quête active (MJ uniquement)',
        '`/quest cancel` - Annuler une quête active (MJ uniquement)',
        '`/quest clean` - Nettoyer les anciens posts (MJ uniquement)',
        '',
        '**Quêtes passives**',
        '`/passivequest create` - Créer une quête passive (MJ uniquement)',
        '`/passivequest edit` - Modifier une quête passive (MJ uniquement)',
        '`/passivequest progress` - Modifier sa progression (MJ uniquement)',
        '`/passivequest delete` - Supprimer une quête passive (MJ uniquement)'
    ].join('\n'),

    sessions: [
        '**Sessions**',
        '',
        '`/session propose` - Réserver un créneau pour une quête',
        '`/session list` - Afficher les sessions réservées',
        '`/session cancel` - Annuler une session réservée',
        '`/session edit` - Modifier les participants (MJ uniquement)',
        '`/session complete` - Terminer une session et attribuer les XP (MJ uniquement)'
    ].join('\n'),

    administration: [
        '**Administration MJ**',
        '',
        '**Configuration**',
        '`/config quest_channel` - Définir le forum des quêtes',
        '`/config passive_quest_channel` - Définir le forum des quêtes passives',
        '`/config general_channel` - Définir le salon des annonces',
        '`/config max_level` - Définir le niveau maximum des personnages',
        '',
        '**Maîtres de guilde**',
        '`/guildmaster add` - Ajouter un MJ',
        '`/guildmaster remove` - Retirer un MJ',
        '`/guildmaster list` - Afficher les MJ',
        '',
        '**Toutes ces commandes sont réservées au MJ**'
    ].join('\n'),

    information: [
        '**Informations**',
        '',
        '`/intendant` - Vérifier que GuildKeeper fonctionne',
        '`/registre` - Afficher cette aide',
        '`/r` - Lancer des dés (ex : 1d20+4 ou 2d6-2)'
    ].join('\n')
};

function buildComponents() {
    const buttons = [
        new ButtonBuilder()
            .setCustomId('help:home')
            .setLabel('Accueil')
            .setStyle(ButtonStyle.Secondary),
        ...categories.map(category =>
            new ButtonBuilder()
                .setCustomId(`help:${category.id}`)
                .setLabel(category.label)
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
        .setDescription('Afficher l\'aide de GuildKeeper'),

    async execute(interaction) {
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