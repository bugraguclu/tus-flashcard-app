/**
 * The option cards of the Deck Options screen, in Anki's order (FSRS has its own file,
 * `FsrsOptionsCard.tsx`). Each draws one card of the form; the screen (`app/deck-options.tsx`) owns
 * the form's state, its validation and Save.
 */
import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInput } from '../AppText';
import { Spacing } from '../../constants/theme';
import { Chip } from '../ui/Choice';
import { TextField } from '../ui/Fields';
import { SwitchRow } from '../ui/Rows';
import type {
    AutoAdvanceAnswerAction,
    NewCardGatherOrder,
    NewCardSortOrder,
    ReviewSortOrder,
} from '../../lib/types';
import { parseEasyDays } from '../../lib/loadBalancer';
import { reviewSortOrderChoices, type ReviewSortOrderLabelId } from '../../lib/deckOptionsRules';
import {
    Field,
    FieldAdvice,
    LimitTabs,
    OptionCard,
    SelectSetting,
    SettingBlock,
    SettingHint,
} from './SettingControls';
import type { DeckOptionsForm, SetDeckOption } from './deckOptionsDraft';
import type { LimitScope } from './limitScope';
import type { Localize, OptionHelp, SelectOption } from './types';

/** What every card is handed: the form, its setter, the layout, its guide and the copy. */
export interface OptionCardProps {
    form: DeckOptionsForm;
    set: SetDeckOption;
    /** Two cards abreast in a wide window. */
    wide: boolean;
    help: OptionHelp;
    l: Localize;
    /** What a choice sheet's cancel button says. */
    cancelLabel: string;
}

/** Daily Limits: the review limit on the preset's, this deck's or today's tab, and where limits start. */
export function DailyLimitsCard({
    form, set, wide, help, l, reviewLimitScope, chooseReviewLimitScope, limitLabels, scopedReviewValue,
    scopedReviewPlaceholder, setScopedReviewValue, reviewLimitInputRef,
}: Omit<OptionCardProps, 'cancelLabel'> & {
    reviewLimitScope: LimitScope;
    chooseReviewLimitScope: (next: LimitScope) => void;
    limitLabels: Record<LimitScope, string>;
    scopedReviewValue: string;
    scopedReviewPlaceholder: string;
    setScopedReviewValue: (value: string) => void;
    reviewLimitInputRef: Ref<TextInput>;
}) {
    return (
        <OptionCard
            wide={wide}
            title={l('Günlük limitler', 'Daily Limits')}
            description={l('Yeni kartlar için günlük sınır yoktur.', 'New cards have no daily limit.')}
            help={help}
        >
            {/* The tabs say whose limit the field under them edits: one row. */}
            <View>
            <LimitTabs
                value={reviewLimitScope}
                onChange={chooseReviewLimitScope}
                labels={limitLabels}
                accessibilityLabel={l('Günlük en fazla tekrar kimin için', 'Maximum reviews/day applies to')}
            />
            <Field
                field={reviewLimitScope === 'preset' ? 'maxReviewsPerDay' : reviewLimitScope === 'deck' ? 'deckReviewLimit' : 'todayReviewLimit'}
                label={l('Günlük en fazla tekrar', 'Maximum reviews/day')}
                value={scopedReviewValue}
                placeholder={scopedReviewPlaceholder}
                onChange={setScopedReviewValue}
                inputRef={reviewLimitInputRef}
                advice="maxReviewsPerDay"
            />
            </View>
            <SwitchRow
                title={l('Limitler en üst desteden başlasın', 'Limits start from top')}
                value={form.limitsStartFromTop}
                onValueChange={(value) => set('limitsStartFromTop', value)}
                summary={l('Açıkken bir alt desteyi tek başına çalışsan da üst destelerin tekrar limitleri uygulanır. Tüm ayar grupları için geçerlidir.', 'When on, parent decks’ review limits also apply when you study a subdeck on its own. Applies to all presets.')}
            />
        </OptionCard>
    );
}

