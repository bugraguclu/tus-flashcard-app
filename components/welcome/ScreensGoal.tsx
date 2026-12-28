import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BAR_TEXT_CAP, Text, TextInput } from '../AppText';
import { NATIVE_DRIVER } from '../../constants/motion';
import { OnboardingLayout, OnboardingMotion, onboardingEase, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { formatCount } from '../../lib/i18n';
import {
    SCORE_MAX,
    SCORE_MIN,
    UNDECIDED_BRANCH,
    accusativeSuffix,
    branchFacts,
    daysUntilExam,
    examDateLabel,
    examMonthLabel,
    formatScore,
    scoreDistance,
    searchBranches,
    yearShare,
} from '../../lib/onboarding';
import { ONBOARDING_ALL_BRANCHES, ONBOARDING_BRANCH_PERIOD } from '../../lib/onboardingBranches';
import { todayLocalYMD } from '../../lib/schedulingIntervals';
import { upcomingTusExams } from '../../lib/tusExamDates';
import InfoCircleGlyph from '../InfoCircleGlyph';
import { SearchGlyph } from '../UiGlyphs';
import { fieldRowProps } from '../ui/fieldRow';
import ScoreSlider from './ScoreSlider';
import { Balloon, Bear, DataCard, FactLabel, FillBar, Head, OptionRow, PlainButton, PrimaryButton, ScreenFrame, Spacer, Stage, obText, useCountUp } from './parts';
import type { ScreenProps } from './screenProps';

const APP_MARK = require('../../assets/app-mark.png');

/** 1 · The bear says hello. Skip and sign-in sit quietly under the one button. */
export function WelcomeIntroScreen({ next, onSkip, onSignIn }: ScreenProps & { onSkip: () => void; onSignIn?: () => void }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const { width, height } = useWindowDimensions();
    const cramped = useCrampedText();
    const bear = Math.round(Math.min(270, Math.min(width, OnboardingLayout.maxWidth) * 0.7, height * 0.34));
    return (
        <ScreenFrame
            progress={0}
            footer={(
                <>
                    <PrimaryButton label={l('Başlayalım', 'Let’s begin')} onPress={next} />
                    <Text style={[obText.footnote, { color: palette.secondary, marginTop: 4 }]}>
                        {l('Hesap açman gerekmiyor.', 'You don’t need an account.')}
                    </Text>
                    <View style={styles.introLinks}>
                        <PlainButton small label={l('Şimdilik geç', 'Skip for now')} onPress={onSkip} />
                        {onSignIn ? <PlainButton small label={l('Hesabın var mı? Giriş yap', 'Have an account? Sign in')} onPress={onSignIn} /> : null}
                    </View>
                </>
            )}
        >
            <View style={styles.brand}>
                <Image source={APP_MARK} style={styles.brandMark} accessibilityIgnoresInvertColors />
                <Text style={[styles.brandName, { color: palette.ink }]} accessibilityRole="header">TusAnkiM</Text>
            </View>
            <View style={styles.introStage}>
                <Balloon
                    tail="down"
                    bare={cramped && height < 800}
                    title={l('TUS yolunda sana eşlik edeceğim.', 'I’ll keep you company on the way to TUS.')}
                    note={l('Önce hedefini belirleyelim, sonra bir kart ve bir 5 şıklı soru çözelim.', 'First we set your target, then we try a card and a five-option question.')}
                />
                {/* Large text on a small phone fills the page; half a bear at its foot says nothing. */}
                {cramped && height < 800 ? null : <Bear pose="wave" size={bear} />}
            </View>
        </ScreenFrame>
    );
}

/** 2 · The branch the learner wants, with last period's smallest placement score beside each. */
export function BranchScreen({ answers, set, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const cramped = useCrampedText();
    const [query, setQuery] = useState('');
    const found = useMemo(() => searchBranches(query), [query]);
    const picked = branchFacts(answers.branchId);
    const score = (value: number) => (locale === 'tr' ? formatScore(value) : value.toFixed(2));

    let pose: 'point' | 'approve' = 'approve';
    let title: string;
    let note: string;
    if (answers.branchId === UNDECIDED_BRANCH) {
        title = l('Olur, hedef açık kalsın.', 'Fine, the target stays open.');
        note = l('Genel tabloyla devam ederiz; sonra seçersin.', 'We go on with the whole table; pick later.');
    } else if (answers.branchId) {
        title = l(`${picked.name}. Not ettim.`, `${picked.name}. Noted.`);
        note = l('Sıradaki ekranda geçen dönemin tablosu var.', 'The next screen shows last period’s table.');
    } else {
        pose = 'point';
        title = l('Hangi önlüğü giymek istiyorsun?', 'Which coat do you want to wear?');
        note = l('Hedef branşını seç. Sonra değiştirebilirsin.', 'Pick your target branch. You can change it later.');
    }

    const choices = (
        <>
            {found.map((branch) => (
                <OptionRow
                    key={branch.id}
                    compact
                    sideStrong
                    title={branch.name}
                    note={branch.name !== branch.officialName ? branch.officialName : undefined}
                    side={score(branch.minScore)}
                    selected={answers.branchId === branch.id}
                    onPress={() => set({ branchId: branch.id })}
                />
            ))}
            {found.length === 0 ? (
                <Text style={[styles.empty, { color: palette.secondary }]}>{l('Bu adla bir branş yok.', 'No branch by that name.')}</Text>
            ) : null}
            <OptionRow
                compact
                title={l('Henüz karar vermedim', 'I haven’t decided yet')}
                note={l('Genel tabloyla devam et', 'Go on with the whole table')}
                selected={answers.branchId === UNDECIDED_BRANCH}
                onPress={() => set({ branchId: UNDECIDED_BRANCH })}
            />
        </>
    );
    return (
        <ScreenFrame
            onBack={back}
            progress={progress}
            // The balloon and the search leave no room for a list of its own there: the page scrolls.
            fixedBody={!cramped}
            footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} disabled={answers.branchId === null} />}
        >
            <Stage small pose={pose} title={title} note={note} />
            <View style={[styles.search, { backgroundColor: palette.surface, borderColor: palette.ink }]} {...fieldRowProps}>
                <SearchGlyph color={palette.secondary} size={19} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={l('Branş ara', 'Search branches')}
                    placeholderTextColor={palette.muted}
                    accessibilityLabel={l('Branş ara', 'Search branches')}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    style={[styles.searchInput, { color: palette.ink }]}
                />
            </View>
            <View style={styles.listHead}>
                <Text style={[obText.groupLabel, { color: palette.secondary }]}>{l('Branş', 'Branch')}</Text>
                <Text style={[obText.groupLabel, styles.listHeadSide, { color: palette.secondary }]}>
                    {l(`${ONBOARDING_BRANCH_PERIOD} en küçük puan`, `${ONBOARDING_BRANCH_PERIOD} lowest score`)}
                </Text>
            </View>
            {cramped ? (
                <View style={[styles.listContent, styles.listInFlow]} accessibilityRole="radiogroup">{choices}</View>
            ) : (
                <ScrollView
                    style={styles.list}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    accessibilityRole="radiogroup"
                >
                    {choices}
                </ScrollView>
            )}
        </ScreenFrame>
    );
}

