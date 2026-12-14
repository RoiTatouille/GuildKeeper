import { t } from '../utils/translate.js';
import { ChannelType } from 'discord.js';
import {
    formatQuestContent,
    formatPassiveQuestContent
} from '../utils/formatQuestContent.js';

let client;

export function setDiscordClient(discordClient) {
    client = discordClient;
}

function throwPublisherError(key, variables = {}) {
    throw new Error(t(key, variables));
}

function buildQuestContent(quest) {
    return formatQuestContent(quest);
}

async function fetchGuildChannel(discordGuildId, channelId, channelType, errorMessage) {
    if (!client) {
        throwPublisherError('discordQuestPublisher.errors.client_not_initialized')
    }

    const channel = await client.channels.fetch(channelId);

    if (
        !channel ||
        channel.type !== channelType ||
        channel.guildId !== discordGuildId
    ) {
        throw new Error(errorMessage);
    }

    return channel;
}

async function fetchQuestThread(discordGuildId, channelId, threadId) {
    const channel = await fetchGuildChannel(
        discordGuildId,
        channelId,
        ChannelType.GuildForum,
        t('discordQuestPublisher.errors.invalid_forum')
    );

    const thread = await channel.threads.fetch(threadId);

    if (!thread) {
        throwPublisherError('discordQuestPublisher.errors.quest_post_not_found')
    }

    return thread;
}

async function fetchParticipantNames(discordGuildId, participants) {
    const guild = await client.guilds.fetch(discordGuildId);

    return Promise.all(
        participants.map(async participant => {
            const member = await guild.members.fetch(participant.discordUserId)
                .catch(() => null);

            return {
                ...participant,
                displayName: member?.displayName ?? participant.discordUserId
            };
        })
    );
}

export async function publishQuest(discordGuildId, channelId, quest) {
    const channel = await fetchGuildChannel(
        discordGuildId,
        channelId,
        ChannelType.GuildForum,
        t('discordQuestPublisher.errors.invalid_forum')
    );

    const availableTag = channel.availableTags.find(
        tag => tag.name === 'Disponible'
    );

    if (!availableTag) {
        throwPublisherError('discordQuestPublisher.errors.missing_available_tag')
    }

    const thread = await channel.threads.create({
        name: `[#${quest.id}] ${quest.title}`,
        message: {
            content: buildQuestContent(quest)
        },
        appliedTags: [availableTag.id]
    });

    return thread.id;
}

export async function publishPassiveQuest(discordGuildId, channelId, quest) {
    const channel = await fetchGuildChannel(
        discordGuildId,
        channelId,
        ChannelType.GuildForum,
        t('discordQuestPublisher.errors.invalid_forum')
    );

    const tagName = quest.type === 'REPEATABLE'
        ? 'Répétable'
        : 'Objectif';

    const tag = channel.availableTags.find(
        availableTag => availableTag.name === tagName
    );

    if (!tag) {
        throwPublisherError(
            'discordQuestPublisher.errors.missing_passive_tag',
            { tag: tagName }
        );
    }

    const thread = await channel.threads.create({
        name: `[#${quest.id}] ${quest.title}`,
        message: {
            content: buildPassiveQuestContent(quest)
        },
        appliedTags: [tag.id]
    });

    return thread.id;
}

export async function updatePassiveQuestPost(
    discordGuildId,
    channelId,
    quest
) {
    const thread = await fetchQuestThread(
        discordGuildId,
        channelId,
        quest.discordThreadId
    );

    const tagName = quest.type === 'REPEATABLE'
        ? 'Répétable'
        : 'Objectif';

    const tag = thread.parent.availableTags.find(
        availableTag => availableTag.name === tagName
    );

    if (!tag) {
        throwPublisherError(
            'discordQuestPublisher.errors.missing_passive_tag',
            { tag: tagName }
        );
    }

    await thread.setName(`[#${quest.id}] ${quest.title}`);
    await thread.setAppliedTags([tag.id]);

    const starterMessage = await thread.messages.fetch({
        message: thread.id,
        force: true
    });

    await starterMessage.edit({
        content: buildPassiveQuestContent(quest)
    });
}

