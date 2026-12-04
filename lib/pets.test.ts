import { describe, expect, it } from 'vitest';
import {
    choosePetHat,
    DEFAULT_STUDY_PET,
    PET_ANIMALS,
    normalizeStudyPet,
    petCaption,
    petFrameFallback,
    petGoalReached,
    petMood,
    steppedPet,
    togglePetAccessory,
    wearablePet,
    type PetFrameKind,
} from './pets';
import { normalizeStopwatchPrefs } from './stopwatch';

const tr = (text: string) => text;

describe('study pet choice', () => {
    it('keeps a valid choice and repairs broken fields', () => {
        expect(normalizeStudyPet({ animal: 'fox', version: 3, hat: 2, accessories: ['glasses', 'stethoscope'] }))
            .toEqual({ animal: 'fox', version: 3, hat: 2, accessories: ['stethoscope', 'glasses'] });
        expect(normalizeStudyPet({ animal: 'fox', version: 9, hat: 7, accessories: ['crown', 3] }))
            .toEqual({ animal: 'fox', version: 1, hat: null, accessories: [] });
        expect(normalizeStudyPet({ animal: 'fox', version: '2', hat: 1.4, accessories: 'glasses' }))
            .toEqual({ animal: 'fox', version: 2, hat: 1, accessories: [] });
    });

    it('keeps one accessory per place, and no hat under a head accessory', () => {
        expect(normalizeStudyPet({ animal: 'fox', version: 1, hat: 0, accessories: ['nurseCap', 'surgicalCap', 'glasses'] }))
            .toEqual({ animal: 'fox', version: 1, hat: null, accessories: ['glasses', 'surgicalCap'] });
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
        const first = { animal: PET_ANIMALS[0].id, version: 3 as const, hat: 1, accessories: ['glasses' as const] };
        expect(steppedPet(first, 1)).toEqual({ ...first, animal: PET_ANIMALS[1].id });
        expect(steppedPet(first, -1).animal).toBe(PET_ANIMALS[PET_ANIMALS.length - 1].id);
        expect(steppedPet(steppedPet(first, -1), 1)).toEqual(first);
    });

    it('is stored with the stopwatch preferences and survives a restore', () => {
        expect(normalizeStopwatchPrefs({}).pet).toBeUndefined();
        expect(normalizeStopwatchPrefs({ pet: { animal: 'dragon' } }).pet).toBeUndefined();
        expect(normalizeStopwatchPrefs({ pet: { animal: 'koala', version: 4, hat: null, accessories: ['stethoscope'] } }).pet)
            .toEqual({ animal: 'koala', version: 4, hat: null, accessories: ['stethoscope'] });
    });
});

describe('what the pet can wear', () => {
    const hatless = (animal: string) => animal !== 'giraffe';
    const bear = { animal: 'bear' as const, version: 1 as const, hat: null, accessories: [] };

    it('wears a hat with a stethoscope and glasses', () => {
        const pet = togglePetAccessory(togglePetAccessory(choosePetHat(bear, 0), 'stethoscope'), 'glasses');
        expect(pet).toMatchObject({ hat: 0, accessories: ['stethoscope', 'glasses'] });
        expect(wearablePet(pet, hatless)).toEqual(pet);
    });

    it('swaps what sits in the same place, and takes an accessory off on a second tap', () => {
        const capped = togglePetAccessory(bear, 'surgicalCap');
        expect(togglePetAccessory(capped, 'nurseCap').accessories).toEqual(['nurseCap']);
        expect(togglePetAccessory(capped, 'surgicalCap').accessories).toEqual([]);
    });

    it('lets a head accessory and a party hat take each other’s place', () => {
        const hatted = choosePetHat(bear, 2);
        const capped = togglePetAccessory(hatted, 'headMirror');
        expect(capped).toMatchObject({ hat: null, accessories: ['headMirror'] });
        expect(choosePetHat(capped, 1)).toMatchObject({ hat: 1, accessories: [] });
    });

    it('puts nothing on the head of an animal drawn with its own hat', () => {
        expect(wearablePet({ animal: 'giraffe', version: 1, hat: 2, accessories: ['glasses', 'nurseCap'] }, hatless))
            .toMatchObject({ hat: null, accessories: ['glasses'] });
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
