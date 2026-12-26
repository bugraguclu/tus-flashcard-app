import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { InteractionManager, Platform, StyleSheet, View } from 'react-native';
import { TextInput } from './AppText';
import { WebView } from 'react-native-webview';
import type { ColorScheme } from '../constants/theme';
import { base64ToBytes } from '../lib/files';
import { getMediaBaseUrl, saveMediaBytes } from '../lib/mediaStore';
import { resolveWebFieldMedia } from '../lib/webFieldMedia';
import { editorContentSecurityPolicy } from '../lib/cardContentSecurity';
import { isLocalMediaDocumentUrl } from '../lib/localMediaDocument';
import { useLocalMediaWebViewSource } from '../hooks/useLocalMediaWebViewSource';
import { useWebContentRecovery } from '../hooks/useWebContentRecovery';
import { sanitizeToolbarSnippet } from '../lib/customToolbar';
import { stripPendingStyleMarkers } from '../lib/richTextCommands';
import {
    RICH_TEXT_EDITOR_CONFIG_ID,
    RICH_TEXT_EDITOR_SCRIPT,
    richTextEditorConfigJson,
} from '../lib/richTextEditorScript';
import { readEditorFormatState, type EditorFormatState } from '../lib/editorFormatState';
import { editorFieldFontFamily } from '../lib/editorFieldStyle';
import { isPlainFieldText, prepareEditorContent } from '../lib/richTextEditorContent';
import { EditorFlushBarrier } from '../lib/editorFlushBarrier';
import WebHtmlFrame from './WebHtmlFrame';
import { fieldRowProps } from './ui/fieldRow';
import {
    embeddedWebViewLayout,
    stableMeasuredHeight,
    type EmbeddedWebViewScrollMode,
} from '../lib/embeddedWebViewScroll';
import { Spacing } from '../constants/theme';

export type RichTextCommand =
    | 'bold'
    | 'italic'
    | 'underline'
    | 'strikeThrough'
    | 'insertUnorderedList'
    | 'insertOrderedList'
    | 'superscript'
    | 'subscript'
    | 'insertHorizontalRule'
    | 'removeFormat'
    | 'undo'
    | 'redo'
    | 'foreColor'
    | 'hiliteColor'
    | 'createLink'
    | 'justifyLeft'
    | 'justifyCenter'
    | 'justifyRight'
    | 'justifyFull'
    | 'indent'
    | 'outdent'
    | 'formatBlock'
    | 'cloze';

export interface RichTextEditorHandle {
    focus: () => void;
    blur: () => void;
    runCommand: (command: RichTextCommand, value?: string) => void;
    /**
     * Insert HTML at the caret. `focus: false` keeps the keyboard down: a field that is not being
     * typed in takes the insertion and stays unfocused, as for an attachment. `block: true` is for
     * a box or a table: it goes on its own line, takes the selected text in, and gets the caret.
     */
    insertHtml: (html: string, options?: { focus?: boolean; block?: boolean }) => void;
    /** Change the picture last reported through `onPicturePress`, keeping the keyboard down. */
    changePicture: (change: FieldPictureChange) => void;
    wrapSelection: (prefix: string, suffix: string) => void;
    /** Set a CSS property on every block the selection touches; an empty value removes it. */
    applyBlockStyle: (property: 'lineHeight', value: string) => void;
    /** Replace the selected text with `text` and leave the replacement selected. */
    replaceSelectionText: (text: string) => void;
    /** Ask the document to resend its caret state, e.g. after the toolbar changes fields. */
    requestFormatState: () => void;
    /** iPhone: the caret's line in window coordinates. Not called while no caret has been reported. */
    measureCaret: (callback: (top: number, bottom: number) => void) => void;
    /**
     * Hand any edit the host has not heard about yet to `onChange`. Web reads the same-origin
     * field document directly, since the browser can deliver the message for the last keystroke
     * after a click made later, and is done before returning. A native WebView cannot be read
     * synchronously, so there the returned promise settles once the field has answered a flush
     * request, by which time every edit it posted before has been delivered. On both, a picture
     * still being stored after a paste or a drop is waited for.
     */
    flushChange: () => Promise<void>;
}

/** The picture tapped in a field: the file it names and the width the field gives it, if any. */
export interface FieldPicture {
    filename: string;
    width: string;
}