/** A score that counts up over its last four points. */
function CountedScore({ value, style }: { value: number; style: object[] }) {
    const { locale } = useI18n();
    const shown = useCountUp(value, { from: value - 4 });
    return <Text style={style}>{locale === 'tr' ? formatScore(shown) : shown.toFixed(2)}</Text>;
}

function CountedWhole({ value, style, duration }: { value: number; style: object[]; duration?: number }) {
    const { locale } = useI18n();
    const shown = useCountUp(value, { duration });
    return <Text style={style}>{formatCount(Math.round(shown), locale)}</Text>;
}

/** 3 · Last period's placement for that branch: scores, quota, how much of it filled. */
export function BranchFactsScreen({ answers, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const facts = branchFacts(answers.branchId);
    const whole = (value: number) => formatCount(value, locale);
    const allBranches = l(
        `Tüm branşlar · ${ONBOARDING_ALL_BRANCHES.branchCount} branş, ${whole(ONBOARDING_ALL_BRANCHES.programs)} program`,
        `All branches · ${ONBOARDING_ALL_BRANCHES.branchCount} branches, ${whole(ONBOARDING_ALL_BRANCHES.programs)} programmes`,
    );
    const name = facts.general ? l('Hedef açık', 'Open target') : facts.name;
    const note = facts.general
        ? allBranches
        : facts.officialName === facts.name
            ? l('Geçen dönem bu branşa yerleşenlerin tablosu', 'Last period’s placements in this branch')
            : facts.officialName;
    const filled = facts.placed === facts.quota
        ? l(`${whole(facts.quota)} kontenjanın tamamı doldu`, `All ${whole(facts.quota)} places were filled`)
        : l(
            `${whole(facts.quota)} kontenjanın ${whole(facts.placed)}'${accusativeSuffix(facts.placed)} doldu`,
            `${whole(facts.placed)} of ${whole(facts.quota)} places were filled`,
        );
    const figure = [obText.figureXL, styles.figureGap, { color: palette.ink }];
    // Large text on a narrow phone: the two figures of a row stand under each other.
    const cramped = useCrampedText();
    const cell = [cramped ? styles.pairCellBelow : styles.pairCellNext, { borderColor: palette.divider }];
    const pair = cramped ? styles.pairStacked : styles.pair;

    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Hedefim bu', 'This is my target')} onPress={next} />}>
            <Head pose="approve" label={l(`Hedefin · ÖSYM ${ONBOARDING_BRANCH_PERIOD}`, `Your target · ÖSYM ${ONBOARDING_BRANCH_PERIOD}`)} title={name} note={note} />
            <DataCard>
                <View style={pair}>
                    <View style={[styles.pairCell, cramped && styles.pairCellWhole]}>
                        <FactLabel>{facts.general ? l('En düşük taban', 'Lowest floor') : l('En küçük puan', 'Lowest score')}</FactLabel>
                        <CountedScore value={facts.minScore} style={figure} />
                    </View>
                    <View style={[styles.pairCell, cramped && styles.pairCellWhole, cell]}>
                        <FactLabel>{l('En büyük puan', 'Highest score')}</FactLabel>
                        <CountedScore value={facts.maxScore} style={figure} />
                    </View>
                </View>
                <View style={[styles.block, { borderColor: palette.divider }]}>
                    <View style={styles.blockHead}>
                        <FactLabel>{l('Kontenjan', 'Places')}</FactLabel>
                        <CountedWhole value={facts.quota} style={[styles.blockFigure, { color: palette.ink }]} />
                    </View>
                    <FillBar share={facts.placed / facts.quota} style={styles.blockBar} />
                    <Text style={[styles.blockNote, { color: palette.secondary }]}>{filled}</Text>
                </View>
                <View style={pair}>
                    <View style={[styles.pairCell, styles.pairThin, cramped && styles.pairCellWhole]}>
                        <FactLabel>{l('Yerleşen', 'Placed')}</FactLabel>
                        <CountedWhole value={facts.placed} style={[styles.thinFigure, { color: palette.ink }]} />
                    </View>
                    <View style={[styles.pairCell, styles.pairThin, cramped && styles.pairCellWhole, cell]}>
                        <FactLabel>{l('Program', 'Programmes')}</FactLabel>
                        <CountedWhole value={facts.programs} style={[styles.thinFigure, { color: palette.ink }]} />
                    </View>
                </View>
            </DataCard>
            <Spacer />
            <Text style={[obText.source, { color: palette.secondary }]}>
                {l(
                    'Kaynak: ÖSYM 2026-TUS 2. Dönem yerleştirme sonuçları (en küçük ve en büyük puanlar). Branştaki tüm programların toplamıdır; her dönem değişir.',
                    'Source: ÖSYM 2026-TUS 2nd period placement results (lowest and highest scores), over all of the branch’s programmes. It changes every period.',
                )}
            </Text>
        </ScreenFrame>
    );
}