/** New Cards: learning steps, the classic scheduler's first intervals and the insertion order. */
export function NewCardsCard({ form, set, wide, help, l, cancelLabel }: OptionCardProps) {
    return (
        <OptionCard wide={wide} title={l('Yeni kartlar', 'New Cards')} help={help}>
        <Field
            field="learningSteps"
            label={l('Öğrenme adımları', 'Learning steps')}
            value={form.learningSteps}
            onChange={(t) => set('learningSteps', t)}
            hint={l('Boşlukla ayır: 1m 10m · birimler: s, m, h, d · birimsiz sayı dakikadır', 'Separate with spaces: 1m 10m · units: s, m, h, d · a bare number is minutes')}
            kind="steps"
            advice="learningSteps"
        />
        {/* FSRS derives the first day-scale interval from the card's own memory state,
            so these two are hidden while it is on, exactly as Anki hides them. */}
        {!form.fsrsEnabled ? (
            <>
                <Field field="graduatingIvl" label={l('Mezuniyet aralığı (gün)', 'Graduating interval (days)')} value={form.graduatingIvl} onChange={(t) => set('graduatingIvl', t)} />
                <Field field="easyIvl" label={l('Kolay aralığı (gün)', 'Easy interval (days)')} value={form.easyIvl} onChange={(t) => set('easyIvl', t)} advice="easyIvl" />
            </>
        ) : null}
        <SelectSetting
            label={l('Ekleniş sırası', 'Insertion order')}
            value={form.insertionOrder}
            options={[{ key: 'sequential', label: l('Sıralı', 'Sequential') }, { key: 'random', label: l('Rastgele', 'Random') }]}
            onChange={(key) => set('insertionOrder', key as 'sequential' | 'random')}
            cancelLabel={cancelLabel}
            advice="insertionOrder"
        />
        </OptionCard>
    );
}

/** Lapses: relearning steps, the classic minimum interval and what a leech does. */
export function LapsesCard({ form, set, wide, help, l, cancelLabel }: OptionCardProps) {
    return (
        <OptionCard wide={wide} title={l('Unutmalar', 'Lapses')} help={help}>
        <Field
            field="relearningSteps"
            label={l('Yeniden öğrenme adımları', 'Relearning steps')}
            value={form.relearningSteps}
            onChange={(t) => set('relearningSteps', t)}
            hint={l('Boş bırakılırsa kart yeniden öğrenmeye girmez.', 'Leave empty to skip relearning.')}
            kind="steps"
            advice="relearningSteps"
        />
        {!form.fsrsEnabled ? (
            <Field field="minIvl" label={l('En az aralık (gün)', 'Minimum interval (days)')} value={form.minIvl} onChange={(t) => set('minIvl', t)} />
        ) : null}
        <Field
            field="leechThreshold"
            label={l('Sürekli unutulan kart eşiği', 'Leech threshold (lapses)')}
            value={form.leechThreshold}
            onChange={(t) => set('leechThreshold', t)}
            hint={l(
                'Kart bu sayıda unutulunca “Sürekli Unutulan Kart” olarak işaretlenir, sonra her yarım eşikte yeniden. Varsayılan: 8.',
                'The card is marked as a Leech at this many lapses, then again every half that many. Default: 8.',
            )}
        />
        <SelectSetting
            label={l('Eşiğe ulaşıldığında', 'Leech action')}
            value={form.leechAction}
            options={[
                { key: 'suspend', label: l('Etiketle ve askıya al', 'Tag and Suspend') },
                { key: 'tag', label: l('Yalnızca etiketle', 'Tag Only') },
            ]}
            onChange={(key) => set('leechAction', key as 'suspend' | 'tag')}
            cancelLabel={cancelLabel}
        />
        </OptionCard>
    );
}

