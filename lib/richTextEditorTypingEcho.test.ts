import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
    Platform: { OS: 'web', select: (spec: { web?: unknown; default?: unknown }) => spec.web ?? spec.default },
    StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {}, hairlineWidth: 1 },
    InteractionManager: { runAfterInteractions: () => ({ cancel: () => undefined }) },
    TextInput: 'TextInput',
    View: 'View',
}));
vi.mock('react-native-webview', () => ({ WebView: 'WebView' }));
vi.mock('./mediaStore', () => ({
    getMediaBaseUrl: () => '',
    getWebMediaUrl: async () => null,
    isBareMediaReference: () => false,
    saveMediaBytes: async () => undefined,
}));
vi.mock('./storage', () => ({ getDbSetting: () => null, setDbSetting: () => undefined }));

import RichTextEditor from '../components/RichTextEditor';
import { Colors } from '../constants/theme';

/**
 * Harness as in richTextEditorWebReady.test.ts. The web field is a same-origin iframe that WebHtmlFrame writes during the layout phase. The
 * document's script runs inside that write and posts `ready` at once, and the browser delivers the
 * message in a later task. React flushes passive effects in the same task only after a synchronous
 * commit; after any other (a direct page load of /editor) they can run after that message. The
 * harness delivers the message from a later sibling's layout effect, which is that ordering.
 */
const ORIGIN = 'http://localhost:8081';
type MessageListener = (event: { source: unknown; origin: string; data: unknown }) => void;
const listeners = new Set<MessageListener>();
const hostWindow = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: MessageListener) => { if (type === 'message') listeners.add(listener); },
    removeEventListener: (type: string, listener: MessageListener) => { if (type === 'message') listeners.delete(listener); },
};

const EDITOR_FUNCTIONS = ['__tusEditorSetHtml', '__tusEditorInsertHtml', '__tusEditorCommand', '__tusEditorRequestState'];

function fieldFrame() {
    const queued: string[] = [];
    const calls: { fn: string; args: unknown[] }[] = [];
    const contentWindow: Record<string, unknown> = {};
    const contentDocument = {
        open: () => undefined,
        // The document's script installs the host functions and announces itself while it is written.
        write: () => {
            for (const fn of EDITOR_FUNCTIONS) contentWindow[fn] = (...args: unknown[]) => { calls.push({ fn, args }); };
            queued.push(JSON.stringify({ type: 'ready' }));
        },
        close: () => undefined,
    };
    const deliver = () => {
        for (const message of queued.splice(0)) {
            for (const listener of [...listeners]) listener({ source: contentWindow, origin: ORIGIN, data: { tusEditor: message } });
        }
    };
    return { frame: { contentWindow, contentDocument }, calls, deliver };
}


beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    (globalThis as { window?: unknown }).window = hostWindow;
});
afterAll(() => { delete (globalThis as { window?: unknown }).window; });

let renderer: TestRenderer.ReactTestRenderer | undefined;
afterEach(() => {
    if (renderer) act(() => renderer?.unmount());
    renderer = undefined;
    listeners.clear();
});

/** A started field whose screen re-renders it with whatever value the test passes. */
function startedField(initial: string) {
    const field = fieldFrame();
    const element = (value: string) => React.createElement(RichTextEditor, {
        value, onChange: () => undefined, placeholder: 'Ön', colors: Colors, scrollMode: 'intrinsic',
    });
    act(() => {
        renderer = TestRenderer.create(element(initial), {
            createNodeMock: (node) => (node.type === 'iframe' ? field.frame : null),
        });
    });
    act(() => field.deliver());
    let seq = 0;
    const type = (html: string) => act(() => {
        seq += 1;
        for (const listener of [...listeners]) {
            listener({ source: field.frame.contentWindow, origin: ORIGIN, data: { tusEditor: JSON.stringify({ type: 'change', html, seq }) } });
        }
    });
    const render = (value: string) => act(() => renderer!.update(element(value)));
    const writes = () => field.calls.filter((call) => call.fn === '__tusEditorSetHtml').map((call) => call.args[0]);
    return { type, render, writes };
}

describe('web rich text field while typing', () => {
    it('never writes an older edit of its own back over newer text', () => {
        const { type, render, writes } = startedField('');
        const before = writes().length;
        // Two keystrokes arrive before the screen renders the first of them.
        type('Kal');
        type('Kals');
        render('Kal');
        render('Kals');
        type('Kalsi');
        render('Kalsi');
        expect(writes().slice(before)).toEqual([]);
    });

    it('still shows a value the screen sets itself, such as the empty field after a save', () => {
        const { type, render, writes } = startedField('');
        type('Kal');
        render('Kal');
        const before = writes().length;
        render('');
        expect(writes().slice(before)).toEqual([expect.objectContaining({ original: '' })]);
    });

    it('shows a screen value that matches no edit even while edits are unconfirmed', () => {
        const { type, render, writes } = startedField('');
        type('a');
        type('ab');
        const before = writes().length;
        render('<b>Taslak</b>');
        expect(writes().slice(before)).toEqual([expect.objectContaining({ original: '<b>Taslak</b>' })]);
    });
});
