/**
 * The study pet ("çalışma arkadaşı"): the one animal the Kronometre shows, chosen by the learner
 * from 20 pixel-art animals in 5 versions each, with medical accessories to wear.
 * Pure data and rules only; the sprites are `components/pet/petAssets.ts`, the drawing
 * `components/pet/`. The choice is stored with the stopwatch preferences (`StopwatchPrefs.pet`).
 */

export const PET_ANIMALS = [
    { id: 'panda', tr: 'Panda', en: 'Panda' },
    { id: 'bear', tr: 'Ayı', en: 'Bear' },
    { id: 'bunny', tr: 'Tavşan', en: 'Bunny' },
    { id: 'hamster', tr: 'Hamster', en: 'Hamster' },
    { id: 'mouse', tr: 'Fare', en: 'Mouse' },
    { id: 'monkey', tr: 'Maymun', en: 'Monkey' },
    { id: 'pig', tr: 'Domuzcuk', en: 'Piglet' },
    { id: 'koala', tr: 'Koala', en: 'Koala' },
    { id: 'fox', tr: 'Tilki', en: 'Fox' },
    { id: 'sloth', tr: 'Tembel hayvan', en: 'Sloth' },
    { id: 'deer', tr: 'Geyik', en: 'Deer' },
    { id: 'sheep', tr: 'Kuzu', en: 'Lamb' },
    { id: 'penguin', tr: 'Penguen', en: 'Penguin' },
    { id: 'cow', tr: 'İnek', en: 'Cow' },
    { id: 'redpanda', tr: 'Kızıl panda', en: 'Red panda' },
    { id: 'hippo', tr: 'Su aygırı', en: 'Hippo' },
    { id: 'squirrel', tr: 'Sincap', en: 'Squirrel' },
    { id: 'lion', tr: 'Aslan', en: 'Lion' },
    { id: 'capybara', tr: 'Kapibara', en: 'Capybara' },
    { id: 'giraffe', tr: 'Zürafa', en: 'Giraffe' },
] as const;

export type PetAnimal = typeof PET_ANIMALS[number]['id'];
export const PET_VERSIONS = [1, 2, 3, 4, 5] as const;
export type PetVersion = typeof PET_VERSIONS[number];

/**
 * Medical accessories worn on top of the sprite (drawn in `components/pet/accessoryArt.ts`), one
 * per place: round the neck, over the eyes, over the mouth, on the head.
 */
export const PET_ACCESSORIES = [
    { id: 'stethoscope', tr: 'Steteskop', en: 'Stethoscope', slot: 'neck' },
    { id: 'idBadge', tr: 'Yaka kartı', en: 'ID badge', slot: 'neck' },
    { id: 'glasses', tr: 'Gözlük', en: 'Glasses', slot: 'eyes' },
    { id: 'surgicalMask', tr: 'Cerrahi maske', en: 'Surgical mask', slot: 'mouth' },
    { id: 'surgicalCap', tr: 'Cerrahi bone', en: 'Surgical cap', slot: 'head' },
    { id: 'headMirror', tr: 'Alın aynası', en: 'Head mirror', slot: 'head' },
    { id: 'headLamp', tr: 'Kafa lambası', en: 'Headlamp', slot: 'head' },
] as const;
export type PetAccessory = typeof PET_ACCESSORIES[number]['id'];
export type PetAccessorySlot = typeof PET_ACCESSORIES[number]['slot'];

const SLOT_OF = new Map<string, PetAccessorySlot>(PET_ACCESSORIES.map((item) => [item.id, item.slot]));
export const accessorySlot = (accessory: PetAccessory): PetAccessorySlot => SLOT_OF.get(accessory)!;

export interface StudyPet {
    animal: PetAnimal;
    version: PetVersion;
    /** At most one per place, in the order of `PET_ACCESSORIES`. */
    accessories: PetAccessory[];
}

/** What the Kronometre shows before the learner picks: the panda it always had. */
export const DEFAULT_STUDY_PET: StudyPet = { animal: 'panda', version: 1, accessories: [] };

/** One accessory per place (the later wins), in the order of `PET_ACCESSORIES`. */
function settle(wanted: readonly PetAccessory[]): PetAccessory[] {
    const bySlot = new Map<PetAccessorySlot, PetAccessory>();
    for (const accessory of wanted) bySlot.set(accessorySlot(accessory), accessory);
    return PET_ACCESSORIES.map((item) => item.id).filter((id) => bySlot.get(accessorySlot(id)) === id);
}

