/**
 * The FSRS card of the Deck Options screen: the collection-wide switch, desired retention on the
 * preset's or this deck's tab, rescheduling, Optimize and Evaluate, the parameters and the
 * simulator. The screen (`app/deck-options.tsx`) owns the form's state and the optimizer's run.
 */
import { View } from 'react-native';
import { Button } from '../ui/Button';
import { SwitchRow } from '../ui/Rows';
import type { DeckConfig } from '../../lib/models';
import type { AppSettings } from '../../lib/types';
import { clampFsrsCutoffDate, formatFsrsParameterText, parseFsrsCutoffDate } from '../../lib/fsrs';
import {
    Field,
    LimitTabs,
    OptionCard,
    SettingBlock,
    SettingHint,
    TextBlockSetting,
} from './SettingControls';
import FsrsEvaluateButton from './FsrsEvaluateButton';
import FsrsSimulatorSheet from './FsrsSimulatorSheet';
import type { DeckOptionsForm } from './deckOptionsDraft';
import type { LimitScope } from './limitScope';
import type { OptionCardProps } from './OptionCards';

/** Desired retention has a shared-preset value and a deck-only override, but no "today only". */
const RETENTION_SCOPES = ['preset', 'deck'] as const;

export function FsrsOptionsCard({
    form, set, wide, help, l, onFsrsEnabledChange, retentionScope, chooseRetentionScope, limitLabels,
    formToSave, rescheduleOnSave, onRescheduleChange, optimizing, optimizeProgress, onOptimize,
    evaluatingFsrs, onEvaluatingChange, configId, settings, cutoffLatest, paramsError, paramsHint,
    initialConfig,
}: Omit<OptionCardProps, 'cancelLabel'> & {
    onFsrsEnabledChange: (value: boolean) => void;
    retentionScope: 'preset' | 'deck';
    chooseRetentionScope: (next: 'preset' | 'deck') => void;
    limitLabels: Record<LimitScope, string>;
    /** The form as Save will store it (`formForSave`). */
    formToSave: DeckOptionsForm;
    rescheduleOnSave: boolean;
    onRescheduleChange: (value: boolean) => void;
    optimizing: boolean;
    /** Share of the training done, while "Optimize" runs. */
    optimizeProgress: number;
    onOptimize: () => void;
    evaluatingFsrs: boolean;
    onEvaluatingChange: (busy: boolean) => void;
    configId: number;
    settings: AppSettings;
    /** The latest "Ignore reviews before" date the collection allows: its today. */
    cutoffLatest: string;
    paramsError: string | undefined;
    paramsHint: string;
    /** The preset as it is on disk. */
    initialConfig: DeckConfig;
}) {
    return (
        <OptionCard wide={wide} title="FSRS" help={help}>
            <SwitchRow
                title={l('FSRS zamanlayıcısını kullan', 'Use the FSRS scheduler')}
                summary={l(
                    'FSRS, kartın kararlılığını ve zorluğunu modeller. Anahtar tüm koleksiyon için geçerlidir; hedef ve parametreler ayar grubuna aittir. Açıp kaydetmek uygun kartların hafıza durumunu geçmişten hesaplar; kapatıp kaydetmek FSRS hafıza durumlarını siler.',
                    'FSRS models card stability and difficulty. The switch is collection-wide; target and parameters belong to the preset. Switching on and saving computes eligible cards’ memory states from history; switching off and saving clears FSRS memory states.',
                )}
                value={form.fsrsEnabled}
                onValueChange={onFsrsEnabledChange}
            />

            {form.fsrsEnabled && (
                <>
                    <View>
                    <LimitTabs
                        value={retentionScope}
                        onChange={chooseRetentionScope}
                        labels={limitLabels}
                        keys={RETENTION_SCOPES}
                        accessibilityLabel={l('Hedeflenen hatırlama oranı kimin için', 'Desired retention applies to')}
                    />
                    <Field
                        field={retentionScope === 'preset' ? 'desiredRetention' : 'deckDesiredRetention'}
                        kind="decimal"
                        label={l('Hedeflenen hatırlama oranı', 'Desired retention')}
                        value={retentionScope === 'preset' ? form.desiredRetention : form.deckDesiredRetention}
                        onChange={(value) => set(retentionScope === 'preset' ? 'desiredRetention' : 'deckDesiredRetention', value)}
                        placeholder={retentionScope === 'deck' ? formToSave.desiredRetention : undefined}
                        hint={retentionScope === 'preset'
                            ? l(
                                '0,70–0,99. Yüksek değer daha sık tekrar demektir; 0,90 çoğu kişi için iyi bir başlangıçtır.',
                                '0.70–0.99. A higher value means more frequent reviews; 0.90 is a good starting point for most people.',
                            )
                            : l(
                                'Yalnızca bu deste için; boş bırakılırsa ayar grubunun değeri geçerli olur.',
                                'For this deck only; leave it empty to use the preset’s value.',
                            )}
                        advice="desiredRetention"
                    />
                    </View>
                    <SwitchRow
                        title={l('Değişiklikte kartları yeniden zamanla', 'Reschedule cards on change')}
                        summary={l(
                            'Kapalıyken yeni ayarlar yalnızca bundan sonraki cevapları etkiler; açıkken mevcut vade tarihleri de yeniden hesaplanır. Bu seçim tek bir kayda aittir ve ekran her açıldığında kapalı başlar.',
                            'While off, new settings affect only future answers; while on, existing due dates are recomputed as well. The choice belongs to one save: it starts off every time this screen opens.',
                        )}
                        value={rescheduleOnSave}
                        onValueChange={onRescheduleChange}
                    />

                    <SettingBlock>
                        <Button
                            variant="secondary"
                            label={optimizing
                                ? l(`Hesaplanıyor… %${Math.round(optimizeProgress * 100)} (durdur)`, `Optimizing… ${Math.round(optimizeProgress * 100)}% (stop)`)
                                : l('Parametreleri optimize et', 'Optimize parameters')}
                            onPress={onOptimize}
                            disabled={evaluatingFsrs}
                            accessibilityHint={optimizing ? l('Durdurmak için dokun', 'Tap to stop') : undefined}
                        />
                        <SettingHint>
                            {l(
                                'Bu ayar grubunun askıda olmayan kartlarının geçmişinden 21 parametreyi FSRS optimizasyonuyla yeniden hesaplar. Sonuç yalnızca mevcut parametrelerden daha iyi tahmin ediyorsa alana yazılır.',
                                'Refits the 21 parameters from the history of this preset\'s unsuspended cards with the FSRS optimizer. The result is written to the field only when it predicts better than the current one.',
                            )}
                        </SettingHint>
                    </SettingBlock>
                    <FsrsEvaluateButton
                        presetId={configId}
                        settings={settings}
                        paramsText={form.fsrsParams}
                        ignoreRevlogsBeforeMs={parseFsrsCutoffDate(form.ignoreRevlogsBefore, cutoffLatest) ?? 0}
                        otherBusy={optimizing}
                        onBusyChange={onEvaluatingChange}
                    />

                    <TextBlockSetting
                        label={l('FSRS parametreleri', 'FSRS parameters')}
                        value={form.fsrsParams}
                        onChange={(value) => set('fsrsParams', value)}
                        error={paramsError}
                        hint={paramsHint}
                        advice="fsrsParams"
                    />
                    <Field
                        field="historicalRetention"
                        kind="decimal"
                        label={l('Geçmiş hatırlama oranı', 'Historical retention')}
                        value={form.historicalRetention}
                        onChange={(value) => set('historicalRetention', value)}
                        hint={l(
                            'Tekrar kaydı olmayan eski kartların hafıza durumu bu orana göre tahmin edilir.',
                            'Used to estimate the memory state of older cards that have no review log.',
                        )}
                    />
                    <Field
                        field="ignoreRevlogsBefore"
                        kind="text"
                        label={l('Şu tarihten önceki tekrarları yok say', 'Ignore reviews before')}
                        value={form.ignoreRevlogsBefore}
                        onChange={(value) => set('ignoreRevlogsBefore', clampFsrsCutoffDate(value, cutoffLatest))}
                        hint={l('YYYY-AA-GG. Boş bırakılırsa tüm geçmiş kullanılır.', 'YYYY-MM-DD. Leave empty to use the whole history.')}
                    />
                    <FsrsSimulatorSheet
                        presetId={configId}
                        settings={settings}
                        preset={formToSave}
                        storedParamsText={formatFsrsParameterText(initialConfig.fsrsParams)}
                        ignoreRevlogsBeforeMs={parseFsrsCutoffDate(form.ignoreRevlogsBefore, cutoffLatest) ?? 0}
                    />
                </>
            )}
        </OptionCard>
    );
}
