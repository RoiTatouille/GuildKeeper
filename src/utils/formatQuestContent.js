import { t } from './translate.js';

export function formatQuestContent(quest) {
    return [
        quest.description,
        quest.requirements
            ? `**${t('quest.post.requirements')}**\n${quest.requirements}`
            : null,
        `**${t('quest.post.min_level')}** ${quest.minLevel}`,
        `**${t('quest.post.players')}** ${quest.minPlayers} - ${quest.maxPlayers}`,
        `**${t('quest.post.reward')}** ${quest.xpReward} XP`
    ].filter(Boolean).join('\n\n');
}

export function formatPassiveQuestContent(quest) {
    const reward = quest.xpReward > 0
        ? `${quest.xpReward} XP`
        : t('passiveQuest.post.none');

    const content = [
        quest.description,
        `**${t('passiveQuest.post.type')}** ${quest.type === 'REPEATABLE'
            ? t('passiveQuest.post.repeatable')
            : t('passiveQuest.post.objective')}`
    ];

    if (quest.type === 'OBJECTIVE') {
        content.push(
            `**${t('passiveQuest.post.progress')}** ${quest.currentQuantity} / ${quest.targetQuantity}`
        );
    }

    content.push(`**${t('passiveQuest.post.reward')}** ${reward}`);

    return content.join('\n\n');
}