import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Text } from '../AppText';
import ScreenHeader from '../ScreenHeader';
import CardPlanBear, { type CardPlanBearPose } from './CardPlanBear';
import { CARD_PLAN_STEPS, useCardPlanDraft } from './CardPlanDraft';
import CardPlanSummary from './CardPlanSummary';
import { cardPlanDuration, cardPlanInt, cardPlanOnDate } from './cardPlanText';
import { Button } from '../ui/Button';
import { Section } from '../ui/Card';
import { CheckRow, SegmentedControl } from '../ui/Choice';
import { Notice, ProgressBar } from '../ui/Feedback';
import { ListRow, ValueRow } from '../ui/Rows';
import { Stepper } from '../ui/Stepper';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useCenteredInset } from '../../hooks/useCenteredInset';
import { useI18n } from '../../hooks/useI18n';
import {
    CARD_PLAN_COURSES, CARD_PLAN_LIMITS, CARD_PLAN_RETENTIONS, addDaysToYmd, daysUntilYmd, runCardPlan,
    type CardPlanMode, type CardPlanScope,
} from '../../lib/cardPlan';
import { READABLE_WIDTH } from '../../lib/centeredInset';

const STEPS = CARD_PLAN_STEPS.length;
const WEEK_STEP = 7;

/**
 * "Kart Planı": the bear asks four things — the exam, the courses, the new cards a day and how
 * much to remember — and the fifth page shows the plan with the card settings it would change,
 * before and after. Nothing is written until "Planı uygula"; "Geri al" puts the settings back.
 *
 * Each step is a page of the flow's own stack (app/card-plan/), pushed by Continue, so the back
 * swipe returns to the step before; the header's × leaves the whole flow.
 */