export async function publishPassiveQuestProgress(
    discordGuildId,
    channelId,
    threadId,
    quest,
    contributors,
    guildMasters = []
) {
    const thread = await fetchQuestThread(
        discordGuildId,
        channelId,
        threadId
    );

    const mentions = contributors.map(
        contributor => `<@${contributor.discordUserId}>`
    );

    const guildMasterIds = guildMasters.map(
        guildMaster => guildMaster.discordUserId
    );

    const guildMasterMentions = [...new Set(guildMasterIds)].map(
        discordUserId => `<@${discordUserId}>`
    );

    const content = [
        t('discordQuestPublisher.passive_progress.contributors', {
            contributors: mentions.join(', ')
        }),
        quest.type === 'OBJECTIVE'
            ? t('discordQuestPublisher.passive_progress.objective', {
                current: quest.currentQuantity,
                target: quest.targetQuantity
            })
            : t('discordQuestPublisher.passive_progress.repeatable', {
                current: quest.currentQuantity
            }),
        quest.status === 'CLOSED'
            ? t('discordQuestPublisher.passive_progress.completed')
            : null,
        guildMasterMentions.length > 0
            ? t('discordQuestPublisher.passive_progress.guild_masters', {
                mentions: guildMasterMentions.join(', ')
            })
            : null
    ].filter(Boolean).join('\n\n');

    await thread.send({
        content,
        allowedMentions: {
            users: [
                ...new Set([
                    ...contributors.map(contributor => contributor.discordUserId),
                    ...guildMasterIds
                ])
            ]
        }
    });
}

export async function clearPassiveQuestReactions(
    discordGuildId,
    channelId,
    threadId
) {
    const thread = await fetchQuestThread(
        discordGuildId,
        channelId,
        threadId
    );

    const starterMessage = await thread.fetchStarterMessage();

    if (!starterMessage) {
        throwPublisherError('discordQuestPublisher.errors.passive_post_not_found')
    }

    await starterMessage.reactions.removeAll();
}

export async function deletePassiveQuestPost(
    discordGuildId,
    channelId,
    threadId
) {
    const thread = await fetchQuestThread(
        discordGuildId,
        channelId,
        threadId
    );

    await thread.delete();
}

function buildPassiveQuestContent(quest) {
    return formatPassiveQuestContent(quest);
}

export async function publishSessionRecap(discordGuildId, session) {
    const thread = await fetchQuestThread(
        discordGuildId,
        session.activeQuestsChannelId,
        session.discordMessageId
    );

    const participantIds = session.participants.map(
        participant => participant.discordUserId
    );

    const content = [
        t('discordQuestPublisher.session_recap.title', {
            questTitle: session.questTitle
        }),
        t('discordQuestPublisher.session_recap.reward', {
            amount: session.xpAmount
        }),
        t('discordQuestPublisher.session_recap.participants', {
            participants: participantIds.map(id => `<@${id}>`).join(', ')
        })
    ].join('\n\n');

    await thread.send({
        content,
        allowedMentions: {
            users: participantIds
        }
    });
}

export async function publishSessionAnnouncement(discordGuildId, session, deaths) {
    const channel = await fetchGuildChannel(
        discordGuildId,
        session.generalChannelId,
        ChannelType.GuildText,
        t('discordQuestPublisher.errors.invalid_general_channel')
    );

    const participants = await fetchParticipantNames(
        discordGuildId,
        session.participants
    );

    let content;
    let allowedMentions = { parse: [] };

    if (deaths.length === 0) {
        content = t('discordQuestPublisher.session_announcement.return', {
            questTitle: session.questTitle,
            participants: participants.map(participant => participant.displayName).join(', ')
        });
    } else {
        const announcements = deaths.map(death => {
            const participant = participants.find(
                participant => participant.playerId === death.playerId
            );

            return t('discordQuestPublisher.session_announcement.death', {
                character: death.characterName,
                player: participant.displayName,
                questTitle: session.questTitle
            });
        });

        content = `@everyone\n${announcements.join('\n')}`;
        allowedMentions = { parse: ['everyone'] };
    }

    await channel.send({
        content,
        allowedMentions
    });
}

export async function updateQuestPost(discordGuildId, channelId, threadId, quest) {
    if (!client) {
        throwPublisherError('discordQuestPublisher.errors.client_not_initialized')
    }

    const thread = await fetchQuestThread(
        discordGuildId,
        channelId,
        threadId
    );

    await thread.setName(`[#${quest.id}] ${quest.title}`);

    const starterMessage = await thread.fetchStarterMessage();

    if (!starterMessage) {
        throwPublisherError('discordQuestPublisher.errors.quest_post_not_found');
    }

    await starterMessage.edit({
        content: buildQuestContent(quest),
        embeds: []
    });
}

