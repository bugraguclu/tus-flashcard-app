import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import type { useI18n } from '../../hooks/useI18n';
import { BackupNotRestorableError } from '../../lib/backup';
import type { CatalogAccessState } from '../../lib/catalogPurchases';
import { alert, confirm, confirmAsync } from '../../lib/confirm';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import {
    checkDatabase,
    type DatabaseCheckResult,
    type DatabaseOptimizeResult,
    type MaintenanceStep,
    repairableDefectCount,
    repairChangedRows,
    totalDefectCount,
} from '../../lib/maintenance';
import { MaintenanceWorkflowError, optimizeDatabaseWithBackup } from '../../lib/maintenanceWorkflow';
import type { Deck } from '../../lib/models';
import { resetAllDataWithBackup, ResetWorkflowError } from '../../lib/resetWorkflow';
import { defaultSettingsKeepingDeckOptions, loadSettings, saveSettingsDurably } from '../../lib/storage';
import type { AppSettings } from '../../lib/types';

interface SettingsMaintenanceInput {
    l: (turkish: string, english: string) => string;
    maintenanceAction: "check" | "audit" | "optimize" | "reset" | null;
    setMaintenanceAction: Dispatch<SetStateAction<"check" | "audit" | "optimize" | "reset" | null>>;
    invalidateCollection: (change?: CollectionChange) => void;
    setSettings: Dispatch<SetStateAction<AppSettings>>;
    markSaved: (persisted: AppSettings) => void;
    refreshData: () => void;
    markSchedulingStale: () => void;
    showSavedState: () => void;
    refreshCatalogAccess: () => Promise<CatalogAccessState>;
    t: ReturnType<typeof useI18n>['t'];
}

/**
 * The database check and optimisation, and the two resets, each behind its own question.
 */