/** Puts an accessory on, or takes it off if it is on; it replaces whatever sat in its place. */
export function togglePetAccessory(pet: StudyPet, accessory: PetAccessory): StudyPet {
    if (pet.accessories.includes(accessory)) return { ...pet, accessories: pet.accessories.filter((item) => item !== accessory) };
    return { ...pet, accessories: settle([...pet.accessories, accessory]) };
}

const ANIMAL_IDS = new Set<string>(PET_ANIMALS.map((animal) => animal.id));
const ACCESSORY_IDS = new Set<string>(PET_ACCESSORIES.map((accessory) => accessory.id));

export function isPetAnimal(value: unknown): value is PetAnimal {
    return typeof value === 'string' && ANIMAL_IDS.has(value);
}

/**
 * A stored or restored choice made usable, or null when there is no valid animal in it. What is no
 * longer offered (the party hats, the nurse cap) is dropped.
 */
export function normalizeStudyPet(value: unknown): StudyPet | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    if (!isPetAnimal(raw.animal)) return null;
    const version = Math.round(Number(raw.version));
    const accessories = Array.isArray(raw.accessories)
        ? raw.accessories.filter((item): item is PetAccessory => typeof item === 'string' && ACCESSORY_IDS.has(item))
        : [];
    return {
        animal: raw.animal,
        version: (PET_VERSIONS as readonly number[]).includes(version) ? version as PetVersion : 1,
        accessories: settle(accessories),
    };
}

/** The accessories' names, for a row that shows the choice. */
export function petAccessoryNames(pet: StudyPet, l: (tr: string, en: string) => string): string[] {
    return PET_ACCESSORIES.filter((item) => pet.accessories.includes(item.id)).map((item) => l(item.tr, item.en));
}

export type PetFrameKind = 'base' | 'blink' | 'wave' | 'love' | 'sleep';

/** The frame to draw when `kind` was not drawn for this pet: closed eyes stand in for love and sleep. */
export function petFrameFallback(kind: PetFrameKind, has: (kind: PetFrameKind) => boolean): PetFrameKind {
    if (has(kind)) return kind;
    if ((kind === 'love' || kind === 'sleep') && has('blink')) return 'blink';
    return 'base';
}

export function petAnimalName(animal: PetAnimal, l: (tr: string, en: string) => string): string {
    const entry = PET_ANIMALS.find((item) => item.id === animal);
    return entry ? l(entry.tr, entry.en) : animal;
}

/**
 * What the pet does on the Kronometre, from the stopwatch: asleep before any study today, awake
 * while studying or after, and celebrating once the daily goal is reached.
 */
export type PetMood = 'asleep' | 'awake' | 'studying' | 'proud';

export function petGoalReached(todayStudyMs: number, goalMinutes: number): boolean {
    return goalMinutes > 0 && todayStudyMs >= goalMinutes * 60_000;
}

/** `studying` is a running stopwatch outside a break; on a break the pet rests with the learner. */
export function petMood(todayStudyMs: number, studying: boolean, goalMinutes: number): PetMood {
    if (studying) return 'studying';
    if (todayStudyMs <= 0) return 'asleep';
    return petGoalReached(todayStudyMs, goalMinutes) ? 'proud' : 'awake';
}

/** The line under the pet on the Kronometre's Today. */
export function petCaption(mood: PetMood, animal: PetAnimal, l: (tr: string, en: string) => string): string {
    const name = petAnimalName(animal, l);
    switch (mood) {
        case 'asleep': return l('Henüz çalışman yok', 'No study yet today');
        case 'studying': return l(`${name} seninle çalışıyor`, `${name} is studying with you`);
        case 'proud': return l('Günlük hedefe ulaştın', 'Daily goal reached');
        default: return l('Hedefe doğru ilerliyorsun', 'On your way to the goal');
    }
}

/** The animal `step` places before (-1) or after (+1) the chosen one, wrapping round the list. */
export function steppedPet(pet: StudyPet, step: -1 | 1): StudyPet {
    const index = Math.max(0, PET_ANIMALS.findIndex((animal) => animal.id === pet.animal));
    const next = PET_ANIMALS[(index + step + PET_ANIMALS.length) % PET_ANIMALS.length];
    return { ...pet, animal: next.id };
}