export async function cancelQuestPost(discordGuildId, channelId, threadId) {
    const channel = await fetchGuildChannel(
        discordGuildId,
        channelId,
        ChannelType.GuildForum,
        t('discordQuestPublisher.errors.invalid_forum')
    );

    const cancelledTag = channel.availableTags.find(
        tag => tag.name === 'Annulée'
    );

    if (!cancelledTag) {
       throwPublisherError('discordQuestPublisher.errors.missing_cancelled_tag')
    }

    const thread = await channel.threads.fetch(threadId);

    if (!thread) {
        throwPublisherError('discordQuestPublisher.errors.quest_post_not_found');
    }

    await thread.setAppliedTags([cancelledTag.id]);
    await thread.setArchived(true);
}

export async function deleteQuestPost(channelId, threadId) {
    const channel = await client.channels.fetch(channelId);
    const thread = await channel.threads.fetch(threadId);

    if (thread) {
        await thread.delete();
    }
}

export async function getQuestReactionUserIds(discordGuildId, channelId, threadId) {
    if (!client) {
        throwPublisherError('discordQuestPublisher.errors.client_not_initialized')
    }

    const thread = await fetchQuestThread(
        discordGuildId,
        channelId,
        threadId
    );

    const message = await thread.messages.fetch({
        message: thread.id,
        force: true
    });

    if (!message) {
        throwPublisherError('discordQuestPublisher.errors.quest_post_not_found');
    }

    const reaction = message.reactions.cache.find(
        reaction => reaction.emoji.name === '✅'
    );

    if (!reaction) {
        return [];
    }

    const users = await reaction.users.fetch();

    return [...users.keys()].filter(userId => userId !== client.user.id);
}

async function updateQuestStatus(discordGuildId, channelId, threadId, {
    targetTagName,
    previousTagName,
    unarchive = false
}) {
    const channel = await fetchGuildChannel(
        discordGuildId,
        channelId,
        ChannelType.GuildForum,
        t('discordQuestPublisher.errors.invalid_forum')
    );

    const targetTag = channel.availableTags.find(
        tag => tag.name === targetTagName
    );

    if (!targetTag) {
        throwPublisherError(
            'discordQuestPublisher.errors.missing_target_tag',
            { tag: targetTagName }
        );
    }

    const previousTag = channel.availableTags.find(
        tag => tag.name === previousTagName
    );

    if (!previousTag) {
        throwPublisherError(
            'discordQuestPublisher.errors.missing_previous_tag',
            { tag: previousTagName }
        );
    }

    const thread = await channel.threads.fetch(threadId);

    if (!thread) {
        throwPublisherError('discordQuestPublisher.errors.quest_post_not_found')
    }

    if (unarchive && thread.archived) {
        await thread.setArchived(false);
    }

    const tags = thread.appliedTags.filter(
        tagId => tagId !== previousTag.id
    );

    if (!tags.includes(targetTag.id)) {
        tags.push(targetTag.id);
    }

    await thread.setAppliedTags(tags);
}

export async function markQuestCompleted(discordGuildId, channelId, threadId) {
    await updateQuestStatus(discordGuildId, channelId, threadId, {
        targetTagName: 'Complète',
        previousTagName: 'En cours'
    });
}

export async function markQuestInProgress(discordGuildId, channelId, threadId) {
    await updateQuestStatus(discordGuildId, channelId, threadId, {
        targetTagName: 'En cours',
        previousTagName: 'Disponible'
    });
}

export async function markQuestAvailable(discordGuildId, channelId, threadId) {
    await updateQuestStatus(discordGuildId, channelId, threadId, {
        targetTagName: 'Disponible',
        previousTagName: 'En cours',
        unarchive: true
    });
}

export async function sendPassiveQuestInvalidationDM(player) {
    if (!client) {
        throwPublisherError('discordQuestPublisher.errors.client_not_initialized')
    }

    const user = await client.users.fetch(player.discordUserId);

    await user.send(
        t('discordQuestPublisher.passive_invalidation_dm', {
            characterCount: player.characterCount,
            activeCharacterCount: player.activeCharacterCount,
            availableCharacterCount: player.availableCharacterCount,
            subscriptionCount: player.subscriptionCount
        })
    );
}