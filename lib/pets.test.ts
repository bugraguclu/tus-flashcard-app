import { describe, expect, it } from 'vitest';
import {
    DEFAULT_STUDY_PET,
    PET_ANIMALS,
    normalizeStudyPet,
    petCaption,
    petFrameFallback,
    petGoalReached,
    petMood,
    steppedPet,
    togglePetAccessory,
    type PetAccessory,
    type PetFrameKind,
    type StudyPet,
} from './pets';
import { normalizeStopwatchPrefs } from './stopwatch';

const tr = (text: string) => text;

describe('study pet choice', () => {
    it('keeps a valid choice and repairs broken fields', () => {
        expect(normalizeStudyPet({ animal: 'fox', version: 3, accessories: ['glasses', 'stethoscope'] }))
            .toEqual({ animal: 'fox', version: 3, accessories: ['stethoscope', 'glasses'] });
        expect(normalizeStudyPet({ animal: 'fox', version: 9, accessories: ['crown', 3] }))
            .toEqual({ animal: 'fox', version: 1, accessories: [] });
        expect(normalizeStudyPet({ animal: 'fox', version: '2', accessories: 'glasses' }))
            .toEqual({ animal: 'fox', version: 2, accessories: [] });
    });

    it('drops the party hat and the nurse cap an earlier version stored', () => {
        expect(normalizeStudyPet({ animal: 'giraffe', version: 1, hat: 2, accessories: ['nurseCap', 'glasses'] }))
            .toEqual({ animal: 'giraffe', version: 1, accessories: ['glasses'] });
    });

    it('keeps one accessory per place', () => {
        expect(normalizeStudyPet({ animal: 'fox', version: 1, accessories: ['headLamp', 'surgicalCap', 'idBadge', 'stethoscope', 'surgicalMask'] }))
            .toEqual({ animal: 'fox', version: 1, accessories: ['stethoscope', 'surgicalMask', 'surgicalCap'] });
    });

    it('has no choice without a known animal', () => {
        expect(normalizeStudyPet(null)).toBeNull();
        expect(normalizeStudyPet('panda')).toBeNull();
        expect(normalizeStudyPet({ animal: 'dragon', version: 1 })).toBeNull();
    });

    it('offers twenty animals with unique ids, the panda first', () => {
        expect(PET_ANIMALS).toHaveLength(20);
        expect(new Set(PET_ANIMALS.map((animal) => animal.id)).size).toBe(20);
        expect(DEFAULT_STUDY_PET.animal).toBe(PET_ANIMALS[0].id);
    });

    it('steps to the previous and next animal round the list, keeping what it wears', () => {
        const first = { animal: PET_ANIMALS[0].id, version: 3 as const, accessories: ['glasses' as const] };
        expect(steppedPet(first, 1)).toEqual({ ...first, animal: PET_ANIMALS[1].id });
        expect(steppedPet(first, -1).animal).toBe(PET_ANIMALS[PET_ANIMALS.length - 1].id);
        expect(steppedPet(steppedPet(first, -1), 1)).toEqual(first);
    });

    it('is stored with the stopwatch preferences and survives a restore', () => {
        expect(normalizeStopwatchPrefs({}).pet).toBeUndefined();
        expect(normalizeStopwatchPrefs({ pet: { animal: 'dragon' } }).pet).toBeUndefined();
        expect(normalizeStopwatchPrefs({ pet: { animal: 'koala', version: 4, accessories: ['stethoscope'] } }).pet)
            .toEqual({ animal: 'koala', version: 4, accessories: ['stethoscope'] });
    });
});

describe('what the pet can wear', () => {
    const bear: StudyPet = { animal: 'bear', version: 1, accessories: [] };

    it('wears one thing in each place at once', () => {
        const items: PetAccessory[] = ['surgicalCap', 'surgicalMask', 'glasses', 'stethoscope'];
        const pet = items.reduce(togglePetAccessory, bear);
        expect(pet.accessories).toEqual(['stethoscope', 'glasses', 'surgicalMask', 'surgicalCap']);
    });

    it('swaps what sits in the same place, and takes an accessory off on a second tap', () => {
        const capped = togglePetAccessory(bear, 'surgicalCap');
        expect(togglePetAccessory(capped, 'headLamp').accessories).toEqual(['headLamp']);
        expect(togglePetAccessory(capped, 'surgicalCap').accessories).toEqual([]);
        expect(togglePetAccessory(togglePetAccessory(bear, 'stethoscope'), 'idBadge').accessories).toEqual(['idBadge']);
    });
});

describe('frames and mood', () => {
    it('stands in closed eyes for a missing love or sleep frame, else the base', () => {
        const has = (kinds: PetFrameKind[]) => (kind: PetFrameKind) => kinds.includes(kind);
        expect(petFrameFallback('love', has(['base', 'blink', 'love']))).toBe('love');
        expect(petFrameFallback('love', has(['base', 'blink']))).toBe('blink');
        expect(petFrameFallback('sleep', has(['base']))).toBe('base');
        expect(petFrameFallback('wave', has(['base', 'blink']))).toBe('base');
    });

    it('sleeps before study, studies along, then celebrates the goal', () => {
        expect(petMood(0, false, 60)).toBe('asleep');
        expect(petMood(0, true, 60)).toBe('studying');
        expect(petMood(30 * 60_000, false, 60)).toBe('awake');
        expect(petMood(60 * 60_000, false, 60)).toBe('proud');
        expect(petMood(60 * 60_000, true, 60)).toBe('studying');
        expect(petMood(10, false, 0)).toBe('awake');
    });

    it('counts the goal reached from today’s study alone, running or not', () => {
        expect(petGoalReached(59 * 60_000, 60)).toBe(false);
        expect(petGoalReached(60 * 60_000, 60)).toBe(true);
        expect(petGoalReached(10, 0)).toBe(false);
    });

    it('says what the pet is doing under it', () => {
        expect(petCaption('asleep', 'panda', tr)).toBe('Henüz çalışman yok');
        expect(petCaption('studying', 'fox', tr)).toBe('Tilki seninle çalışıyor');
        expect(petCaption('proud', 'fox', tr)).toBe('Günlük hedefe ulaştın');
    });
});
