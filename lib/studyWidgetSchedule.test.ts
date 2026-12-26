import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STUDY_WIDGET_SETTLE_MS, StudyWidgetScheduler } from './studyWidgetSchedule';

const NOON = new Date(2026, 11, 26, 12).getTime();

function setup(studying = false) {
    const update = vi.fn();
    const state = { studying };
    const scheduler = new StudyWidgetScheduler({ update, studyActive: () => state.studying, rolloverHour: () => 4 });
    return { update, state, scheduler };
}

describe('study widget schedule', () => {
    beforeEach(() => { vi.useFakeTimers({ now: NOON }); });
    afterEach(() => { vi.useRealTimers(); });

    it('writes once after a burst of changes', () => {
        const { update, scheduler } = setup();
        for (let i = 0; i < 20; i += 1) {
            scheduler.changed();
            vi.advanceTimersByTime(500);
        }
        expect(update).not.toHaveBeenCalled();
        vi.advanceTimersByTime(STUDY_WIDGET_SETTLE_MS);
        expect(update).toHaveBeenCalledTimes(1);
    });

    it('never reads the counts over the study screen, and catches up on leaving', () => {
        const { update, scheduler } = setup(true);
        scheduler.changed();
        vi.advanceTimersByTime(STUDY_WIDGET_SETTLE_MS * 5);
        expect(update).not.toHaveBeenCalled();
        scheduler.leaving();
        expect(update).toHaveBeenCalledTimes(1);
    });

    it('writes at once on leaving and leaves no timer behind', () => {
        const { update, scheduler } = setup();
        scheduler.entered();
        scheduler.changed();
        scheduler.leaving();
        expect(update).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('writes again when the study day turns while the app stays open', () => {
        const { update, scheduler } = setup();
        scheduler.entered();
        vi.advanceTimersByTime(STUDY_WIDGET_SETTLE_MS);
        expect(update).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(new Date(2026, 11, 27, 4).getTime() - Date.now() + 1000 + STUDY_WIDGET_SETTLE_MS);
        expect(update).toHaveBeenCalledTimes(2);
    });
});
