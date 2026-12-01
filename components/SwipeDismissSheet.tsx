import { useOpeningAccessibilityFocus } from '../hooks/useOpeningAccessibilityFocus';
import React, { createContext, forwardRef, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
    Animated,
    Keyboard,
    type LayoutChangeEvent,
    PanResponder,
    Platform,
    ScrollView,
    StyleProp,
    StyleSheet,
    TouchableOpacity,
    useWindowDimensions,
    View,
    ViewStyle,
    type PanResponderGestureState,
    type ScrollViewProps,
    type ViewProps,
} from 'react-native';
import { Text } from './AppText';
import { useI18n } from '../hooks/useI18n';
import { MotionEasing, MotionSpring } from '../constants/motion';
import { Spacing, useThemeColors } from '../constants/theme';
import type { SheetPresentation } from '../lib/sheetPresentation';
import { CloseButton } from './ui/Button';
import { Type } from './ui/tokens';

interface SwipeDismissSheetProps {
    active?: boolean;
    accessibilityViewIsModal?: boolean;
    children: React.ReactNode;
    /**
     * False while the sheet has to stay open (a recording, an unlock in progress): it does not
     * drag or close from the grabber, and the grabber's place stays so nothing moves. As a dialog,
     * its close button fades and does nothing.
     */
    enabled?: boolean;
    /**
     * `dialog` on a wide window (`lib/sheetPresentation`): no grabber and no pull-down; the title
     * sits at the leading edge and a close button at the trailing one, as in `AppDialog`.
     */
    presentation?: SheetPresentation;
    /**
     * Asked to close by the dialog's close button or the VoiceOver escape gesture of a dialog: the
     * owner plays the exit. Without it the sheet slides itself away and calls `onDismiss`.
     */
    onClose?: () => void;
    /** Spoken for the dialog's close button; "Kapat" by default. */
    closeLabel?: string;
    onDismiss: () => void;
    onLayout?: (event: LayoutChangeEvent) => void;
    /**
     * The sheet's vertical offset, owned by whoever presents it (`BottomSheetModal`), so its
     * backdrop can dim with the drag and the owner can slide the sheet in and out. Without it the
     * sheet keeps its own offset and rests at 0 whenever it becomes active.
     */
    position?: Animated.Value;
    style?: StyleProp<ViewStyle>;
    /** The sheet's title, centred under the grabber. A sheet has no close button: it is pulled down. */
    title?: string;
    subtitle?: string;
    /** A control at the title's leading edge, such as a back arrow inside the sheet. */
    headerLeft?: React.ReactNode;
    /** The sheet's commit action, such as Add, at the title's trailing edge. */
    headerRight?: React.ReactNode;
}

/** Finger travel before a touch becomes a drag: a tap that wobbles a little stays a tap. */
const DRAG_SLOP = 8;
const DISMISS_DISTANCE = 72;
const DISMISS_VELOCITY = 0.8;
// The browser has no native animation driver; asking for it only logs a fallback warning.
const NATIVE_DRIVER = Platform.OS !== 'web';

/** Lets a part of the sheet that moves under the finger by itself keep the touch from the sheet. */
interface SheetDragGate {
    exclude: () => void;
}

const SheetDragContext = createContext<SheetDragGate | null>(null);

/**
 * A bottom-sheet surface with a grabber and a title, pulled down to dismiss from anywhere on it
 * except a part that scrolls (`SheetScrollView`) or edits text (`SheetNoDrag`), the way an
 * iPhone sheet does. Tapping the grabber or the VoiceOver escape gesture also dismisses it.
 * As a `dialog` it has neither grabber nor pull-down: its close button asks the owner to close it.
 */
