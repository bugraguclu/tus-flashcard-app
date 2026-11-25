import { beforeEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ get: vi.fn(), request: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-notifications', () => ({
    IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
    getPermissionsAsync: h.get, requestPermissionsAsync: h.request, setNotificationHandler: vi.fn(),
}));
vi.mock('./studyReminderSchedule', () => ({ STUDY_REMINDER_KIND: 'study', isStudyReminderData: vi.fn(), getDueReviewCountAt: vi.fn(), studyReminderCopy: vi.fn(), studyReminderDates: vi.fn(), studyReminderTime: vi.fn() }));
import { getStudyNotificationPermission, requestStudyNotificationPermission, ensureDefaultStudyNotificationPermission } from './studyNotifications';
const provisional = { granted: true, canAskAgain: true, ios: { status: 3, allowsAlert: true } };
const authorized = { granted: true, canAskAgain: true, ios: { status: 2, allowsAlert: true } };
beforeEach(() => { h.get.mockReset().mockResolvedValue(provisional); h.request.mockReset().mockResolvedValue(authorized); });
it('distinguishes provisional quiet delivery from permission for banners even when allowsAlert is true', async () => {
    expect(await getStudyNotificationPermission()).toEqual({ state: 'limited', allowsAlert: false, canAskAgain: true });
});
it('requests explicit alert authorization from provisional permission after a user action', async () => {
    expect(await requestStudyNotificationPermission()).toEqual({ state: 'granted', allowsAlert: true, canAskAgain: true });
    expect(h.request).toHaveBeenCalledWith({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
});
it('keeps startup quiet when provisional authorization already exists', async () => {
    expect((await ensureDefaultStudyNotificationPermission()).state).toBe('limited');
    expect(h.request).not.toHaveBeenCalled();
});
it('does not reprompt an authorized user or a user who denied permission', async () => {
    h.get.mockResolvedValue(authorized);
    expect((await requestStudyNotificationPermission()).state).toBe('granted');
    h.get.mockResolvedValue({ granted: false, canAskAgain: false, ios: { status: 1, allowsAlert: false } });
    expect((await requestStudyNotificationPermission()).state).toBe('denied');
    expect(h.request).not.toHaveBeenCalled();
});
