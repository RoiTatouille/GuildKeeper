import { SlashCommandBuilder } from 'discord.js';
import { playerService, characterService } from '../container.js';
import { t } from '../utils/translate.js';

export default {
    data: new SlashCommandBuilder()
        .setName('character')
        .setNameLocalizations({ fr: 'personnage' })
        .setDescription('Manage your characters')
        .setDescriptionLocalizations({ fr: 'Gere tes personnages' })

        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setNameLocalizations({ fr: 'ajouter' })
                .setDescription('Add a character')
                .setDescriptionLocalizations({ fr: 'Ajoute un personnage' })
                .addStringOption(option =>
                    option
                        .setName('name')
                        .setNameLocalizations({ fr: 'nom' })
                        .setDescription('Character name')
                        .setDescriptionLocalizations({ fr: 'Nom du personnage' })
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setNameLocalizations({ fr: 'niveau' })
                        .setDescription('Character level')
                        .setDescriptionLocalizations({ fr: 'Niveau du personnage' })
                        .setMinValue(1)
                        .setRequired(false)
                )
                .addStringOption(option =>
                    option
                        .setName('class')
                        .setNameLocalizations({ fr: 'classe' })
                        .setDescription('Character class')
                        .setDescriptionLocalizations({ fr: 'Classe du personnage' })
                )
                .addStringOption(option =>
                    option
                        .setName('rank')
                        .setNameLocalizations({ fr: 'rang' })
                        .setDescription('Character rank')
                        .setDescriptionLocalizations({ fr: 'Rang du personnage' })
                )
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setNameLocalizations({ fr: 'liste' })
                .setDescription('List characters')
                .setDescriptionLocalizations({ fr: 'Affiche les personnages' })
                .addUserOption(option =>
                    option
                        .setName('player')
                        .setNameLocalizations({ fr: 'joueur' })
                        .setDescription('Player whose characters to display')
                        .setDescriptionLocalizations({ fr: 'Joueur dont afficher les personnages' })
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('listall')
                .setNameLocalizations({ fr: 'tous' })
                .setDescription('List all players and their characters')
                .setDescriptionLocalizations({ fr: 'Affiche tous les joueurs et leurs personnages' })
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setNameLocalizations({ fr: 'modifier' })
                .setDescription('Edit a character')
                .setDescriptionLocalizations({ fr: 'Modifie un personnage' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Character ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant du personnage' })
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('name')
                        .setNameLocalizations({ fr: 'nom' })
                        .setDescription('New character name')
                        .setDescriptionLocalizations({ fr: 'Nouveau nom' })
                )
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setNameLocalizations({ fr: 'niveau' })
                        .setDescription('New character level')
                        .setDescriptionLocalizations({ fr: 'Nouveau niveau' })
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('class')
                        .setNameLocalizations({ fr: 'classe' })
                        .setDescription('New character class')
                        .setDescriptionLocalizations({ fr: 'Nouvelle classe' })
                )
                .addStringOption(option =>
                    option
                        .setName('rank')
                        .setNameLocalizations({ fr: 'rang' })
                        .setDescription('New character rank')
                        .setDescriptionLocalizations({ fr: 'Nouveau rang' })
                )
        )

        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setNameLocalizations({ fr: 'supprimer' })
                .setDescription('Delete a character')
                .setDescriptionLocalizations({ fr: 'Supprime un personnage' })
                .addIntegerOption(option =>
                    option
                        .setName('id')
                        .setDescription('Character ID')
                        .setDescriptionLocalizations({ fr: 'Identifiant du personnage' })
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        const player = playerService.getOrCreatePlayer(
            interaction.guildId,
            interaction.user.id
        );

        try {
            switch (subcommand) {
                case 'add': {
                    const name = interaction.options.getString('name');
                    const level = interaction.options.getInteger('level') ?? 1;
                    const characterClass = interaction.options.getString('class');
                    const rank = interaction.options.getString('rank');

                    const character = characterService.addCharacter(
                        player.id,
                        name,
                        level,
                        characterClass,
                        rank
                    );

                    await interaction.reply({
                        content: t('character.add.success', {
                            name: character.name,
                            level: character.level,
                            id: character.id
                        }),
                        ephemeral: true
                    });
                    break;
                }

                case 'list': {
                    const targetUser = interaction.options.getUser('player');
                    const isPlayerRegistered = targetUser !== null;

                    const targetPlayer = isPlayerRegistered
                        ? playerService.getPlayerStats(interaction.guildId, targetUser.id)
                        : player;

                    if (!targetPlayer) {
                        await interaction.reply({
                            content: t('character.list.player_not_active', {
                                displayName: targetUser.displayName
                            }),
                            ephemeral: false
                        });
                        break;
                    }

                    const characters = characterService.listCharacters(targetPlayer.id);

                    if (characters.length === 0) {
                        await interaction.reply({
                            content: isPlayerRegistered
                                ? t('character.list.empty_player', {
                                    displayName: targetUser.displayName
                                })
                                : t('character.list.empty_self'),
                            ephemeral: !isPlayerRegistered
                        });
                        break;
                    }

                    const displayName = isPlayerRegistered
                        ? targetUser.displayName
                        : interaction.member.displayName;

                    const characterList = characters
                        .map(character => [
                            `#${character.id} - ${character.name}`,
                            t('character.list.level', { level: character.level }),
                            character.class
                                ? t('character.list.class', { class: character.class })
                                : null,
                            character.rank
                                ? t('character.list.rank', { rank: character.rank })
                                : null
                        ].filter(Boolean).join(' - '))
                        .join('\n');

                    await interaction.reply({
                        content: [
                            t('character.list.title', { displayName }),
                            '',
                            characterList,
                            '',
                            t('character.list.count', { count: characters.length })
                        ].join('\n'),
                        ephemeral: !isPlayerRegistered
                    });
                    break;
                }

                case 'listall': {
                    const characters = characterService.listAllCharacters();

                    if (characters.length === 0) {
                        await interaction.reply({
                            content: t('character.listall.empty'),
                            ephemeral: false
                        });
                        break;
                    }

                    const players = new Map();

                    for (const character of characters) {
                        if (!players.has(character.discordUserId)) {
                            players.set(character.discordUserId, []);
                        }

                        players.get(character.discordUserId).push(character);
                    }

                    const messages = [];
                    let currentMessage = '';

                    for (const [discordUserId, playerCharacters] of players) {
                        const member = await interaction.guild.members.fetch(discordUserId).catch(() => null);

                        const playerHeader = `**${t('character.listall.player', {
                            player: member?.displayName ?? discordUserId
                        })}**`;

                        const characterLines = playerCharacters.map(character => {
                            const details = [
                                t('character.listall.level', {
                                    level: character.level
                                }),
                                character.class
                                    ? t('character.listall.class', {
                                        class: character.class
                                    })
                                    : null,
                                character.rank
                                    ? t('character.listall.rank', {
                                        rank: character.rank
                                    })
                                    : null
                            ].filter(Boolean);

                            return `- **${character.name}** - ${details.join(' - ')}`;
                        });

                        const playerBlock = [
                            playerHeader,
                            ...characterLines
                        ].join('\n');

                        if (playerBlock.length <= 2000) {
                            const separator = currentMessage ? '\n\n' : '';
                            const candidate = currentMessage + separator + playerBlock;

                            if (candidate.length <= 2000) {
                                currentMessage = candidate;
                            } else {
                                messages.push(currentMessage);
                                currentMessage = playerBlock;
                            }

                            continue;
                        }

                        if (currentMessage) {
                            messages.push(currentMessage);
                            currentMessage = '';
                        }

                        let playerMessage = playerHeader;

                        for (const line of characterLines) {
                            const candidate = `${playerMessage}\n${line}`;

                            if (candidate.length > 2000) {
                                messages.push(playerMessage);
                                playerMessage = `${playerHeader}\n${line}`;
                            } else {
                                playerMessage = candidate;
                            }
                        }

                        currentMessage = playerMessage;
                    }

                    if (currentMessage) {
                        messages.push(currentMessage);
                    }

                    await interaction.reply({
                        content: messages.shift(),
                        ephemeral: false
                    });

                    for (const message of messages) {
                        await interaction.followUp({
                            content: message,
                            ephemeral: false
                        });
                    }

                    break;
                }

                case 'edit': {
                    const characterId = interaction.options.getInteger('id');
                    const name = interaction.options.getString('name');
                    const level = interaction.options.getInteger('level');
                    const characterClass = interaction.options.getString('class');
                    const rank = interaction.options.getString('rank');

                    if (
                        name === null &&
                        level === null &&
                        characterClass === null &&
                        rank === null
                    ) {
                        await interaction.reply({
                            content: t('character.edit.missing_changes'),
                            ephemeral: true
                        });
                        break;
                    }

                    const character = characterService.editCharacter(
                        player.id,
                        characterId,
                        {
                            ...(name !== null && { name }),
                            ...(level !== null && { level }),
                            ...(characterClass !== null && { class: characterClass }),
                            ...(rank !== null && { rank })
                        }
                    );

                    if (!character) {
                        await interaction.reply({
                            content: t('character.errors.not_found'),
                            ephemeral: true
                        });
                        break;
                    }

                    await interaction.reply({
                        content: t('character.edit.success', {
                            name: character.name,
                            level: character.level
                        }),
                        ephemeral: true
                    });
                    break;
                }

                case 'delete': {
                    const characterId = interaction.options.getInteger('id');
                    const character = characterService.getCharacterByIds(
                        player.id,
                        characterId
                    );

                    const deleted = characterService.deleteCharacter(
                        player.id,
                        characterId
                    );

                    await interaction.reply({
                        content: deleted
                            ? t('character.delete.success', {
                                name: character.name,
                                level: character.level
                            })
                            : t('character.errors.not_found'),
                        ephemeral: true
                    });
                    break;
                }
            }
        } catch (error) {
            console.error('Character command error:', error);

            const message = error.message;
            const invalidLevelMatch = message.match(/^character\.errors\.invalid_level:(\d+)$/);

            if (invalidLevelMatch) {
                await interaction.reply({
                    content: t('character.errors.invalid_level', {
                        maxLevel: invalidLevelMatch[1]
                    }),
                    ephemeral: true
                });
                return;
            }

            const knownErrors = [
                'character.errors.player_not_found',
                'character.errors.empty_name',
                'character.errors.name_too_long'
            ];

            await interaction.reply({
                content: knownErrors.includes(message)
                    ? t(message)
                    : t('common.error'),
                ephemeral: true
            });
        }
    }
};