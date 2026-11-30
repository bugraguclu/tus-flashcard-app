import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import {
    appShortcutFor,
    axisForRole,
    coversLayer,
    frameFocusRing,
    isFocusNavigationKey,
    stepIndex,
    type AppShortcut,
} from '../lib/webKeyboardNavigation';
import { revealFocusedControl } from '../lib/webFocusReveal';
import { preventIosFocusZoom } from '../lib/webFocusZoom';

/**
 * What a keyboard and mouse bring to the web build, which the iPhone gets from its own system:
 *
 * - A visible focus ring, drawn only while the keyboard moves focus: a click leaves none behind.
 * - Dialogs, sheets and menus take focus when they open (a menu on its first item, a form on its
 *   first field) and keep Tab inside themselves, skipping the dimmed backdrop, which Escape
 *   replaces. react-native-web's Modal already closes on Escape and returns focus to the opener.
 * - Arrow keys, Home and End move through a menu's items and a row of tabs (a segmented
 *   control); a tab is chosen as focus reaches it, as a segmented control is chosen by a tap.
 * - A control that Tab reaches is kept in sight with its ring: clear of the window's edge and of
 *   a floating button over the list (lib/webFocusReveal.ts).
 * - On iPhone and iPad Safari, a field taking focus no longer zooms the page (lib/webFocusZoom.ts).
 * - App-wide shortcuts (see `appShortcutFor`), handed to `onShortcut`; without one (the welcome
 *   sign-in, which stands in for the navigator) the letters stay plain keys.
 *
 * Mounted once, on web only: by `WebAppIntegrations`, or by `AccountFirstRunGate` while the
 * welcome sign-in replaces the navigator.
 */