export default function SwipeDismissSheet({
    active = true,
    accessibilityViewIsModal,
    children,
    enabled = true,
    presentation = 'sheet',
    onClose,
    closeLabel,
    onDismiss,
    onLayout,
    position,
    style,
    title,
    subtitle,
    headerLeft,
    headerRight,
}: SwipeDismissSheetProps) {
    const { height } = useWindowDimensions();
    const { l } = useI18n();
    const colors = useThemeColors();
    const ownTranslateY = useRef(new Animated.Value(0)).current;
    const translateY = position ?? ownTranslateY;
    const dismissing = useRef(false);
    const excludedTouch = useRef(false);
    const dragStart = useRef(0);
    const dragging = useRef(false);

    // React Native keeps a Modal's children mounted while `visible` is false. Reset the
    // gesture state whenever that modal opens so the same sheet can be dismissed repeatedly.
    // An owned position is left alone: the owner is sliding the sheet in from below.
    useEffect(() => {
        if (!active) return;
        dismissing.current = false;
        if (position) return;
        translateY.stopAnimation();
        translateY.setValue(0);
    }, [active, position, translateY]);

    const dismiss = useCallback(() => {
        if (dismissing.current) return;
        dismissing.current = true;
        Keyboard.dismiss();
        Animated.timing(translateY, {
            toValue: Math.max(height, 600),
            duration: 180,
            easing: MotionEasing.out,
            useNativeDriver: NATIVE_DRIVER,
        }).start(() => onDismiss());
    }, [height, onDismiss, translateY]);

    const gate = useMemo<SheetDragGate>(() => ({ exclude: () => { excludedTouch.current = true; } }), []);

    // The responder is built once and reads what changes between renders from here. A responder
    // built anew starts a new gesture, so an owner that re-rendered mid-drag (a running
    // stopwatch, the keyboard closing) dropped the sheet back to the top under the finger.
    const live = useRef({ dismiss, enabled });
    live.current = { dismiss, enabled };

    const panResponder = useMemo(() => {
        const settle = () => {
            Animated.spring(translateY, {
                toValue: 0,
                ...MotionSpring.snap,
                useNativeDriver: NATIVE_DRIVER,
            }).start();
        };
        const pullsDown = (gesture: PanResponderGestureState) => (
            gesture.dy > DRAG_SLOP && Math.abs(gesture.dy) > Math.abs(gesture.dx)
        );
        return PanResponder.create({
            // The sheet is an ancestor of everything on it, so this runs before any part of it
            // hears about the touch; a scrolling part then marks the touch as its own.
            onStartShouldSetPanResponderCapture: () => {
                excludedTouch.current = false;
                return false;
            },
            // Bubble phase, once every control under the finger has declined the touch. A sheet
            // inside a React Native Modal has to take it here: the Modal claims any touch nobody
            // else wants, and after that the sheet is never asked about the drag.
            onStartShouldSetPanResponder: () => live.current.enabled && !excludedTouch.current,
            // A control that took the touch keeps a tap, and gives it up once the finger clearly
            // travels down.
            onMoveShouldSetPanResponder: (_event, gesture) => live.current.enabled && !excludedTouch.current && pullsDown(gesture),
            onPanResponderGrant: () => {
                dragging.current = false;
            },
            onPanResponderMove: (_event, gesture) => {
                if (!dragging.current) {
                    if (!pullsDown(gesture)) return;
                    // Follow the finger from here, so the sheet does not jump by the slop.
                    dragging.current = true;
                    dragStart.current = gesture.dy;
                }
                translateY.setValue(Math.max(0, gesture.dy - dragStart.current));
            },
            onPanResponderRelease: (_event, gesture) => {
                if (!dragging.current) return;
                dragging.current = false;
                const distance = gesture.dy - dragStart.current;
                if (distance >= DISMISS_DISTANCE || (distance > 12 && gesture.vy >= DISMISS_VELOCITY)) {
                    live.current.dismiss();
                    return;
                }
                settle();
            },
            onPanResponderTerminate: () => {
                if (!dragging.current) return;
                dragging.current = false;
                settle();
            },
            // Until the sheet moves, a part of it that scrolls sideways may still take the touch.
            onPanResponderTerminationRequest: () => !dragging.current,
        });
    }, [translateY]);

    const hasHeader = Boolean(title || subtitle || headerLeft || headerRight);
    const headingRef = useRef<any>(null);
    useOpeningAccessibilityFocus(headingRef, active && accessibilityViewIsModal !== false);
    const hasSides = Boolean(headerLeft || headerRight);

    if (presentation === 'dialog') {
        const requestClose = onClose ?? dismiss;
        const close = (
            <CloseButton accessibilityLabel={closeLabel ?? l('Kapat', 'Close')} onPress={requestClose} disabled={!enabled} />
        );
        return (
            <SheetDragContext.Provider value={gate}>
                {/* The owner moves the dialog (it fades and grows in place); nothing here drags it. */}
                <Animated.View
                    style={style}
                    accessibilityViewIsModal={accessibilityViewIsModal}
                    onAccessibilityEscape={enabled ? requestClose : undefined}
                    onLayout={onLayout}
                >
                    {/* The grabber's place on a phone, kept empty so the content below stays the
                        same child: a window resized across the dialog width keeps what is typed
                        and scrolled in it instead of building it anew. */}
                    {null}
                    {hasHeader ? (
                        <View style={styles.dialogHeader}>
                            {headerLeft ? <View style={styles.dialogSide}>{headerLeft}</View> : null}
                            <View style={styles.dialogCopy}>
                                {title ? (
                                    <Text ref={headingRef} style={[styles.dialogTitle, { color: colors.textPrimary }]} accessibilityRole="header" numberOfLines={2}>
                                        {title}
                                    </Text>
                                ) : null}
                                {subtitle ? (
                                    <Text style={[styles.dialogSubtitle, { color: colors.textMuted }]} numberOfLines={2}>
                                        {subtitle}
                                    </Text>
                                ) : null}
                            </View>
                            {headerRight ? <View style={styles.dialogSide}>{headerRight}</View> : null}
                            <View style={styles.dialogClose}>{close}</View>
                        </View>
                    ) : (
                        // Content that draws its own heading starts where it would under a grabber,
                        // with the close button in the corner beside it.
                        <View style={styles.dialogTopSpace}>
                            <View style={styles.dialogCornerClose}>{close}</View>
                        </View>
                    )}
                    {children}
                </Animated.View>
            </SheetDragContext.Provider>
        );
    }

    return (
        <SheetDragContext.Provider value={gate}>
            <Animated.View
                style={[style, { transform: [{ translateY }] }]}
                accessibilityViewIsModal={accessibilityViewIsModal}
                onAccessibilityEscape={enabled ? dismiss : undefined}
                onLayout={onLayout}
                {...panResponder.panHandlers}
            >
                <TouchableOpacity
                    style={styles.grabberButton}
                    onPress={dismiss}
                    disabled={!enabled}
                    accessibilityElementsHidden={!enabled}
                    importantForAccessibility={enabled ? 'auto' : 'no-hide-descendants'}
                    accessibilityRole="button"
                    accessibilityLabel={l('Paneli kapat', 'Close sheet')}
                    accessibilityHint={l('Dokunun veya aşağı sürükleyin', 'Tap or swipe down')}
                >
                    <View style={[styles.grabber, { backgroundColor: colors.textMuted }, !enabled && styles.grabberLocked]} />
                </TouchableOpacity>
                {hasHeader ? (
                    <View style={[styles.header, hasSides && styles.headerWithSides]}>
                        {hasSides ? <View style={[styles.side, styles.sideStart]}>{headerLeft}</View> : null}
                        <View style={styles.headerCopy}>
                            {title ? (
                                <Text ref={headingRef} style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header" numberOfLines={2}>
                                    {title}
                                </Text>
                            ) : null}
                            {subtitle ? (
                                <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={2}>
                                    {subtitle}
                                </Text>
                            ) : null}
                        </View>
                        {hasSides ? <View style={[styles.side, styles.sideEnd]}>{headerRight}</View> : null}
                    </View>
                ) : null}
                {children}
            </Animated.View>
        </SheetDragContext.Provider>
    );
}