/** Display Order: how new cards are gathered and sorted, and how the queues mix. */
export function DisplayOrderCard({ form, set, wide, help, l, cancelLabel }: OptionCardProps) {
    /** The review orders Anki offers for the scheduler in use, with its labels. */
    const reviewOrderOptions: SelectOption[] = reviewSortOrderChoices(form.fsrsEnabled).map((choice) => {
        const labels: Record<ReviewSortOrderLabelId, string> = {
            dueThenRandom: l('Zamanı gelen, sonra rastgele', 'Due date, then random'),
            dueThenDeck: l('Zamanı gelen, sonra deste', 'Due date, then deck'),
            deckThenDue: l('Deste, sonra zamanı gelen', 'Deck, then due date'),
            intervalsAsc: l('Aralık artan', 'Ascending intervals'),
            intervalsDesc: l('Aralık azalan', 'Descending intervals'),
            easeAsc: l('Kolaylık artan', 'Ascending ease'),
            easeDesc: l('Kolaylık azalan', 'Descending ease'),
            difficultyAsc: l('Zorluk artan', 'Ascending difficulty'),
            difficultyDesc: l('Zorluk azalan', 'Descending difficulty'),
            retrievabilityAsc: l('Hatırlanabilirlik artan', 'Ascending retrievability'),
            retrievabilityDesc: l('Hatırlanabilirlik azalan', 'Descending retrievability'),
            relativeOverdueness: l('Göreli gecikmişlik', 'Relative overdueness'),
            random: l('Rastgele', 'Random'),
            added: l('Eklenme sırası', 'Order added'),
            reverseAdded: l('Son eklenen önce', 'Latest added first'),
        };
        return { key: choice.order, label: labels[choice.label] };
    });

    return (
        <OptionCard wide={wide} title={l('Görüntüleme sırası', 'Display Order')} help={help}>
        <SelectSetting
            label={l('Yeni kart toplama sırası', 'New card gather order')}
            value={form.newCardGatherOrder}
            options={[
                { key: 'deck', label: l('Deste', 'Deck') },
                { key: 'deckThenRandomNotes', label: l('Deste, sonra rastgele notlar', 'Deck, then random notes') },
                { key: 'ascendingPosition', label: l('Artan konum', 'Ascending position') },
                { key: 'descendingPosition', label: l('Azalan konum', 'Descending position') },
                { key: 'randomNotes', label: l('Rastgele notlar', 'Random notes') },
                { key: 'randomCards', label: l('Rastgele kartlar', 'Random cards') },
            ]}
            onChange={(key) => set('newCardGatherOrder', key as NewCardGatherOrder)}
            cancelLabel={cancelLabel}
        />
        <SelectSetting
            label={l('Yeni kart sıralaması', 'New card sort order')}
            value={form.newCardSortOrder}
            options={[
                { key: 'template', label: l('Kart türü, sonra toplanma sırası', 'Card type, then order gathered') },
                { key: 'noSort', label: l('Toplanma sırası', 'Order gathered') },
                { key: 'templateThenRandom', label: l('Kart türü, sonra rastgele', 'Card type, then random') },
                { key: 'randomNoteThenTemplate', label: l('Rastgele not, sonra kart türü', 'Random note, then card type') },
                { key: 'randomCard', label: l('Rastgele kart', 'Random card') },
            ]}
            onChange={(key) => set('newCardSortOrder', key as NewCardSortOrder)}
            cancelLabel={cancelLabel}
        />
        <SelectSetting
            label={l('Yeni / tekrar sırası', 'New/review order')}
            value={form.newReviewOrder}
            options={[
                { key: 'mix', label: l('Tekrarlarla karıştır', 'Mix with reviews') },
                { key: 'before', label: l('Tekrarlardan önce göster', 'Show before reviews') },
                { key: 'after', label: l('Tekrarlardan sonra göster', 'Show after reviews') },
            ]}
            onChange={(key) => set('newReviewOrder', key as 'mix' | 'before' | 'after')}
            cancelLabel={cancelLabel}
        />
        <SelectSetting
            label={l('Gün aşan öğrenme / tekrar sırası', 'Interday learning/review order')}
            value={form.interdayLearningMix}
            options={[
                { key: 'mix', label: l('Tekrarlarla karıştır', 'Mix with reviews') },
                { key: 'before', label: l('Tekrarlardan önce göster', 'Show before reviews') },
                { key: 'after', label: l('Tekrarlardan sonra göster', 'Show after reviews') },
            ]}
            onChange={(key) => set('interdayLearningMix', key as 'mix' | 'before' | 'after')}
            cancelLabel={cancelLabel}
        />
        <SelectSetting
            label={l('Tekrar sıralaması', 'Review sort order')}
            value={form.reviewSortOrder}
            options={reviewOrderOptions}
            onChange={(key) => set('reviewSortOrder', key as ReviewSortOrder)}
            cancelLabel={cancelLabel}
        />
        </OptionCard>
    );
}