export function useWebKeyboardNavigation({ ringColor, haloColor, onShortcut }: {
    ringColor: string;
    /** The band between the ring and the control: the card colour. */
    haloColor: string;
    onShortcut?: (shortcut: AppShortcut) => void;
}): void {
    const onShortcutRef = useRef(onShortcut);
    onShortcutRef.current = onShortcut;

    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined') return;
        document.documentElement.style.setProperty('--tus-focus-ring', ringColor);
        document.documentElement.style.setProperty('--tus-focus-halo', haloColor);
    }, [ringColor, haloColor]);

    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
        const root = document.documentElement;
        // A field taking focus on iPhone Safari zooms the page unless the viewport says not to.
        preventIosFocusZoom(document, navigator);
        const style = document.createElement('style');
        style.textContent = FOCUS_RING_CSS + `
            #tus-skip-link { position: fixed; left: -9999px; top: 12px; z-index: 100000; padding: 12px 16px; background: var(--tus-focus-halo); color: var(--tus-focus-ring); border-radius: 8px; font: 600 16px system-ui; }
            #tus-skip-link:focus { left: 12px; }
            #tus-main-content:focus, #tus-app-main:focus { outline: none !important; box-shadow: none !important; }
        `;
        document.head.appendChild(style);

        const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
        const showRing = () => { root.dataset.focusRing = 'on'; };
        const hideRing = () => { delete root.dataset.focusRing; };
        // When the last press and the last Tab came out here: see onWindowBlur.
        let pressedAt = 0;
        let tabbedAt = 0;
        const onPointerDown = () => { pressedAt = Date.now(); hideRing(); };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Tab') tabbedAt = Date.now();
            if (isFocusNavigationKey(event.key)) showRing();
            if (event.defaultPrevented) return;
            const modal = topModal();
            if (event.key === 'Tab' && modal && !event.ctrlKey && !event.metaKey && !event.altKey) {
                if (cycleTab(modal, event.shiftKey)) event.preventDefault();
                return;
            }
            if (moveWithinGroup(event.key, modal)) {
                event.preventDefault();
                return;
            }
            if (event.key === ' ' && pressWithSpace(event.target)) {
                event.preventDefault();
                return;
            }
            if (event.key === 'Enter' && pressTextLink(event.target)) {
                event.preventDefault();
                return;
            }
            const runShortcut = onShortcutRef.current;
            if (!runShortcut || modal || isEditable(event.target)) return;
            const shortcut = appShortcutFor(event, isMac);
            if (!shortcut) return;
            event.preventDefault();
            runShortcut(shortcut);
        };

        // A dialog, sheet or menu renders into a portal under <body>, which react-native-web keeps
        // and reuses; a new one takes focus once its content has been drawn. The DOM changes all
        // the time, so the check runs at most once per batch and only reads the top modal.
        let focusedModal: HTMLElement | null = null;
        let timer: ReturnType<typeof setTimeout> | 0 = 0;
        // The control that had focus when the first of a run of modals opened: where focus returns
        // once the last of them closes, when the element that opened that one (a menu item) has
        // gone with its menu. Only focus outside any modal counts; react-native-web's focus trap
        // parks focus on markers beside an open modal, which leave with it.
        let lastOutside: HTMLElement | null = null;
        let opener: HTMLElement | null = null;
        // A card field's editor is a frame whose keys and presses stay in its own document. This
        // document only sees the window lose focus as the frame takes it, and an element here take
        // it back, so those decide the ring (`frameFocusRing`). A frame never matches :focus here
        // either, so its field row (`fieldRowProps`) is marked to wear the ring.
        let focusedFrame: HTMLIFrameElement | null = null;
        // Whether this window has lost focus yet, and whether it has just come back from a frame.
        let windowBlurred = false;
        let backFromFrame = false;
        const leaveFrame = () => {
            focusedFrame?.closest('[data-field-row]')?.removeAttribute('data-frame-focus');
            focusedFrame = null;
            backFromFrame = false;
        };
        const onWindowBlur = (event: FocusEvent) => {
            if (event.target !== window) return;
            windowBlurred = true;
            const active = document.activeElement;
            if (!(active instanceof HTMLIFrameElement)) return;
            focusedFrame = active;
            active.closest('[data-field-row]')?.setAttribute('data-frame-focus', '');
            if (frameFocusRing('enter', Date.now(), tabbedAt, pressedAt) === 'hide') hideRing();
        };
        // Back to this document, from a frame: one it saw take focus, or one that took it before
        // this window ever lost it (a field focused as the screen opens). If nothing here takes
        // focus straight after (a press on the page's background), the frame is simply left.
        const onWindowFocus = (event: FocusEvent) => {
            if (event.target !== window) return;
            backFromFrame = focusedFrame !== null || !windowBlurred;
            setTimeout(() => { if (backFromFrame) leaveFrame(); }, 0);
        };
        const onFocusIn = (event: FocusEvent) => {
            const target = event.target;
            if (backFromFrame && !(target instanceof HTMLIFrameElement)) {
                leaveFrame();
                if (frameFocusRing('leave', Date.now(), tabbedAt, pressedAt) === 'show') showRing();
            }
            if (target instanceof HTMLElement) markClippedRing(target);
            // Once the browser has scrolled it in, clear of the window's edge and anything floating over it.
            if (target instanceof HTMLElement && root.dataset.focusRing) {
                setTimeout(() => { if (document.activeElement === target) revealFocusedControl(target); }, 0);
            }
            if (target instanceof HTMLElement && !topModal() && !target.closest('[aria-modal="true"]')) lastOutside = target;
        };
        // Runs once the batch of DOM changes has settled and react-native-web's own focus trap has
        // run its effect; a timer rather than an animation frame, which a background tab holds back.
        const focusNewModal = () => {
            if (timer) return;
            timer = setTimeout(() => {
                timer = 0;
                const modal = topModal();
                if (modal === focusedModal) return;
                if (!focusedModal) opener = lastOutside;
                focusedModal = modal;
                if (modal) {
                    nameModal(modal);
                    focusInitial(modal);
                    return;
                }
                const active = document.activeElement;
                if ((!active || active === document.body) && opener?.isConnected) opener.focus();
                opener = null;
            }, MODAL_SETTLE_MS);
        };
        const observer = new MutationObserver(focusNewModal);
        observer.observe(document.body, { childList: true, subtree: true });
        // A dialog that fades in is hidden until its animation starts and changes no DOM after.
        window.addEventListener('animationstart', focusNewModal, true);
        window.addEventListener('animationend', focusNewModal, true);

        // The page's own handlers run first, so a screen that uses a key itself (the study
        // screen's answer keys, a text field's arrows) keeps it.
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('focusin', onFocusIn, true);
        window.addEventListener('blur', onWindowBlur);
        window.addEventListener('focus', onWindowFocus);
        return () => {
            window.removeEventListener('blur', onWindowBlur);
            window.removeEventListener('focus', onWindowFocus);
            leaveFrame();
            window.removeEventListener('focusin', onFocusIn, true);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('pointerdown', onPointerDown, true);
            observer.disconnect();
            window.removeEventListener('animationstart', focusNewModal, true);
            window.removeEventListener('animationend', focusNewModal, true);
            if (timer) clearTimeout(timer);
            style.remove();
            hideRing();
        };
    }, []);
}

