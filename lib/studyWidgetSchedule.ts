import { nextRolloverMs } from './ankiState';

/** A foreground change waits this long for the next one, so an import writes the widget once. */
export const STUDY_WIDGET_SETTLE_MS = 4000;

export interface StudyWidgetSchedulerDeps {
    update: () => void;
    /** The learner is on the study screen: reading the counts now could hold up a grade. */
    studyActive: () => boolean;
    rolloverHour: () => number;
    now?: () => number;
}

/**
 * When the widget is written. The widget cannot be seen while the app is open, so the write that
 * matters is the one on the way to the home screen, and that one is immediate. Card answers and
 * undo ask for nothing at all: leaving the app carries them. Changes made elsewhere (an import, an
 * edit, a setting, a sync round) settle for a few seconds first and never run over the study screen.
 */
export class StudyWidgetScheduler {
    private settle: ReturnType<typeof setTimeout> | null = null;
    private rollover: ReturnType<typeof setTimeout> | null = null;
    private readonly now: () => number;

    constructor(private readonly deps: StudyWidgetSchedulerDeps) {
        this.now = deps.now ?? Date.now;
    }

    /** Something the widget shows may have changed while the app is open. */
    changed(): void {
        if (this.settle) clearTimeout(this.settle);
        this.settle = setTimeout(() => {
            this.settle = null;
            if (this.deps.studyActive()) return;
            this.deps.update();
        }, STUDY_WIDGET_SETTLE_MS);
    }

    /** The app is leaving the screen; iOS suspends it a few seconds from now. */
    leaving(): void {
        this.stop();
        this.deps.update();
    }

    /** The app is on screen: watch for the day turning under it. */
    entered(): void {
        this.changed();
        if (this.rollover) clearTimeout(this.rollover);
        const now = this.now();
        this.rollover = setTimeout(() => {
            this.rollover = null;
            this.entered();
        }, Math.max(1000, nextRolloverMs(now, this.deps.rolloverHour()) - now + 1000));
    }

    stop(): void {
        if (this.settle) clearTimeout(this.settle);
        if (this.rollover) clearTimeout(this.rollover);
        this.settle = null;
        this.rollover = null;
    }
}
