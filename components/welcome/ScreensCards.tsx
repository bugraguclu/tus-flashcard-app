import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { NATIVE_DRIVER } from '../../constants/motion';
import { ONBOARDING_GRADE_COLORS, OnboardingLayout, OnboardingMotion, onboardingEase, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useAppSettings } from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { GRADE_TIMELINE, timelineGrade, type OnboardingGrade } from '../../lib/onboarding';
import FlameGlyph from '../FlameGlyph';
import HandTapGlyph from '../HandTapGlyph';
import Sink from './Sink';
import { DataCard, PrimaryButton, ScreenFrame, Spacer, Stage, obText, type BearPose } from './parts';
import type { ScreenProps } from './screenProps';

const GRADES: readonly OnboardingGrade[] = ['again', 'hard', 'good', 'easy'];
type Say = (turkish: string, english: string) => string;

function gradeName(grade: OnboardingGrade, l: Say): string {
    return { again: l('Tekrar', 'Again'), hard: l('Zor', 'Hard'), good: l('İyi', 'Good'), easy: l('Kolay', 'Easy') }[grade];
}
/** When a new card comes back after each grade with the app's default steps. */
function gradeWait(grade: OnboardingGrade, l: Say): string {
    return { again: l('<1 dk', '<1 min'), hard: l('<6 dk', '<6 min'), good: l('<10 dk', '<10 min'), easy: l('4 gün', '4 days') }[grade];
}
function gradeReturn(grade: OnboardingGrade, l: Say): string {
    return {
        again: l('1 dakika içinde yine gelir', 'Comes back within a minute'),
        hard: l('6 dakika içinde yine gelir', 'Comes back within 6 minutes'),
        good: l('10 dakika içinde bir kez daha gelir', 'Comes back once more within 10 minutes'),
        easy: l('4 gün sonra gelir', 'Comes back in 4 days'),
    }[grade];
}
function gradeReaction(grade: OnboardingGrade, l: Say): [string, string] {
    return ({
        again: [l('Olur, normal.', 'That’s normal.'), l('Bir dakika içinde yine sorarım.', 'I’ll ask again within a minute.')],
        hard: [l('Zorladı demek.', 'A tough one, then.'), l('Altı dakika içinde bir daha bakarız.', 'We’ll look again within six minutes.')],
        good: [l('Tamam.', 'Good.'), l('On dakika içinde bir kez daha sorarım.', 'I’ll ask once more within ten minutes.')],
        easy: [l('Bunu biliyorsun.', 'You know this one.'), l('Dört gün sonra tekrar gelir.', 'It comes back in four days.')],
    } as const)[grade] as [string, string];
}

const DEMO_CARDS = {
    1: { course: ['Farmakoloji', 'Pharmacology'], question: ['Parasetamol zehirlenmesinin antidotu nedir?', 'What is the antidote for paracetamol poisoning?'], answer: ['N-asetilsistein', 'N-acetylcysteine'], topic: ['Parasetamol antidotu', 'Paracetamol antidote'] },
    2: { course: ['Anatomi', 'Anatomy'], question: ['Karpal tünelde sıkışan sinir hangisidir?', 'Which nerve is compressed in the carpal tunnel?'], answer: ['N. medianus', 'Median nerve'], topic: ['Karpal tünel', 'Carpal tunnel'] },
} as const;

/**
 * 7–8 · A real card to try: think of the answer, tap, grade it. Nothing is recorded; the grade
 * only draws the next screen's timeline. After a grade the bear answers, then the flow moves on.
 */