export function useSettingsMaintenance({
    l, maintenanceAction, setMaintenanceAction, invalidateCollection, setSettings, markSaved,
    refreshData, markSchedulingStale, showSavedState, refreshCatalogAccess, t,
}: SettingsMaintenanceInput) {
    /**
     * One line per defect the audit found, shared by the audit report and the repair preview so
     * they agree. Classes with nothing found are left out, so the learner reads only the findings.
     */
    const describeFindings = useCallback((result: DatabaseCheckResult) => ([
        [l('Sahipsiz kart', 'Orphaned cards'), result.orphanCards],
        [l('Kartsız not', 'Notes without cards'), result.orphanNotes],
        [l('Destesi kayıp kart', 'Cards with a missing deck'), result.strandedCards],
        [l('Filtre artığı kalan kart', 'Cards left with filtered-deck state'), result.filteredLeftoverCards],
        [l('Geçersiz aralıklı kart', 'Cards with an invalid interval'), result.invalidIntervalCards],
        [l('Sırası taşmış yeni kart', 'New cards with an out-of-range position'), result.highPositionNewCards],
        [l('Geçersiz tarihli kart', 'Cards with an invalid due date'), result.invalidDueCards],
        [l('Geçersiz şablon sıralı kart', 'Cards with an invalid template ordinal'), result.invalidOrdinalCards],
        [l('Artık ön-filtre tarihi taşıyan kart', 'Cards keeping a stale pre-filter due'), result.orphanedOriginalDueCards],
        [l('Son tekrar zamanı hatalı kart', 'Cards with a wrong last review time'), result.lastReviewTimeCards],
        [l('Okunamayan not', 'Unreadable notes'), result.unreadableNotes],
    ] as const).filter(([, count]) => count > 0).map(([label, count]) => `${label}: ${count}`), [l]);

    /**
     * Held from the press until the audit or the repair has ended. It is set synchronously, so a
     * second press queued before the busy state disables the rows cannot start another audit or
     * open a second question.
     */
    const maintenanceRunRef = useRef<symbol | null>(null);

    const handleCheckDatabase = useCallback(() => {
        if (maintenanceRunRef.current || maintenanceAction) return;
        const run = Symbol('check');
        maintenanceRunRef.current = run;
        setMaintenanceAction('check');
        void (async () => {
            try {
                // Let the disabled rows paint before the synchronous audit.
                await new Promise((resolve) => setTimeout(resolve, 0));
                const result = checkDatabase();
                const integrityMessage = result.integrity === 'ok'
                    ? l('Bütünlük: tamam', 'Integrity: OK')
                    : result.integrity === 'check_failed'
                        ? l('Bütünlük kontrolü tamamlanamadı', 'Integrity check could not be completed')
                        : l('Bütünlük sorunu algılandı', 'An integrity issue was detected');

                const hints: string[] = [];
                if (repairableDefectCount(result) > 0) {
                    hints.push(l(
                        '“Onar ve optimize et” bu satırları düzeltebilir.',
                        '“Repair and optimize” can fix these rows.',
                    ));
                }
                if (result.unreadableNotes > 0) {
                    hints.push(l(
                        'Okunamayan notlar otomatik onarılamaz: metinleri yalnızca bir yedekten geri gelebilir.',
                        'Unreadable notes cannot be repaired automatically: their text can only come back from a backup.',
                    ));
                }
                if (totalDefectCount(result) === 0) {
                    hints.push(l('Onarılacak bir şey yok.', 'Nothing needs repair.'));
                }

                alert(
                    l('Veritabanını kontrol et', 'Check Database'),
                    [integrityMessage, ...describeFindings(result), '', ...hints].join('\n'),
                );
            } catch (error) {
                console.warn('[Settings] database check failed:', error);
                alert(l('Hata', 'Error'), l('Veritabanı kontrol edilemedi.', 'Database check failed.'));
            } finally {
                if (maintenanceRunRef.current === run) {
                    maintenanceRunRef.current = null;
                    setMaintenanceAction(null);
                }
            }
        })();
    }, [describeFindings, l, maintenanceAction]);

    const stepLabel = useCallback((step: MaintenanceStep) => ({
        repair: l('onarım', 'repair'),
        reindex: l('indeks yenileme', 'reindex'),
        analyze: l('istatistik güncelleme', 'analyze'),
        search: l('arama dizini', 'search index'),
        compact: l('sıkıştırma', 'compaction'),
    }[step]), [l]);

    /** What the run actually did, line by line — never a fixed sentence that outlives the facts. */
    const describeOptimizeResult = useCallback((
        result: DatabaseOptimizeResult,
        backupFileName: string,
        backupRestorable: boolean,
    ) => {
        const { repair } = result;
        const lines: string[] = [];

        if (repair.orphanCardsDeleted > 0) {
            lines.push(l(`${repair.orphanCardsDeleted} sahipsiz kart silindi.`, `Deleted ${repair.orphanCardsDeleted} orphaned cards.`));
        }
        if (repair.orphanNotesDeleted > 0) {
            lines.push(l(`${repair.orphanNotesDeleted} kartsız not silindi.`, `Deleted ${repair.orphanNotesDeleted} notes that had no cards.`));
        }
        if (repair.orphanNotesRecovered > 0) {
            lines.push(repair.recoveryDeckName
                ? l(
                    `${repair.orphanNotesRecovered} kartsız notun ilk kartı yeniden oluşturuldu; kartlar “${repair.recoveryDeckName}” destesinde.`,
                    `Recreated the first card of ${repair.orphanNotesRecovered} notes that had no cards; the cards are in “${repair.recoveryDeckName}”.`,
                )
                : l(
                    `${repair.orphanNotesRecovered} kartsız notun ilk kartı yeniden oluşturuldu.`,
                    `Recreated the first card of ${repair.orphanNotesRecovered} notes that had no cards.`,
                ));
        }
        if (repair.strandedCardsRehomed > 0) {
            lines.push(repair.recoveryDeckName
                ? l(
                    `${repair.strandedCardsRehomed} kartın destesi onarıldı; kurtarılanlar “${repair.recoveryDeckName}” destesinde.`,
                    `Repaired the deck of ${repair.strandedCardsRehomed} cards; the rescued ones are in “${repair.recoveryDeckName}”.`,
                )
                : l(`${repair.strandedCardsRehomed} kart kendi destesine geri döndü.`, `Returned ${repair.strandedCardsRehomed} cards to their own deck.`));
        }
        if (repair.filteredLeftoversCleared > 0) {
            lines.push(l(
                `${repair.filteredLeftoversCleared} kartın filtrelenmiş deste artığı temizlendi.`,
                `Cleared leftover filtered-deck state from ${repair.filteredLeftoversCleared} cards.`,
            ));
        }
        if (repair.intervalsClamped > 0) {
            lines.push(l(
                `${repair.intervalsClamped} kartın geçersiz aralığı düzeltildi.`,
                `Fixed the invalid interval on ${repair.intervalsClamped} cards.`,
            ));
        }
        if (repair.newCardPositionsWrapped > 0) {
            lines.push(l(
                `${repair.newCardPositionsWrapped} yeni kartın sırası geçerli aralığa alındı.`,
                `Brought the position of ${repair.newCardPositionsWrapped} new cards back into range.`,
            ));
        }
        if (repair.duesRepaired > 0) {
            lines.push(l(
                `${repair.duesRepaired} kartın geçersiz tarihi düzeltildi.`,
                `Fixed the invalid due date on ${repair.duesRepaired} cards.`,
            ));
        }
        if (repair.ordinalsClamped > 0) {
            lines.push(l(
                `${repair.ordinalsClamped} kartın şablon sırası geçerli aralığa alındı.`,
                `Brought the template ordinal of ${repair.ordinalsClamped} cards back into range.`,
            ));
        }
        if (repair.originalDuesCleared > 0) {
            lines.push(l(
                `${repair.originalDuesCleared} kartın artık ön-filtre tarihi temizlendi.`,
                `Cleared a stale pre-filter due from ${repair.originalDuesCleared} cards.`,
            ));
        }
        if (repair.lastReviewTimesRepaired > 0) {
            lines.push(l(
                `${repair.lastReviewTimesRepaired} kartın son tekrar zamanı tekrar geçmişinden düzeltildi.`,
                `Fixed the last review time of ${repair.lastReviewTimesRepaired} cards from their review history.`,
            ));
        }
        if (repair.protectedRowsKept > 0) {
            lines.push(l(
                `${repair.protectedRowsKept} TUS Kartları satırına dokunulmadı; onarım paketin kartlarını değiştirmez.`,
                `${repair.protectedRowsKept} TUS Kartları rows were left alone; repair never changes the pack’s cards.`,
            ));
        }
        if (repair.unreadableNotes > 0) {
            lines.push(l(
                `${repair.unreadableNotes} not okunamıyor ve otomatik onarılamaz.`,
                `${repair.unreadableNotes} notes are unreadable and cannot be repaired automatically.`,
            ));
        }
        if (lines.length === 0) {
            lines.push(l('Onarılacak bozuk satır yoktu.', 'There were no broken rows to repair.'));
        }

        lines.push(result.ftsReindexed > 0
            ? l(`${result.ftsReindexed} kartın arama dizini yenilendi.`, `Search was rebuilt for ${result.ftsReindexed} cards.`)
            : l('Veritabanı indeksleri yenilendi.', 'Database indexes were refreshed.'));

        if (result.freedBytes > 0) {
            const freed = result.freedBytes >= 1024 * 1024
                ? `${Math.round(result.freedBytes / (1024 * 1024))} MB`
                : `${Math.max(1, Math.round(result.freedBytes / 1024))} KB`;
            lines.push(l(`${freed} yer geri kazanıldı.`, `${freed} of space was reclaimed.`));
        }

        if (result.failedSteps.length > 0) {
            const names = result.failedSteps.map(stepLabel).join(', ');
            lines.push('', l(`Tamamlanamayan adımlar: ${names}.`, `Steps that did not finish: ${names}.`));
        }

        lines.push('', backupRestorable
            ? l(`Güvenlik yedeği: ${backupFileName}`, `Safety backup: ${backupFileName}`)
            : l(
                `Kurtarma kopyası: ${backupFileName}. Hasarlı satırları olduğu gibi içerir; Yedekler’den paylaşılabilir ama doğrudan geri yüklenemez.`,
                `Recovery copy: ${backupFileName}. It keeps the damaged rows as they were; it can be shared from Backups but cannot be restored directly.`,
            ));
        return lines.join('\n');
    }, [l, stepLabel]);

    /**
     * Audit first, then show what the repair would change, then repair. The learner approves the
     * actual findings rather than a generic warning, and a run that deletes rows says so before
     * it starts.
     */
    const handleOptimizeDatabase = useCallback(() => {
        if (maintenanceRunRef.current || maintenanceAction) return;
        const run = Symbol('optimize');
        maintenanceRunRef.current = run;
        // The rows stay disabled through the audit and the question, not only the repair.
        setMaintenanceAction('audit');
        void (async () => {
            try {
                await new Promise((resolve) => setTimeout(resolve, 0));
                let findings: DatabaseCheckResult;
                try {
                    findings = checkDatabase();
                } catch (error) {
                    console.warn('[Settings] pre-repair audit failed:', error);
                    alert(
                        l('Hata', 'Error'),
                        l('Veritabanı okunamadı, onarım başlatılmadı.', 'The database could not be read, so no repair was started.'),
                    );
                    return;
                }

                const repairable = repairableDefectCount(findings);
                const preview = repairable > 0
                    ? [
                        l('Bulunanlar:', 'Found:'),
                        ...describeFindings(findings),
                        '',
                        l(
                            'Sahipsiz kartlar silinecek; kartsız notların ilk kartı yeniden oluşturulacak ve destesi kayıp kartlar kurtarılacak. Not metni silinmez.',
                            'Orphaned cards will be deleted; notes without cards get their first card back, and cards whose deck is gone will be rescued. No note text is deleted.',
                        ),
                    ].join('\n')
                    : l('Onarılacak bozuk satır bulunamadı.', 'No broken rows were found to repair.');

                const accepted = await confirmAsync(
                    l('Veritabanını onar ve optimize et', 'Repair and Optimize Database'),
                    [
                        preview,
                        '',
                        l(
                            'Ardından veritabanı sıkıştırılır, indeksler ve arama dizini yenilenir. Başlamadan önce güvenlik yedeği alınacaktır.',
                            'The database is then compacted and its indexes and search index refreshed. A safety backup will be created first.',
                        ),
                    ].join('\n'),
                    { destructive: repairable > 0 },
                );
                // Re-check after the question: only the run that asked may go on to repair.
                if (!accepted || maintenanceRunRef.current !== run) return;

                setMaintenanceAction('optimize');
                // Allow the busy state to paint before synchronous SQLite maintenance.
                await new Promise((resolve) => setTimeout(resolve, 0));
                const { backupFileName, backupRestorable, result } = await optimizeDatabaseWithBackup();
                // Deleted, moved and reindexed rows all invalidate what the open screens are showing.
                if (repairChangedRows(result.repair) || result.ftsReindexed > 0) invalidateCollection();
                alert(
                    result.failedSteps.length > 0
                        ? l('Kısmen tamamlandı', 'Partly Completed')
                        : l('Optimizasyon tamamlandı', 'Optimization Complete'),
                    describeOptimizeResult(result, backupFileName, backupRestorable),
                );
            } catch (error) {
                console.warn('[Settings] database optimization failed:', error);
                const retained = error instanceof MaintenanceWorkflowError ? error.backupFileName : undefined;
                const retainedRestorable = !(error instanceof MaintenanceWorkflowError) || error.backupRestorable !== false;
                alert(
                    l('Optimizasyon tamamlanamadı', 'Optimization Failed'),
                    retained && !retainedRestorable
                        ? l(
                            `Onarım başlatıldı ama tamamlanamadı. ${retained} kurtarma kopyası korundu; hasarlı satırları içerdiği için Yedekler’den yalnızca paylaşılabilir, doğrudan geri yüklenemez.`,
                            `The repair started but did not finish. Recovery copy ${retained} was retained; because it keeps the damaged rows it can be shared from Backups but not restored directly.`,
                        )
                    : retained
                        ? l(
                            `Onarım başlatıldı ama tamamlanamadı. ${retained} güvenlik yedeği korundu; Yedekler ekranından geri yükleyebilirsin.`,
                            `The repair started but did not finish. Safety backup ${retained} was retained; you can restore it from Backups.`,
                        )
                        : l(
                            'Güvenlik yedeği alınamadığı için hiçbir satır değiştirilmedi. Yedekler ekranını kontrol edip tekrar dene.',
                            'No row was changed because the safety backup could not be created. Check Backups and try again.',
                        ),
                );
            } finally {
                if (maintenanceRunRef.current === run) {
                    maintenanceRunRef.current = null;
                    setMaintenanceAction(null);
                }
            }
        })();
    }, [describeFindings, describeOptimizeResult, invalidateCollection, l, maintenanceAction]);

    const handleResetSettings = useCallback(() => {
        confirm(
            l('Varsayılan ayarlar', 'Default Settings'),
            l(
                'Bütün sayfalardaki ayarlar ilk değerlerine döner: dil Türkçe, tema Açık, yazı boyutu Normal, klavye kısayolları varsayılan tuşlar. Deste seçenekleri, kartların ve çalışma geçmişin değişmez.',
                'Settings on every page return to their starting values: language Türkçe, theme Light, text size Default, keyboard shortcuts on their default keys. Deck options, your cards and your study history are kept.',
            ),
            () => {
                void (async () => {
                    // Saved like any other change, so the web build has committed it before success shows.
                    const result = await saveSettingsDurably(defaultSettingsKeepingDeckOptions(loadSettings()));
                    if (!result.ok) {
                        alert(l('Ayarlar sıfırlanamadı', 'Settings Not Reset'), l('Varsayılan ayarlar cihaz depolamasına yazılamadı.', 'Default settings could not be written to device storage.'));
                        return;
                    }
                    const persisted = loadSettings();
                    setSettings(persisted);
                    markSaved(persisted);
                    refreshData();
                    markSchedulingStale();
                    showSavedState();
                })();
            },
            { confirmLabel: l('Varsayılana dön', 'Restore defaults'), destructive: true },
        );
    }, [l, markSaved, markSchedulingStale, refreshData, showSavedState]);

    const handleResetProgress = useCallback(() => {
        if (maintenanceAction) return;
        confirm(l('Koleksiyonu sıfırla', 'Reset Collection'), l(
            'Bütün desteler, notlar, kartlar, not türleri, ayar grupları, tekrar geçmişi, istatistikler ve Kronometre kayıtları silinecek; uygulama ayarları da ilk değerlerine dönecek. TUS Kartları paketi de kaldırılır; Desteler’deki TUS Kartları satırından yeniden kurabilirsin. Medya dosyaları ve yedekler kalır. Başlamadan önce geri yüklenebilir bir güvenlik yedeği alınır. Devam etmeden önce koleksiyonunu .colpkg olarak dışa aktarmanı öneririz.',
            'All decks, notes, cards, note types, presets, review history, statistics and Stopwatch records will be deleted, and app settings will return to their starting values. The TUS Kartları pack is removed too; you can install it again from the TUS Kartları row in Decks. Media files and backups are kept. A restorable safety backup is made before it starts. We recommend exporting your collection as .colpkg before you continue.',
        ), () => {
            void (async () => {
                setMaintenanceAction('reset');
                try {
                    const { backupFileName } = await resetAllDataWithBackup();
                    const persisted = loadSettings();
                    setSettings(persisted);
                    markSaved(persisted);
                    refreshData();
                    invalidateCollection();
                    // Reset removes both the installed catalog rows and its local access marker.
                    await refreshCatalogAccess();
                    alert(
                        l('Koleksiyon sıfırlandı', 'Collection Reset'),
                        l(`Geri dönüş için ${backupFileName} yedeği saklandı.`, `The backup ${backupFileName} was kept for recovery.`),
                    );
                } catch (error) {
                    console.warn('[Settings] reset progress failed:', error);
                    if (error instanceof ResetWorkflowError && error.cause instanceof BackupNotRestorableError) {
                        alert(t('backup.notRestorableTitle'), t('backup.notRestorableMessage'));
                        return;
                    }
                    const retained = error instanceof ResetWorkflowError && error.backupFileName;
                    alert(
                        l('Sıfırlama tamamlanamadı', 'Reset Failed'),
                        retained
                            ? l(`Veriler tamamen sıfırlanamadı. ${retained} güvenlik yedeği korundu.`, `The reset did not complete. Safety backup ${retained} was retained.`)
                            : l('Güvenlik yedeği oluşturulamadığı için hiçbir veri silinmedi.', 'No data was deleted because the safety backup could not be created.'),
                    );
                } finally {
                    setMaintenanceAction(null);
                }
            })();
        }, { destructive: true, confirmLabel: l('Sıfırla', 'Reset') });
    }, [invalidateCollection, l, maintenanceAction, markSaved, refreshCatalogAccess, refreshData, t]);

    return {
        handleResetSettings, handleCheckDatabase, handleOptimizeDatabase, handleResetProgress,
    };
}

export type SettingsMaintenance = ReturnType<typeof useSettingsMaintenance>;