/** Burying: which siblings wait for the next day. */
export function BuryingCard({ form, set, wide, help, l }: Omit<OptionCardProps, 'cancelLabel'>) {
    return (
        <OptionCard wide={wide} title={l('Gömme', 'Burying')} help={help}>
        <SwitchRow title={l('Yeni kardeş kartları göm', 'Bury new siblings')} value={form.buryNewSiblings} onValueChange={(v) => set('buryNewSiblings', v)} />
        <SwitchRow title={l('Tekrar kardeş kartları göm', 'Bury review siblings')} value={form.buryReviewSiblings} onValueChange={(v) => set('buryReviewSiblings', v)} />
        <SwitchRow
            title={l('Gün aşan öğrenme kardeşlerini göm', 'Bury interday learning siblings')}
            value={form.buryInterdayLearningSiblings}
            onValueChange={(v) => set('buryInterdayLearningSiblings', v)}
        />
        </OptionCard>
    );
}

/** Audio: autoplay, playback speed and replaying the answer alone. */
export function AudioCard({ form, set, wide, help, l, cancelLabel }: OptionCardProps) {
    return (
        <OptionCard wide={wide} title={l('Ses', 'Audio')} help={help}>
        <SwitchRow title={l('Sesi otomatik oynat', 'Automatically play audio')} value={form.autoPlayAudio} onValueChange={(v) => set('autoPlayAudio', v)} />
        <SelectSetting
            label={l('Ses oynatma hızı', 'Audio playback speed')}
            value={form.audioPlaybackRate}
            options={[
                { key: '0.75', label: '0.75x' },
                { key: '1', label: '1.0x' },
                { key: '1.25', label: '1.25x' },
                { key: '1.5', label: '1.5x' },
                { key: '2', label: '2.0x' },
            ]}
            onChange={(v) => set('audioPlaybackRate', v)}
            cancelLabel={cancelLabel}
        />
        <SwitchRow
            title={l('Cevabı yeniden oynatırken soruyu atla', 'Skip question when replaying answer')}
            value={form.skipQuestionWhenReplayingAnswer}
            onValueChange={(value) => set('skipQuestionWhenReplayingAnswer', value)}
        />
        </OptionCard>
    );
}

/** Timers: the answer-time cap and the on-screen timer. */
export function TimersCard({ form, set, wide, help, l }: Omit<OptionCardProps, 'cancelLabel'>) {
    return (
        <OptionCard wide={wide} title={l('Zamanlayıcılar', 'Timers')} help={help}>
            <Field field="maxAnswerSecs" label={l('En fazla cevap süresi', 'Maximum answer time')} value={form.maxAnswerSecs} onChange={(value) => set('maxAnswerSecs', value)} suffix={l('sn', 'sec')} advice="maxAnswerSecs" />
            <SwitchRow title={l('Ekran zamanlayıcısını göster', 'Show on-screen timer')} value={form.showTimer} onValueChange={(value) => set('showTimer', value)} />
            <SwitchRow
                title={l('Cevap gösterilince ekran zamanlayıcısını durdur', 'Stop on-screen timer on answer')}
                value={form.stopTimerOnAnswer}
                onValueChange={(value) => set('stopTimerOnAnswer', value)}
            />
        </OptionCard>
    );
}