export function DemoCardScreen({ card, answers, set, next, back, progress }: ScreenProps & { card: 1 | 2 }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const reduceMotion = useReduceMotion();
    const demo = DEMO_CARDS[card];
    const [open, setOpen] = useState(false);
    const [given, setGiven] = useState<OnboardingGrade | null>(null);
    const [answerHeight, setAnswerHeight] = useState(0);
    const reveal = useRef(new Animated.Value(0)).current;
    const grades = useRef(new Animated.Value(0)).current;
    const leave = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => { if (leave.current) clearTimeout(leave.current); }, []);

    const show = () => {
        if (open) return;
        setOpen(true);
        // Height cannot run on the native driver; it is one short move on a still screen.
        Animated.timing(reveal, { toValue: 1, duration: reduceMotion ? 1 : OnboardingMotion.reveal, easing: onboardingEase, useNativeDriver: false }).start();
        Animated.timing(grades, {
            toValue: 1,
            duration: OnboardingMotion.grades,
            delay: reduceMotion ? 0 : OnboardingMotion.gradesDelay,
            easing: onboardingEase,
            useNativeDriver: NATIVE_DRIVER,
        }).start();
    };
    const grade = (picked: OnboardingGrade) => {
        if (given) return;
        setGiven(picked);
        set(card === 1 ? { grade1: picked } : { grade2: picked });
        leave.current = setTimeout(next, OnboardingMotion.gradePause);
    };

    let pose: BearPose = 'card';
    let title = card === 1 ? l('Önce bir kart deneyelim.', 'Let’s try a card first.') : l('Bir tane daha.', 'One more.');
    let note = card === 1 ? l('Kayıt yok, puan yok.', 'No record, no score.') : l('Bu kez anatomiden.', 'From anatomy this time.');
    if (given) {
        [title, note] = gradeReaction(given, l);
        pose = given === 'again' ? 'think' : 'approve';
    } else if (open) {
        pose = 'think';
        title = l('Ne kadar kolay geldi?', 'How easy was it?');
        note = l('Dürüst ol; sıra buna göre kurulur.', 'Be honest; the order is built on it.');
    }

    return (
        <ScreenFrame
            onBack={back}
            progress={progress}
            fixedBody
            footer={(
                <View style={styles.bottom}>
                    {open ? (
                        <Animated.View
                            style={[styles.grades, { opacity: grades, transform: [{ translateY: reduceMotion ? 0 : grades.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }] }]}
                        >
                            {GRADES.map((item) => (
                                <Sink
                                    key={item}
                                    onPress={() => grade(item)}
                                    disabled={given !== null}
                                    sunk={given === item}
                                    faceColor={ONBOARDING_GRADE_COLORS[item].face}
                                    edgeColor={ONBOARDING_GRADE_COLORS[item].edge}
                                    radius={13}
                                    style={[styles.grade, given !== null && given !== item && styles.gradeFaded]}
                                    faceStyle={styles.gradeFace}
                                    accessibilityLabel={`${gradeName(item, l)}, ${gradeWait(item, l)}`}
                                >
                                    <Text style={[styles.gradeWait, { color: palette.onGreen }]}>{gradeWait(item, l)}</Text>
                                    <Text style={[styles.gradeName, { color: palette.onGreen }]}>{gradeName(item, l)}</Text>
                                </Sink>
                            ))}
                        </Animated.View>
                    ) : (
                        <PrimaryButton label={l('Cevabı göster', 'Show answer')} onPress={show} />
                    )}
                </View>
            )}
        >
            <Stage small pose={pose} title={title} note={note} />
            <View style={styles.cardWrap}>
                {/* The sheet under the card: a deck, not a single card. */}
                <View style={[styles.cardUnder, { backgroundColor: palette.pageDeep, borderColor: palette.ink }]} />
                <Sink
                    onPress={show}
                    faceColor={palette.surface}
                    edgeColor={palette.ink}
                    radius={18}
                    style={styles.card}
                    faceStyle={styles.cardFace}
                    accessibilityLabel={open
                        ? `${l(demo.question[0], demo.question[1])} ${l(demo.answer[0], demo.answer[1])}`
                        : `${l(demo.question[0], demo.question[1])} ${l('Cevabı görmek için dokun', 'Tap to see the answer')}`}
                >
                    <Text style={[styles.course, { color: palette.green }]}>{l(demo.course[0], demo.course[1])}</Text>
                    <Text style={[styles.question, { color: palette.ink }]}>{l(demo.question[0], demo.question[1])}</Text>
                    <Animated.View style={[styles.answerClip, { height: reveal.interpolate({ inputRange: [0, 1], outputRange: [0, answerHeight] }) }]}>
                        <View style={styles.answer} onLayout={(event) => setAnswerHeight(event.nativeEvent.layout.height)}>
                            <View style={[styles.answerRule, { backgroundColor: palette.divider }]} />
                            <Text style={[styles.answerText, { color: palette.green }]}>{l(demo.answer[0], demo.answer[1])}</Text>
                        </View>
                    </Animated.View>
                    {open ? null : (
                        <View style={styles.hint}>
                            <HandTapGlyph color={palette.green} size={16} />
                            <Text style={[styles.hintText, { color: palette.secondary }]}>{l('Cevabı aklından geçir, sonra dokun', 'Think of the answer, then tap')}</Text>
                        </View>
                    )}
                </Sink>
            </View>
        </ScreenFrame>
    );
}

