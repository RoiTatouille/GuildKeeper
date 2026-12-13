import { SlashCommandBuilder, ChannelType } from 'discord.js';
import { guildService } from '../container.js';
import { requireGuildMaster } from '../utils/requireGuildMaster.js';

export default {
    data: new SlashCommandBuilder()
        .setName('config')
        .setDescription('Configurer GuildKeeper')
        .addSubcommand(subcommand =>
            subcommand
                .setName('quest_channel')
                .setDescription('Définir le forum de quetes')
                .addChannelOption(option =>
                    option
                        .setName('channel')
                        .setDescription('Salon forum des quêtes')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildForum)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('passive_quest_channel')
                .setDescription('Définir le forum des quêtes passives')
                .addChannelOption(option =>
                    option
                        .setName('channel')
                        .setDescription('Salon forum des quêtes passives')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildForum)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('general_channel')
                .setDescription('Définir le salon des annonces')
                .addChannelOption(option =>
                    option
                        .setName('channel')
                        .setDescription('Salon des annonces')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildText)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('max_level')
                .setDescription('Définir le niveau max des perso')
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setDescription('Niveau maximum')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('language')
                .setDescription('Set GuildKeeper language')
                .addStringOption(option =>
                    option
                        .setName('language')
                        .setDescription('Language used by GuildKeeper')
                        .setRequired(true)
                        .addChoices(
                            { name: 'English', value: 'en' },
                            { name: 'Français', value: 'fr' }
                        )
                )
        ),

    async execute(interaction) {
        if (!await requireGuildMaster(interaction)) return;

        const subcommand = interaction.options.getSubcommand();
        const channel = interaction.options.getChannel('channel');
        const maxLevel = interaction.options.getInteger('level');
        const language = interaction.options.getString('language');

        try {
            switch (subcommand) {
                case 'quest_channel':
                    if (channel.type !== ChannelType.GuildForum) {
                        throw new Error('Le salon doit être un forum');
                    }

                    guildService.setActiveQuestsChannel(
                        interaction.guildId,
                        channel.id
                    );

                    await interaction.reply({
                        content: `Salon des quêtes configuré : ${channel}`
                    });
                    break;

                case 'passive_quest_channel':
                    if (channel.type !== ChannelType.GuildForum) {
                        throw new Error('Le salon doit être un forum');
                    }

                    guildService.setPassiveQuestsChannel(
                        interaction.guildId,
                        channel.id
                    );

                    await interaction.reply({
                        content: `Salon des quêtes passives configuré : ${channel}`
                    });
                    break;

                case 'general_channel':
                    if (channel.type !== ChannelType.GuildText) {
                        throw new Error('Le salon doit être un salon textuel');
                    }

                    guildService.setGeneralChannel(
                        interaction.guildId,
                        channel.id
                    );

                    await channel.send({
                        content: `*Une silhouette soigneusement vêtue s'avance au milieu de la salle...*

                        Bien le bonjour, membres de la guilde !

                        Permettez-moi de me présenter. Je suis l'intendant de cette guilde et j'aurai désormais la charge de veillé à son bon fonctionnement.

                        C'est auprès de moi que vous pourrez retrouver les informations relatives à la guilde, suivre vos missions et consulter les différents registres.
                        Je serai également chargé de vous transmettre les annonces importantes et de tenir chacun informé de la vie de la guilde.

                        Je me tiens à votre disposition pour vous transmettre ma sagesse et vous souhaite à tous une excellente journée.

                        Et n'oubliez pas : le talent ouvre les portes, mais le panache fait qu'on s'en souvient !`
                    });

                    await interaction.reply({
                        content: `Salon des annonces configuré : ${channel}`
                    });
                    break;

                case 'max_level':
                    guildService.setMaxLevel(
                        interaction.guildId,
                        maxLevel
                    );

                    await interaction.reply({
                        content: `Niveau maximum configuré : **${maxLevel}**`
                    });
                    break;

                case 'language':
                    guildService.setLanguage(interaction.guildId, language);

                    await interaction.reply({
                        content: `GuildKeeper language configured: **${language}**`
                    });
                    break;

            }
        } catch (error) {
            await interaction.reply({
                content: error.message,
                ephemeral: true
            });
        }
    }
};