/** Auto Advance: how long each side shows and what happens when the time is up. */
export function AutoAdvanceCard({ form, set, wide, help, l, cancelLabel }: OptionCardProps) {
    return (
        <OptionCard wide={wide} title={l('Otomatik ilerleme', 'Auto Advance')} help={help}>
            <Field
                field="secondsToShowQuestion"
                kind="decimal"
                label={l('Soruyu gösterme süresi', 'Question display time')}
                value={form.secondsToShowQuestion}
                onChange={(value) => set('secondsToShowQuestion', value)}
                suffix={l('sn', 'sec')}
                hint={l('0 = kapalı · ondalık yazılabilir (2,5)', '0 = disabled · decimals allowed (2.5)')}
            />
            <Field
                field="secondsToShowAnswer"
                kind="decimal"
                label={l('Cevabı gösterme süresi', 'Answer display time')}
                value={form.secondsToShowAnswer}
                onChange={(value) => set('secondsToShowAnswer', value)}
                suffix={l('sn', 'sec')}
                hint={l('0 = kapalı · ondalık yazılabilir (2,5)', '0 = disabled · decimals allowed (2.5)')}
            />
            <SelectSetting
                label={l('Soru süresi dolunca', 'Question action')}
                value={form.questionAction}
                options={[
                    { key: 'showAnswer', label: l('Cevabı göster', 'Show answer') },
                    { key: 'showReminder', label: l('Yalnızca süre uyarısı göster', 'Show reminder only') },
                ]}
                onChange={(key) => set('questionAction', key as 'showAnswer' | 'showReminder')}
                cancelLabel={cancelLabel}
            />
            <SelectSetting
                label={l('Cevap süresi dolunca', 'Answer action')}
                value={form.answerAction}
                options={[
                    { key: 'bury', label: l('Kartı göm', 'Bury card') },
                    { key: 'again', label: l('Tekrar olarak yanıtla', 'Answer Again') },
                    { key: 'hard', label: l('Zor olarak yanıtla', 'Answer Hard') },
                    { key: 'good', label: l('İyi olarak yanıtla', 'Answer Good') },
                    { key: 'showReminder', label: l('Yalnızca süre uyarısı göster', 'Show reminder only') },
                ]}
                onChange={(key) => set('answerAction', key as AutoAdvanceAnswerAction)}
                cancelLabel={cancelLabel}
            />
            <SwitchRow
                title={l('Sesin bitmesini bekle', 'Wait for audio')}
                value={form.waitForAudio}
                onValueChange={(value) => set('waitForAudio', value)}
            />
        </OptionCard>
    );
}

/** Easy Days: a factor per weekday, cycled by tapping the day. */
export function EasyDaysCard({ form, wide, help, l, onCycleDay }: Pick<OptionCardProps, 'form' | 'wide' | 'help' | 'l'> & {
    onCycleDay: (index: number) => void;
}) {
    const dayLabels = l('Pzt,Sal,Çar,Per,Cum,Cmt,Paz', 'Mon,Tue,Wed,Thu,Fri,Sat,Sun').split(',');
    const kinds = parseEasyDays(form.easyDays);
    const kindLabel = { normal: l('Normal', 'Normal'), reduced: l('Azaltılmış', 'Reduced'), minimum: l('Yok', 'None') };

    return (
        <OptionCard wide={wide} title={l('Kolay günler', 'Easy Days')} help={help}>
        <SettingBlock>
            <SettingHint>{l('Değiştirmek için güne dokun: Normal → Azaltılmış → Yok. Tekrarlar o günlerden kaydırılır.', 'Tap a day to cycle: Normal → Reduced → None. Reviews are shifted away from those days.')}</SettingHint>
            <View style={styles.easyDays}>
                {dayLabels.map((label, index) => {
                    const kind = kinds[index];
                    return (
                        <Chip
                            key={label}
                            label={`${label} · ${kindLabel[kind]}`}
                            // A day whose load is cut stands out from the normal ones:
                            // orange when reduced, red when it takes no reviews.
                            selected={kind !== 'normal'}
                            tone={kind === 'minimum' ? 'danger' : 'warning'}
                            onPress={() => onCycleDay(index)}
                            accessibilityLabel={`${label}: ${kindLabel[kind]}`}
                        />
                    );
                })}
            </View>
            <FieldAdvice field="easyDays" inset={false} />
        </SettingBlock>
        </OptionCard>
    );
}

