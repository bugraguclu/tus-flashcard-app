import { useEffect, useRef } from 'react';
import { Platform, type View } from 'react-native';

/**
 * Web: lets a tap through a modal that is animating out. react-native-web wraps a modal's content in
 * full-window layers of its own, which go on taking clicks until the modal is unmounted, even when
 * nothing drawn in it does. A tap in the first moments of the screen a menu opened then went to the
 * fading menu, and the field that already had the caret lost it.
 *
 * Give the returned ref to the first view inside the `Modal`.
 */
export function useLeavingModalTouches(visible: boolean) {
    const contentRef = useRef<View>(null);
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        // The outermost layer, directly inside the modal's own host in <body>. It is made anew each
        // time the modal is shown; the host is not, and would keep what is written on it.
        let layer = contentRef.current as unknown as HTMLElement | null;
        while (layer?.parentElement && layer.parentElement.parentElement !== document.body) layer = layer.parentElement;
        if (layer?.parentElement) layer.style.pointerEvents = visible ? '' : 'none';
    }, [visible]);
    return contentRef;
}
