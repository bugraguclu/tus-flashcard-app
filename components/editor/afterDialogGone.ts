import { Platform } from 'react-native';

/** iOS keeps a transparent modal layer alive while a dialog is dismissed. */
const IOS_DISMISSAL_MS = 180;
/** The web dialog fades for 250 ms; past this it is taken as stuck and no longer waited for. */
const WEB_WAIT_LIMIT_MS = 1_000;
const WEB_POLL_MS = 16;

/**
 * Runs `action` once a dialog that has just been told to close no longer stands between the app
 * and the field. On the web the leaving dialog still holds the focus and takes it back from
 * whatever asks for it, so a formatting command run at once left the field without a caret and
 * the next words typed went nowhere.
 */
export function afterDialogGone(action: () => void): void {
    if (Platform.OS !== 'web') {
        setTimeout(action, Platform.OS === 'ios' ? IOS_DISMISSAL_MS : 0);
        return;
    }
    const givenUpAt = Date.now() + WEB_WAIT_LIMIT_MS;
    const poll = () => {
        if (document.querySelector('[aria-modal="true"]') && Date.now() < givenUpAt) setTimeout(poll, WEB_POLL_MS);
        else action();
    };
    setTimeout(poll, 0);
}