/** 4 · Which TUS. The days left appear under the choice the moment one is made. */
export function ExamScreen({ answers, set, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const reduceMotion = useReduceMotion();
    const exams = useMemo(() => upcomingTusExams(todayLocalYMD()), []);
    const chosen = answers.examYmd;
    const days = chosen ? daysUntilExam(chosen) : 0;
    const openedWith = useRef(chosen).current;
    const appear = useRef(new Animated.Value(openedWith ? 1 : 0)).current;
    // A card that was there when the screen opened is simply there; a new choice counts up.
    const shownDays = useCountUp(days, { duration: 500, run: chosen !== openedWith });

    useEffect(() => {
        if (!chosen) return;
        Animated.timing(appear, { toValue: 1, duration: OnboardingMotion.counterCard, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER }).start();
    }, [appear, chosen]);

    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} disabled={!chosen} />}>
            <Stage
                pose={chosen ? 'approve' : 'point'}
                title={chosen ? l(`Tamam, ${examMonthLabel(chosen, locale)}.`, `Right, ${examMonthLabel(chosen, locale)}.`) : l('Hangi TUS’a giriyorsun?', 'Which TUS are you sitting?')}
                note={chosen ? l('Takvimi bu tarihe göre kuruyorum.', 'I’m building the calendar around that date.') : undefined}
            />
            <View style={styles.options} accessibilityRole="radiogroup">
                {exams.map((exam) => (
                    <OptionRow
                        key={exam.ymd}
                        title={examDateLabel(exam.ymd, locale)}
                        note={exam.name}
                        side={l(`${formatCount(daysUntilExam(exam.ymd), locale)} gün`, `${formatCount(daysUntilExam(exam.ymd), locale)} days`)}
                        selected={chosen === exam.ymd}
                        onPress={() => set({ examYmd: exam.ymd })}
                    />
                ))}
            </View>
            <Animated.View
                style={{ opacity: appear, transform: [{ translateY: reduceMotion ? 0 : appear.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }] }}
                accessibilityElementsHidden={!chosen}
                importantForAccessibility={chosen ? 'auto' : 'no-hide-descendants'}
            >
                <DataCard style={styles.counter}>
                    <FactLabel>{l('Sınava kalan', 'Until the exam')}</FactLabel>
                    <View style={styles.counterRow}>
                        <Text style={[obText.figureXXL, { color: palette.ink }]}>{formatCount(Math.round(shownDays), locale)}</Text>
                        <Text style={[styles.counterUnit, { color: palette.secondary }]}>{l('gün', 'days')}</Text>
                    </View>
                    <FillBar share={chosen ? yearShare(days) : 0} height={6} style={styles.counterBar} />
                    <Text style={[styles.counterNote, { color: palette.secondary }]}>
                        {chosen ? l(`${Math.floor(days / 7)} hafta · ${examDateLabel(chosen, locale)}`, `${Math.floor(days / 7)} weeks · ${examDateLabel(chosen, locale)}`) : ' '}
                    </Text>
                </DataCard>
            </Animated.View>
        </ScreenFrame>
    );
}

