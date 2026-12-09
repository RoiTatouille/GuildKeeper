import { SlashCommandBuilder } from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('r')
        .setDescription('Lancer des dés')
        .addStringOption(option =>
            option
                .setName('dice')
                .setDescription('Notation du lancer (ex : 1d20+5, 2d6 - 2)')
                .setRequired(true)
        ),

    async execute(interaction) {
        const expression = interaction.options.getString('dice').replace(/\s/g, '');
        const match = expression.match(/^(\d+)d(\d+)([+-]\d+)?$/i);

        if (!match) {
            await interaction.reply({
                content: 'Notation invalide. Exemples : `1d20`, `1d20+5`, `2d6 - 2`',
                ephemeral: true
            });
            return;
        }

        const diceCount = Number(match[1]);
        const diceFaces = Number(match[2]);
        const modifier = Number(match[3] ?? 0);

        if (diceCount < 1 || diceCount > 100) {
            await interaction.reply({
                content: 'Le nombre de dés doit être compris entre 1 et 100',
                ephemeral: true
            });
            return;
        }

        if (diceFaces < 2 || diceFaces > 100) {
            await interaction.reply({
                content: 'Le nombre de faces doit être compris entre 2 et 100',
                ephemeral: true
            });
            return;
        }

        const results = Array.from(
            { length: diceCount },
            () => Math.floor(Math.random() * diceFaces) + 1
        );

        const diceTotal = results.reduce((total, result) => total + result, 0);
        const finalTotal = diceTotal + modifier;

        const modifierText = modifier > 0
            ? `+ ${modifier}`
            : modifier < 0
                ? `- ${Math.abs(modifier)}`
                : '';

        await interaction.reply({
            content: [
                `**${interaction.user.displayName} lance ${expression}**`,
                '',
                `Résultats : ${results.map((result, index) => `\`${result}\``).join(' + ')}`,
                modifierText ? `Modificateur : ${modifierText}` : null,
                `**Total : ${finalTotal}**`
            ].filter(Boolean).join('\n')
        });
    }
};