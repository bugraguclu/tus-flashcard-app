import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { alert } from '../../lib/confirm';
import { getDecksUsingConfig } from '../../lib/deckManager';
import { parseAnkiStepText } from '../../lib/deckOptionsForm';
import { formatFsrsParameterText, parseFsrsCutoffDate, parseFsrsParameterText } from '../../lib/fsrs';
import { optimizeFsrsPreset } from '../../lib/fsrsOptimizer';
import type { AppSettings } from '../../lib/types';
import type { DeckOptionsForm } from './deckOptionsDraft';
import type { Localize, Translate } from './types';

/** One run of the optimizer: the preset on screen, read from the form as it is typed. */
export interface FsrsOptimizerRun {
    form: DeckOptionsForm;
    configId: number;
    settings: AppSettings;
    /** The latest "Ignore reviews before" date the collection allows: its today. */
    cutoffLatest: string;
    /** Handed parameters that explain the history better than the ones on screen. */
    onOptimized: (parameters: string) => void;
}

/**
 * Anki's "Optimize" button: train on the preset's own history the way Anki trains, and keep
 * the current parameters when they already explain it at least as well. Training yields to
 * the screen between batches; pressing the button again stops it, as in Anki.
 */
export function useFsrsOptimizer(l: Localize, t: Translate) {
    const [optimizing, setOptimizing] = useState(false);
    // Share of the training done, while "Optimize" runs; pressing it again stops the run.
    const [optimizeProgress, setOptimizeProgress] = useState(0);
    const stopOptimizingRef = useRef(false);

    const optimize = async ({ form, configId, settings, cutoffLatest, onOptimized }: FsrsOptimizerRun) => {
        Keyboard.dismiss();
        if (optimizing) {
            stopOptimizingRef.current = true;
            return;
        }
        stopOptimizingRef.current = false;
        setOptimizeProgress(0);
        setOptimizing(true);
        try {
            const current = parseFsrsParameterText(form.fsrsParams) ?? [];
            const result = await optimizeFsrsPreset({
                deckIds: getDecksUsingConfig(configId).map((presetDeck) => presetDeck.id),
                settings,
                currentParameters: current,
                relearningStepsMinutes: parseAnkiStepText(form.relearningSteps, true) ?? [],
                ignoreRevlogsBeforeMs: parseFsrsCutoffDate(form.ignoreRevlogsBefore, cutoffLatest) ?? 0,
                onProgress: (done, total) => {
                    setOptimizeProgress(done / total);
                    return !stopOptimizingRef.current;
                },
            });
            if (!result) return;

            if (result.alreadyOptimal && result.items === 0) {
                alert(
                    l('Eğitilecek tekrar yok', 'No reviews to train on'),
                    l('Bu ayar grubunun kartlarında henüz optimizasyonda kullanılabilecek tekrar yok.', 'The cards of this preset have no reviews optimization can use yet.'),
                );
                return;
            }
            if (result.alreadyOptimal) {
                alert(
                    l('Parametreler değişmedi', 'Parameters unchanged'),
                    l('Sonuç mevcut parametrelerle dört ondalıkta aynı; değişiklik yapılmadı.', 'The result matches the current parameters to four decimal places; nothing was changed.'),
                );
                return;
            }

            onOptimized(formatFsrsParameterText(result.parameters));
            const before = result.logLossBefore?.toFixed(4) ?? '—';
            const after = result.logLossAfter?.toFixed(4) ?? '—';
            alert(
                l('Parametreler güncellendi', 'Parameters updated'),
                l(
                    `${result.reviews} tekrar üzerinde tahmin hatası (log loss) ${before} → ${after}. Uygulamak için Kaydet'e basın.`,
                    `Log loss over ${result.reviews} reviews: ${before} → ${after}. Press Save to apply.`,
                ),
            );
        } catch (error) {
            console.warn('[DeckOptions] FSRS optimization failed:', error);
            alert(t('common.error'), l('Parametreler hesaplanamadı: geçmiş yeterli değil.', 'Could not compute the parameters: not enough history.'));
        } finally {
            setOptimizing(false);
        }
    };

    return { optimizing, optimizeProgress, optimize };
}
