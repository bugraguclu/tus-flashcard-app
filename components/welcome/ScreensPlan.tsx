import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { NATIVE_DRIVER } from '../../constants/motion';
import { OnboardingLayout, OnboardingMotion, useOnboardingPalette, type OnboardingPalette } from '../../constants/onboardingTheme';
import { useAppSettings, useAppSettingsActions } from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { BKA_MANIFEST } from '../../lib/bkaManifest';
import { FSRS_DEFAULT_DESIRED_RETENTION } from '../../lib/fsrs';
import { formatCount } from '../../lib/i18n';
import { branchFacts, daysUntilExam, examDateLabel, formatScore, type OnboardingAnswers } from '../../lib/onboarding';
import { ONBOARDING_BRANCH_PERIOD } from '../../lib/onboardingBranches';
import { applyOnboardingAnswers } from '../../lib/onboardingApply';
import { petAnimalName } from '../../lib/pets';
import BellGlyph from '../BellGlyph';
import CardsGlyph from '../CardsGlyph';
import { PawGlyph, PulseGlyph, TargetGlyph } from '../icons/OnboardingGlyphs';
import PetSprite from '../pet/PetSprite';
import { CheckGlyph, ClockGlyph, QuestionGlyph } from '../UiGlyphs';
import Sink from './Sink';
import { DataCard, Head, PlainButton, PrimaryButton, ScreenFrame, Spacer, obText } from './parts';
import type { ScreenProps } from './screenProps';

type Say = (turkish: string, english: string) => string;

/** How the scheduler stands, as the goal card and the preparing list report it. */
function schedulerLine(fsrsEnabled: boolean, desiredRetention: number | undefined, l: Say): string {
    if (!fsrsEnabled) return l('Klasik zamanlama', 'Classic scheduling');
    return `FSRS-6 · %${Math.round((desiredRetention ?? FSRS_DEFAULT_DESIRED_RETENTION) * 100)}`;
}

function themeName(mode: OnboardingAnswers['themeMode'], l: Say): string {
    return { light: l('Açık', 'Light'), dark: l('Koyu', 'Dark'), system: l('Sistem', 'System') }[mode];
}

/** The ring that turns while a line is being set, and the green tick once it is. */
function StepMark({ state, palette }: { state: 'waiting' | 'now' | 'done'; palette: OnboardingPalette }) {
    const reduceMotion = useReduceMotion();
    const turn = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (state !== 'now' || reduceMotion) return undefined;
        const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: OnboardingMotion.spinnerTurn, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER }));
        loop.start();
        return () => loop.stop();
    }, [reduceMotion, state, turn]);

    if (state === 'done') {
        return (
            <View style={[styles.mark, { backgroundColor: palette.green, borderColor: palette.greenDeep }]}>
                <CheckGlyph color={palette.onGreen} size={15} strokeWidth={3} />
            </View>
        );
    }
    if (state === 'now') {
        return (
            <Animated.View
                style={[
                    styles.mark,
                    { borderColor: palette.ink, borderTopColor: 'transparent', transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] },
                ]}
            />
        );
    }
    return <View style={[styles.mark, { borderColor: palette.spinnerRing }]} />;
}

/**
 * 13 · The answers are written to the settings here, while the lines tick off one by one. The
 * list only says what was really set. When it is done the flow moves on by itself.
 */
