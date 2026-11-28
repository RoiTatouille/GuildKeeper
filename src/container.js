import * as playerRepository from './repositories/playerRepository.js';
import * as characterRepository from './repositories/characterRepository.js';
import * as availabilityRepository from './repositories/availabilityRepository.js';
import * as questRepository from './repositories/questRepository.js';
import * as guildRepository from './repositories/guildRepository.js';
import * as questPublisher from './adapters/discordQuestPublisher.js';
import * as sessionRepository from './repositories/sessionRepository.js';
import * as guildMasterRepository from './repositories/guildMasterRepository.js';

import { createAvailabilityService } from './services/availabilityService.js';
import { createSessionService } from './services/sessionService.js';
import { createPlayerService } from './services/playerService.js';
import { createCharacterService } from './services/characterService.js';
import { createQuestService } from './services/questService.js';
import { createGuildService } from './services/guildService.js';
import { createGuildMasterService } from './services/guildMasterService.js';

export const playerService = createPlayerService(playerRepository);
export const guildService = createGuildService(guildRepository);
export const characterService = createCharacterService(
    characterRepository,
    guildService
);
export const availabilityService = createAvailabilityService(availabilityRepository);
export const questService = createQuestService(
    questRepository,
    guildRepository,
    questPublisher
);
export const sessionService = createSessionService(
    sessionRepository,
    questPublisher,
    guildService
);
export const guildMasterService = createGuildMasterService(guildMasterRepository);