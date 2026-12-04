/**
 * The study pet ("çalışma arkadaşı"): the one animal the Kronometre shows, chosen by the learner
 * from 20 pixel-art animals in 5 versions each, with an optional party hat and a medical accessory.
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

/** Party hats, in the order of `PET_HATS` (purple, blue, pink, green, red). */
export const PET_HAT_COLORS = [
    { tr: 'Mor şapka', en: 'Purple hat' },
    { tr: 'Mavi şapka', en: 'Blue hat' },
    { tr: 'Pembe şapka', en: 'Pink hat' },
    { tr: 'Yeşil şapka', en: 'Green hat' },
    { tr: 'Kırmızı şapka', en: 'Red hat' },
] as const;

/**
 * Medical accessories worn on top of the sprite (drawn in `components/pet/PetAccessory.tsx`), one
 * per place: round the neck, on the face, on the head. The head is also where a party hat goes.
 */
export const PET_ACCESSORIES = [
    { id: 'stethoscope', tr: 'Steteskop', en: 'Stethoscope', slot: 'neck' },
    { id: 'glasses', tr: 'Gözlük', en: 'Glasses', slot: 'face' },
    { id: 'headMirror', tr: 'Alın aynası', en: 'Head mirror', slot: 'head' },
    { id: 'surgicalCap', tr: 'Cerrahi bone', en: 'Surgical cap', slot: 'head' },
    { id: 'nurseCap', tr: 'Hemşire şapkası', en: 'Nurse cap', slot: 'head' },
] as const;
export type PetAccessory = typeof PET_ACCESSORIES[number]['id'];
export type PetAccessorySlot = typeof PET_ACCESSORIES[number]['slot'];

const SLOT_OF = new Map<string, PetAccessorySlot>(PET_ACCESSORIES.map((item) => [item.id, item.slot]));
export const accessorySlot = (accessory: PetAccessory): PetAccessorySlot => SLOT_OF.get(accessory)!;
const onHead = (accessory: PetAccessory) => accessorySlot(accessory) === 'head';

export interface StudyPet {
    animal: PetAnimal;
    version: PetVersion;
    /** Index into the party hats, or null for none. */
    hat: number | null;
    /** At most one per place, in the order of `PET_ACCESSORIES`. */
    accessories: PetAccessory[];
}

/** What the Kronometre shows before the learner picks: the panda it always had. */
export const DEFAULT_STUDY_PET: StudyPet = { animal: 'panda', version: 1, hat: null, accessories: [] };

/** One accessory per place (the later wins), in the order of `PET_ACCESSORIES`; a head accessory takes the hat off. */
function settle(hat: number | null, wanted: PetAccessory[]): Pick<StudyPet, 'hat' | 'accessories'> {
    const bySlot = new Map<PetAccessorySlot, PetAccessory>();
    for (const accessory of wanted) bySlot.set(accessorySlot(accessory), accessory);
    const accessories = PET_ACCESSORIES.map((item) => item.id).filter((id) => bySlot.get(accessorySlot(id)) === id);
    return { hat: accessories.some(onHead) ? null : hat, accessories };
}

/** Puts an accessory on, or takes it off if it is on; it replaces whatever sat in its place. */
export function togglePetAccessory(pet: StudyPet, accessory: PetAccessory): StudyPet {
    if (pet.accessories.includes(accessory)) return { ...pet, accessories: pet.accessories.filter((item) => item !== accessory) };
    return { ...pet, ...settle(pet.hat, [...pet.accessories, accessory]) };
}

/** Chooses a party hat (or none); a hat takes a head accessory off. */
export function choosePetHat(pet: StudyPet, hat: number | null): StudyPet {
    return { ...pet, hat, accessories: hat === null ? pet.accessories : pet.accessories.filter((item) => !onHead(item)) };
}

const ANIMAL_IDS = new Set<string>(PET_ANIMALS.map((animal) => animal.id));
const ACCESSORY_IDS = new Set<string>(PET_ACCESSORIES.map((accessory) => accessory.id));

export function isPetAnimal(value: unknown): value is PetAnimal {
    return typeof value === 'string' && ANIMAL_IDS.has(value);
}

/** A stored or restored choice made usable, or null when there is no valid animal in it. */
export function normalizeStudyPet(value: unknown): StudyPet | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    if (!isPetAnimal(raw.animal)) return null;
    const version = Math.round(Number(raw.version));
    const hat = raw.hat === null || raw.hat === undefined ? null : Math.round(Number(raw.hat));
    const accessories = Array.isArray(raw.accessories)
        ? raw.accessories.filter((item): item is PetAccessory => typeof item === 'string' && ACCESSORY_IDS.has(item))
        : [];
    return {
        animal: raw.animal,
        version: (PET_VERSIONS as readonly number[]).includes(version) ? version as PetVersion : 1,
        ...settle(hat !== null && Number.isInteger(hat) && hat >= 0 && hat < PET_HAT_COLORS.length ? hat : null, accessories),
    };
}

/**
 * The pet as it can be drawn: an animal drawn with its own hat cannot wear another one or a head
 * accessory, and a head accessory takes the hat's place.
 */
export function wearablePet(pet: StudyPet, hatless: (animal: PetAnimal) => boolean): StudyPet {
    if (hatless(pet.animal)) return { ...pet, ...settle(pet.hat, pet.accessories) };
    return { ...pet, hat: null, accessories: settle(null, pet.accessories).accessories.filter((item) => !onHead(item)) };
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
