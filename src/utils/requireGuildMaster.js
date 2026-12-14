import { guildMasterService } from '../container.js';
import { t } from './translate.js';

export async function requireGuildMaster(interaction) {
    const isGuildMaster = guildMasterService.isGuildMaster(interaction.user.id);

    if (!isGuildMaster) {
        await interaction.reply({
            content: t('permissions.guild_master_required'),
            ephemeral: true
        });

        return false;
    }

    return true;
}