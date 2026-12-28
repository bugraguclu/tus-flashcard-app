import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, ScrollView, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../AppText';
import { NATIVE_DRIVER } from '../../constants/motion';
import { OnboardingLayout, OnboardingMotion, onboardingEase, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useI18n } from '../../hooks/useI18n';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { CheckGlyph, ChevronLeftGlyph } from '../UiGlyphs';
import Sink from './Sink';

const BEAR = {
    wave: require('../../assets/onboarding/bear-selam.png'),
    wave2: require('../../assets/onboarding/bear-selam-2.png'),
    point: require('../../assets/onboarding/bear-isaret.png'),
    approve: require('../../assets/onboarding/bear-onay.png'),
    think: require('../../assets/onboarding/bear-dusun.png'),
    card: require('../../assets/onboarding/bear-kart.png'),
    stand: require('../../assets/onboarding/bear-duz.png'),
    blink: require('../../assets/onboarding/bear-duz-kirp.png'),
    stopwatch: require('../../assets/onboarding/bear-kronometre.png'),
    plan: require('../../assets/onboarding/bear-plan.png'),
} as const;
export type BearPose = Exclude<keyof typeof BEAR, 'wave2' | 'blink'>;

/**
 * The bear in a lab coat. Waving, it moves its paw for six frames as its screen opens; standing,
 * it blinks now and then. Under Reduce Motion it holds still.
 */
export function Bear({ pose, size, style }: { pose: BearPose; size: number; style?: StyleProp<ViewStyle> }) {
    const palette = useOnboardingPalette();
    const reduceMotion = useReduceMotion();
    const [frame, setFrame] = useState<keyof typeof BEAR>(pose);

    useEffect(() => {
        setFrame(pose);
        if (reduceMotion) return undefined;
        if (pose === 'wave') {
            let count = 0;
            const timer = setInterval(() => {
                count += 1;
                const done = count >= OnboardingMotion.waveFrames;
                setFrame(!done && count % 2 ? 'wave2' : 'wave');
                if (done) clearInterval(timer);
            }, OnboardingMotion.waveFrame);
            return () => clearInterval(timer);
        }
        if (pose === 'stand') {
            let open: ReturnType<typeof setTimeout> | undefined;
            const timer = setInterval(() => {
                setFrame('blink');
                open = setTimeout(() => setFrame('stand'), OnboardingMotion.blink);
            }, OnboardingMotion.blinkEvery);
            return () => {
                clearInterval(timer);
                if (open) clearTimeout(open);
            };
        }
        return undefined;
    }, [pose, reduceMotion]);

    return (
        <View style={[{ width: size, height: size }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={[styles.bearShadow, { backgroundColor: palette.bearShadow }]} />
            {/* Both frames of a two-frame pose stay mounted, so the swap never flashes an empty box. */}
            {(Object.keys(BEAR) as (keyof typeof BEAR)[])
                .filter((key) => key === frame || key === pose || (pose === 'wave' && key === 'wave2') || (pose === 'stand' && key === 'blink'))
                .map((key) => (
                    <Image
                        key={key}
                        source={BEAR[key]}
                        style={[styles.bearImage, { opacity: key === frame ? 1 : 0 }]}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                    />
                ))}
        </View>
    );
}

/**
 * What the bear says. A sentence that changes while the screen is open arrives with a short rise;
 * the one a screen opens with is simply there.
 */
export function Balloon({ title, note, tail, bare = false, style }: {
    title: string;
    note?: string;
    tail: 'left' | 'down';
    /** No tail: the bear made way for large text. */
    bare?: boolean;
    style?: StyleProp<ViewStyle>;
}) {
    const palette = useOnboardingPalette();
    const reduceMotion = useReduceMotion();
    const arrive = useRef(new Animated.Value(1)).current;
    const first = useRef(true);
    const said = `${title}|${note ?? ''}`;

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        arrive.setValue(0);
        Animated.timing(arrive, { toValue: 1, duration: OnboardingMotion.balloon, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER }).start();
    }, [arrive, said]);

    const down = tail === 'down';
    const rise = reduceMotion ? 0 : arrive.interpolate({ inputRange: [0, 1], outputRange: [3, 0] });
    return (
        <View
            style={[styles.balloon, down ? styles.balloonDown : styles.balloonLeft, { backgroundColor: palette.surface, borderColor: palette.ink }, style]}
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={note ? `${title} ${note}` : title}
        >
            {bare ? null : (
                <View style={[styles.tail, down ? styles.tailDown : styles.tailLeft, { backgroundColor: palette.surface, borderColor: palette.ink }]} />
            )}
            <Animated.View style={{ opacity: arrive, transform: [{ translateY: rise }], gap: down ? 5 : 3 }}>
                <Text style={[down ? styles.balloonTitleBig : styles.balloonTitle, { color: palette.ink }]}>{title}</Text>
                {note ? <Text style={[down ? styles.balloonNoteBig : styles.balloonNote, { color: palette.secondary }]}>{note}</Text> : null}
            </Animated.View>
        </View>
    );
}

