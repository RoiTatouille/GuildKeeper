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
        : 'Aucune';

    const content = [
        quest.description,
        `**Type :** ${quest.type === 'REPEATABLE' ? 'Répétable' : 'Objectif'}`
    ];

    if (quest.type === 'OBJECTIVE') {
        content.push(
            `**Progression :** ${quest.currentQuantity} / ${quest.targetQuantity}`
        );
    }

    content.push(`**Récompense :** ${reward}`);

    return content.join('\n\n');
}