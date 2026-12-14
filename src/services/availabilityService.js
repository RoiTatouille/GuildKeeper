import {
    localDateTimeToUtc,
    formatUtcDateTime
} from '../utils/dateTime.js';
import { validateDiscordId } from '../utils/validateDiscordId.js';

export function createAvailabilityService(availabilityRepository) {
    function addAvailability(discordGuildId, start, end, createdByDiscordId) {
        validateDiscordId(discordGuildId, 'discordGuildId');
        validateDiscordId(createdByDiscordId, 'createdByDiscordId');

        const timezone = availabilityRepository.getTimezone(discordGuildId);

        const startsAt = localDateTimeToUtc(start, timezone);
        const endsAt = localDateTimeToUtc(end, timezone);

        if (Date.parse(startsAt) >= Date.parse(endsAt)) {
            throw new Error('availability.errors.end_before_start');
        }

        const existingSlots = availabilityRepository.findActiveByGuild(discordGuildId);

        if (hasOverlap(existingSlots, startsAt, endsAt)) {
            throw new Error('availability.errors.overlap_existing');
        }

        const slot = availabilityRepository.create(
            discordGuildId,
            startsAt,
            endsAt,
            createdByDiscordId
        );

        return formatSlot(slot, timezone);
    }

    function addMultipleAvailability(discordGuildId, entries, createdByDiscordId) {
        validateDiscordId(discordGuildId, 'discordGuildId');
        validateDiscordId(createdByDiscordId, 'createdByDiscordId');

        if (!Array.isArray(entries) || entries.length === 0) {
            throw new Error('availability.errors.no_slots');
        }

        const timezone = availabilityRepository.getTimezone(discordGuildId);
        const existingSlots = availabilityRepository.findActiveByGuild(discordGuildId);

        const newSlots = entries.map((entry, index) => {
            const startsAt = localDateTimeToUtc(entry.start, timezone);
            const endsAt = localDateTimeToUtc(entry.end, timezone);

            if (Date.parse(startsAt) >= Date.parse(endsAt)) {
                throw new Error(
                    `availability.errors.line_end_before_start:${index + 1}`
                );
            }

            return { startsAt, endsAt };
        });

        for (let i = 0; i < newSlots.length; i++) {
            const otherSlots = [
                ...existingSlots,
                ...newSlots.slice(0, i)
            ];

            if (hasOverlap(otherSlots, newSlots[i].startsAt, newSlots[i].endsAt)) {
                throw new Error(
                    `availability.errors.line_overlap:${i + 1}`
                );
            }
        }

        const createdSlots = availabilityRepository.createMultiple(
            discordGuildId,
            newSlots,
            createdByDiscordId
        );

        return createdSlots.map(slot => formatSlot(slot, timezone));
    }

    function editAvailability(discordGuildId, slotId, start, end) {
        validateDiscordId(discordGuildId, 'discordGuildId');
        validateSlotId(slotId);

        if (start === undefined && end === undefined) {
            throw new Error('availability.errors.missing_new_time');
        }

        const currentSlot = availabilityRepository.findActiveById(
            discordGuildId,
            slotId
        );

        if (!currentSlot) return null;

        if (availabilityRepository.isReserved(slotId)) {
            throw new Error('availability.errors.reserved_edit');
        }

        const timezone = availabilityRepository.getTimezone(discordGuildId);

        const startsAt = start === undefined
            ? currentSlot.startsAt
            : localDateTimeToUtc(start, timezone);

        const endsAt = end === undefined
            ? currentSlot.endsAt
            : localDateTimeToUtc(end, timezone);

        if (Date.parse(startsAt) >= Date.parse(endsAt)) {
            throw new Error('availability.errors.end_before_start');
        }

        const otherSlots = availabilityRepository
            .findActiveByGuild(discordGuildId)
            .filter(slot => slot.id !== slotId);

        if (hasOverlap(otherSlots, startsAt, endsAt)) {
            throw new Error('availability.errors.overlap_edit');
        }

        const updatedSlot = availabilityRepository.update(
            discordGuildId,
            slotId,
            startsAt,
            endsAt
        );

        if (!updatedSlot) {
            throw new Error('availability.errors.update_failed');
        }

        return formatSlot(updatedSlot, timezone);
    }

    function removeAvailability(discordGuildId, slotId) {
        validateDiscordId(discordGuildId, 'discordGuildId');

        if (!Number.isSafeInteger(slotId) || slotId < 1) {
            throw new TypeError('availability.errors.invalid_slot_id');
        }

        const slot = availabilityRepository.findActiveById(
            discordGuildId,
            slotId
        );

        if (!slot) return false;

        if (availabilityRepository.isReserved(slotId)) {
            throw new Error('availability.errors.reserved_remove');
        }

        return availabilityRepository.deactivate(discordGuildId, slotId);
    }

    function listAvailability(discordGuildId) {
        validateDiscordId(discordGuildId, 'discordGuildId');

        const timezone = availabilityRepository.getTimezone(discordGuildId);
        const slots = availabilityRepository.findActiveByGuild(discordGuildId);

        return {
            timezone,
            slots: slots.map(slot => ({
                ...slot,
                startsAtFormatted: formatUtcDateTime(slot.startsAt, timezone),
                endsAtFormatted: formatUtcDateTime(slot.endsAt, timezone)
            }))
        };
    }

    function validateSlotId(slotId) {
        if (!Number.isSafeInteger(slotId) || slotId < 1) {
            throw new TypeError('availability.errors.invalid_slot_id');
        }
    }

    function hasOverlap(slots, startsAt, endsAt) {
        const newStart = Date.parse(startsAt);
        const newEnd = Date.parse(endsAt);

        return slots.some(slot =>
            Date.parse(slot.startsAt) < newEnd &&
            Date.parse(slot.endsAt) > newStart
        );
    }

    function formatSlot(slot, timezone) {
        return {
            ...slot,
            startsAtFormatted: formatUtcDateTime(slot.startsAt, timezone),
            endsAtFormatted: formatUtcDateTime(slot.endsAt, timezone)
        };
    }

    return {
        addAvailability,
        addMultipleAvailability,
        editAvailability,
        removeAvailability,
        listAvailability
    };
}