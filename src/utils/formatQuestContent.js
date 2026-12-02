export function formatQuestContent(quest) {
    return [
        quest.description,
        quest.requirements
            ? `**Prérequis :**\n${quest.requirements}`
            : null,
        `**Niveau minimum :** ${quest.minLevel}`,
        `**Joueurs :** ${quest.minPlayers} - ${quest.maxPlayers}`,
        `**Récompense :** ${quest.xpReward} XP`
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