export function PreparingScreen({ answers, next, progress, back }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const { settings } = useAppSettings();
    const { refreshSettings } = useAppSettingsActions();
    const facts = branchFacts(answers.branchId);
    const score = locale === 'tr' ? formatScore(facts.minScore) : facts.minScore.toFixed(2);

    const steps: [string, string][] = [
        [l('Hedef işlendi', 'Target noted'), facts.general ? l('Branş açık bırakıldı', 'Branch left open') : `${facts.name} · ${score}`],
    ];
    if (answers.examYmd) {
        const days = formatCount(daysUntilExam(answers.examYmd), locale);
        steps.push([l('Takvim kuruldu', 'Calendar set'), `${examDateLabel(answers.examYmd, locale)} · ${l(`${days} gün`, `${days} days`)}`]);
    }
    steps.push(
        [l('Günlük hedef not edildi', 'Daily goal noted'), l(`Günde ${answers.dailyNew} yeni kart`, `${answers.dailyNew} new cards a day`)],
        [l('Soru tipi seçildi', 'Question type set'), questionTypeName(answers, l)],
        [l('Zamanlama hazır', 'Scheduling ready'), schedulerLine(settings.fsrsEnabled === true, settings.desiredRetention, l)],
        answers.reminder === 'on'
            ? [l('Hatırlatma kuruldu', 'Reminder set'), l(`Her gün ${answers.reminderTime}`, `Every day at ${answers.reminderTime}`)]
            : [l('Hatırlatma kurulmadı', 'No reminder set'), l('Ayarlar’dan açabilirsin', 'You can turn it on in Settings')],
        [l('Görünüm ve yoldaş ayarlandı', 'Appearance and buddy set'), `${themeName(answers.themeMode, l)} · ${petAnimalName(answers.pet.animal, l)}`],
    );

    const [done, setDone] = useState(0);
    const [finished, setFinished] = useState(false);
    const [saved, setSaved] = useState(true);
    const live = useRef({ answers, next, refreshSettings, count: steps.length });
    live.current = { answers, next, refreshSettings, count: steps.length };

    useEffect(() => {
        let cancelled = false;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const wait = (ms: number) => new Promise<void>((resolve) => { timers.push(setTimeout(resolve, ms)); });
        void (async () => {
            const applying = applyOnboardingAnswers(live.current.answers);
            for (let index = 1; index <= live.current.count; index += 1) {
                await wait(OnboardingMotion.planStep);
                if (cancelled) return;
                setDone(index);
            }
            const result = await applying;
            if (cancelled) return;
            live.current.refreshSettings();
            setSaved(result.settingsSaved);
            setFinished(true);
            // A line that could not be saved stays long enough to be read.
            await wait(result.settingsSaved ? OnboardingMotion.planDone : OnboardingMotion.planDone * 4);
            if (!cancelled) live.current.next();
        })();
        return () => {
            cancelled = true;
            timers.forEach(clearTimeout);
        };
    }, []);

    return (
        <ScreenFrame onBack={back} progress={progress}>
            <Head
                pose={finished ? 'approve' : 'plan'}
                label={l('Son adım', 'Last step')}
                title={finished ? l('Planın hazır', 'Your plan is ready') : l('Planın kuruluyor', 'Setting up your plan')}
                note={finished ? l('Hedef kartına geçiyorum.', 'On to your goal card.') : l('Birkaç saniye sürer.', 'It takes a few seconds.')}
            />
            <DataCard style={styles.steps}>
                {steps.map(([title, detail], index) => {
                    const state = index < done ? 'done' : index === done ? 'now' : 'waiting';
                    return (
                        <View
                            key={title}
                            style={[styles.step, index < steps.length - 1 && { borderBottomWidth: OnboardingLayout.border, borderBottomColor: palette.divider }]}
                        >
                            <StepMark state={state} palette={palette} />
                            <View style={styles.stepText}>
                                <Text style={[styles.stepTitle, { color: state === 'waiting' ? palette.muted : palette.ink }]}>{title}</Text>
                                <Text style={[styles.stepDetail, { color: palette.secondary, opacity: state === 'done' ? 1 : 0 }]}>{detail}</Text>
                            </View>
                        </View>
                    );
                })}
            </DataCard>
            {saved ? null : (
                <Text style={[obText.help, styles.unsaved, { color: palette.ink }]} accessibilityLiveRegion="polite">
                    {l(
                        'Günlük kart sayısı ve hatırlatma kaydedilemedi. İkisini de sonra Ayarlar’dan yapabilirsin.',
                        'The daily card count and the reminder could not be saved. You can set both later in Settings.',
                    )}
                </Text>
            )}
            <Spacer />
        </ScreenFrame>
    );
}

function GoalRow({ icon, label, children, last = false }: { icon: React.ReactNode; label: string; children: React.ReactNode; last?: boolean }) {
    const palette = useOnboardingPalette();
    return (
        <View style={[styles.goalRow, !last && { borderBottomWidth: OnboardingLayout.border, borderBottomColor: palette.divider }]}>
            <View style={styles.goalKey}>
                {icon}
                <Text style={[styles.goalLabel, { color: palette.secondary }]}>{label}</Text>
            </View>
            {typeof children === 'string' ? <Text style={[styles.goalValue, { color: palette.ink }]}>{children}</Text> : children}
        </View>
    );
}

