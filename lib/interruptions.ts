/**
 * Counts what has asked for the learner's attention in this run of the app: a dialog, a sheet, a
 * notice. Something that must never follow one (the App Store rating prompt) remembers the count
 * when a study visit begins and stays quiet if it has changed.
 */
let count = 0;

export function noteInterruption(): void {
    count += 1;
}

export function interruptionCount(): number {
    return count;
}
