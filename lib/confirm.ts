import { Alert, Platform } from 'react-native';
import { translateActive } from './i18n';
import { noteInterruption } from './interruptions';
import { userFacingDialogText } from './userFacingError';

export interface ConfirmOptions {
    /** Style the confirm action as destructive (red) — for delete/overwrite actions. */
    destructive?: boolean;
    /** The confirm button's own verb ("Clear", "Delete"); "OK" when left out. */
    confirmLabel?: string;
}

/** A dialog request handed to the web DialogHost (see components/DialogHost.tsx). */
export interface DialogRequest {
    kind: 'confirm' | 'alert' | 'choice' | 'options';
    title: string;
    message: string;
    destructive: boolean;
    acceptLabel?: string;
    cancelLabel?: string;
    /** Display a choice's actions one per row, with the alternate action first. */
    stacked?: boolean;
    /** Runs when the user confirms (confirm) or dismisses (alert). */
    onAccept?: () => void;
    /** Runs when the user selects the alternate action in a choice dialog, or cancels. */
    onCancel?: () => void;
    /** An options dialog's actions, in order; Cancel follows them. */
    options?: string[];
    /** Runs with the index of the action chosen in an options dialog. */
    onOption?: (index: number) => void;
}

type DialogHandler = (request: DialogRequest) => void;
let webHandler: DialogHandler | null = null;

/**
 * Register the web dialog host. Native intentionally uses Apple's alert surface so dialogs can
 * appear safely above form sheets and nested modals.
 */
export function registerDialogHost(handler: DialogHandler): () => void {
    webHandler = handler;
    return () => {
        if (webHandler === handler) webHandler = null;
    };
}

/**
 * Cross-platform confirm dialog. Web uses the mounted app-styled host; iPhone uses the native,
 * accessible Apple alert surface. Both paths receive sanitized text: diagnostics are replaced,
 * but a long message the app wrote is shown whole (`userFacingDialogText`).
 */
export function confirm(
    title: string,
    message: string,
    onConfirm: () => void,
    options: ConfirmOptions = {},
): void {
    noteInterruption();
    const safeMessage = userFacingDialogText(message);
    if (webHandler) {
        webHandler({ kind: 'confirm', title, message: safeMessage, destructive: !!options.destructive, acceptLabel: options.confirmLabel, onAccept: onConfirm });
        return;
    }

    if (Platform.OS === 'web') {
        if (window.confirm(`${title}\n${safeMessage}`)) {
            onConfirm();
        }
        return;
    }

    Alert.alert(title, safeMessage, [
        { text: translateActive('common.cancel'), style: 'cancel' },
        { text: options.confirmLabel ?? translateActive('common.ok'), style: options.destructive ? 'destructive' : 'default', onPress: onConfirm },
    ]);
}

/** Promise variant for workflows that must not start until the user explicitly accepts. */
export function confirmAsync(
    title: string,
    message: string,
    options: ConfirmOptions = {},
): Promise<boolean> {
    noteInterruption();
    const safeMessage = userFacingDialogText(message);
    return new Promise((resolve) => {
        let settled = false;
        const finish = (accepted: boolean) => {
            if (settled) return;
            settled = true;
            resolve(accepted);
        };

        if (webHandler) {
            webHandler({
                kind: 'confirm',
                title,
                message: safeMessage,
                destructive: !!options.destructive,
                acceptLabel: options.confirmLabel,
                onAccept: () => finish(true),
                onCancel: () => finish(false),
            });
            return;
        }

        if (Platform.OS === 'web') {
            finish(window.confirm(`${title}\n${safeMessage}`));
            return;
        }

        Alert.alert(
            title,
            safeMessage,
            [
                { text: translateActive('common.cancel'), style: 'cancel', onPress: () => finish(false) },
                { text: options.confirmLabel ?? translateActive('common.ok'), style: options.destructive ? 'destructive' : 'default', onPress: () => finish(true) },
            ],
            { cancelable: true, onDismiss: () => finish(false) },
        );
    });
}

/**
 * Cross-platform dialog with several labelled actions and Cancel, like Anki's askUserDialog with
 * a Cancel button. Resolves to the chosen action's index, or null for Cancel or a dismissal.
 */
export function chooseOption(title: string, message: string, options: readonly string[]): Promise<number | null> {
    noteInterruption();
    const safeMessage = userFacingDialogText(message);
    return new Promise((resolve) => {
        let settled = false;
        const finish = (choice: number | null) => {
            if (settled) return;
            settled = true;
            resolve(choice);
        };

        if (webHandler) {
            webHandler({
                kind: 'options',
                title,
                message: safeMessage,
                destructive: false,
                options: [...options],
                stacked: true,
                onOption: finish,
                onCancel: () => finish(null),
            });
            return;
        }

        if (Platform.OS === 'web') {
            finish(window.confirm(`${title}\n${safeMessage}\n\n${options[0] ?? ''}`) ? 0 : null);
            return;
        }

        Alert.alert(
            title,
            safeMessage,
            [
                ...options.map((text, index) => ({ text, onPress: () => finish(index) })),
                { text: translateActive('common.cancel'), style: 'cancel' as const, onPress: () => finish(null) },
            ],
            { cancelable: true, onDismiss: () => finish(null) },
        );
    });
}

/** Cross-platform alert (info only, no yes/no). */
export function alert(title: string, message: string, onDismiss?: () => void): void {
    noteInterruption();
    const safeMessage = userFacingDialogText(message);
    if (webHandler) {
        webHandler({ kind: 'alert', title, message: safeMessage, destructive: false, onAccept: onDismiss });
        return;
    }

    if (Platform.OS === 'web') {
        window.alert(`${title}\n${safeMessage}`);
        onDismiss?.();
        return;
    }

    Alert.alert(title, safeMessage, onDismiss ? [{ text: translateActive('common.ok'), onPress: onDismiss }] : undefined);
}

/**
 * Cross-platform two-action dialog with explicit labels. Returns true for the primary action.
 * Unlike confirm(), neither action is an implicit dismissal, so callers can model choices such
 * as Anki's Continue/Finish Timebox checkpoint without relabelling Cancel/OK.
 */
export function choose(
    title: string,
    message: string,
    primaryLabel: string,
    alternateLabel: string,
    options: { stacked?: boolean } = {},
): Promise<boolean> {
    noteInterruption();
    const safeMessage = userFacingDialogText(message);

    return new Promise((resolve) => {
        if (webHandler) {
            webHandler({
                kind: 'choice',
                title,
                message: safeMessage,
                destructive: false,
                acceptLabel: primaryLabel,
                cancelLabel: alternateLabel,
                stacked: options.stacked,
                onAccept: () => resolve(true),
                onCancel: () => resolve(false),
            });
            return;
        }

        if (Platform.OS === 'web') {
            resolve(window.confirm(`${title}\n${safeMessage}`));
            return;
        }

        const buttons = [
            { text: primaryLabel, onPress: () => resolve(true) },
            { text: alternateLabel, onPress: () => resolve(false) },
        ];
        Alert.alert(title, safeMessage, options.stacked ? buttons.reverse() : buttons, { cancelable: false });
    });
}