// Drawn outside the control so a filled button keeps its own colour, with a band of the card colour
// between ring and control so it shows on the accent-coloured headers too. A field drawn as a row
// (`fieldRowProps`, lib/fieldRowFocus.ts) wears the ring on the row rather than on its input. A list
// row whose main control is only part of it (`data-hover-row`, lib/webHover.ts) wears the ring on
// the whole row, just inside its edge, instead of a box around the name alone.
// A control whose visible shape is smaller than its press area (a calendar day, a standalone
// checkbox or the dock's raised ＋ with its caption) wears the ring on `data-focus-face`.
const FOCUS_RING_CSS = `
/* React Native Web's switch input covers a pill but has square corners of its own. */
[data-switch] input[role="switch"] { border-radius: 9999px; }
/* Its thumb has an independent focus halo; the shared keyboard ring is the sole indicator. */
[data-switch] > div { box-shadow: none !important; }
html:not([data-focus-ring]) :focus { outline: none !important; }
html[data-focus-ring] :focus {
    outline: 2px solid var(--tus-focus-ring) !important;
    outline-offset: 2px !important;
    box-shadow: 0 0 0 2px var(--tus-focus-halo) !important;
}
html[data-focus-ring] input:focus, html[data-focus-ring] textarea:focus { outline-offset: 0 !important; box-shadow: none !important; }
html[data-focus-ring] :is([data-focus-inset], [data-focus-clipped]):focus {
    outline-offset: -2px !important;
    box-shadow: inset 0 0 0 4px var(--tus-focus-halo) !important;
}
html[data-focus-ring] :is(button, [role="button"], [role="checkbox"], [role="radio"]):focus:has([data-focus-face]) { outline: none !important; box-shadow: none !important; }
html[data-focus-ring] :is(button, [role="button"], [role="checkbox"], [role="radio"]):focus [data-focus-face] {
    outline: 2px solid var(--tus-focus-ring) !important;
    outline-offset: 2px !important;
    box-shadow: 0 0 0 2px var(--tus-focus-halo) !important;
}
html[data-focus-ring] [data-field-row] input:focus, html[data-focus-ring] [data-field-row] textarea:focus {
    outline: none !important;
    box-shadow: none !important;
}
html[data-focus-ring] [data-field-row]:is(:has(input:focus, textarea:focus), [data-frame-focus]) {
    outline: 2px solid var(--tus-focus-ring) !important;
    outline-offset: 2px !important;
    box-shadow: 0 0 0 2px var(--tus-focus-halo) !important;
}
html[data-focus-ring] [data-row-primary]:focus { outline: none !important; box-shadow: none !important; }
html[data-focus-ring] [data-hover-row]:has([data-row-primary]:focus) {
    outline: 2px solid var(--tus-focus-ring) !important;
    outline-offset: -2px !important;
}
`;

/**
 * A row that spans its card would lose the sides of a ring drawn outside it to the card's rounded
 * clip; such an element gets its ring drawn just inside its edge instead.
 */
function markClippedRing(element: HTMLElement): void {
    const rect = element.getBoundingClientRect();
    let clip: HTMLElement | null = element.parentElement;
    while (clip && clip !== document.body) {
        const style = getComputedStyle(clip);
        if (style.overflowX !== 'visible' || style.overflowY !== 'visible') break;
        clip = clip.parentElement;
    }
    const bounds = clip && clip !== document.body
        ? clip.getBoundingClientRect()
        : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const room = 3;
    const clipped = rect.left - bounds.left < room
        || bounds.right - rect.right < room
        || rect.top - bounds.top < room
        || bounds.bottom - rect.bottom < room;
    // Its own attribute: a control that asks for an inset ring (`data-focus-inset`) keeps it.
    if (clipped) element.dataset.focusClipped = '';
    else delete element.dataset.focusClipped;
}

