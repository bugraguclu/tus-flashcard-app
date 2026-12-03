/**
 * Copy protection for a Gold-week catalog card inside its card document (docs/DENEME_VE_DAVET.md).
 * CardWebView lays these over the card only when lib/catalogProtection.ts says copying is refused;
 * purchased catalogs and the learner's own cards never get them.
 *
 * Text selection, the long-press callout, drag, copy and cut are all switched off. Anything that
 * still tries (a hardware ⌘C, a long press, a right click) is reported to the app as one message,
 * which shows the copyright notice.
 */

/** The message a guarded document sends to the native side when a copy was attempted. */
export const COPY_BLOCKED_MESSAGE = 'COPYBLOCK';

/** Holding a finger this long on the card is a copy attempt (it opens the callout on a page). */
export const LONG_PRESS_MS = 600;

export const COPY_GUARD_CSS = [
    'html,body,body *{-webkit-user-select:none!important;user-select:none!important;',
    '-webkit-touch-callout:none!important;-webkit-user-drag:none!important;}',
    // The typed-answer box stays a working field.
    'input,textarea{-webkit-user-select:text!important;user-select:text!important;}',
].join('');

/** Events whose default action hands card text to the clipboard, a menu or a drag. */
export const BLOCKED_EVENTS = ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'] as const;

function isField(target: unknown): boolean {
    const element = target as { tagName?: string; isContentEditable?: boolean } | null;
    return Boolean(element && (element.isContentEditable || /^(INPUT|TEXTAREA)$/i.test(element.tagName ?? '')));
}

/** True for ⌘/Ctrl + C, X or A: copy, cut and select-all from a keyboard. */
export function isCopyShortcut(event: { key?: string; metaKey?: boolean; ctrlKey?: boolean }): boolean {
    return Boolean((event.metaKey || event.ctrlKey) && /^[cxa]$/i.test(event.key ?? ''));
}

/**
 * The native card document's guard, injected after load. It runs as the app's own script (the
 * card's CSP refuses the card's), so it cannot be switched off by card content.
 */
export function nativeCopyGuardScript(): string {
    return `(function(){
        if (window.__tusCopyGuard) return; window.__tusCopyGuard = true;
        var last = 0;
        function report(){ var now = Date.now(); if (now - last < 1500) return; last = now;
            if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(${JSON.stringify(COPY_BLOCKED_MESSAGE)}); }
        function isField(t){ return t && (t.isContentEditable || /^(INPUT|TEXTAREA)$/i.test(t.tagName || '')); }
        ${JSON.stringify(BLOCKED_EVENTS)}.forEach(function(type){
            document.addEventListener(type, function(event){
                if (type === 'selectstart' && isField(event.target)) return;
                event.preventDefault(); event.stopPropagation();
                if (type !== 'selectstart' && type !== 'dragstart') report();
            }, true);
        });
        document.addEventListener('selectionchange', function(){
            var s = window.getSelection && window.getSelection();
            if (s && !s.isCollapsed && !isField(document.activeElement)) { s.removeAllRanges(); report(); }
        });
        var timer = null;
        function clear(){ if (timer) { clearTimeout(timer); timer = null; } }
        document.addEventListener('touchstart', function(event){
            clear(); if (event.touches.length !== 1 || isField(event.target)) return;
            timer = setTimeout(function(){ timer = null; report(); }, ${LONG_PRESS_MS});
        }, { passive: true, capture: true });
        ['touchend','touchcancel','touchmove','scroll'].forEach(function(type){ document.addEventListener(type, clear, { passive: true, capture: true }); });
    })();`;
}

/**
 * The web card document's guard. The web frame runs no script of its own, so the page binds the
 * listeners on the same-origin document after it loads. Returns a function that removes them.
 */
export function attachWebCopyGuard(doc: Document, onBlocked: () => void): () => void {
    const handlers: Array<[string, EventListener]> = [];
    const listen = (type: string, handler: EventListener) => {
        doc.addEventListener(type, handler, true);
        handlers.push([type, handler]);
    };
    for (const type of BLOCKED_EVENTS) {
        listen(type, (event) => {
            if (type === 'selectstart' && isField(event.target)) return;
            event.preventDefault();
            event.stopPropagation();
            if (type !== 'selectstart' && type !== 'dragstart') onBlocked();
        });
    }
    listen('keydown', (event) => {
        const key = event as KeyboardEvent;
        if (!isCopyShortcut(key) || isField(key.target)) return;
        key.preventDefault();
        onBlocked();
    });
    return () => {
        for (const [type, handler] of handlers) doc.removeEventListener(type, handler, true);
    };
}