/** One card's token travelling to where its grade puts it on the four-stop line. */
function TimelineRow({ card, grade, delay, last }: { card: 1 | 2; grade: OnboardingGrade; delay: number; last: boolean }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const reduceMotion = useReduceMotion();
    const demo = DEMO_CARDS[card];
    const colour = ONBOARDING_GRADE_COLORS[grade].face;
    const share = GRADE_TIMELINE[grade].share;
    const [width, setWidth] = useState(0);
    const travel = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (reduceMotion) {
            travel.setValue(1);
            return undefined;
        }
        const animation = Animated.timing(travel, { toValue: 1, duration: OnboardingMotion.timeline, delay, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER });
        animation.start();
        return () => animation.stop();
    }, [delay, reduceMotion, travel]);

    const reach = share * width;
    return (
        <View style={[styles.row, !last && { borderBottomWidth: OnboardingLayout.border, borderBottomColor: palette.divider }, !last && styles.rowGap]}>
            <View style={styles.rowHead}>
                <Text style={[styles.rowTopic, { color: palette.secondary }]} numberOfLines={1}>
                    <Text style={[styles.rowCourse, { color: palette.ink }]}>{l(demo.course[0], demo.course[1])}</Text>
                    {`  ${l(demo.topic[0], demo.topic[1])}`}
                </Text>
                <View style={[styles.badge, { borderColor: colour }]}>
                    <Text style={[styles.badgeText, { color: colour }]}>{gradeName(grade, l)}</Text>
                </View>
            </View>
            <View style={styles.track} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
                <View style={[styles.trackLine, { backgroundColor: palette.pageDeep }]}>
                    {width > 0 ? (
                        <Animated.View
                            style={[
                                styles.trackFill,
                                { width: reach, backgroundColor: colour, transform: [{ translateX: travel.interpolate({ inputRange: [0, 1], outputRange: [-reach, 0] }) }] },
                            ]}
                        />
                    ) : null}
                </View>
                <Animated.View
                    style={[
                        styles.token,
                        { backgroundColor: palette.surface, borderColor: palette.ink, transform: [{ translateX: travel.interpolate({ inputRange: [0, 1], outputRange: [0, reach] }) }] },
                    ]}
                >
                    <View style={[styles.tokenLine, { backgroundColor: colour }]} />
                    <View style={[styles.tokenLine, { backgroundColor: palette.divider }]} />
                </Animated.View>
            </View>
            <Text style={[styles.rowNote, { color: colour }]}>{gradeReturn(grade, l)}</Text>
        </View>
    );
}

/** 9 · Where the two grades put the two cards: easy ones stay away, hard ones return at once. */
export function TimelineScreen({ answers, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const { settings } = useAppSettings();
    const stops = [l('şimdi', 'now'), l('1 dk', '1 min'), l('6 dk', '6 min'), l('10 dk', '10 min'), l('4 gün', '4 days')];
    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} />}>
            <Stage
                pose="point"
                title={l('Verdiğin nota göre sıraladım.', 'I ordered them by your grades.')}
                note={l('Kolay gelen uzun süre sorulmaz, zorlandığın hemen döner.', 'An easy card stays away for long; a hard one returns at once.')}
            />
            <DataCard style={styles.board}>
                <TimelineRow card={1} grade={timelineGrade(answers, 1)} delay={OnboardingMotion.timelineStart} last={false} />
                <TimelineRow card={2} grade={timelineGrade(answers, 2)} delay={OnboardingMotion.timelineStart + OnboardingMotion.timelineStagger} last />
                <View style={styles.axis} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {stops.map((stop, index) => (
                        <Text
                            key={stop}
                            style={[
                                styles.axisStop,
                                { color: palette.secondary },
                                index === 0 ? styles.axisFirst : index === stops.length - 1 ? styles.axisLast : { left: `${index * 25}%` },
                            ]}
                        >
                            {stop}
                        </Text>
                    ))}
                </View>
            </DataCard>
            <View style={styles.streak}>
                <FlameGlyph color={palette.flame} size={20} />
                <Text style={[obText.help, styles.streakText, { color: palette.secondary }]}>
                    <Text style={[styles.streakStrong, { color: palette.ink }]}>{l('Serin ilk çalışmanla başlar.', 'Your streak starts with your first study.')}</Text>
                    {l(' Her çalışma günü uzar.', ' It grows with every day you study.')}
                </Text>
            </View>
            <Text style={[obText.help, styles.method, { color: palette.secondary }]}>
                {settings.fsrsEnabled
                    ? l('Aralıkları FSRS-6 hesaplar ve her cevabında yeniler.', 'FSRS-6 works out the intervals and renews them with every answer.')
                    : l('Aralıklar her cevabında yeniden hesaplanır.', 'The intervals are worked out again with every answer.')}
            </Text>
            <Spacer />
        </ScreenFrame>
    );
}

