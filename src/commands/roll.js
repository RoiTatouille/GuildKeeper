import { SlashCommandBuilder } from 'discord.js';
import { t } from '../utils/translate.js';

export default {
    data: new SlashCommandBuilder()
        .setName('r')
        .setDescription('Roll dice')
        .setDescriptionLocalizations({ fr: 'Lancer des dés' })
        .addStringOption(option =>
            option
                .setName('dice')
                .setNameLocalizations({ fr: 'notation' })
                .setDescription('Dice notation (e.g. 1d20+5, 2d6 - 2)')
                .setDescriptionLocalizations({ fr: 'Notation du lancer (ex : 1d20+5, 2d6 - 2)' })
                .setRequired(true)
        ),

    async execute(interaction) {
        const expression = interaction.options.getString('dice').replace(/\s/g, '');
        const match = expression.match(/^(\d+)d(\d+)([+-]\d+)?$/i);

        if (!match) {
            await interaction.reply({
                content: t('roll.errors.invalid_notation'),
                ephemeral: true
            });
            return;
        }

        const diceCount = Number(match[1]);
        const diceFaces = Number(match[2]);
        const modifier = Number(match[3] ?? 0);

        if (diceCount < 1 || diceCount > 100) {
            await interaction.reply({
                content: t('roll.errors.invalid_dice_count'),
                ephemeral: true
            });
            return;
        }

        if (diceFaces < 2 || diceFaces > 100) {
            await interaction.reply({
                content: t('roll.errors.invalid_dice_faces'),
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
                t('roll.result.title', {
                    username: interaction.user.displayName,
                    expression
                }),
                '',
                t('roll.result.results', {
                    results: results.map(result => `\`${result}\``).join(' + ')
                }),
                modifierText
                    ? t('roll.result.modifier', { modifier: modifierText })
                    : null,
                t('roll.result.total', { total: finalTotal })
            ].filter(Boolean).join('\n')
        });
    }
};