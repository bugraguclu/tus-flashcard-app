import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BAR_TEXT_CAP, Text } from '../AppText';
import { NATIVE_DRIVER } from '../../constants/motion';
import { ONBOARDING_GRADE_COLORS, OnboardingLayout, OnboardingMotion, onboardingEase, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useAppSettings } from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { GRADE_TIMELINE, timelineGrade, type OnboardingGrade, type OnboardingQuestionType } from '../../lib/onboarding';
import FlameGlyph from '../FlameGlyph';
import HandTapGlyph from '../HandTapGlyph';
import DemoChoiceCard, { CHOICE_LETTERS, type DemoChoiceQuestion } from './DemoChoiceCard';
import QuestionTypeExample from './QuestionTypeExample';
import Sink from './Sink';
import { DataCard, OptionRow, PrimaryButton, ScreenFrame, Spacer, Stage, obText, type BearPose } from './parts';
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
 * The second demo card is a five-option question, the app's other question type: the same
 * course, question and answer as `DEMO_CARDS[2]`, with four wrong options around it.
 */
const DEMO_QUESTION: DemoChoiceQuestion = {
    course: DEMO_CARDS[2].course,
    question: DEMO_CARDS[2].question,
    options: [
        ['N. ulnaris', 'Ulnar nerve'],
        ['N. medianus', 'Median nerve'],
        ['N. radialis', 'Radial nerve'],
        ['N. musculocutaneus', 'Musculocutaneous nerve'],
        ['N. axillaris', 'Axillary nerve'],
    ],
    answer: 1,
};

/**
 * 7–8 · A real card to try: think of the answer, tap, grade it. The first is a classic card, the
 * second a five-option question whose options open the answer when tapped. Nothing is recorded;
 * the grade only draws the next screen's timeline. After a grade the bear answers, then the flow
 * moves on.
 */