export type FieldPictureChange =
    /** A CSS width such as `50%`; empty shows the picture at its own size. */
    | { action: 'width'; value: string }
    | { action: 'replace'; value: string }
    | { action: 'remove' };

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    onFocus?: () => void;
    onFormatStateChange?: (state: EditorFormatState) => void;
    /** A hardware-keyboard shortcut the toolbar owns rather than the document: grow/shrink/case. */
    onShortcut?: (shortcut: string) => void;
    /** The options button of a tapped picture was pressed. */
    onPicturePress?: (picture: FieldPicture) => void;
    /** Spoken for that button. */
    pictureOptionsLabel?: string;
    /**
     * Pictures pasted or dropped into the field that could not be stored: `failed` of `total`.
     * `total` is 0 when the dropped files held no picture at all.
     */
    onPictureFailed?: (failed: number, total: number) => void;
    placeholder: string;
    colors: ColorScheme;
    minHeight?: number;
    fontSize?: number;
    /** iPhone: the caret moved to another line; `measureCaret` says where it is now. */
    onCaretMove?: () => void;
    /** The note type's own font for this field; the system face is used when it is unset. */
    fontFamily?: string;
    /** The note type's right-to-left flag for this field (Anki's per-field `rtl`). */
    rtl?: boolean;
    capitalizeSentences?: boolean;
    pasteClipboardImagesAsPng?: boolean;
    /** Keep the same vertical scroll owner across native fallback and WebView rendering. */
    scrollMode: EmbeddedWebViewScrollMode;
    /** Maximum growing viewport height when `scrollMode` is `contained`. */
    maxHeight?: number;
    /** Stagger native WebView startup when a screen contains multiple editor fields. */
    mountDelayMs?: number;
    /** When false, field content is strictly read-only. */
    editable?: boolean;
    /** Puts the caret in the field once its document is ready, the first time only. */
    autoFocus?: boolean;
}