/** How long after the last DOM change a newly opened modal takes focus. */
const MODAL_SETTLE_MS = 32;

const FOCUSABLE = 'a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable="true"]';
const MENU_ITEM_ROLES = new Set(['menuitem', 'menuitemcheckbox', 'menuitemradio', 'radio', 'checkbox']);

function topModal(): HTMLElement | null {
    const modals = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
    for (let index = modals.length - 1; index >= 0; index -= 1) {
        if (isShown(modals[index])) return modals[index];
    }
    return null;
}

function isShown(element: HTMLElement): boolean {
    if (element.getClientRects().length === 0) return false;
    return getComputedStyle(element).visibility !== 'hidden';
}

function isEditable(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function isDisabled(element: HTMLElement): boolean {
    return (element as HTMLButtonElement).disabled === true || element.getAttribute('aria-disabled') === 'true';
}

/**
 * Makes a scrolling region of a modal that holds no control of its own (a list to read) a Tab
 * stop, so the arrow keys and Page Down can scroll it.
 */
function makeScrollRegionsFocusable(container: HTMLElement): void {
    container.querySelectorAll<HTMLElement>('div').forEach((element) => {
        if (element.hasAttribute('tabindex') || element.scrollHeight <= element.clientHeight + 1) return;
        const overflow = getComputedStyle(element).overflowY;
        if (overflow !== 'auto' && overflow !== 'scroll') return;
        if (element.querySelector(FOCUSABLE)) return;
        element.tabIndex = 0;
    });
}

/** The controls Tab visits inside `container`, in order, without the dimmed backdrop. */
function tabbables(container: HTMLElement): HTMLElement[] {
    makeScrollRegionsFocusable(container);
    const box = container.getBoundingClientRect();
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((element) => {
        if (element.tabIndex < 0 || isDisabled(element) || !isShown(element)) return false;
        if (element.closest('[aria-hidden="true"]')) return false;
        // A pressable used as a wrapper (a card that swallows taps for its backdrop) has no role
        // and holds the real controls; Tab goes to those.
        if (element.tagName === 'DIV' && !element.getAttribute('role') && element.querySelector(FOCUSABLE)) return false;
        const rect = element.getBoundingClientRect();
        if (coversLayer(rect.width, rect.height, box.width, box.height) && !element.querySelector(FOCUSABLE)) {
            // The backdrop: Escape closes the surface, so Tab never needs to stop on it.
            element.tabIndex = -1;
            return false;
        }
        return true;
    });
}

function cycleTab(modal: HTMLElement, backwards: boolean): boolean {
    const items = tabbables(modal);
    if (items.length === 0) return false;
    const current = items.indexOf(document.activeElement as HTMLElement);
    const last = items.length - 1;
    const next = backwards
        ? (current <= 0 ? last : current - 1)
        : (current < 0 || current === last ? 0 : current + 1);
    items[next].focus();
    return true;
}

/**
 * The items of the menu in `container`: its menu items, and the ticked options (`MenuItem` with
 * `checked` is a radio or checkbox) when it is a menu at all. A form's checkboxes are no menu.
 */
function menuItems(container: HTMLElement): HTMLElement[] {
    const all = Array.from(container.querySelectorAll<HTMLElement>('[role]')).filter((element) => (
        MENU_ITEM_ROLES.has(element.getAttribute('role') ?? '') && !isDisabled(element) && isShown(element)
    ));
    const isMenu = container.getAttribute('role') === 'menu' || all.some((element) => element.getAttribute('role')?.startsWith('menuitem'));
    return isMenu ? all : [];
}

/** Moves focus through a menu or a row of tabs with the arrow keys; whether the key was used. */
function moveWithinGroup(key: string, modal: HTMLElement | null): boolean {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (isEditable(active)) return false;
    const role = active?.getAttribute('role') ?? null;

    if (role === 'tab' && active) {
        const list = active.closest<HTMLElement>('[role="tablist"]');
        if (!list) return false;
        const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).filter((tab) => !isDisabled(tab));
        const next = stepIndex(tabs.indexOf(active), tabs.length, key, 'horizontal');
        if (next === null) return false;
        tabs[next].focus();
        if (tabs[next].getAttribute('aria-selected') !== 'true') tabs[next].click();
        return true;
    }

    // A menu: its items move with Up and Down. From outside the items (the backdrop, or nothing
    // focused yet) the first arrow enters the menu; from another control it stays put.
    const menu = active?.closest<HTMLElement>('[role="menu"]') ?? modal?.querySelector<HTMLElement>('[role="menu"]') ?? modal;
    if (!menu || axisForRole(role) === 'horizontal') return false;
    if (modal) tabbables(modal); // Takes the backdrop out of the Tab order, so it counts as outside.
    const items = menuItems(menu);
    const current = active ? items.indexOf(active) : -1;
    if (current < 0 && active && active !== document.body && active.tabIndex >= 0 && modal?.contains(active)) return false;
    const next = stepIndex(current, items.length, key, 'vertical');
    if (next === null) return false;
    items[next].focus();
    return true;
}