/** 5 · The last mock-exam score, or none yet. */
export function ScoreScreen({ answers, set, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const label = l('Son deneme puanın', 'Your last mock score');
    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} />}>
            <Stage
                pose="think"
                title={l('Son deneme puanın kaç?', 'What was your last mock score?')}
                note={l('Yaklaşık olması yeter.', 'A rough figure is enough.')}
            />
            <DataCard style={styles.scoreCard}>
                <FactLabel>{label}</FactLabel>
                <Text style={[obText.figureXXL, styles.scoreFigure, { color: answers.noScore ? palette.muted : palette.ink }]}>
                    {answers.noScore ? '—' : answers.score}
                </Text>
                <ScoreSlider
                    value={answers.score}
                    min={SCORE_MIN}
                    max={SCORE_MAX}
                    dimmed={answers.noScore}
                    label={label}
                    onChange={(score) => set({ score, noScore: false })}
                />
                <View style={[styles.scale, answers.noScore && styles.scaleDimmed]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {[40, 50, 60, 70, 80].map((tick) => <Text key={tick} maxFontSizeMultiplier={BAR_TEXT_CAP} style={[styles.scaleTick, { color: palette.secondary }]}>{tick}</Text>)}
                </View>
            </DataCard>
            <OptionRow
                square
                role="checkbox"
                style={styles.noScore}
                title={l('Henüz deneme çözmedim', 'I haven’t sat a mock exam yet')}
                note={l('Puansız devam et', 'Go on without a score')}
                selected={answers.noScore}
                onPress={() => set({ noScore: !answers.noScore })}
            />
            <Text style={[obText.help, styles.help, { color: palette.secondary }]}>
                {l('Yalnızca hedefinle arandaki mesafeyi göstermek için soruyorum.', 'I only ask to show the distance between you and your target.')}
            </Text>
        </ScreenFrame>
    );
}

