import { SlashCommandBuilder } from 'discord.js';

import { guildService } from '../container.js';
import {
    greetings,
    psychotherapySessions
} from '../IntendantData/intendantMessages.js';

function splitMessage(content, maxLength = 2000) {
    const paragraphs = content.split('\n\n');
    const chunks = [];
    let current = '';

    for (const paragraph of paragraphs) {
        const candidate = current
            ? `${current}\n\n${paragraph}`
            : paragraph;

        if (candidate.length <= maxLength) {
            current = candidate;
            continue;
        }

        if (current) {
            chunks.push(current);
            current = '';
        }

        if (paragraph.length <= maxLength) {
            current = paragraph;
            continue;
        }

        const words = paragraph.split(' ');

        for (const word of words) {
            const next = current
                ? `${current} ${word}`
                : word;

            if (next.length > maxLength) {
                if (current) {
                    chunks.push(current);
                }

                current = word;
            } else {
                current = next;
            }
        }
    }

    if (current) {
        chunks.push(current);
    }

    return chunks;
}

export default {
    data: new SlashCommandBuilder()
        .setName('intendant')
        .setDescription('Interact with the guild steward')
        .setDescriptionLocalizations({
            fr: 'Interagir avec l\'intendant de guilde'
        })

        .addSubcommand(subcommand =>
            subcommand
                .setName('hello')
                .setNameLocalizations({ fr: 'bonjour' })
                .setDescription('Greet Bertrand Bell')
                .setDescriptionLocalizations({
                    fr: 'Saluer Bertrand Bell'
                })
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('psychotherapie')
                .setNameLocalizations({ fr: 'psychotherapie' })
                .setDescription('Request a psychotherapy session')
                .setDescriptionLocalizations({
                    fr: 'Demander une séance de psychothérapie'
                })
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const language = guildService.getLanguage();
        const locale = greetings[language] ? language : 'en';

        switch (subcommand) {
            case 'hello': {
                await interaction.reply({
                    content: greetings[locale],
                    ephemeral: true
                });
                break;
            }

            case 'psychotherapie': {
                const session = psychotherapySessions[
                    Math.floor(Math.random() * psychotherapySessions.length)
                ];

                const chunks = splitMessage(session[locale] ?? session.en);

                await interaction.reply({
                    content: chunks[0],
                    ephemeral: true
                });

                for (const chunk of chunks.slice(1)) {
                    await interaction.followUp({
                        content: chunk,
                        ephemeral: true
                    });
                }

                break;
            }
        }
    }
};