/** The note editor's hardware keyboard shortcuts, shared by the app and the WebView's bridge script. */

export interface EditorShortcut {
    /** `KeyboardEvent.key`, compared case-insensitively. */
    key: string;
    shift?: boolean;
    alt?: boolean;
    command: string;
    value?: string;
}

/**
 * Hardware-keyboard shortcuts, matched with Cmd (iPad/iPhone keyboards) or Ctrl.
 *
 * The inline toggles, the alignments, undo/redo and the heading levels follow Microsoft Word.
 * Where Word's binding cannot be observed in a WebView — Ctrl+Spacebar for clear formatting, and
 * Word's list shortcuts, which collide with WebKit's own — the widely used editor equivalent is
 * bound instead, and both Word's Ctrl+M/Ctrl+Shift+M and the bracket keys move the indent.
 */
export const EDITOR_SHORTCUTS: EditorShortcut[] = [
    { key: 'b', command: 'bold' },
    { key: 'i', command: 'italic' },
    { key: 'u', command: 'underline' },
    { key: 'x', shift: true, command: 'strikeThrough' },
    { key: '=', command: 'subscript' },
    { key: '=', shift: true, command: 'superscript' },
    { key: '+', shift: true, command: 'superscript' },
    { key: 'z', command: 'undo' },
    { key: 'z', shift: true, command: 'redo' },
    { key: 'y', command: 'redo' },
    { key: '7', shift: true, command: 'insertOrderedList' },
    { key: '8', shift: true, command: 'insertUnorderedList' },
    { key: 'l', command: 'justifyLeft' },
    { key: 'e', command: 'justifyCenter' },
    { key: 'r', command: 'justifyRight' },
    { key: 'j', command: 'justifyFull' },
    { key: 'm', command: 'indent' },
    { key: ']', command: 'indent' },
    { key: 'm', shift: true, command: 'outdent' },
    { key: '[', command: 'outdent' },
    { key: '\\', command: 'removeFormat' },
    { key: '0', alt: true, command: 'formatBlock', value: '<p>' },
    { key: '1', alt: true, command: 'formatBlock', value: '<h1>' },
    { key: '2', alt: true, command: 'formatBlock', value: '<h2>' },
    { key: '3', alt: true, command: 'formatBlock', value: '<h3>' },
    // Word's grow/shrink pair. WebKit reports the key of Ctrl+Shift+. as '>' on some layouts and
    // '.' on others, so both spellings are bound rather than losing the shortcut on one keyboard.
    { key: '>', shift: true, command: 'growFont' },
    { key: '.', shift: true, command: 'growFont' },
    { key: '<', shift: true, command: 'shrinkFont' },
    { key: ',', shift: true, command: 'shrinkFont' },
];

/**
 * Word's Change Case cycle is Shift+F3 with no Ctrl or Cmd, the one binding that does not fit
 * `EDITOR_SHORTCUTS`' modifier contract, so it is matched separately.
 */
export function isChangeCaseShortcut(event: ShortcutKeyEvent): boolean {
    if (event.metaKey || event.ctrlKey || event.altKey) return false;
    return !!event.shiftKey && String(event.key ?? '').toLowerCase() === 'f3';
}

export interface ShortcutKeyEvent {
    key: string;
    metaKey?: boolean;
    ctrlKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
}

/**
 * The command a key press asks for, or null when the editor should let the key through.
 *
 * Only a Cmd/Ctrl press is considered, so ordinary typing — including an Alt-composed character
 * on a hardware keyboard — never loses a keystroke to the toolbar.
 */
export function resolveEditorShortcut(event: ShortcutKeyEvent): { command: string; value?: string } | null {
    if (!event.metaKey && !event.ctrlKey) return null;
    const key = String(event.key ?? '').toLowerCase();
    if (!key) return null;
    const match = EDITOR_SHORTCUTS.find((shortcut) => shortcut.key.toLowerCase() === key
        && Boolean(shortcut.shift) === Boolean(event.shiftKey)
        && Boolean(shortcut.alt) === Boolean(event.altKey));
    if (!match) return null;
    return match.value === undefined ? { command: match.command } : { command: match.command, value: match.value };
}