/** A question screen's opening: the bear at the left, talking. Large text on a narrow phone takes the bear's place. */
export function Stage({ pose, title, note, small = false }: { pose: BearPose; title: string; note?: string; small?: boolean }) {
    const cramped = useCrampedText();
    return (
        <View style={[styles.stage, (small || cramped) && styles.stageSmall]}>
            {cramped ? null : <Bear pose={pose} size={small ? 80 : 96} />}
            <Balloon title={title} note={note} tail="left" bare={cramped} />
        </View>
    );
}

/** A data screen's opening: label, heading and one line, the bear stepping aside. No balloon. */
export function Head({ label, title, titleNode, note, pose, narrow = false }: {
    label?: string;
    title?: string;
    /** A heading that is more than one run of text (the score gap). */
    titleNode?: React.ReactNode;
    note?: string;
    pose: BearPose;
    narrow?: boolean;
}) {
    const palette = useOnboardingPalette();
    const cramped = useCrampedText();
    return (
        <View style={[styles.head, narrow && styles.headNarrow]}>
            <View style={styles.headText}>
                {label ? <Text style={[styles.headLabel, { color: palette.green }]}>{label}</Text> : null}
                {titleNode ?? (
                    <Text style={[title && title.length > 18 ? styles.headTitleLong : styles.headTitle, { color: palette.ink }]} accessibilityRole="header">
                        {title}
                    </Text>
                )}
                {note ? <Text style={[styles.headNote, { color: palette.secondary }]}>{note}</Text> : null}
            </View>
            {cramped ? null : <Bear pose={pose} size={narrow ? 66 : 84} />}
        </View>
    );
}

/**
 * A bar that fills to `share` of its width. The fill keeps its rounded end by sliding in from the
 * left instead of stretching. Reduce Motion sets it in place.
 */
export function FillBar({ share, height = 8, duration = OnboardingMotion.fill, delay = 0, color, track, style, framed = false }: {
    share: number;
    height?: number;
    duration?: number;
    delay?: number;
    color?: string;
    track?: string;
    style?: StyleProp<ViewStyle>;
    /** The progress bar's ink outline. */
    framed?: boolean;
}) {
    const palette = useOnboardingPalette();
    const reduceMotion = useReduceMotion();
    const [width, setWidth] = useState(0);
    const value = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (reduceMotion) {
            value.setValue(share);
            return undefined;
        }
        const animation = Animated.timing(value, { toValue: share, duration, delay, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER });
        animation.start();
        return () => animation.stop();
    }, [delay, duration, reduceMotion, share, value]);

    return (
        <View
            onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
            style={[
                styles.fillTrack,
                { height, backgroundColor: track ?? palette.pageDeep },
                framed && { borderWidth: OnboardingLayout.border, borderColor: palette.ink },
                style,
            ]}
        >
            {width > 0 ? (
                <Animated.View
                    style={[
                        styles.fill,
                        {
                            width,
                            backgroundColor: color ?? palette.green,
                            transform: [{ translateX: value.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }],
                        },
                    ]}
                />
            ) : null}
        </View>
    );
}