function safeJsValue(value: string): string {
    return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

/** A bounded field scrolls inside itself from two lines before its limit, so no line is typed out of sight. */
const FIELD_SCROLL_LEAD = 48;

const MAX_EDITOR_MESSAGE_CHARS = 36 * 1024 * 1024;
const MAX_PASTED_PICTURE_BYTES = 25 * 1024 * 1024;
/** How long a save waits for a field that says it is still storing pasted pictures. */
const PICTURE_FLUSH_TIMEOUT_MS = 15_000;

function createEditorNonce(): string {
    const bytes = new Uint8Array(16);
    globalThis.crypto?.getRandomValues?.(bytes);
    if (bytes.some(Boolean)) return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

function editorDocument(
    value: string,
    placeholder: string,
    colors: ColorScheme,
    fontSize: number,
    capitalizeSentences: boolean,
    minHeight: number,
    pasteClipboardImagesAsPng: boolean,
    nonce: string,
    scrollMode: EmbeddedWebViewScrollMode,
    editable: boolean = true,
    fontFamily?: string,
    rtl: boolean = false,
    /** Web only: the app page's origin, which the document's script answers to. */
    hostOrigin?: string,
    pictureOptionsLabel?: string,
): string {
    const policy = editorContentSecurityPolicy(nonce);
    const prepared = prepareEditorContent(value);
    const fieldFontFamily = editorFieldFontFamily(fontFamily);
    return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<meta http-equiv="Content-Security-Policy" content="${policy}" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: ${colors.bgCard}; color: ${colors.textPrimary}; overflow: ${scrollMode === 'contained' ? 'auto' : 'hidden'}; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  #editor {
    min-height: ${Math.max(48, minHeight - 2)}px;
    padding: 8px 2px;
    outline: none;
    font-size: ${fontSize}px;
    ${fieldFontFamily ? `font-family: ${fieldFontFamily};` : ''}
    ${rtl ? 'text-align: right;' : ''}
    line-height: 1.45;
    overflow-wrap: anywhere;
    -webkit-user-select: text;
    user-select: text;
    -webkit-touch-callout: default;
  }
  #editor:empty::before { content: attr(data-placeholder); color: ${colors.textMuted}; pointer-events: none; }
  #editor img, #editor video { max-width: 100%; height: auto; }
  #editor audio { max-width: 100%; vertical-align: middle; }
  .tus-audio-wrap { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; margin: 4px 0; vertical-align: middle; }
  .tus-audio-wrap audio { max-width: calc(100% - 68px); }
  .tus-audio-speed-btn { display: inline-flex; align-items: center; justify-content: center; padding: 3px 8px; font-size: 12px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: ${colors.accent}; background: rgba(0, 0, 0, 0.06); border: 1px solid ${colors.border}; border-radius: 12px; cursor: pointer; user-select: none; -webkit-user-select: none; white-space: nowrap; line-height: 1.3; }
  .tus-audio-speed-btn:active { opacity: 0.7; }
  #editor img { -webkit-touch-callout: none; }
  #tus-picture-tools { position: absolute; display: none; border: 2px solid ${colors.accent}; border-radius: 4px; pointer-events: none; }
  #tus-picture-tools button { position: absolute; top: 4px; right: 4px; width: 36px; height: 36px; max-width: 100%; max-height: 100%; display: flex; align-items: center; justify-content: center; padding: 0; color: ${colors.textPrimary}; background: ${colors.bgCard}; border: 1px solid ${colors.border}; border-radius: 8px; cursor: pointer; pointer-events: auto; }
  #editor hr { border: 0; border-top: 1px solid ${colors.border}; margin: 10px 0; }
  #editor ul, #editor ol { padding-left: 24px; }
</style>
</head>
<body>
  <div id="editor" dir="${rtl ? 'rtl' : 'auto'}" contenteditable="${editable ? 'true' : 'false'}" autocapitalize="${capitalizeSentences ? 'sentences' : 'none'}" spellcheck="true" data-placeholder=${safeJsValue(placeholder)}></div>
  <script type="application/json" id="${RICH_TEXT_EDITOR_CONFIG_ID}">${richTextEditorConfigJson({
    html: prepared.html,
    preserved: prepared.preserved,
    minHeight,
    editable,
    pasteImagesAsPng: pasteClipboardImagesAsPng,
    pictureOptionsLabel,
    hostOrigin,
  })}</script>
  <script nonce="${nonce}">${RICH_TEXT_EDITOR_SCRIPT}</script>
</body>
</html>`;
}

/** The functions the field document installs on its window for the host to call. */
type EditorFunction =
    | '__tusEditorFocus'
    | '__tusEditorBlur'
    | '__tusEditorCommand'
    | '__tusEditorInsertHtml'
    | '__tusEditorWrapSelection'
    | '__tusEditorBlockStyle'
    | '__tusEditorReplaceSelectionText'
    | '__tusEditorRequestState'
    | '__tusEditorSetHtml'
    | '__tusEditorPictureStored'
    | '__tusEditorPicture'
    | '__tusEditorFlush'
    | '__tusEditorFollowCaret';

interface EditorCall {
    fn: EditorFunction;
    args: unknown[];
}

/** A call written out for WebView injection, each argument embedded as a JSON literal. */
function injectableEditorCall({ fn, args }: EditorCall): string {
    const literals = args.map((arg) => (JSON.stringify(arg) ?? 'undefined')
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e'));
    return `window.${fn} && window.${fn}(${literals.join(', ')}); true;`;
}

/** How long the web field may take to start before the plain-text fallback is offered. */
const WEB_EDITOR_START_TIMEOUT_MS = 3_000;

const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(function RichTextEditor({
    value,
    onChange,
    onFocus,
    onFormatStateChange,
    onShortcut,
    onCaretMove,
    onPicturePress,
    pictureOptionsLabel,
    onPictureFailed,
    placeholder,
    colors,
    minHeight = 58,
    fontSize = 16,
    fontFamily,
    rtl = false,
    capitalizeSentences = true,
    pasteClipboardImagesAsPng = false,
    scrollMode,
    maxHeight,
    mountDelayMs = 0,
    editable = true,
    autoFocus = false,
}, ref) {
    const webViewRef = useRef<WebView>(null);
    const frameRef = useRef<View>(null);
    /** The caret's line inside the field, as the field last reported it. */
    const caretRef = useRef<{ top: number; bottom: number } | null>(null);
    // Web renders the same field document in a same-origin iframe instead of a WebView.
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const mediaObserverRef = useRef<MutationObserver | null>(null);
    const fallbackInputRef = useRef<TextInput>(null);
    const lastEditorValueRef = useRef(value);
    /**
     * Edits the field has sent that the screen has not caught up with yet, oldest first. While
     * typing, a render can still carry an earlier one of them; written back, it would replace the
     * newer text and drop the caret at the start of the field.
     */
    const unconfirmedEditsRef = useRef<string[]>([]);
    /** The newest edit number taken from the current document, by message or by direct read. */
    const lastChangeSeqRef = useRef(0);
    const latestValueRef = useRef(value);
    const editorReadyRef = useRef(false);
    const autoFocusPendingRef = useRef(autoFocus);
    const pendingCallsRef = useRef<EditorCall[]>([]);
    // Native saves wait on this until the field has delivered its last edit (flushChange).
    const [flushBarrier] = useState(() => new EditorFlushBarrier());
    const pastedImageSequenceRef = useRef(0);
    const editorNonceRef = useRef(createEditorNonce());
    latestValueRef.current = value;
    const [contentHeight, setContentHeight] = useState(minHeight);
    const containedLimit = Math.max(minHeight, maxHeight ?? 320);
    const layout = embeddedWebViewLayout({
        scrollMode,
        minHeight,
        measuredHeight: contentHeight,
        initialHeight: minHeight,
        containedHeight: scrollMode === 'contained' ? contentHeight : containedLimit,
    });
    const { frameHeight, scrollEnabled: scrollsInside } = layout;
    // While the frame still grows with the text there is nothing to scroll in it. iOS scrolled it all
    // the same once the keyboard covered a part of the frame, and the first lines went out of sight.
    const webViewScrolls = scrollsInside && (scrollMode !== 'contained' || contentHeight >= containedLimit - FIELD_SCROLL_LEAD);
    const webViewScrollsRef = useRef(webViewScrolls);
    const updateContentHeight = (reportedHeight: number) => {
        const boundedHeight = scrollMode === 'contained'
            ? Math.min(containedLimit, reportedHeight)
            : reportedHeight;
        setContentHeight((current) => stableMeasuredHeight(current, boundedHeight, minHeight) ?? minHeight);
    };
    const [webViewMounted, setWebViewMounted] = useState(Platform.OS === 'web');
    const [isReady, setIsReady] = useState(false);
    const fallbackFocusedRef = useRef(false);
    const mountPendingRef = useRef(false);
    // The native input covers the first WebView hand-off only. Later document reloads (font size,
    // capitalization, theme) rebuild `source` while a usable editor is already on screen, and
    // bringing the fallback back would flash the field's raw HTML markup over it.
    const handedOffRef = useRef(false);
    const completeHandoff = () => {
        handedOffRef.current = true;
        setIsReady(true);
    };

    // WKWebView startup is expensive. The add screen contains two (sometimes three) editors;
    // creating all WebContent processes during the navigation animation can stall iOS even
    // though no collection cards are being loaded. Wait for the transition, then let each field
    // opt into a small stagger. The native TextInput keeps the screen immediately interactive.
    useEffect(() => {
        if (webViewMounted || Platform.OS === 'web') return;
        let delayTimer: ReturnType<typeof setTimeout> | null = null;
        const mount = () => {
            if (fallbackFocusedRef.current) {
                mountPendingRef.current = true;
                return;
            }
            setWebViewMounted(true);
        };
        const interaction = InteractionManager.runAfterInteractions(() => {
            delayTimer = setTimeout(mount, Math.max(0, mountDelayMs));
        });
        // A continuously animated parent must not leave the rich editor in fallback mode forever.
        const deadlineTimer = setTimeout(mount, 1_200 + Math.max(0, mountDelayMs));
        return () => {
            interaction.cancel();
            if (delayTimer) clearTimeout(delayTimer);
            clearTimeout(deadlineTimer);
        };
    }, [mountDelayMs, webViewMounted]);
    // Fields store media the way Anki does — a bare filename — so the document is loaded from the
    // media directory and the WebView resolves those names itself. The field HTML is never
    // rewritten, which is what keeps an absolute path out of the saved note. On iPhone the
    // document is a file in that directory: an HTML string with the directory as its base shows
    // every picture as a broken "?" and every sound as an error on a device (see
    // lib/localMediaDocument.ts).
    const mediaBaseUrl = getMediaBaseUrl();
    const hostOrigin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined;
    const documentHtml = useMemo(
        () => editorDocument(value, placeholder, colors, fontSize, capitalizeSentences, minHeight, pasteClipboardImagesAsPng, editorNonceRef.current, scrollMode, editable, fontFamily, rtl, hostOrigin, pictureOptionsLabel),
        // Recreate only when visual language/theme changes. Controlled value changes are injected
        // below so typing never reloads the WebView or loses its selection.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [colors, placeholder, fontSize, capitalizeSentences, minHeight, pasteClipboardImagesAsPng, scrollMode, editable, fontFamily, rtl, hostOrigin, pictureOptionsLabel],
    );
    const { source, documentUri } = useLocalMediaWebViewSource(documentHtml, mediaBaseUrl);
    const [webFallbackDue, setWebFallbackDue] = useState(false);
    const { attempt: webContentAttempt, recover: recoverWebContent } = useWebContentRecovery();

    // On web WebHtmlFrame writes the new document during this commit's layout phase, and its
    // script queues `ready` while it is written. Passive effects are only sure to run before that
    // message after a synchronous commit, so a passive reset could land after it and leave the new
    // document marked unready for good: every insert and command would wait in pendingCallsRef.
    useLayoutEffect(() => {
        editorReadyRef.current = false;
        if (!handedOffRef.current) setIsReady(false);
        if (Platform.OS !== 'web') return undefined;
        // The iframe normally reports ready within a frame or two. Should it never start, the
        // plain-text field below still lets the learner edit rather than leaving a dead box.
        setWebFallbackDue(false);
        const timer = setTimeout(() => {
            if (!editorReadyRef.current) setWebFallbackDue(true);
        }, WEB_EDITOR_START_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [source]);

    const callEditor = (call: EditorCall) => {
        if (Platform.OS === 'web') {
            // Same-origin frame: its window functions are called directly, no script is evaluated.
            const target = iframeRef.current?.contentWindow as unknown as Record<string, unknown> | null | undefined;
            const fn = target?.[call.fn];
            if (typeof fn === 'function') fn(...call.args);
            return;
        }
        webViewRef.current?.injectJavaScript(injectableEditorCall(call));
    };
    const runWhenReady = (call: EditorCall) => {
        if (!webViewMounted) {
            setWebViewMounted(true);
        }
        if (!editorReadyRef.current) {
            pendingCallsRef.current.push(call);
            return;
        }
        callEditor(call);
    };
    useEffect(() => {
        webViewScrollsRef.current = webViewScrolls;
        if (Platform.OS !== 'web' && editorReadyRef.current) callEditor({ fn: '__tusEditorFollowCaret', args: [webViewScrolls] });
    // `callEditor` only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [webViewScrolls]);
    const watchWebFieldMedia = () => {
        mediaObserverRef.current?.disconnect();
        const doc = iframeRef.current?.contentDocument;
        if (!doc?.body) return;
        const resolve = () => {
            void resolveWebFieldMedia(doc).catch((error) => console.warn('[RichTextEditor] media resolve failed:', error));
        };
        const observer = new MutationObserver(resolve);
        observer.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
        mediaObserverRef.current = observer;
        resolve();
    };
    useEffect(() => () => mediaObserverRef.current?.disconnect(), []);
    useEffect(() => () => flushBarrier.settleAll(), [flushBarrier]);

    useImperativeHandle(ref, () => ({
        focus: () => {
            if (!editable) return;
            if (!editorReadyRef.current) {
                fallbackInputRef.current?.focus();
                return;
            }
            runWhenReady({ fn: '__tusEditorFocus', args: [] });
        },
        blur: () => {
            fallbackInputRef.current?.blur();
            if (editorReadyRef.current) {
                callEditor({ fn: '__tusEditorBlur', args: [] });
            }
        },
        runCommand: (command, commandValue) => {
            if (!editable) return;
            runWhenReady({ fn: '__tusEditorCommand', args: [{ command, value: commandValue }] });
        },
        insertHtml: (html, options) => {
            if (!editable) return;
            const args: unknown[] = [prepareEditorContent(html)];
            if (options?.block) args.push({ block: true });
            else if (options?.focus === false) args.push({ focus: false });
            runWhenReady({ fn: '__tusEditorInsertHtml', args });
        },
        changePicture: (change) => {
            if (!editable) return;
            runWhenReady({ fn: '__tusEditorPicture', args: [change] });
        },
        wrapSelection: (prefix, suffix) => {
            if (!editable) return;
            const safePrefix = sanitizeToolbarSnippet(prefix);
            const safeSuffix = sanitizeToolbarSnippet(suffix);
            runWhenReady({ fn: '__tusEditorWrapSelection', args: [safePrefix, safeSuffix] });
        },
        applyBlockStyle: (property, blockValue) => {
            if (!editable) return;
            runWhenReady({ fn: '__tusEditorBlockStyle', args: [property, blockValue] });
        },
        replaceSelectionText: (text) => {
            if (!editable) return;
            runWhenReady({ fn: '__tusEditorReplaceSelectionText', args: [text] });
        },
        measureCaret: (callback) => {
            const caret = caretRef.current;
            if (!caret) return;
            frameRef.current?.measureInWindow((_x, y) => callback(y + caret.top, y + caret.bottom));
        },
        requestFormatState: () => runWhenReady({ fn: '__tusEditorRequestState', args: [] }),
        flushChange: () => {
            if (!editorReadyRef.current) return Promise.resolve();
            if (Platform.OS !== 'web') {
                // A field that is not on screen has nothing in flight; only a live WebView answers.
                if (!webViewRef.current) return Promise.resolve();
                return flushBarrier.request((token) => callEditor({ fn: '__tusEditorFlush', args: [token] }));
            }
            const field = (iframeRef.current?.contentWindow as unknown as {
                __tusEditorReadHtml?: () => { html?: unknown; seq?: unknown; pending?: unknown };
            } | null | undefined);
            const read = () => {
                const reading = field?.__tusEditorReadHtml?.();
                if (typeof reading?.html === 'string') acceptDocumentChange(reading.html, reading.seq);
                return reading?.pending === true;
            };
            if (!read()) return Promise.resolve();
            return flushBarrier.request((token) => callEditor({ fn: '__tusEditorFlush', args: [token] })).then(() => { read(); });
        },
    }));

    /**
     * Take an edit from the field document. Messages can arrive after a direct read has already
     * taken a newer state, so anything numbered at or below the last accepted edit is dropped
     * rather than written back over it.
     */
    const acceptDocumentChange = (html: string, seq: unknown) => {
        if (!editable) return;
        if (typeof seq === 'number') {
            if (seq <= lastChangeSeqRef.current) return;
            lastChangeSeqRef.current = seq;
        }
        const safeHtml = stripPendingStyleMarkers(html);
        lastEditorValueRef.current = safeHtml;
        unconfirmedEditsRef.current.push(safeHtml);
        // Bounded: a screen that reshapes every edit never confirms any of them.
        if (unconfirmedEditsRef.current.length > 50) unconfirmedEditsRef.current.shift();
        onChange(safeHtml);
    };

    useEffect(() => {
        const unconfirmed = unconfirmedEditsRef.current;
        if (value === lastEditorValueRef.current) {
            unconfirmed.length = 0;
            return;
        }
        // An older edit of the field's own coming back late: the field already holds a newer one.
        const echoAt = unconfirmed.lastIndexOf(value);
        if (echoAt !== -1) {
            unconfirmed.splice(0, echoAt + 1);
            return;
        }
        unconfirmed.length = 0;
        lastEditorValueRef.current = value;
        if (!editorReadyRef.current) return;
        callEditor({ fn: '__tusEditorSetHtml', args: [prepareEditorContent(value)] });
    }, [value]);

    /** Stores one pasted picture; the name it can be referred to by, or null when it cannot. */
    const storePastedPicture = async (dataUrl: unknown): Promise<string | null> => {
        // PNG when "Paste clipboard images as PNG" is on, JPEG otherwise, as in Anki.
        const match = typeof dataUrl === 'string'
            ? dataUrl.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=\s]+)$/)
            : null;
        if (!match || (match[1] === 'png') !== pasteClipboardImagesAsPng) return null;
        try {
            const bytes = base64ToBytes(match[2]);
            if (bytes.length === 0 || bytes.length > MAX_PASTED_PICTURE_BYTES) return null;
            const sequence = pastedImageSequenceRef.current++;
            const filename = `pasted_${Date.now()}_${sequence}.${match[1] === 'png' ? 'png' : 'jpg'}`;
            await saveMediaBytes(filename, bytes, `image/${match[1]}`);
            return filename;
        } catch (error) {
            console.warn('[RichTextEditor] pasted picture could not be stored:', error);
            return null;
        }
    };

    const handleMessage = async (data: string) => {
        try {
            if (data.length > MAX_EDITOR_MESSAGE_CHARS) return;
            const message = JSON.parse(data) as {
                type?: string;
                html?: string;
                height?: number;
                state?: unknown;
                dataUrl?: string;
                shortcut?: string;
                seq?: unknown;
                token?: unknown;
                top?: unknown;
                bottom?: unknown;
                id?: unknown;
                filename?: unknown;
                width?: unknown;
                failed?: unknown;
                total?: unknown;
            };
            if (message.type === 'change' && typeof message.html === 'string') {
                acceptDocumentChange(message.html, message.seq);
            } else if (message.type === 'ready') {
                editorReadyRef.current = true;
                // A rebuilt document (theme, font size) numbers its edits from the start again.
                lastChangeSeqRef.current = 0;
                unconfirmedEditsRef.current = [];
                const latestValue = latestValueRef.current;
                lastEditorValueRef.current = latestValue;
                callEditor({ fn: '__tusEditorSetHtml', args: [prepareEditorContent(latestValue)] });
                if (webViewScrollsRef.current) callEditor({ fn: '__tusEditorFollowCaret', args: [true] });
                const pending = pendingCallsRef.current;
                pendingCallsRef.current = [];
                pending.forEach(callEditor);
                if (autoFocusPendingRef.current && editable) {
                    autoFocusPendingRef.current = false;
                    callEditor({ fn: '__tusEditorFocus', args: [] });
                }
                if (Platform.OS === 'web') {
                    setWebFallbackDue(false);
                    watchWebFieldMedia();
                }
                if (!fallbackFocusedRef.current) {
                    completeHandoff();
                }
            } else if (message.type === 'flushed') {
                flushBarrier.settle(message.token);
            } else if (message.type === 'flushHeld') {
                flushBarrier.extend(message.token, PICTURE_FLUSH_TIMEOUT_MS);
            } else if (message.type === 'focus') {
                onFocus?.();
            } else if (message.type === 'caret' && typeof message.top === 'number' && typeof message.bottom === 'number') {
                caretRef.current = { top: message.top, bottom: message.bottom };
                onCaretMove?.();
            } else if (message.type === 'height' && typeof message.height === 'number') {
                updateContentHeight(message.height);
            } else if (message.type === 'shortcut' && editable && typeof message.shortcut === 'string') {
                onShortcut?.(message.shortcut);
            } else if (message.type === 'state') {
                onFormatStateChange?.(readEditorFormatState(message.state));
            } else if (message.type === 'pasteImage' && editable) {
                // Always answered: the field holds a save back until it knows what became of it.
                const filename = await storePastedPicture(message.dataUrl);
                callEditor({ fn: '__tusEditorPictureStored', args: [message.id, filename] });
            } else if (message.type === 'pictureFailed' && editable) {
                onPictureFailed?.(Number(message.failed) || 0, Number(message.total) || 0);
            } else if (message.type === 'picture' && editable && typeof message.filename === 'string') {
                onPicturePress?.({ filename: message.filename, width: typeof message.width === 'string' ? message.width : '' });
            }
        } catch {
            // Ignore non-editor WebView messages.
        }
    };
    const handleMessageRef = useRef(handleMessage);
    handleMessageRef.current = handleMessage;

    // Listening starts in the commit that first writes the field document, for the reason given
    // at the reset above. Added by a passive effect, the listener missed `ready` when the editor
    // was the page loaded directly (/editor), and the field fell back to its plain-text stand-in.
    useLayoutEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
        const onMessage = (event: MessageEvent) => {
            if (event.source !== iframeRef.current?.contentWindow || event.origin !== window.location.origin) return;
            const data = event.data as { tusEditor?: unknown } | null;
            if (data && typeof data.tusEditor === 'string') void handleMessageRef.current(data.tusEditor);
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, []);

    return (
        // In a browser the focused field's ring goes round this frame, not the clipped iframe in it.
        <View ref={frameRef} style={[styles.frame, { minHeight, height: frameHeight, borderColor: colors.border, backgroundColor: colors.bgCard }]} {...fieldRowProps}>
            {Platform.OS === 'web' ? (
                <WebHtmlFrame
                    frameRef={iframeRef}
                    title={placeholder}
                    html={documentHtml}
                    // Scripts for the field document's own editor script (CSP allows only it), and
                    // same-origin so the host can call into it and resolve media from IndexedDB.
                    sandbox="allow-scripts allow-same-origin"
                    style={{ display: 'block', border: 'none', width: '100%', height: frameHeight, backgroundColor: colors.bgCard }}
                />
            ) : webViewMounted && (
                <WebView
                    key={`field-${webContentAttempt}`}
                    ref={webViewRef}
                    onContentProcessDidTerminate={() => {
                        // Every edit the field sent is in `value`; `ready` writes it into the new
                        // document. A save waiting on this one would otherwise wait for its timeout.
                        editorReadyRef.current = false;
                        flushBarrier.settleAll();
                        recoverWebContent();
                    }}
                    source={source}
                    originWhitelist={['about:blank', 'file://*']}
                    onMessage={(event) => { void handleMessage(event.nativeEvent.data); }}
                    onShouldStartLoadWithRequest={(request) => isLocalMediaDocumentUrl(request.url, mediaBaseUrl, documentUri)}
                    style={{ backgroundColor: colors.bgCard }}
                    containerStyle={{ backgroundColor: colors.bgCard }}
                    scrollEnabled={webViewScrolls}
                    nestedScrollEnabled={scrollsInside}
                    automaticallyAdjustContentInsets={false}
                    contentInsetAdjustmentBehavior="never"
                    keyboardDisplayRequiresUserAction={false}
                    hideKeyboardAccessoryView
                    setSupportMultipleWindows={false}
                    allowsLinkPreview={false}
                    javaScriptCanOpenWindowsAutomatically={false}
                    domStorageEnabled={false}
                    cacheEnabled={false}
                    incognito
                    sharedCookiesEnabled={false}
                    thirdPartyCookiesEnabled={false}
                    mixedContentMode="never"
                    allowUniversalAccessFromFileURLs={false}
                    allowFileAccessFromFileURLs={Platform.OS === 'ios' || Platform.OS === 'android'}
                    allowingReadAccessToURL={mediaBaseUrl || undefined}
                    allowsInlineMediaPlayback={true}
                    mediaPlaybackRequiresUserAction={false}
                    // The app owns the status bar; see the same prop in CardWebView.
                    autoManageStatusBarEnabled={false}
                    // Android blocks file:// reads by default; field media lives in the app's own
                    // documentDirectory (getMediaBaseUrl), so images need this to render. The CSP
                    // keeps that access passive: field HTML gets no script nonce, no network, and
                    // onShouldStartLoadWithRequest refuses every document but this one.
                    allowFileAccess={Platform.OS === 'android'}
                    allowsPictureInPictureMediaPlayback={false}
                    allowsAirPlayForMediaPlayback={false}
                    useSharedProcessPool={false}
                    webviewDebuggingEnabled={__DEV__}
                    bounces={false}
                />
            )}
            {(!webViewMounted || !isReady) && (Platform.OS !== 'web' || webFallbackDue) && (
                <View
                    style={[webViewMounted ? [StyleSheet.absoluteFill, { backgroundColor: colors.bgCard }] : undefined, { pointerEvents: 'auto' }]}
                >
                    <TextInput
                        ref={fallbackInputRef}
                        value={value}
                        // The stand-in shows the stored HTML as plain text. Typing into it would
                        // rewrite markup the learner cannot see, so a formatted field waits for
                        // the rich editor, and focusing never selects (and so replaces) the whole
                        // field (EDT-8).
                        editable={editable && isPlainFieldText(value)}
                        onChangeText={onChange}
                        onFocus={() => {
                            fallbackFocusedRef.current = true;
                            onFocus?.();
                        }}
                        onBlur={() => {
                            fallbackFocusedRef.current = false;
                            if (editorReadyRef.current) {
                                callEditor({ fn: '__tusEditorSetHtml', args: [prepareEditorContent(latestValueRef.current)] });
                                completeHandoff();
                            }
                            if (mountPendingRef.current) {
                                mountPendingRef.current = false;
                                setWebViewMounted(true);
                            }
                        }}
                        placeholder={placeholder}
                        placeholderTextColor={colors.textMuted}
                        multiline
                        scrollEnabled={scrollsInside}
                        onContentSizeChange={(event) => {
                            updateContentHeight(event.nativeEvent.contentSize.height);
                        }}
                        autoCapitalize={capitalizeSentences ? 'sentences' : 'none'}
                        autoCorrect
                        style={[
                            styles.fallbackInput,
                            {
                                minHeight,
                                height: frameHeight,
                                color: colors.textPrimary,
                                fontSize,
                                lineHeight: Math.round(fontSize * 1.45),
                                backgroundColor: colors.bgCard,
                            },
                            rtl && styles.fallbackInputRtl,
                        ]}
                    />
                </View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    frame: {
        width: '100%',
        overflow: 'hidden',
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    fallbackInput: {
        width: '100%',
        paddingHorizontal: Spacing.xxs,
        paddingVertical: 8,
        textAlignVertical: 'top',
    },
    fallbackInputRtl: { writingDirection: 'rtl', textAlign: 'right' },
});

export default RichTextEditor;