/** The ruler's dashed gap, drawn as dashes so it looks the same on iPhone and in a browser. */
function Dashes({ color }: { color: string }) {
    return (
        <View style={styles.dashes}>
            {Array.from({ length: 40 }, (_, index) => <View key={index} style={[styles.dash, { backgroundColor: color }]} />)}
        </View>
    );
}

/** 6 · How far the mock score is from last period's smallest placement score. */
export function DistanceScreen({ answers, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const reduceMotion = useReduceMotion();
    const cramped = useCrampedText();
    const facts = branchFacts(answers.branchId);
    const distance = scoreDistance(answers);
    const score = (value: number) => (locale === 'tr' ? formatScore(value) : value.toFixed(2));
    const shownGap = useCountUp(distance.gap, { run: distance.hasScore });
    const [width, setWidth] = useState(0);
    const play = useRef(new Animated.Value(0)).current;
    const dot = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (reduceMotion) {
            play.setValue(1);
            dot.setValue(1);
            return undefined;
        }
        const animation = Animated.parallel([
            Animated.timing(play, { toValue: 1, duration: OnboardingMotion.ruler, delay: OnboardingMotion.rulerDelay, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER }),
            Animated.timing(dot, { toValue: 1, duration: OnboardingMotion.rulerDot, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER }),
        ]);
        animation.start();
        return () => animation.stop();
    }, [dot, play, reduceMotion]);

    const target = facts.general
        ? l('en düşük branş tabanı', 'the lowest branch floor')
        : l(`${facts.name} için en küçük puan`, `the lowest score for ${facts.name}`);
    const period = ONBOARDING_BRANCH_PERIOD;
    let label = l('Aradaki mesafe', 'The distance');
    let unit = l('puan', 'points');
    let sentence: string;
    if (!distance.hasScore) {
        sentence = l(
            `İlk denemenden sonra yerin bu cetvelde görünür. ${period}'de ${target} ${score(facts.minScore)}.`,
            `After your first mock exam your place shows on this ruler. In ${period} ${target} was ${score(facts.minScore)}.`,
        );
    } else if (distance.above) {
        label = l('Geçen dönemin tabanına göre', 'Against last period’s floor');
        unit = l('puan üstünde', 'points above');
        sentence = l(
            `Son deneme puanın ${answers.score}. ${period}'de ${target} ${score(facts.minScore)}; taban her dönem değişir.`,
            `Your last mock score is ${answers.score}. In ${period} ${target} was ${score(facts.minScore)}; the floor changes every period.`,
        );
    } else {
        sentence = l(
            `Son deneme puanın ${answers.score}. ${period}'de ${target} ${score(facts.minScore)}.`,
            `Your last mock score is ${answers.score}. In ${period} ${target} was ${score(facts.minScore)}.`,
        );
    }

    const gapWidth = distance.gapWidth * width;
    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Kart ve soru çözelim', 'Let’s try a card and a question')} onPress={next} />}>
            <Head
                pose="think"
                label={label}
                note={sentence}
                titleNode={distance.hasScore ? (
                    <View style={styles.gap} accessible accessibilityRole="header" accessibilityLabel={`${score(distance.gap)} ${unit}`}>
                        <Text style={[styles.gapFigure, { color: palette.ink }]}>{score(shownGap)}</Text>
                        <Text style={[styles.gapUnit, { color: palette.secondary }]}>{unit}</Text>
                    </View>
                ) : (
                    <Text style={[styles.gapText, { color: palette.ink }]} accessibilityRole="header">{l('Henüz ölçüm yok', 'No measure yet')}</Text>
                )}
            />
            <DataCard style={styles.rulerCard}>
                <View style={styles.rulerPad}>
                    <View
                        style={[styles.rulerLine, { backgroundColor: palette.pageDeep }]}
                        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
                    >
                        <View
                            style={[
                                styles.rulerBand,
                                { backgroundColor: palette.green, left: distance.bandStart * width, width: (distance.bandEnd - distance.bandStart) * width },
                            ]}
                        />
                        {distance.hasScore && gapWidth > 0 ? (
                            <View style={[styles.rulerGap, { left: distance.gapStart * width, width: gapWidth }]}>
                                <Animated.View style={{ width: gapWidth, transform: [{ translateX: play.interpolate({ inputRange: [0, 1], outputRange: [-gapWidth, 0] }) }] }}>
                                    <Dashes color={palette.ink} />
                                </Animated.View>
                            </View>
                        ) : null}
                        {distance.hasScore && width > 0 ? (
                            <Animated.View style={[styles.rulerYou, { left: distance.dot * width, opacity: dot }]}>
                                <Text maxFontSizeMultiplier={BAR_TEXT_CAP} style={[styles.rulerYouLabel, { color: palette.ink }]}>{l('Sen', 'You')}</Text>
                                <View style={[styles.rulerDot, { backgroundColor: palette.ink, borderColor: palette.surface }]} />
                            </Animated.View>
                        ) : null}
                    </View>
                    <View style={styles.rulerScale} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                        {[40, 50, 60, 70, 80, 90].map((tick) => <Text key={tick} numberOfLines={1} maxFontSizeMultiplier={BAR_TEXT_CAP} style={[styles.rulerTick, { color: palette.secondary }]}>{tick}</Text>)}
                    </View>
                </View>
                <View style={[styles.legend, cramped && styles.legendWrapped, { borderTopColor: palette.divider }]}>
                    <View style={[styles.legendItem, cramped && styles.legendItemWide]}>
                        <View style={styles.legendKey}>
                            <View style={[styles.legendDot, { backgroundColor: palette.ink }]} />
                            <Text style={[styles.legendName, { color: palette.secondary }]}>{l('Sen', 'You')}</Text>
                        </View>
                        <Text style={[styles.legendValue, { color: palette.ink }]}>{distance.hasScore ? answers.score : '—'}</Text>
                    </View>
                    <View style={[styles.legendItem, cramped && styles.legendItemWide]}>
                        <View style={styles.legendKey}>
                            <View style={[styles.legendDot, { backgroundColor: palette.green }]} />
                            <Text style={[styles.legendName, { color: palette.secondary }]}>{l('Taban', 'Floor')}</Text>
                        </View>
                        <Text style={[styles.legendValue, { color: palette.ink }]}>{score(facts.minScore)}</Text>
                    </View>
                    <View style={[styles.legendItem, cramped && styles.legendItemWide]}>
                        <View style={styles.legendKey}>
                            <View style={[styles.legendDot, styles.legendRing, { borderColor: palette.green }]} />
                            <Text style={[styles.legendName, { color: palette.secondary }]}>{l('Tavan', 'Ceiling')}</Text>
                        </View>
                        <Text style={[styles.legendValue, { color: palette.ink }]}>{score(facts.maxScore)}</Text>
                    </View>
                </View>
            </DataCard>
            <View style={styles.honest}>
                <InfoCircleGlyph color={palette.secondary} size={19} />
                <Text style={[styles.honestText, { color: palette.ink }]}>
                    {l(
                        'Deneme puanı ile yerleştirme puanı aynı ölçek değildir; bu yaklaşık bir karşılaştırmadır.',
                        'A mock score and a placement score are not on the same scale; this is a rough comparison.',
                    )}
                </Text>
            </View>
            <Spacer />
            <Text style={[obText.source, { color: palette.secondary }]}>
                {l(
                    'Taban ve tavan: ÖSYM 2026-TUS 2. Dönem yerleştirme sonuçlarında branşın en küçük ve en büyük puanı. Her dönem değişir.',
                    'Floor and ceiling: the branch’s lowest and highest score in ÖSYM’s 2026-TUS 2nd period placement results. They change every period.',
                )}
            </Text>
        </ScreenFrame>
    );
}

