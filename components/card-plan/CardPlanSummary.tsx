import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '../AppText';
import { useCardPlanDraft } from './CardPlanDraft';
import { cardPlanDate, cardPlanDuration, cardPlanInt, cardPlanRetention } from './cardPlanText';
import { Button } from '../ui/Button';
import { Card, Section } from '../ui/Card';
import { Notice } from '../ui/Feedback';
import { ArrowRightIcon } from '../ui/icons';
import { Type } from '../ui/tokens';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { CARD_PLAN_LIMITS, addDaysToYmd } from '../../lib/cardPlan';
import { CARD_PLAN_REVIEW_LIMIT } from '../../lib/cardPlanStore';

/** The free plan studies this many cards a day without ads (the pricing page's number). */
const FREE_DAILY_CARDS = 100;

/**
 * The plan's last page: four numbers, then the card settings the plan changes, each with the
 * value it has now and the value it would get; the daily new cards lead the list as a goal. After "Planı uygula" the same table shows what
 * changed and a notice offers "Geri al".
 */
export default function CardPlanSummary() {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const cramped = useCrampedText();
    const router = useRouter();
    const { input, result, today, target, applied, justApplied, problem, undo, busy, setPace } = useCardPlanDraft();
    const int = (value: number) => cardPlanInt(value, locale);
    const duration = (minutes: number) => cardPlanDuration(minutes, l);
    // After applying, "Önce" is what the plan replaced, not what the settings read now.
    const before = justApplied && applied ? applied.before : target.before;
    // The study queue never caps new cards (product policy), so the pace is a goal, not a setting.
    const goal = {
        name: l('Günlük yeni kart hedefi', 'Daily new-card goal'),
        why: `${input.mode === 'time'
            ? l(`Günde ${duration(input.minutes)} ortalamaya sığan en yüksek hız.`, `The highest pace that fits ${duration(input.minutes)} a day.`)
            : result.finishDay !== null ? l(`İlk tur ${result.finishDay}. günde biter.`, `The first pass ends on day ${result.finishDay}.`) : l('Seçtiğin tempo.', 'The pace you chose.')} ${l('Uygulama yeni kartı sınırlamaz; bugün açtığın yeni kart sayısı İstatistikler’de yazar.', 'The app does not cap new cards; Statistics shows how many you opened today.')}`,
    };
    const rows = [
        {
            name: l('Günlük en fazla tekrar', 'Maximum reviews/day'),
            before: int(before.reviewsPerDay),
            after: int(CARD_PLAN_REVIEW_LIMIT),
            why: l(`En yoğun gün ${int(result.peakCards)} kart. Sınır düşük kalırsa vadesi gelen tekrarlar birikir.`, `The busiest day has ${int(result.peakCards)} cards. A low limit lets due reviews pile up.`),
        },
        {
            name: 'FSRS',
            before: before.fsrsEnabled ? l('Açık', 'On') : l('Kapalı', 'Off'),
            after: l('Açık', 'On'),
            why: l('Aralıkları her kartın hafıza durumundan hesaplar. Bu plan FSRS-6 ile hesaplandı.', 'Sets intervals from each card’s memory state. This plan was calculated with FSRS-6.'),
        },
        {
            name: l('Hedeflenen hatırlama oranı', 'Desired retention'),
            before: cardPlanRetention(before.retention, locale),
            after: cardPlanRetention(input.retention / 100, locale),
            why: input.retention === 90 ? l('Önerilen değer.', 'The recommended value.') : input.retention === 85 ? l('Daha az tekrar; kartlar biraz daha sık unutulur.', 'Fewer reviews; cards are forgotten a little more often.') : l('Daha sık tekrar; daha az kart unutulur.', 'More reviews; fewer cards forgotten.'),
        },
    ];
    const changed = rows.filter((row) => row.before !== row.after).length;
    const stats = [
        {
            label: l('İlk tur bitişi', 'First pass ends'),
            value: result.finishDay !== null ? l(`${result.finishDay}. gün`, `Day ${result.finishDay}`) : l('Yetişmiyor', 'Not in time'),
            note: result.finishDay !== null ? cardPlanDate(addDaysToYmd(today, result.finishDay), locale) : l(`${int(result.introduced)} / ${int(result.totalCards)} kart açılır`, `${int(result.introduced)} of ${int(result.totalCards)} cards open`),
        },
        { label: l('Günde ortalama', 'Daily average'), value: l(`${int(result.avgCards)} kart`, `${int(result.avgCards)} cards`), note: duration(result.avgMinutes) },
        { label: l('En yoğun gün', 'Busiest day'), value: l(`${int(result.peakCards)} kart`, `${int(result.peakCards)} cards`), note: l(`${duration(result.peakMinutes)} · ${result.peakDay}. gün`, `${duration(result.peakMinutes)} · day ${result.peakDay}`) },
        { label: l('Sınav günü akılda', 'Recalled on exam day'), value: `%${cardPlanInt(result.memorizedPct, locale)}`, note: l(`${int(result.memorized)} kart`, `${int(result.memorized)} cards`) },
    ];
    const reachable = result.recommendedPace <= CARD_PLAN_LIMITS.maxPace;
    const targetName = target.rootDeck
        ? l(`“${target.rootDeck.name}” destesi ve alt desteleri (${target.decks.length} deste)`, `the “${target.rootDeck.name}” deck and its subdecks (${target.decks.length} decks)`)
        : l(`bütün desteler (${target.decks.length} deste)`, `every deck (${target.decks.length} decks)`);
    const notes = [
        input.weekDays < 7 ? l(`Haftada ${input.weekDays} gün yeni kart açılır; kalan ${7 - input.weekDays} gün yalnız tekrar.`, `New cards open ${input.weekDays} days a week; the other ${7 - input.weekDays} are reviews only.`) : '',
        result.bufferDays > 0 ? l(`Son ${result.bufferDays} gün yeni kart açılmaz, yalnız tekrar ve deneme.`, `The last ${result.bufferDays} days open no new card.`) : '',
    ].filter(Boolean);

    return (
        <>
            <Card padded>
                <View style={styles.stats}>
                    {stats.map((stat) => (
                        <View key={stat.label} style={[styles.stat, cramped && styles.statAlone]} accessible accessibilityLabel={`${stat.label}: ${stat.value}, ${stat.note}`}>
                            <Text style={[Type.label, { color: colors.textSecondary }]}>{stat.label}</Text>
                            <Text style={styles.statValue}>{stat.value}</Text>
                            <Text style={[Type.caption, { color: colors.textMuted }]}>{stat.note}</Text>
                        </View>
                    ))}
                </View>
            </Card>

            {justApplied ? (
                <Notice
                    tone="success"
                    title={changed > 0 ? l(`Uygulandı: ${changed} ayar değişti`, `Applied: ${changed} ${changed === 1 ? 'setting' : 'settings'} changed`) : l('Uygulandı: ayarların zaten bu plana uygundu', 'Applied: your settings already matched this plan')}
                    action={<Button size="compact" variant="secondary" label={l('Geri al', 'Undo')} onPress={undo} disabled={busy} />}
                >
                    {l(`Mevcut kartların tarihleri değişmedi. Günde ${result.pace} yeni kart senin hedefin.`, `Existing cards kept their dates. ${result.pace} new cards a day is your goal.`)}
                </Notice>
            ) : applied ? (
                <Notice
                    tone="info"
                    title={l(`Şu an günde ${applied.pace} yeni kartlık bir plan uygulanmış durumda.`, `A plan of ${applied.pace} new cards a day is in force.`)}
                    action={<Button size="compact" variant="secondary" label={l('O planı geri al', 'Undo that plan')} onPress={undo} disabled={busy} />}
                >
                    {l('Yeni planı uygularsan onun yerine geçer.', 'Applying the new plan replaces it.')}
                </Notice>
            ) : null}
            {problem === 'locked' ? (
                <Notice tone="warning" title={l('Hazır kart destelerinin ayarları kilitli.', 'The card pack’s settings are locked.')}>
                    {l('Hiçbir ayar değişmedi. Çalışma Kartları açıldığında plan uygulanabilir.', 'Nothing changed. The plan can be applied once the card pack is unlocked.')}
                </Notice>
            ) : problem === 'failed' ? (
                <Notice tone="danger" title={l('Plan uygulanamadı.', 'The plan could not be applied.')}>
                    {l('Hiçbir ayar değişmedi. Yeniden dene.', 'Nothing changed. Try again.')}
                </Notice>
            ) : null}
            {result.finishDay === null && !justApplied ? (
                <Notice
                    tone="warning"
                    title={l('Bu tempoyla kartların tamamı sınava yetişmiyor.', 'At this pace not every card opens before the exam.')}
                    action={reachable && input.mode === 'new'
                        ? <Button size="compact" variant="secondary" label={l(`Günde ${result.recommendedPace} karta çıkar`, `Raise to ${result.recommendedPace} a day`)} onPress={() => setPace(result.recommendedPace)} />
                        : <Button size="compact" variant="secondary" label={l('Tempoyu düzelt', 'Fix the pace')} onPress={() => router.back()} />}
                />
            ) : null}

            <Section
                label={l('Kart ayarları', 'Card settings')}
                footnote={target.decks.length === 0
                    ? l('Uygulanacak deste yok. Önce bir deste ekle.', 'There is no deck to apply it to. Add a deck first.')
                    : l(`Uygulanacağı yer: ${targetName}. Mevcut kartların tarihleri değişmez.`, `Applies to ${targetName}. Existing cards keep their dates.`)}
            >
                <View style={[styles.row, cramped && styles.rowWrapped]} accessible accessibilityLabel={`${goal.name}: ${result.pace}. ${goal.why}`}>
                    <View style={cramped ? styles.rowCopyWhole : styles.rowCopy}>
                        <Text style={[Type.rowTitle, { color: colors.textPrimary }]}>{goal.name}</Text>
                        <Text style={[Type.caption, { color: colors.textMuted }]}>{goal.why}</Text>
                    </View>
                    <Text style={styles.after}>{result.pace}</Text>
                </View>
                {rows.map((row) => {
                    const same = row.before === row.after;
                    return (
                        <View key={row.name} style={[styles.row, cramped && styles.rowWrapped]} accessible accessibilityLabel={same ? l(`${row.name}: ${row.after}, değişmiyor`, `${row.name}: ${row.after}, unchanged`) : l(`${row.name}: önce ${row.before}, sonra ${row.after}`, `${row.name}: was ${row.before}, becomes ${row.after}`)}>
                            <View style={cramped ? styles.rowCopyWhole : styles.rowCopy}>
                                <Text style={[Type.rowTitle, { color: colors.textPrimary }]}>{row.name}</Text>
                                <Text style={[Type.caption, { color: colors.textMuted }]}>{row.why}</Text>
                            </View>
                            {same ? (
                                <Text style={[Type.caption, { color: colors.textMuted }]}>{l(`${row.after} · değişmiyor`, `${row.after} · unchanged`)}</Text>
                            ) : (
                                <View style={styles.change}>
                                    <Text style={styles.before}>{row.before}</Text>
                                    <ArrowRightIcon color={colors.textMuted} size={16} />
                                    <Text style={styles.after}>{row.after}</Text>
                                </View>
                            )}
                        </View>
                    );
                })}
            </Section>

            {notes.length > 0 ? <Notice tone="info">{`${notes.join(' ')} ${l('Bunlar ayar değil, planın varsayımıdır.', 'These are the plan’s assumptions, not settings.')}`}</Notice> : null}
            {result.avgCards > FREE_DAILY_CARDS ? (
                <Notice tone="info">
                    {l(
                        `Ücretsiz planda günde ${FREE_DAILY_CARDS} kart reklamsızdır. Bu plan günde ortalama ${int(result.avgCards)} kart; ${FREE_DAILY_CARDS}’ü aşan kısım reklamla sürer.`,
                        `The free plan studies ${FREE_DAILY_CARDS} cards a day without ads. This plan averages ${int(result.avgCards)}; the rest continues with ads.`,
                    )}
                </Notice>
            ) : null}
        </>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.lg },
        stat: { width: '50%', gap: Spacing.xxs, paddingRight: Spacing.sm },
        // Large text on a narrow window: one figure to a row, and a setting's values under its name.
        statAlone: { width: '100%' },
        rowWrapped: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.sm },
        rowCopyWhole: { gap: Spacing.xxs },
        statValue: { fontSize: FontSize.xl, fontWeight: '700', color: colors.textPrimary, fontVariant: ['tabular-nums'] },
        row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
        rowCopy: { flex: 1, gap: Spacing.xxs },
        change: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
        before: { fontSize: FontSize.md, color: colors.textMuted, textDecorationLine: 'line-through', fontVariant: ['tabular-nums'] },
        after: { fontSize: FontSize.lg, fontWeight: '700', color: colors.accent, fontVariant: ['tabular-nums'] },
    });
}