/** The strip above every screen but the first: Back, and how far along the flow is. */
export function TopBar({ onBack, progress }: { onBack: () => void; progress: number }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    return (
        <View style={styles.topBar}>
            <Sink
                onPress={onBack}
                faceColor={palette.surface}
                edgeColor={palette.ink}
                radius={12}
                style={styles.back}
                faceStyle={styles.backFace}
                accessibilityLabel={l('Geri', 'Back')}
            >
                <ChevronLeftGlyph color={palette.ink} size={20} />
            </Sink>
            <View
                style={styles.progress}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={l('İlerleme', 'Progress')}
                accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            >
                <FillBar share={progress} height={10} duration={OnboardingMotion.progress} framed />
            </View>
        </View>
    );
}

/** The flow's main button. */
export function PrimaryButton({ label, onPress, disabled = false, style }: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
}) {
    const palette = useOnboardingPalette();
    return (
        <Sink
            onPress={onPress}
            disabled={disabled}
            faceColor={disabled ? palette.pageDeep : palette.button}
            edgeColor={disabled ? palette.disabledEdge : palette.buttonEdge}
            style={style}
            faceStyle={styles.primaryFace}
        >
            <Text style={[styles.primaryLabel, { color: disabled ? palette.disabledText : palette.onGreen }]}>{label}</Text>
        </Sink>
    );
}

/** A quiet text button under the main one ("Şimdi değil"). */
export function PlainButton({ label, onPress, small = false }: { label: string; onPress: () => void; small?: boolean }) {
    const palette = useOnboardingPalette();
    return (
        <Sink onPress={onPress} faceColor="transparent" edgeColor="transparent" faceStyle={styles.plainFace}>
            <Text style={[small ? styles.plainLabelSmall : styles.plainLabel, { color: palette.secondary }]}>{label}</Text>
        </Sink>
    );
}

/** The dot at a choice's right edge: a ring, or the green disc with a tick once chosen. */
export function ChoiceDot({ selected, square = false }: { selected: boolean; square?: boolean }) {
    const palette = useOnboardingPalette();
    return (
        <View
            style={[
                styles.dot,
                square && styles.dotSquare,
                { backgroundColor: selected ? palette.green : palette.page, borderColor: selected ? palette.greenDeep : palette.dotRing },
            ]}
        >
            {selected ? <CheckGlyph color={palette.onGreen} size={14} strokeWidth={3} /> : null}
        </View>
    );
}

/** One choice of a list: a name, a line under it, a note at the right, and the dot. */
export function OptionRow({ title, note, side, sideStrong = false, selected, onPress, compact = false, square = false, role = 'radio', style }: {
    title: string;
    note?: string;
    side?: string;
    /** The side note is data (a score), not a remark: ink, tabular. */
    sideStrong?: boolean;
    selected: boolean;
    onPress: () => void;
    compact?: boolean;
    square?: boolean;
    role?: 'radio' | 'checkbox';
    style?: StyleProp<ViewStyle>;
}) {
    const palette = useOnboardingPalette();
    const cramped = useCrampedText();
    const sideColor = sideStrong ? palette.ink : selected ? palette.chosenNote : palette.secondary;
    const sideText = side ? <Text style={[sideStrong ? styles.optionSideStrong : styles.optionSide, { color: sideColor }]}>{side}</Text> : null;
    return (
        <Sink
            onPress={onPress}
            faceColor={selected ? palette.greenTint : palette.surface}
            edgeColor={selected ? palette.greenDeep : palette.ink}
            borderColor={selected ? palette.green : palette.ink}
            accessibilityRole={role}
            accessibilityLabel={[title, note, side].filter(Boolean).join(', ')}
            checked={selected}
            style={style}
            faceStyle={[styles.option, compact && styles.optionCompact]}
        >
            <View style={styles.optionText}>
                <Text style={[compact ? styles.optionTitleCompact : styles.optionTitle, { color: palette.ink }]}>{title}</Text>
                {note ? <Text style={[compact ? styles.optionNoteCompact : styles.optionNote, { color: palette.secondary }]}>{note}</Text> : null}
                {cramped ? sideText : null}
            </View>
            {cramped ? null : sideText}
            <ChoiceDot selected={selected} square={square} />
        </Sink>
    );
}