/**
 * Space ticks a checkbox or switch and chooses a radio, tab or menu item, as it does in any web
 * form. react-native-web presses only buttons with Space (Enter works for every role), so the
 * other roles get a click, which their Pressable handles as a press.
 */
function pressWithSpace(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement) || target.tagName === 'BUTTON' || isEditable(target) || isDisabled(target)) return false;
    if (!SPACE_PRESS_ROLES.has(target.getAttribute('role') ?? '')) return false;
    target.click();
    return true;
}

/**
 * Follows a link drawn as text inside a sentence (`<Text onPress accessibilityRole="link">`), as
 * Enter follows any link. react-native-web renders it as a focusable `<span>` that only answers a
 * click; a pressable link is an `<a>` or `<button>` and already takes Enter.
 */
function pressTextLink(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement) || target.tagName !== 'SPAN' || target.getAttribute('role') !== 'link') return false;
    if (isDisabled(target)) return false;
    target.click();
    return true;
}

const SPACE_PRESS_ROLES = new Set(['checkbox', 'switch', 'radio', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option']);

/**
 * Gives a dialog, sheet or menu the name a screen reader announces as focus enters it: its title
 * (the first heading), or the label of the menu inside it. react-native-web's Modal has none.
 */
function nameModal(modal: HTMLElement): void {
    if (modal.hasAttribute('aria-label') || modal.hasAttribute('aria-labelledby')) return;
    const heading = modal.querySelector<HTMLElement>('[role="heading"], h1, h2, h3');
    const name = heading?.innerText.trim() || modal.querySelector('[role="menu"][aria-label]')?.getAttribute('aria-label');
    if (name) modal.setAttribute('aria-label', name);
}

/** Puts focus inside a dialog, sheet or menu that has just opened. */
function focusInitial(modal: HTMLElement): void {
    // react-native-web's focus trap has already focused the first element, which is usually the
    // backdrop; a field that focused itself (autoFocus) keeps focus.
    const items = tabbables(modal);
    if (items.includes(document.activeElement as HTMLElement)) return;
    const menu = modal.querySelector<HTMLElement>('[role="menu"]') ?? modal;
    const firstItem = menuItems(menu)[0];
    if (firstItem) {
        firstItem.focus({ preventScroll: true });
        return;
    }
    // A field is taken only while it is in sight: a note at the foot of a long form would scroll
    // the sheet down past its first rows as it opens. Nothing here scrolls the dialog.
    const bounds = modal.getBoundingClientRect();
    const inSight = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return rect.top >= bounds.top && rect.bottom <= Math.min(bounds.bottom, window.innerHeight);
    };
    const field = items.find((element) => (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') && inSight(element));
    const target = field ?? items[0];
    if (target) {
        target.focus({ preventScroll: true });
        return;
    }
    // Nothing to operate: the dialog itself takes focus, so Escape and screen readers reach it.
    if (modal.tabIndex < 0) modal.tabIndex = -1;
    modal.focus({ preventScroll: true });
}