const styles = StyleSheet.create({
    bottom: { minHeight: 56, justifyContent: 'center' },
    grades: { flexDirection: 'row', gap: 8 },
    grade: { flex: 1 },
    gradeFaded: { opacity: 0.35 },
    gradeFace: { minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 2 },
    gradeWait: { fontSize: 11.5, lineHeight: 13, fontWeight: '600', opacity: 0.88 },
    gradeName: { fontSize: 15.5, lineHeight: 18, fontWeight: '700' },

    cardWrap: { flex: 1, minHeight: 200, marginTop: 12, marginBottom: 14 },
    cardUnder: { position: 'absolute', left: 3, right: 3, top: 10, bottom: -6, borderRadius: 18, borderWidth: OnboardingLayout.border },
    card: { flex: 1 },
    cardFace: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 },
    course: { position: 'absolute', top: 18, left: 0, right: 0, textAlign: 'center', fontSize: 12, lineHeight: 14, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
    question: { fontSize: 22, lineHeight: 29, fontWeight: '700', letterSpacing: -0.35, textAlign: 'center' },
    answerClip: { alignSelf: 'stretch', overflow: 'hidden' },
    answer: { position: 'absolute', left: 0, right: 0, top: 0 },
    answerRule: { height: OnboardingLayout.border, marginTop: 20, marginBottom: 18, marginHorizontal: 16 },
    answerText: { fontSize: 23, lineHeight: 29, fontWeight: '700', letterSpacing: -0.35, textAlign: 'center' },
    hint: { position: 'absolute', bottom: 18, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    hintText: { fontSize: 13, lineHeight: 17, fontWeight: '600' },

    board: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
    row: { paddingBottom: 14 },
    rowGap: { marginBottom: 14 },
    rowHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    rowTopic: { flex: 1, fontSize: 13.5, lineHeight: 18, fontWeight: '500' },
    rowCourse: { fontSize: 15, lineHeight: 18, fontWeight: '700' },
    badge: { borderWidth: OnboardingLayout.border, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
    badgeText: { fontSize: 12.5, lineHeight: 14, fontWeight: '700' },
    track: { height: 26, marginTop: 12, marginHorizontal: 10 },
    trackLine: { position: 'absolute', left: 0, right: 0, top: 11, height: 4, borderRadius: 9, overflow: 'hidden' },
    trackFill: { height: 4, borderRadius: 9 },
    token: { position: 'absolute', top: 1, left: -9, width: 18, height: 24, borderRadius: 5, borderWidth: OnboardingLayout.border, paddingTop: 4, paddingHorizontal: 2.5, gap: 3 },
    tokenLine: { height: 2, borderRadius: 2 },
    rowNote: { marginTop: 8, fontSize: 13.5, lineHeight: 17, fontWeight: '600' },
    axis: { height: 14, marginHorizontal: 10 },
    axisStop: { position: 'absolute', top: 0, width: 60, marginLeft: -30, textAlign: 'center', fontSize: 11.5, lineHeight: 14, fontWeight: '600' },
    axisFirst: { left: -8, marginLeft: 0, textAlign: 'left' },
    axisLast: { right: -8, marginLeft: 0, textAlign: 'right' },
    streak: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 14, marginHorizontal: 4 },
    streakText: { flex: 1 },
    streakStrong: { fontWeight: '700' },
    method: { marginTop: 8, paddingLeft: 33 },
});