/**
 * The scrolling part of a sheet. While its content is taller than it, a drag inside scrolls the
 * content and leaves the sheet where it is; while the content fits, it does not scroll and the
 * sheet is pulled down from it like from anywhere else. A hairline appears under the title only
 * while content is scrolled beneath it. Outside a sheet it is a plain ScrollView.
 */
export const SheetScrollView = forwardRef<ScrollView, ScrollViewProps>(function SheetScrollView(props, ref) {
    const gate = useContext(SheetDragContext);
    if (!gate) return <ScrollView ref={ref} {...props} />;
    return <SheetScrollArea ref={ref} gate={gate} {...props} />;
});

const SheetScrollArea = forwardRef<ScrollView, ScrollViewProps & { gate: SheetDragGate }>(function SheetScrollArea(
    { gate, onLayout, onContentSizeChange, onScroll, scrollEnabled = true, scrollEventThrottle = 16, ...props },
    ref,
) {
    const colors = useThemeColors();
    const [viewportHeight, setViewportHeight] = useState(0);
    const [contentHeight, setContentHeight] = useState(0);
    const [scrolledUnder, setScrolledUnder] = useState(false);
    // Until both are measured it counts as scrolling, so the first touch cannot drag the sheet.
    const overflows = viewportHeight === 0 || contentHeight > viewportHeight + 1;
    const scrolls = scrollEnabled && overflows;
    const scrollRef = useRef<ScrollView | null>(null);
    const setRefs = useCallback((node: ScrollView | null) => {
        scrollRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    }, [ref]);
    // Once the content fits again (the keyboard went down, a picker closed, a field was emptied),
    // scrolling is switched off; a scroll view left at an offset then would stay there with a
    // gap above its content and no way to drag it back, so it returns to the top.
    const offsetRef = useRef(0);
    useEffect(() => {
        if (scrolls || viewportHeight === 0 || Math.abs(offsetRef.current) < 0.5) return;
        offsetRef.current = 0;
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, [scrolls, viewportHeight, contentHeight]);

    return (
        <View
            style={styles.scrollArea}
            onStartShouldSetResponderCapture={() => {
                if (scrolls) gate.exclude();
                return false;
            }}
        >
            <ScrollView
                ref={setRefs}
                {...props}
                scrollEnabled={scrolls}
                scrollEventThrottle={scrollEventThrottle}
                onLayout={(event) => {
                    setViewportHeight(event.nativeEvent.layout.height);
                    onLayout?.(event);
                }}
                onContentSizeChange={(width, height) => {
                    setContentHeight(height);
                    onContentSizeChange?.(width, height);
                }}
                onScroll={(event) => {
                    offsetRef.current = event.nativeEvent.contentOffset.y;
                    const under = event.nativeEvent.contentOffset.y > 0.5;
                    setScrolledUnder((current) => (current === under ? current : under));
                    onScroll?.(event);
                }}
            />
            {scrolls && scrolledUnder ? (
                <View style={[styles.scrollEdge, { backgroundColor: colors.border }]} />
            ) : null}
        </View>
    );
});

/**
 * A part of a sheet that never drags it: a multi-line field, which scrolls its text and selects
 * it under the finger by itself.
 */
export function SheetNoDrag({ onStartShouldSetResponderCapture, ...props }: ViewProps) {
    const gate = useContext(SheetDragContext);
    return (
        <View
            {...props}
            onStartShouldSetResponderCapture={(event) => {
                gate?.exclude();
                return onStartShouldSetResponderCapture?.(event) ?? false;
            }}
        />
    );
}

const styles = StyleSheet.create({
    // The system sheet's grabber (iOS 26, measured on the routed form sheets): 36 × 5 points, 5
    // points under the top edge, a mid grey at half strength. The title stays where it was, 38
    // points under the top edge, as the system sheet's title is.
    grabberButton: {
        alignSelf: 'center',
        width: 88,
        height: 22,
        alignItems: 'center',
        paddingTop: 5,
    },
    grabber: {
        width: 36,
        height: 5,
        borderRadius: 2.5,
        opacity: 0.5,
    },
    grabberLocked: { opacity: 0 },
    header: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 40,
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.xs,
        paddingBottom: Spacing.md,
    },
    // A side control brings its own touch padding.
    headerWithSides: { paddingHorizontal: Spacing.sm },
    // Equal sides keep the title centred under the grabber whatever sits beside it.
    side: { width: 76, justifyContent: 'center' },
    sideStart: { alignItems: 'flex-start' },
    sideEnd: { alignItems: 'flex-end' },
    headerCopy: { flex: 1, minWidth: 0, alignItems: 'center', gap: Spacing.xxs },
    title: { ...Type.sectionTitle, lineHeight: 22, textAlign: 'center' },
    subtitle: { ...Type.caption, textAlign: 'center' },
    // The dialog's header is `AppDialog`'s: the title at the content's leading edge, the close
    // button's glyph near the trailing one, its 44-point target overhanging the row.
    dialogHeader: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.md,
    },
    dialogSide: { justifyContent: 'center' },
    dialogCopy: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    dialogTitle: { ...Type.title, lineHeight: 24 },
    dialogSubtitle: { ...Type.caption },
    dialogClose: { marginVertical: -Spacing.sm, marginRight: -Spacing.sm },
    // As tall as a grabber's place, above the content so the corner button takes its taps.
    dialogTopSpace: { height: 22, zIndex: 1 },
    dialogCornerClose: { position: 'absolute', top: Spacing.sm, right: -Spacing.sm },
    // A ScrollView's own flex, moved to the area around it so the sheet lays out as before.
    scrollArea: { flexGrow: 1, flexShrink: 1 },
    scrollEdge: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: StyleSheet.hairlineWidth,
        pointerEvents: 'none',
    },
});