/** 14 · Everything the flow set, on one card. */
export function GoalCardScreen({ answers, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const { settings } = useAppSettings();
    const facts = branchFacts(answers.branchId);
    const name = facts.general ? l('Hedef açık', 'Open target') : facts.name;
    const score = locale === 'tr' ? formatScore(facts.minScore) : facts.minScore.toFixed(2);
    const petName = petAnimalName(answers.pet.animal, l);
    const period = ONBOARDING_BRANCH_PERIOD;
    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} />}>
            <Head
                pose="approve"
                label={l('Planın hazır', 'Your plan is ready')}
                title={l('Hedef kartın', 'Your goal card')}
                note={l('Ayarları sonra uygulamadan değiştirebilirsin.', 'You can change the settings later in the app.')}
            />
            <View style={[styles.goal, { backgroundColor: palette.surface, borderColor: palette.ink }]}>
                <View style={[styles.goalHead, { backgroundColor: palette.cardHead }]}>
                    <Text style={[styles.goalTag, { color: palette.cardHeadLabel }]}>{l('Hedef', 'Target')}</Text>
                    <Text style={[name.length > 18 ? styles.goalNameLong : styles.goalName, { color: palette.onCardHead }]} accessibilityRole="header">{name}</Text>
                    {answers.examYmd ? (
                        <View style={[styles.goalExam, { borderTopColor: palette.cardHeadRule }]}>
                            <Text style={[styles.goalExamName, { color: palette.onCardHeadSoft }]}>{`${examDateLabel(answers.examYmd, locale)} TUS`}</Text>
                            <Text style={[styles.goalDays, { color: palette.onCardHead }]}>
                                <Text style={styles.goalDaysFigure}>{formatCount(daysUntilExam(answers.examYmd), locale)}</Text>
                                {l(' gün', ' days')}
                            </Text>
                        </View>
                    ) : null}
                </View>
                <View style={styles.goalRows}>
                    <GoalRow icon={<CardsGlyph color={palette.green} size={19} />} label={l('Günlük hedef', 'Daily goal')}>
                        {l(`${answers.dailyNew} yeni kart`, `${answers.dailyNew} new cards`)}
                    </GoalRow>
                    <GoalRow icon={<QuestionGlyph color={palette.green} size={19} />} label={l('Soru tipi', 'Question type')}>
                        {questionTypeName(answers, l)}
                    </GoalRow>
                    <GoalRow
                        icon={<TargetGlyph color={palette.green} size={19} />}
                        label={facts.general ? l(`${period} en düşük taban`, `${period} lowest floor`) : l(`${period} en küçük puan`, `${period} lowest score`)}
                    >
                        {score}
                    </GoalRow>
                    <GoalRow icon={<PulseGlyph color={palette.green} size={19} />} label={l('Son deneme', 'Last mock exam')}>
                        {answers.noScore ? l('Henüz yok', 'None yet') : l(`${answers.score} puan`, `${answers.score} points`)}
                    </GoalRow>
                    <GoalRow icon={<BellGlyph color={palette.green} size={19} />} label={l('Hatırlatma', 'Reminder')}>
                        {answers.reminder === 'on' ? answers.reminderTime : l('Kapalı', 'Off')}
                    </GoalRow>
                    <GoalRow icon={<ClockGlyph color={palette.green} size={19} />} label={l('Zamanlama', 'Scheduling')}>
                        {schedulerLine(settings.fsrsEnabled === true, settings.desiredRetention, l)}
                    </GoalRow>
                    <GoalRow last icon={<PawGlyph color={palette.green} size={19} />} label={l('Yoldaş', 'Buddy')}>
                        <View style={styles.goalPet}>
                            <PetSprite pet={{ ...answers.pet, accessories: [] }} size={32} kind="wave" />
                            <Text style={[styles.goalValue, { color: palette.ink }]}>{petName}</Text>
                        </View>
                    </GoalRow>
                </View>
            </View>
            <Spacer />
        </ScreenFrame>
    );
}

function questionTypeName(answers: OnboardingAnswers, l: (turkish: string, english: string) => string): string {
    return answers.questionType === 'multipleChoice' ? l('5 şıklı soru', 'Five-option question') : l('Klasik kart', 'Classic card');
}

function Bullet({ children, tick = false, strong = false }: { children: string; tick?: boolean; strong?: boolean }) {
    const palette = useOnboardingPalette();
    return (
        <View style={styles.bullet}>
            {tick
                ? <CheckGlyph color={palette.green} size={16} strokeWidth={2.4} />
                : <View style={[styles.bulletDot, { backgroundColor: palette.muted }]} />}
            <Text style={[strong ? styles.bulletTextStrong : styles.bulletText, { color: strong ? palette.ink : palette.secondary }]}>{children}</Text>
        </View>
    );
}