export default function CardPlanScreen({ step }: { step: number }) {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    const inset = useCenteredInset();
    const insets = useSafeAreaInsets();
    const styles = useMemo(() => createStyles(colors, inset), [colors, inset]);
    const router = useRouter();
    const draft = useCardPlanDraft();
    const { input, result, today } = draft;
    const int = (value: number) => cardPlanInt(value, locale);
    const duration = (minutes: number) => cardPlanDuration(minutes, l);
    const next = () => router.push(`/card-plan/${CARD_PLAN_STEPS[step + 1]}` as any);
    const finishDate = result.finishDay !== null ? cardPlanOnDate(addDaysToYmd(today, result.finishDay), locale) : null;
    const reachable = result.recommendedPace <= CARD_PLAN_LIMITS.maxPace;

    const bear: { pose: CardPlanBearPose; title: string; note: string } = (() => {
        if (step === 0) {
            const weeks = Math.round(input.days / 7);
            return {
                pose: 'isaret',
                title: l(`Sınava ${input.days} gün var.`, `${input.days} days to the exam.`),
                note: draft.fromLink
                    ? l('Sitede hazırladığın plan yüklendi. Adımları gözden geçir ya da doğrudan plana git.', 'The plan you made on the website is loaded. Review the steps or go straight to the plan.')
                    : l(`Yaklaşık ${weeks} hafta. Planı bu süreye göre kuracağım.`, `About ${weeks} weeks. I will build the plan around that.`),
            };
        }
        if (step === 1) {
            return {
                pose: 'kart',
                title: l(`${int(result.totalCards)} kart, ${result.courseCount} ders.`, `${int(result.totalCards)} cards, ${result.courseCount} courses.`),
                note: l('Kart sayısı planın toplam yükünü belirler.', 'The number of cards sets the plan’s total load.'),
            };
        }
        if (step === 2) {
            if (result.finishDay === null) {
                return {
                    pose: 'dusun',
                    title: l('Bu tempoyla yetişmiyor.', 'This pace does not reach the exam.'),
                    note: reachable
                        ? l(`Sınava yetişmesi için günde en az ${result.recommendedPace} yeni kart gerekiyor.`, `It needs at least ${result.recommendedPace} new cards a day.`)
                        : l('Süre bu kadar karta dar. Daha az ders seçmeyi düşün.', 'There is too little time for this many cards. Consider fewer courses.'),
                };
            }
            if (input.mode === 'time' && !result.fitsMinutes) {
                return { pose: 'dusun', title: l('Süre biraz dar.', 'The time is a little short.'), note: l(`En düşük hızda bile ortalama ${duration(result.avgMinutes)} gerekiyor.`, `Even the lowest pace needs ${duration(result.avgMinutes)} on average.`) };
            }
            return {
                pose: 'kronometre',
                title: l(`İlk tur ${result.finishDay}. günde biter.`, `The first pass ends on day ${result.finishDay}.`),
                note: l(`Günde ortalama ${int(result.avgCards)} kart, yaklaşık ${duration(result.avgMinutes)}. Tekrarlar dahil.`, `About ${int(result.avgCards)} cards a day, ${duration(result.avgMinutes)}, reviews included.`),
            };
        }
        if (step === 3) {
            return {
                pose: 'dusun',
                title: l(`Hedef %${input.retention}.`, `Target ${input.retention}%.`),
                note: l('Hedef yükseldikçe tekrar sayısı artar, unutulan kart azalır.', 'A higher target means more reviews and fewer forgotten cards.'),
            };
        }
        if (draft.justApplied) {
            return { pose: 'onay', title: l('Plan uygulandı.', 'The plan is applied.'), note: l('Ayarların değişti. İstersen geri alabilirsin.', 'Your settings changed. You can take it back.') };
        }
        if (result.tone === 'bad') {
            return { pose: 'dusun', title: l('Bu hâliyle yetişmiyor.', 'As it stands it does not reach the exam.'), note: l('Tempoyu düzeltip yeniden bak.', 'Fix the pace and look again.') };
        }
        return {
            pose: 'plan',
            title: result.tone === 'warn' ? l('Yetişiyor ama tempo yoğun.', 'It reaches the exam, but the pace is heavy.') : l('Planın sınava yetişiyor.', 'Your plan reaches the exam.'),
            note: finishDate ? l(`İlk tur ${finishDate} biter. Aşağıda değişecek ayarlar var.`, `The first pass ends ${finishDate}. The settings that change are below.`) : '',
        };
    })();

    const scopeOptions: { value: CardPlanScope; label: string }[] = [
        { value: 'all', label: l('Tümü', 'All') },
        { value: 'temel', label: l('Temel', 'Basic') },
        { value: 'klinik', label: l('Klinik', 'Clinical') },
        { value: 'custom', label: l('Seçtiklerim', 'My pick') },
    ];
    const modeOptions: { value: CardPlanMode; label: string }[] = [
        { value: 'new', label: l('Günlük yeni kart', 'New cards a day') },
        { value: 'time', label: l('Günlük süre', 'Minutes a day') },
    ];
    const weekOptions = ([5, 6, 7] as const).map((days) => ({ value: String(days), label: String(days), accessibilityLabel: l(`Haftada ${days} gün`, `${days} days a week`) }));
    const customDays = draft.examYmd === null;

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']} pointerEvents={draft.busy ? 'none' : 'auto'} accessibilityState={{ busy: draft.busy }}>
            <ScreenHeader
                title={l('Kart Planı', 'Card Plan')}
                leading={step === 0 ? 'close' : 'back'}
                backAccessibilityLabel={step === 0 ? l('Kapat', 'Close') : l('Geri', 'Back')}
                onBack={step === 0 ? draft.leave : () => router.back()}
            />
            <View style={styles.progressRow} accessible accessibilityLabel={l(`Adım ${step + 1} / ${STEPS}`, `Step ${step + 1} of ${STEPS}`)}>
                <ProgressBar value={(step + 1) / STEPS} style={styles.progressTrack} />
                <Text style={styles.progressText}>{`${step + 1} / ${STEPS}`}</Text>
            </View>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <CardPlanBear pose={bear.pose} title={bear.title} note={bear.note} />

                {step === 0 ? (
                    <>
                        <Section label={l('Hangi sınava hazırlanıyorsun?', 'Which exam are you preparing for?')}>
                            {draft.exams.map((exam) => (
                                <ListRow
                                    key={exam.ymd}
                                    title={exam.name}
                                    summary={l(`${daysUntilYmd(today, exam.ymd)} gün kaldı`, `${daysUntilYmd(today, exam.ymd)} days left`)}
                                    selected={draft.examYmd === exam.ymd}
                                    onPress={() => draft.pickExam(exam)}
                                />
                            ))}
                            <ListRow
                                title={l('Başka bir tarih', 'Another date')}
                                summary={l('Kalan günü kendin gir', 'Enter the days left yourself')}
                                selected={customDays}
                                onPress={() => draft.setDays(input.days)}
                            />
                        </Section>
                        <Section footnote={l(`Plan ${CARD_PLAN_LIMITS.minDays}–${CARD_PLAN_LIMITS.maxDays} gün arası için hesaplanır. Son ${CARD_PLAN_LIMITS.bufferDays} gün yeni kart açılmaz; tekrar ve denemeye kalır.`, `The plan covers ${CARD_PLAN_LIMITS.minDays}–${CARD_PLAN_LIMITS.maxDays} days. The last ${CARD_PLAN_LIMITS.bufferDays} days open no new card.`)}>
                            {/* An exam's own row already says its days. */}
                            {customDays ? <ValueRow label={l('Sınava kalan gün', 'Days to the exam')} wrapControl>
                                <Stepper
                                    value={String(input.days)}
                                    onDecrement={() => draft.setDays(input.days - WEEK_STEP)}
                                    onIncrement={() => draft.setDays(input.days + WEEK_STEP)}
                                    canDecrement={input.days > CARD_PLAN_LIMITS.minDays}
                                    canIncrement={input.days < CARD_PLAN_LIMITS.maxDays}
                                    decrementLabel={l('Bir hafta azalt', 'One week less')}
                                    incrementLabel={l('Bir hafta artır', 'One week more')}
                                />
                            </ValueRow> : null}
                            <ValueRow
                                label={l('Haftada kaç gün', 'Days a week')}
                                summary={input.weekDays === 7 ? l('Her gün yeni kart', 'New cards every day') : l(`${7 - input.weekDays} gün yalnız tekrar`, `${7 - input.weekDays} days of reviews only`)}
                                wrapControl
                            >
                                <SegmentedControl
                                    options={weekOptions}
                                    value={String(input.weekDays)}
                                    onChange={(value) => draft.update({ weekDays: value === '5' ? 5 : value === '6' ? 6 : 7 })}
                                    accessibilityLabel={l('Haftada kaç gün', 'Days a week')}
                                />
                            </ValueRow>
                        </Section>
                    </>
                ) : step === 1 ? (
                    <>
                        <SegmentedControl options={scopeOptions} value={input.scope} onChange={draft.setScope} accessibilityLabel={l('Kapsam', 'Scope')} fill />
                        {(['temel', 'klinik', 'karma'] as const).map((group) => (
                            <Section key={group} label={group === 'temel' ? l('Temel Bilimler', 'Basic Sciences') : group === 'klinik' ? l('Klinik Bilimler', 'Clinical Sciences') : l('Karma', 'Mixed')}>
                                {CARD_PLAN_COURSES.filter((course) => course.group === group).map((course) => (
                                    <CheckRow
                                        key={course.id}
                                        label={course.name}
                                        summary={l(`${int(course.cards)} kart`, `${int(course.cards)} cards`)}
                                        checked={input.courseIds.includes(course.id)}
                                        onChange={() => draft.toggleCourse(course.id)}
                                    />
                                ))}
                            </Section>
                        ))}
                    </>
                ) : step === 2 ? (
                    <>
                        <Text style={styles.question} accessibilityRole="header">{l('Günde kaç yeni kart?', 'How many new cards a day?')}</Text>
                        <SegmentedControl options={modeOptions} value={input.mode} onChange={(mode) => draft.update({ mode })} accessibilityLabel={l('Tempoyu neyle belirleyeceksin', 'What sets the pace')} fill />
                        <Section
                            footnote={input.mode === 'time'
                                ? l(`Bu süreye günde ${result.pace} yeni kart sığıyor.`, `${result.pace} new cards a day fit in this time.`)
                                : reachable
                                    ? l(`Sınava yetişen en düşük hız: ${result.recommendedPace}.`, `The lowest pace that reaches the exam: ${result.recommendedPace}.`)
                                    : l(`Sınava yetişmesi için ${result.recommendedPace} kart gerekir; en fazla ${CARD_PLAN_LIMITS.maxPace} seçilebilir.`, `Reaching the exam needs ${result.recommendedPace}; the most you can choose is ${CARD_PLAN_LIMITS.maxPace}.`)}
                        >
                            {input.mode === 'time' ? (
                                <ValueRow label={l('Günlük çalışma süresi (ortalama)', 'Average minutes a day')} wrapControl>
                                    <Stepper
                                        value={duration(input.minutes)}
                                        onDecrement={() => draft.update({ minutes: input.minutes - 5 })}
                                        onIncrement={() => draft.update({ minutes: input.minutes + 5 })}
                                        canDecrement={input.minutes > CARD_PLAN_LIMITS.minMinutes}
                                        canIncrement={input.minutes < CARD_PLAN_LIMITS.maxMinutes}
                                        decrementLabel={l('5 dakika azalt', '5 minutes less')}
                                        incrementLabel={l('5 dakika artır', '5 minutes more')}
                                    />
                                </ValueRow>
                            ) : (
                                <ValueRow label={l('Günde açılacak yeni kart', 'New cards opened a day')} wrapControl>
                                    <Stepper
                                        value={String(input.newPerDay)}
                                        onDecrement={() => draft.setPace(input.newPerDay - 1)}
                                        onIncrement={() => draft.setPace(input.newPerDay + 1)}
                                        canDecrement={input.newPerDay > CARD_PLAN_LIMITS.minPace}
                                        canIncrement={input.newPerDay < CARD_PLAN_LIMITS.maxPace}
                                        decrementLabel={l('Azalt', 'Fewer')}
                                        incrementLabel={l('Artır', 'More')}
                                    />
                                </ValueRow>
                            )}
                            <ValueRow label={l('Günde ortalama', 'Daily average')} value={l(`${int(result.avgCards)} kart · ${duration(result.avgMinutes)}`, `${int(result.avgCards)} cards · ${duration(result.avgMinutes)}`)} />
                            <ValueRow label={l('En yoğun gün', 'Busiest day')} value={l(`${int(result.peakCards)} kart · ${duration(result.peakMinutes)}`, `${int(result.peakCards)} cards · ${duration(result.peakMinutes)}`)} />
                        </Section>
                        {result.finishDay === null && reachable && input.mode === 'new' ? (
                            <Notice
                                tone="warning"
                                title={l(`Bu tempoyla ${int(result.introduced)} / ${int(result.totalCards)} kart açılır.`, `This pace opens ${int(result.introduced)} of ${int(result.totalCards)} cards.`)}
                                action={<Button size="compact" variant="secondary" label={l(`Günde ${result.recommendedPace} karta çıkar`, `Raise to ${result.recommendedPace} a day`)} onPress={() => draft.setPace(result.recommendedPace)} />}
                            >
                                {l('Kalan kartlar sınavdan önce hiç açılmaz.', 'The rest never open before the exam.')}
                            </Notice>
                        ) : null}
                    </>
                ) : step === 3 ? (
                    <>
                        <Text style={styles.question} accessibilityRole="header">{l('Ne kadarını hatırlamak istersin?', 'How much do you want to remember?')}</Text>
                        <Text style={styles.explain}>
                            {l(
                                'FSRS-6 her kartı, onu unutmak üzere olduğun güne koyar. Sen yalnızca hedefi söylersin: tekrar günü geldiğinde kartı hatırlama olasılığın.',
                                'FSRS-6 schedules each card for the day you are about to forget it. You only set the target: the chance you recall a card when its review comes.',
                            )}
                        </Text>
                        <Section footnote={l('Rakamlar bu plan için tahmindir: seçtiğin kapsam, süre ve tempoyla hesaplanır.', 'The numbers are an estimate for this plan: your scope, time and pace.')}>
                            {CARD_PLAN_RETENTIONS.map((retention) => {
                                const option = runCardPlan({ ...input, retention });
                                const name = retention === 85 ? l('Hafif', 'Light') : retention === 90 ? l('Dengeli · önerilen', 'Balanced · recommended') : l('Sıkı', 'Strict');
                                return (
                                    <ListRow
                                        key={retention}
                                        title={`%${retention} · ${name}`}
                                        summary={l(
                                            `Günde ort. ${int(option.avgCards)} kart · ${duration(option.avgMinutes)} · sınav günü akılda %${cardPlanInt(option.memorizedPct, locale)}`,
                                            `About ${int(option.avgCards)} cards a day · ${duration(option.avgMinutes)} · ${option.memorizedPct}% recalled on exam day`,
                                        )}
                                        selected={input.retention === retention}
                                        onPress={() => draft.update({ retention })}
                                        accessibilityLabel={l(`Yüzde ${retention}, ${name}`, `${retention} percent, ${name}`)}
                                    />
                                );
                            })}
                        </Section>
                    </>
                ) : (
                    <CardPlanSummary />
                )}
            </ScrollView>
            <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.md }]}>
                {step === 0 && draft.fromLink ? (
                    <Button label={l('Plana git', 'Go to the plan')} variant="secondary" onPress={() => router.push('/card-plan/summary' as any)} style={styles.footerButton} />
                ) : null}
                {step < STEPS - 1 ? (
                    <Button label={step === STEPS - 2 ? l('Planı göster', 'Show the plan') : l('Devam', 'Continue')} onPress={next} style={styles.footerButton} />
                ) : draft.justApplied ? (
                    <Button label={l('Bitti', 'Done')} onPress={draft.leave} style={styles.footerButton} />
                ) : (
                    <Button label={l('Planı uygula', 'Apply the plan')} onPress={draft.apply} disabled={draft.busy || draft.target.decks.length === 0} busy={draft.busy} style={styles.footerButton} />
                )}
            </View>
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme, inset: number) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgCard },
        progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg + inset, paddingVertical: Spacing.sm },
        progressTrack: { flex: 1 },
        progressText: { fontSize: FontSize.sm, fontWeight: '600', color: colors.textSecondary },
        scroll: { flex: 1, backgroundColor: colors.bgPrimary },
        content: { width: '100%', maxWidth: READABLE_WIDTH, alignSelf: 'center', padding: Spacing.lg, gap: Spacing.lg },
        question: { fontSize: FontSize.xxl, fontWeight: '700', color: colors.textPrimary },
        explain: { fontSize: FontSize.md, lineHeight: 21, color: colors.textSecondary },
        footer: {
            flexDirection: 'row',
            gap: Spacing.md,
            paddingHorizontal: Spacing.lg + inset,
            paddingTop: Spacing.md,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            backgroundColor: colors.bgCard,
        },
        footerButton: { flex: 1 },
    });
}