/** A flat card of facts. It cannot be pressed, so it has no edge under it. */
export function DataCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
    const palette = useOnboardingPalette();
    return <View style={[styles.dataCard, { backgroundColor: palette.surface, borderColor: palette.ink }, style]}>{children}</View>;
}

/** The small label over a figure. */
export function FactLabel({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
    const palette = useOnboardingPalette();
    return <Text style={[styles.factLabel, { color: palette.secondary }, style]}>{children}</Text>;
}

/**
 * A number that counts up to its value as the screen opens, easing out. Under Reduce Motion, and
 * with `run` false, it shows the value at once.
 */
export function useCountUp(target: number, { duration = OnboardingMotion.countUp, from = 0, run = true }: {
    duration?: number;
    from?: number;
    run?: boolean;
} = {}): number {
    const reduceMotion = useReduceMotion();
    const [shown, setShown] = useState(run && !reduceMotion ? from : target);
    const fromRef = useRef(from);
    fromRef.current = from;

    useEffect(() => {
        if (!run || reduceMotion) {
            setShown(target);
            return undefined;
        }
        const start = fromRef.current;
        let frame = 0;
        let began: number | null = null;
        const step = (time: number) => {
            began ??= time;
            const progress = Math.min(1, (time - began) / duration);
            setShown(start + (target - start) * (1 - (1 - progress) ** 3));
            if (progress < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [duration, reduceMotion, run, target]);

    return shown;
}

/**
 * One screen of the flow: the top strip, a body that scrolls only when the phone is too short
 * for it, and the buttons pinned under it. `fixedBody` leaves scrolling to the screen itself (the
 * branch list); `followEnd` keeps the end in view as the body grows (an answer that opens).
 */
export function ScreenFrame({ onBack, progress, children, footer, fixedBody = false, followEnd = false }: {
    /** No strip without it (the first screen). */
    onBack?: () => void;
    progress: number;
    children: React.ReactNode;
    footer?: React.ReactNode;
    fixedBody?: boolean;
    followEnd?: boolean;
}) {
    const palette = useOnboardingPalette();
    const scroll = useRef<ScrollView>(null);
    // Always listening: a browser measures the body only if it did from the start.
    const follow = useRef(followEnd);
    follow.current = followEnd;
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.screen, { backgroundColor: palette.page, paddingTop: insets.top + 2, paddingBottom: Math.max(insets.bottom, 10) }]}>
            <View style={styles.column}>
                {onBack ? <TopBar onBack={onBack} progress={progress} /> : null}
                {fixedBody ? (
                    <View style={styles.body}>{children}</View>
                ) : (
                    <ScrollView
                        ref={scroll}
                        onContentSizeChange={() => { if (follow.current) scroll.current?.scrollToEnd({ animated: false }); }}
                        style={styles.body}
                        contentContainerStyle={styles.bodyContent}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        alwaysBounceVertical={false}
                    >
                        {children}
                    </ScrollView>
                )}
                {footer ? <View style={styles.footer}>{footer}</View> : null}
            </View>
        </View>
    );
}

/** Pushes what follows to the bottom of a screen's body. */
export function Spacer() {
    return <View style={styles.spacer} />;
}

export const obText = StyleSheet.create({
    help: { fontSize: 13.5, lineHeight: 19, fontWeight: '500' },
    helpCentered: { fontSize: 13.5, lineHeight: 19, fontWeight: '500', textAlign: 'center' },
    source: { fontSize: 12.5, lineHeight: 18, fontWeight: '500', textAlign: 'center' },
    footnote: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', textAlign: 'center' },
    figureXL: { fontSize: 34, lineHeight: 37, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
    figureXXL: { fontSize: 56, lineHeight: 58, fontWeight: '800', letterSpacing: -2, fontVariant: ['tabular-nums'] },
    groupLabel: { fontSize: 11.5, lineHeight: 14, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
});

const styles = StyleSheet.create({
    screen: { flex: 1 },
    column: { flex: 1, width: '100%', maxWidth: OnboardingLayout.maxWidth, alignSelf: 'center', paddingHorizontal: OnboardingLayout.gutter },
    body: { flex: 1 },
    bodyContent: { flexGrow: 1, paddingBottom: 4 },
    footer: { gap: 6, paddingTop: 10 },
    spacer: { flexGrow: 1, minHeight: 8 },

    topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 44 },
    back: { width: 38, minHeight: 44, justifyContent: 'center' },
    backFace: { height: 38, alignItems: 'center', justifyContent: 'center', flexGrow: 0 },
    progress: { flex: 1 },

    bearShadow: { position: 'absolute', left: '20%', right: '20%', bottom: '-1%', height: '7%', borderRadius: 999 },
    bearImage: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },

    stage: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 14, minHeight: 104 },
    stageSmall: { minHeight: 84, marginTop: 10 },
    balloon: { borderWidth: OnboardingLayout.border, borderRadius: 16 },
    balloonLeft: { flex: 1, alignSelf: 'center', marginBottom: 8, paddingHorizontal: 15, paddingTop: 11, paddingBottom: 12 },
    balloonDown: { maxWidth: 310, paddingHorizontal: 20, paddingTop: 15, paddingBottom: 16 },
    tail: { position: 'absolute', width: 10, height: 10, borderLeftWidth: OnboardingLayout.border, borderBottomWidth: OnboardingLayout.border, borderBottomLeftRadius: 2 },
    tailLeft: { left: -6.5, bottom: 18, transform: [{ rotate: '45deg' }] },
    tailDown: { left: '50%', marginLeft: -5, bottom: -6.5, transform: [{ rotate: '-45deg' }] },
    balloonTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.15 },
    balloonNote: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
    balloonTitleBig: { fontSize: 21, lineHeight: 26, fontWeight: '700', letterSpacing: -0.3, textAlign: 'center' },
    balloonNoteBig: { fontSize: 15, lineHeight: 21, fontWeight: '500', textAlign: 'center' },

    head: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 16, minHeight: 96 },
    headNarrow: { minHeight: 70, marginTop: 8 },
    headText: { flex: 1, paddingBottom: 4 },
    headLabel: { fontSize: 12, lineHeight: 15, fontWeight: '700', letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 6 },
    headTitle: { fontSize: 28, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
    headTitleLong: { fontSize: 23, lineHeight: 27, fontWeight: '700', letterSpacing: -0.5 },
    headNote: { marginTop: 6, fontSize: 14.5, lineHeight: 20, fontWeight: '500' },

    fillTrack: { borderRadius: 999, overflow: 'hidden' },
    fill: { height: '100%', borderRadius: 999 },

    primaryFace: { minHeight: 52, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
    primaryLabel: { textAlign: 'center', fontSize: 17, lineHeight: 21, fontWeight: '700', letterSpacing: -0.1 },
    plainFace: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 0 },
    plainLabel: { textAlign: 'center', fontSize: 15, lineHeight: 20, fontWeight: '600' },
    plainLabelSmall: { textAlign: 'center', fontSize: 14, lineHeight: 19, fontWeight: '600' },

    dot: { width: 22, height: 22, borderRadius: 11, borderWidth: OnboardingLayout.border, alignItems: 'center', justifyContent: 'center' },
    dotSquare: { borderRadius: 7 },
    option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, paddingLeft: 16, paddingRight: 14 },
    optionCompact: { minHeight: 52, paddingVertical: 6, paddingLeft: 14, paddingRight: 12, gap: 10 },
    optionText: { flex: 1, gap: 2 },
    optionTitle: { fontSize: 16, lineHeight: 20, fontWeight: '700', letterSpacing: -0.15 },
    optionTitleCompact: { fontSize: 15.5, lineHeight: 19, fontWeight: '700', letterSpacing: -0.15 },
    optionNote: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
    optionNoteCompact: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
    optionSide: { fontSize: 13.5, lineHeight: 18, fontWeight: '600' },
    optionSideStrong: { fontSize: 14.5, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },

    dataCard: { borderWidth: OnboardingLayout.border, borderRadius: OnboardingLayout.cardRadius, marginTop: 16, overflow: 'hidden' },
    factLabel: { fontSize: 12.5, lineHeight: 16, fontWeight: '600', letterSpacing: 0.1 },
});