/**
 * 15 · The three plans, with their real prices. "Ücretsiz başla" ends the flow on the deck list;
 * the card pack opens the catalog, where buying happens. The two quiet links keep the other ways
 * to get cards the old welcome page offered.
 */
export function PlansScreen({ back, progress, onFinish }: ScreenProps & { onFinish: (choice: 'decks' | 'catalog' | 'import' | 'editor') => void }) {
    const cramped = useCrampedText();
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const totals = BKA_MANIFEST.totals;
    const cards = formatCount(totals.cards, locale);
    return (
        <ScreenFrame
            onBack={back}
            progress={progress}
            footer={(
                <>
                    <PrimaryButton label={l('Ücretsiz başla', 'Start for free')} onPress={() => onFinish('decks')} />
                    <View style={styles.planLinks}>
                        <PlainButton small label={l('Anki’den deste getir', 'Bring a deck from Anki')} onPress={() => onFinish('import')} />
                        <PlainButton small label={l('Kendi kartımı yazayım', 'Write my own card')} onPress={() => onFinish('editor')} />
                    </View>
                </>
            )}
        >
            <Head narrow pose="wave" title={l('Planlar', 'Plans')} note={l('Ücretsiz planın süre sınırı yok.', 'The free plan has no time limit.')} />
            <View style={styles.featured}>
            <Sink
                onPress={() => onFinish('catalog')}
                faceColor={palette.surface}
                edgeColor={palette.greenDeep}
                borderColor={palette.green}
                radius={OnboardingLayout.cardRadius}
                faceStyle={styles.featuredFace}
                accessibilityLabel={l(`Çalışma Kartları, 2.000 TL tek seferlik. ${cards} hazır kart. Kartlara göz at`, `Çalışma Kartları, 2,000 TL once. ${cards} ready-made cards. Browse the cards`)}
            >
                <View style={styles.planHead}>
                    <Text style={[styles.featuredName, { color: palette.ink }]}>Çalışma Kartları</Text>
                    <Text style={[styles.planPrice, { color: palette.secondary }]}>
                        <Text style={[styles.featuredFigure, { color: palette.ink }]}>2.000 TL</Text>
                        {l(' tek seferlik', ' once')}
                    </Text>
                </View>
                <View style={styles.featuredList}>
                    <Bullet tick strong>
                        {l(
                            `${cards} hazır kart · ${totals.courses} ders · ${totals.topics} konu destesi`,
                            `${cards} ready-made cards · ${totals.courses} courses · ${totals.topics} topic decks`,
                        )}
                    </Bullet>
                    <Bullet tick strong>{l('Son 6 TUS’ta %92,7 konu kapsamı', '92.7% topic coverage of the last 6 TUS exams')}</Bullet>
                    <Bullet tick strong>{l('Gold’daki her şey, ömür boyu erişim', 'Everything in Gold, lifetime access')}</Bullet>
                </View>
                <Text style={[styles.featuredLink, { color: palette.green }]}>{l('Kartlara göz at', 'Browse the cards')}</Text>
            </Sink>
            {/* Drawn after the card, so the tag stays on top of its upper edge. */}
            <View style={[styles.tag, { backgroundColor: palette.green }]} pointerEvents="none">
                <Text style={[styles.tagText, { color: palette.onGreen }]}>{l('Hazır kartlarla', 'With ready-made cards')}</Text>
            </View>
            </View>
            <View style={[styles.planPair, cramped && styles.planStack]}>
                <DataCard style={[styles.plan, cramped && styles.planWhole]}>
                    <Text style={[styles.planName, { color: palette.ink }]}>Gold</Text>
                    <Text style={[styles.planPrice, { color: palette.secondary }]}>
                        <Text style={[styles.planFigure, { color: palette.ink }]}>100 TL</Text>
                        {l(' / ay', ' / month')}
                    </Text>
                    <View style={styles.planList}>
                        <Bullet>{l('Reklam yok', 'No ads')}</Bullet>
                        <Bullet>{l('Kart limiti yok', 'No card limit')}</Bullet>
                        <Bullet>{l('İnternetsiz çalışma', 'Offline study')}</Bullet>
                    </View>
                </DataCard>
                <DataCard style={[styles.plan, cramped && styles.planWhole]}>
                    <Text style={[styles.planName, { color: palette.ink }]}>{l('Ücretsiz', 'Free')}</Text>
                    <Text style={[styles.planPrice, { color: palette.secondary }]}>
                        <Text style={[styles.planFigure, { color: palette.ink }]}>0 TL</Text>
                        {l(' süresiz', ' forever')}
                    </Text>
                    <View style={styles.planList}>
                        <Bullet>{l('Günde 100 kart reklamsız', '100 cards a day without ads')}</Bullet>
                        <Bullet>{l('Kart ve 5 şıklı soru yazma', 'Cards and five-option questions')}</Bullet>
                        <Bullet>{l('FSRS-6 zamanlama', 'FSRS-6 scheduling')}</Bullet>
                        <Bullet>{l('Anki içe/dışa aktarma', 'Anki import and export')}</Bullet>
                    </View>
                </DataCard>
            </View>
            <Spacer />
            <Text style={[obText.footnote, { color: palette.secondary }]}>{l('Paketi sonra da alabilirsin.', 'You can get the pack later, too.')}</Text>
        </ScreenFrame>
    );
}