/** Advanced: the maximum interval and the classic scheduler's ease multipliers. */
export function AdvancedCard({ form, set, wide, help, l }: Omit<OptionCardProps, 'cancelLabel'>) {
    return (
        <OptionCard wide={wide} title={l('Gelişmiş', 'Advanced')} help={help}>
        <Field field="maxIvl" label={l('En fazla aralık (gün)', 'Maximum interval (days)')} value={form.maxIvl} onChange={(t) => set('maxIvl', t)} advice="maxIvl" />
        {/* The ease multipliers are the classic scheduler's whole arithmetic; FSRS never
            reads one, so Anki hides them rather than leaving dials that turn nothing. */}
        {!form.fsrsEnabled ? (
            <>
                <Field field="startingEase" kind="decimal" label={l('Başlangıç kolaylığı', 'Starting ease')} value={form.startingEase} onChange={(t) => set('startingEase', t)} hint={l('1,31–5,00 arası. Örn. 2,50', 'Between 1.31 and 5.00. E.g. 2.50')} />
                <Field field="easyBonus" kind="decimal" label={l('Kolay bonusu', 'Easy bonus')} value={form.easyBonus} onChange={(t) => set('easyBonus', t)} hint={l('1,00–5,00 arası. Varsayılan 1,30', 'Between 1.00 and 5.00. Default 1.30')} />
                <Field field="hardIvl" kind="decimal" label={l('Zor aralık çarpanı', 'Hard interval multiplier')} value={form.hardIvl} onChange={(t) => set('hardIvl', t)} hint={l('0,50–1,30 arası. Varsayılan 1,20', 'Between 0.50 and 1.30. Default 1.20')} />
                <Field field="ivlModifier" kind="decimal" label={l('Aralık düzenleyici', 'Interval modifier')} value={form.ivlModifier} onChange={(t) => set('ivlModifier', t)} hint={l('0,50–2,00 arası. Varsayılan 1,00', 'Between 0.50 and 2.00. Default 1.00')} />
                <Field field="newIvlPercent" label={l('Yeni aralık (%) — unutma sonrası', 'New interval (%) after lapse')} value={form.newIvlPercent} onChange={(t) => set('newIvlPercent', t)} hint={l('0 = en az aralıktan yeniden başlar', '0 = restart from the minimum interval')} />
            </>
        ) : (
            <SettingBlock>
                <SettingHint>
                    {l(
                        'FSRS açıkken kolaylık çarpanları kullanılmaz; aralıkları kartın hafıza durumu belirler. Hedeflenen hatırlama oranı ve parametreler FSRS bölümündedir.',
                        'With FSRS on the ease multipliers are unused: intervals come from each card’s memory state. Desired retention and the parameters live in the FSRS section.',
                    )}
                </SettingHint>
            </SettingBlock>
        )}
        </OptionCard>
    );
}

/** Deck Description: the note shown on the overview and the study screen. */
export function DescriptionCard({ form, set, wide, l }: Pick<OptionCardProps, 'form' | 'set' | 'wide' | 'l'>) {
    return (
        <OptionCard wide={wide} title={l('Deste açıklaması', 'Deck Description')}>
        <SettingBlock>
            <TextField
                value={form.description}
                onChangeText={(t) => set('description', t)}
                placeholder={l('Bu deste hakkında not (genel bakışta ve çalışma ekranında görünür)', 'Notes about this deck (shown on the overview and the study screen)')}
                multiline
                accessibilityLabel={l('Deste açıklaması', 'Deck description')}
            />
        </SettingBlock>
        </OptionCard>
    );
}

const styles = StyleSheet.create({
    easyDays: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