export function DemoCardScreen({ card, answers, set, next, back, progress }: ScreenProps & { card: 1 | 2 }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const reduceMotion = useReduceMotion();
    const demo = DEMO_CARDS[card];
    const [open, setOpen] = useState(false);
    const [given, setGiven] = useState<OnboardingGrade | null>(null);
    const [picked, setPicked] = useState<number | null>(null);
    const choice = card === 2;
    // Large text on a narrow phone: the card grows with its text and the screen scrolls.
    const cramped = useCrampedText();
    // Four grades side by side: "Tekrar" stays whole in a quarter of the narrowest window.
    const gradeCap = useWindowDimensions().width < 360 ? 1.15 : BAR_TEXT_CAP;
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
    const pick = (index: number) => {
        if (open) return;
        setPicked(index);
        show();
    };
    const grade = (chosen: OnboardingGrade) => {
        if (given) return;
        setGiven(chosen);
        set(card === 1 ? { grade1: chosen } : { grade2: chosen });
        leave.current = setTimeout(next, OnboardingMotion.gradePause);
    };

    let pose: BearPose = 'card';
    let title = card === 1 ? l('Önce bir kart deneyelim.', 'Let’s try a card first.') : l('Bir tane daha.', 'One more.');
    let note = card === 1
        ? l('Kayıt yok, puan yok.', 'No record, no score.')
        : l('Bu kez TUS’taki gibi 5 şıklı. Bir şıkka dokun.', 'This time with five options, as in the TUS. Tap one.');
    if (given) {
        [title, note] = gradeReaction(given, l);
        pose = given === 'again' ? 'think' : 'approve';
    } else if (open) {
        pose = 'think';
        title = l('Ne kadar kolay geldi?', 'How easy was it?');
        note = l('Dürüst ol; sıra buna göre kurulur.', 'Be honest; the order is built on it.');
        if (choice && picked !== null) {
            note = picked === DEMO_QUESTION.answer
                ? l('Doğru şık. Yine de ne kadar zorlandığını söyle.', 'The right option. Still, say how hard it was.')
                : l(`Doğrusu ${CHOICE_LETTERS[DEMO_QUESTION.answer]}. Değerlendirirken bunu da düşün.`, `It was ${CHOICE_LETTERS[DEMO_QUESTION.answer]}. Keep that in mind as you grade.`);
        }
    }

    return (
        <ScreenFrame
            onBack={back}
            progress={progress}
            fixedBody={!choice && !cramped}
            followEnd={!choice && cramped && open}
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
                                    <Text maxFontSizeMultiplier={gradeCap} style={[styles.gradeWait, { color: palette.onGreen }]}>{gradeWait(item, l)}</Text>
                                    <Text maxFontSizeMultiplier={gradeCap} style={[styles.gradeName, { color: palette.onGreen }]}>{gradeName(item, l)}</Text>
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
            {choice ? (
                <View style={styles.choiceWrap}>
                    <View style={[styles.cardUnder, { backgroundColor: palette.pageDeep, borderColor: palette.ink }]} />
                    <DemoChoiceCard demo={DEMO_QUESTION} open={open} picked={picked} onPick={pick} />
                </View>
            ) : (
                <View style={[styles.cardWrap, cramped && styles.cardWrapGrowing]}>
                    {/* The sheet under the card: a deck, not a single card. */}
                    <View style={[styles.cardUnder, { backgroundColor: palette.pageDeep, borderColor: palette.ink }]} />
                    <Sink
                        onPress={show}
                        faceColor={palette.surface}
                        edgeColor={palette.ink}
                        radius={18}
                        style={cramped ? styles.cardGrowing : styles.card}
                        faceStyle={[styles.cardFace, cramped && styles.cardFaceGrowing]}
                        accessibilityLabel={open
                            ? `${l(demo.question[0], demo.question[1])} ${l(demo.answer[0], demo.answer[1])}`
                            : `${l(demo.question[0], demo.question[1])} ${l('Cevabı görmek için dokun', 'Tap to see the answer')}`}
                    >
                        <Text style={[styles.course, cramped && styles.courseInFlow, { color: palette.green }]}>{l(demo.course[0], demo.course[1])}</Text>
                        <Text style={[styles.question, { color: palette.ink }]}>{l(demo.question[0], demo.question[1])}</Text>
                        <Animated.View style={[styles.answerClip, { height: reveal.interpolate({ inputRange: [0, 1], outputRange: [0, answerHeight] }) }]}>
                            <View style={styles.answer} onLayout={(event) => setAnswerHeight(event.nativeEvent.layout.height)}>
                                <View style={[styles.answerRule, { backgroundColor: palette.divider }]} />
                                <Text style={[styles.answerText, { color: palette.green }]}>{l(demo.answer[0], demo.answer[1])}</Text>
                            </View>
                        </Animated.View>
                        {open ? null : (
                            <View style={[styles.hint, cramped && styles.hintInFlow]}>
                                <View style={styles.hintIcon}><HandTapGlyph color={palette.green} size={16} /></View>
                                <Text style={[styles.hintText, { color: palette.secondary }]}>{l('Cevabı aklından geçir, sonra dokun', 'Think of the answer, then tap')}</Text>
                            </View>
                        )}
                    </Sink>
                </View>
            )}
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
                <Text style={[styles.rowTopic, { color: palette.secondary }]}>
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
                            maxFontSizeMultiplier={1.15}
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

/**
 * 10 · Which of the two types just tried the learner wants to write. It becomes Settings ›
 * Editing › Question type for new cards, so the Add screen opens on it; the switch there still
 * changes it with one tap. Ready-made cards are classic whatever is picked.
 */
export function QuestionTypeScreen({ answers, set, next, back, progress }: ScreenProps) {
    const { l } = useI18n();
    const palette = useOnboardingPalette();
    const options: { value: OnboardingQuestionType; title: string; note: string }[] = [
        { value: 'classic', title: l('Klasik kart', 'Classic card'), note: l('Önde soru, arkada cevap', 'Question on the front, answer on the back') },
        { value: 'multipleChoice', title: l('5 şıklı soru', 'Five-option question'), note: l('TUS’taki gibi A–E şıkları', 'Options A–E, as in the TUS') },
    ];
    let pose: BearPose = 'think';
    let title = l('Hangi soru tipiyle çalışmak istersin?', 'Which question type do you want to study with?');
    let note = l('İkisini de denedin. Kendi yazdığın kartlar bununla başlar.', 'You tried both. The cards you write start with this one.');
    if (answers.questionType === 'classic') {
        pose = 'approve';
        title = l('Klasik kart.', 'Classic cards.');
        note = l('Cevabı kendin hatırlarsın; kart ekleme ekranı bununla açılır.', 'You recall the answer yourself; the Add screen opens with this.');
    } else if (answers.questionType === 'multipleChoice') {
        pose = 'approve';
        title = l('5 şıklı soru.', 'Five-option questions.');
        note = l('Sınavdaki gibi şık seçersin; kart ekleme ekranı bununla açılır.', 'You pick an option, as in the exam; the Add screen opens with this.');
    }
    const buttonLabel = answers.questionType === 'classic'
        ? l('Klasik kartla çalışacağım', 'I’ll study with classic cards')
        : answers.questionType === 'multipleChoice'
            ? l('5 şıklı soruyla çalışacağım', 'I’ll study with five-option questions')
            : l('Bir soru tipi seç', 'Pick a question type');
    return (
        <ScreenFrame
            onBack={back}
            progress={progress}
            footer={(
                <>
                    <PrimaryButton label={buttonLabel} onPress={next} disabled={answers.questionType === null} />
                    <Text style={[obText.footnote, styles.typeFootnote, { color: palette.secondary }]}>
                        {l('İstediğin zaman Ayarlar’dan değiştirebilirsin.', 'You can change it in Settings at any time.')}
                    </Text>
                </>
            )}
        >
            <Stage pose={pose} title={title} note={note} />
            <View style={styles.typeOptions} accessibilityRole="radiogroup">
                {options.map((option) => (
                    <OptionRow
                        key={option.value}
                        title={option.title}
                        note={option.note}
                        selected={answers.questionType === option.value}
                        onPress={() => set({ questionType: option.value })}
                    />
                ))}
            </View>
            <QuestionTypeExample demo={DEMO_QUESTION} type={answers.questionType} />
            <Spacer />
        </ScreenFrame>
    );
}

const styles = StyleSheet.create({
    typeOptions: { gap: 10, marginTop: 18 },
    typeFootnote: { marginTop: 4 },
    bottom: { minHeight: 56, justifyContent: 'center' },
    grades: { flexDirection: 'row', gap: 8 },
    grade: { flex: 1, minWidth: 0 },
    gradeFaded: { opacity: 0.35 },
    gradeFace: { minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 2 },
    gradeWait: { fontSize: 11.5, lineHeight: 13, fontWeight: '600', opacity: 0.88 },
    gradeName: { fontSize: 15.5, lineHeight: 18, fontWeight: '700' },

    cardWrap: { flex: 1, minHeight: 200, marginTop: 12, marginBottom: 14 },
    choiceWrap: { marginTop: 12, marginBottom: 18 },
    cardUnder: { position: 'absolute', left: 3, right: 3, top: 10, bottom: -6, borderRadius: 18, borderWidth: OnboardingLayout.border },
    cardWrapGrowing: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' },
    card: { flex: 1 },
    cardGrowing: { flexGrow: 1 },
    cardFaceGrowing: { paddingVertical: 20, paddingHorizontal: 16 },
    courseInFlow: { position: 'relative', top: 0, marginBottom: 12 },
    hintInFlow: { position: 'relative', bottom: 0, marginTop: 16 },
    cardFace: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 },
    course: { position: 'absolute', top: 18, left: 0, right: 0, textAlign: 'center', fontSize: 12, lineHeight: 14, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
    question: { fontSize: 22, lineHeight: 29, fontWeight: '700', letterSpacing: -0.35, textAlign: 'center' },
    answerClip: { alignSelf: 'stretch', overflow: 'hidden' },
    answer: { position: 'absolute', left: 0, right: 0, top: 0 },
    answerRule: { height: OnboardingLayout.border, marginTop: 20, marginBottom: 18, marginHorizontal: 16 },
    answerText: { fontSize: 23, lineHeight: 29, fontWeight: '700', letterSpacing: -0.35, textAlign: 'center' },
    hint: { position: 'absolute', bottom: 18, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    hintIcon: { width: 16, flexShrink: 0 },
    hintText: { flexShrink: 1, fontSize: 13, lineHeight: 17, fontWeight: '600' },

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
    axis: { height: 17, marginHorizontal: 10 },
    axisStop: { position: 'absolute', top: 0, width: 60, marginLeft: -30, textAlign: 'center', fontSize: 11.5, lineHeight: 14, fontWeight: '600' },
    axisFirst: { left: -8, marginLeft: 0, textAlign: 'left' },
    axisLast: { right: -8, marginLeft: 0, textAlign: 'right' },
    streak: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 14, marginHorizontal: 4 },
    streakText: { flex: 1 },
    streakStrong: { fontWeight: '700' },
    method: { marginTop: 8, paddingLeft: 33 },
});