const styles = StyleSheet.create({
    brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, height: 46 },
    brandMark: { width: 28, height: 28, borderRadius: 7 },
    brandName: { fontSize: 18, lineHeight: 22, fontWeight: '700', letterSpacing: -0.3 },
    introStage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingVertical: 12 },
    introLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18 },

    search: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, marginTop: 10, paddingHorizontal: 14, borderWidth: OnboardingLayout.border, borderRadius: 13 },
    searchInput: { flex: 1, minWidth: 0, height: '100%', fontSize: 16, fontWeight: '600', padding: 0 },
    listHead: { flexDirection: 'row', gap: 12, justifyContent: 'space-between', marginTop: 12, marginHorizontal: 4, paddingRight: 36 },
    listHeadSide: { flexShrink: 1, textAlign: 'right' },
    list: { flex: 1, marginTop: 4 },
    listInFlow: { marginTop: 4 },
    listContent: { gap: 8, paddingTop: 6, paddingBottom: 14, paddingHorizontal: 1 },
    empty: { paddingVertical: 14, paddingHorizontal: 4, fontSize: 14, lineHeight: 19, fontWeight: '500' },

    pair: { flexDirection: 'row' },
    pairCell: { flex: 1, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 15 },
    pairCellNext: { borderLeftWidth: OnboardingLayout.border },
    pairStacked: { flexDirection: 'column' },
    pairCellWhole: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
    pairCellBelow: { borderTopWidth: OnboardingLayout.border },
    pairThin: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, paddingTop: 13, paddingBottom: 13 },
    figureGap: { marginTop: 6 },
    thinFigure: { fontSize: 17, lineHeight: 21, fontWeight: '700', fontVariant: ['tabular-nums'] },
    block: { paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: OnboardingLayout.border, borderBottomWidth: OnboardingLayout.border },
    blockHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    blockFigure: { fontSize: 20, lineHeight: 24, fontWeight: '700', letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
    blockBar: { marginTop: 10 },
    blockNote: { marginTop: 8, fontSize: 13, lineHeight: 17, fontWeight: '500' },

    options: { gap: 10, marginTop: 16 },
    counter: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 15 },
    counterRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 },
    counterUnit: { fontSize: 18, lineHeight: 22, fontWeight: '600' },
    counterBar: { marginTop: 12 },
    counterNote: { marginTop: 9, fontSize: 13.5, lineHeight: 18, fontWeight: '500' },

    scoreCard: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
    scoreFigure: { textAlign: 'center', marginTop: 8, marginBottom: 6 },
    scale: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, marginTop: 2 },
    scaleDimmed: { opacity: 0.4 },
    scaleTick: { fontSize: 12, lineHeight: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
    noScore: { marginTop: 12 },
    help: { marginTop: 12, marginHorizontal: 2 },

    gap: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 7 },
    gapFigure: { fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1.4, fontVariant: ['tabular-nums'] },
    gapUnit: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
    gapText: { fontSize: 26, lineHeight: 30, fontWeight: '700', letterSpacing: -0.5 },
    rulerCard: { overflow: 'visible' },
    rulerPad: { paddingTop: 40, paddingHorizontal: 22 },
    rulerLine: { height: 10, borderRadius: 999 },
    rulerBand: { position: 'absolute', top: 0, bottom: 0, borderRadius: 999, opacity: 0.9 },
    rulerGap: { position: 'absolute', top: 4, height: 2, overflow: 'hidden' },
    dashes: { flexDirection: 'row', gap: 4, height: 2 },
    dash: { width: 6, height: 2 },
    rulerYou: { position: 'absolute', bottom: -4, width: 60, marginLeft: -30, alignItems: 'center' },
    rulerYouLabel: { fontSize: 12.5, lineHeight: 15, fontWeight: '700', marginBottom: 6 },
    rulerDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 3 },
    rulerScale: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginHorizontal: -13 },
    rulerTick: { width: 28, textAlign: 'center', fontSize: 12, lineHeight: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
    legend: { flexDirection: 'row', marginTop: 16, paddingTop: 12, paddingBottom: 14, paddingHorizontal: 16, borderTopWidth: OnboardingLayout.border, gap: 8 },
    legendItem: { flex: 1, gap: 5 },
    legendWrapped: { flexWrap: 'wrap', rowGap: 12 },
    legendItemWide: { flexBasis: '45%' },
    legendKey: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendRing: { borderWidth: 2 },
    legendName: { fontSize: 12.5, lineHeight: 15, fontWeight: '600' },
    legendValue: { fontSize: 19, lineHeight: 22, fontWeight: '700', letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
    honest: { flexDirection: 'row', gap: 9, marginTop: 14, marginHorizontal: 2 },
    honestText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontWeight: '500' },
});