const styles = StyleSheet.create({
    steps: { paddingHorizontal: 16, paddingVertical: 4 },
    step: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
    stepText: { flex: 1, gap: 3 },
    stepTitle: { fontSize: 15, lineHeight: 19, fontWeight: '700' },
    stepDetail: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
    mark: { width: 24, height: 24, borderRadius: 12, borderWidth: OnboardingLayout.border, alignItems: 'center', justifyContent: 'center' },
    unsaved: { marginTop: 12, marginHorizontal: 2 },

    goal: { marginTop: 16, borderWidth: OnboardingLayout.border, borderRadius: 18, overflow: 'hidden' },
    goalHead: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 16 },
    goalTag: { fontSize: 11.5, lineHeight: 14, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
    goalName: { marginTop: 8, fontSize: 28, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
    goalNameLong: { marginTop: 8, fontSize: 23, lineHeight: 27, fontWeight: '700', letterSpacing: -0.5 },
    goalExam: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 13, borderTopWidth: 1 },
    goalExamName: { fontSize: 14.5, lineHeight: 18, fontWeight: '500' },
    goalDays: { fontSize: 14.5, lineHeight: 26, fontWeight: '600' },
    goalDaysFigure: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
    goalRows: { paddingHorizontal: 18, paddingVertical: 2 },
    goalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 47 },
    goalKey: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
    goalLabel: { fontSize: 14, lineHeight: 18, fontWeight: '500', flexShrink: 1 },
    goalValue: { fontSize: 15, lineHeight: 19, fontWeight: '700', letterSpacing: -0.1, textAlign: 'right', fontVariant: ['tabular-nums'] },
    goalPet: { flexDirection: 'row', alignItems: 'center', gap: 6 },

    featured: { marginTop: 22 },
    featuredFace: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 14 },
    planHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
    featuredName: { fontSize: 21, lineHeight: 25, fontWeight: '700', letterSpacing: -0.4 },
    featuredFigure: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
    featuredList: { marginTop: 12, gap: 7 },
    featuredLink: { marginTop: 12, fontSize: 14, lineHeight: 18, fontWeight: '700' },
    tag: { position: 'absolute', top: -12, left: 14, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 5 },
    tagText: { fontSize: 11.5, lineHeight: 13, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
    planPair: { flexDirection: 'row', gap: 10, marginTop: 10 },
    // Large text on a narrow phone: one plan under the other.
    planStack: { flexDirection: 'column' },
    planWhole: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
    plan: { flex: 1, marginTop: 0, paddingHorizontal: 14, paddingVertical: 13 },
    planName: { fontSize: 17, lineHeight: 21, fontWeight: '700', letterSpacing: -0.2 },
    planPrice: { fontSize: 13, lineHeight: 20, fontWeight: '500', marginTop: 4 },
    planFigure: { fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
    planList: { marginTop: 9, gap: 6 },
    bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
    bulletDot: { width: 4, height: 4, borderRadius: 2, marginTop: 7 },
    bulletText: { flex: 1, fontSize: 13, lineHeight: 17, fontWeight: '500' },
    bulletTextStrong: { flex: 1, fontSize: 14, lineHeight: 18, fontWeight: '500' },
    planLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18 },
});
