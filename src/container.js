import * as playerRepository from './repositories/playerRepository.js';
import * as characterRepository from './repositories/characterRepository.js';
import * as availabilityRepository from './repositories/availabilityRepository.js';
import * as questRepository from './repositories/questRepository.js';
import * as guildRepository from './repositories/guildRepository.js';
import * as questPublisher from './adapters/discordQuestPublisher.js';
import * as sessionRepository from './repositories/sessionRepository.js';
import * as guildMasterRepository from './repositories/guildMasterRepository.js';
import * as passiveQuestRepository from './repositories/passiveQuestRepository.js';

import { initializeTranslator } from './utils/translate.js';
import { createAvailabilityService } from './services/availabilityService.js';
import { createSessionService } from './services/sessionService.js';
import { createPlayerService } from './services/playerService.js';
import { createCharacterService } from './services/characterService.js';
import { createQuestService } from './services/questService.js';
import { createGuildService } from './services/guildService.js';
import { createGuildMasterService } from './services/guildMasterService.js';
import { createPassiveQuestService } from './services/passiveQuestService.js';

export const playerService = createPlayerService(playerRepository);
export const guildService = createGuildService(guildRepository);
initializeTranslator(guildService);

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
export const passiveQuestService = createPassiveQuestService(
    passiveQuestRepository,
    guildRepository,
    questPublisher
);
export const guildMasterService = createGuildMasterService(guildMasterRepository);
export const sessionService = createSessionService(
    sessionRepository,
    questPublisher,
    guildService,
    passiveQuestService,
    guildMasterService
);