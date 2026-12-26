import Constants from 'expo-constants';
import type { ImperativeRouter } from 'expo-router';
import { useCallback } from 'react';
import { Linking, Platform } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import { writeReviewUrl } from '../../lib/appStoreLink';
import { normalizeBackupPolicy } from '../../lib/backupPolicy';
import { alert } from '../../lib/confirm';
import { PRIVACY_URL, SUPPORT_URL } from '../../lib/legalLinks';
import type { AppSettings } from '../../lib/types';
import ErrorLogSettingsRow from '../error-log/ErrorLogSettingsRow';
import GearGlyph from '../GearGlyph';
import { ListRow } from '../ui/Rows';
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ExternalLinkIcon, RefreshIcon } from '../ui/icons';
import { SettingAnchor, SettingsCard, SettingSwitchRow } from './SettingAnchor';
import { RestoreIcon, StepperRow } from './settingsRows';
import type { SettingsStyles } from './settingsStyles';
import type { SettingsMaintenance } from './useSettingsMaintenance';

interface DataSettingsInput {
    maintenance: SettingsMaintenance;
    l: (turkish: string, english: string) => string;
    settings: AppSettings;
    updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
    styles: SettingsStyles;
    colors: ColorScheme;
    router: ImperativeRouter;
    handleExport: () => void;
    handleImport: () => void;
    maintenanceAction: "check" | "audit" | "optimize" | "reset" | null;
}

/**
 * The Accessibility, Data and About pages.
 */
export function useDataSettings({
    maintenance, l, settings, updateSetting, styles, colors, router, handleExport, handleImport,
    maintenanceAction,
}: DataSettingsInput) {
    const { handleCheckDatabase, handleOptimizeDatabase, handleResetProgress } = maintenance;

    const renderAccessibility = () => (
        <>
            <SettingsCard divided title={l('Kart', 'Card')}>
                <StepperRow inline label={l('Kart yakınlaştırma', 'Card zoom')} summary={l('Karttaki yazı ve görselleri birlikte büyütür veya küçültür.', 'Makes everything on the card larger or smaller.')} value={settings.cardZoomPercent ?? 100} suffix="%" step={10} min={50} max={200} onChange={(value) => updateSetting('cardZoomPercent', value)} styles={styles} />
                <StepperRow inline label={l('Görsel yakınlaştırma', 'Image zoom')} summary={l('Yalnızca karttaki görselleri ölçekler.', 'Scales only the pictures on the card.')} value={settings.imageZoomPercent ?? 100} suffix="%" step={10} min={50} max={200} onChange={(value) => updateSetting('imageZoomPercent', value)} styles={styles} />
            </SettingsCard>
            <SettingsCard divided title={l('Yanıt düğmeleri', 'Answer buttons')}>
                <StepperRow inline label={l('Yanıt düğmesi boyutu', 'Answer button size')} value={settings.answerButtonScalePercent ?? 100} suffix="%" step={10} min={100} max={175} onChange={(value) => updateSetting('answerButtonScalePercent', value)} styles={styles} />
                <SettingSwitchRow title={l('Büyük yanıt düğmelerini iki satırda göster', 'Show large answer buttons in two rows')} value={Boolean(settings.twoRowAnswerButtons)} onValueChange={(value) => updateSetting('twoRowAnswerButtons', value)} />
                <StepperRow inline label={l('Cevabı göster basılı tutma süresi', 'Show answer long-press time')} summary={l('0 ms normal dokunmadır. Yalnızca Cevabı göster düğmesine uygulanır.', '0 ms uses a normal tap. Applies only to the Show Answer button.')} value={settings.showAnswerLongPressMs ?? 0} suffix="ms" step={100} min={0} max={2000} onChange={(value) => updateSetting('showAnswerLongPressMs', value)} styles={styles} />
                <StepperRow inline label={l('Çift dokunma aralığı', 'Double tap time interval')} summary={l('Yanlışlıkla iki kez yanıtlamayı önler.', 'Prevents accidental double answers.')} value={settings.answerDoubleTapMs ?? 200} suffix="ms" step={50} min={0} max={1000} onChange={(value) => updateSetting('answerDoubleTapMs', value)} styles={styles} />
            </SettingsCard>
            <SettingsCard divided title={l('Kart tarayıcısı', 'Card browser')}>
                <StepperRow inline label={l('Yazı ölçeği', 'Font scaling')} summary={l('Kartlarım listesindeki yazının boyutu.', 'The size of the text in the My Cards list.')} value={settings.browserFontScalePercent ?? 100} suffix="%" step={10} min={75} max={175} onChange={(value) => updateSetting('browserFontScalePercent', value)} styles={styles} />
            </SettingsCard>
        </>
    );

    // Read from the stored policy, which a restored backup can bring with it, not from the defaults.
    const backupPolicy = normalizeBackupPolicy(settings);
    const autoBackupSummary = l(
        `Değişiklik varsa yaklaşık ${backupPolicy.backupIntervalMinutes} dakikada bir; ${backupPolicy.backupDailyCopies} günlük, ${backupPolicy.backupWeeklyCopies} haftalık, ${backupPolicy.backupMonthlyCopies} aylık kopya`,
        `About every ${backupPolicy.backupIntervalMinutes} minutes when there are changes; ${backupPolicy.backupDailyCopies} daily, ${backupPolicy.backupWeeklyCopies} weekly, ${backupPolicy.backupMonthlyCopies} monthly copies`,
    );
    const renderData = useCallback(() => (
        <>
            <SettingsCard divided title={l('Yedekleme', 'Backup')}>
                <SettingSwitchRow
                    title={l('Otomatik yedekleme', 'Automatic backup')}
                    summary={autoBackupSummary}
                    value={settings.autoBackupEnabled !== false}
                    onValueChange={(value) => updateSetting('autoBackupEnabled', value)}
                />
                <SettingAnchor names={[l('Yedekleri yönet', 'Manage backups')]}>
                    <ListRow
                        icon={<RefreshIcon color={colors.accent} />}
                        title={l('Yedekleri yönet', 'Manage backups')}
                        summary={l('Görüntüle veya geri yükle', 'View or restore')}
                        onPress={() => router.push('/backups')}
                    />
                </SettingAnchor>
            </SettingsCard>

            <SettingsCard divided title={l('İçe ve dışa aktar', 'Import and export')}>
                <SettingAnchor names={[l('Verileri dışa aktar', 'Export data')]}>
                    <ListRow icon={<ArrowUpIcon color={colors.accent} size={22} />} title={l('Verileri dışa aktar', 'Export data')} onPress={handleExport} />
                </SettingAnchor>
                <SettingAnchor names={[l('Deste ve verileri içe aktar', 'Import decks and data')]}>
                    <ListRow icon={<ArrowDownIcon color={colors.accent} size={22} />} title={l('Deste ve verileri içe aktar', 'Import decks and data')} onPress={handleImport} />
                </SettingAnchor>
            </SettingsCard>

            <SettingsCard divided title={l('Bakım', 'Maintenance')}>
                <SettingAnchor names={[l('Veritabanını kontrol et', 'Check database')]}>
                    <ListRow
                        icon={<CheckIcon color={colors.accent} size={22} />}
                        title={l('Veritabanını kontrol et', 'Check database')}
                        summary={l('Salt okunur bütünlük denetimi', 'Read-only integrity audit')}
                        onPress={handleCheckDatabase}
                        disabled={maintenanceAction !== null}
                    />
                </SettingAnchor>
                <SettingAnchor names={[l('Onar ve optimize et', 'Repair and optimize')]}>
                    <ListRow
                        // The kit has no repair glyph; the gear stands for maintenance.
                        icon={<GearGlyph color={colors.accent} size={22} />}
                        title={maintenanceAction === 'optimize' ? l('Optimize ediliyor…', 'Optimizing…') : l('Onar ve optimize et', 'Repair and optimize')}
                        summary={l('Önce denetler ve onaylatır; yedek alıp bozuk satırları onarır ve indeksleri yeniler', 'Audits and confirms first, then backs up, repairs broken rows and refreshes indexes')}
                        onPress={handleOptimizeDatabase}
                        disabled={maintenanceAction !== null}
                    />
                </SettingAnchor>
                <SettingAnchor names={[l('Hata kayıtları', 'Error log')]}>
                    <ErrorLogSettingsRow />
                </SettingAnchor>
                <SettingAnchor names={[l('Koleksiyonu sıfırla', 'Reset collection')]}>
                    <ListRow
                        icon={<RestoreIcon color={colors.danger} styles={styles} />}
                        title={maintenanceAction === 'reset' ? l('Sıfırlanıyor…', 'Resetting…') : l('Koleksiyonu sıfırla', 'Reset collection')}
                        onPress={handleResetProgress}
                        disabled={maintenanceAction !== null}
                        destructive
                    />
                </SettingAnchor>
            </SettingsCard>
        </>
    ), [autoBackupSummary, colors, handleCheckDatabase, handleExport, handleImport, handleOptimizeDatabase, handleResetProgress, l, maintenanceAction, settings.autoBackupEnabled, styles, updateSetting]);

    const openExternalPage = (url: string) => {
        Linking.openURL(url).catch((error) => {
            console.warn('[Settings] could not open link:', error);
            alert(
                l('Sayfa açılamadı', 'Could Not Open Page'),
                l(`Bağlantı açılamadı. Tarayıcıda şu adresi aç: ${url}`, `The link could not be opened. Open this address in a browser: ${url}`),
            );
        });
    };

    const reviewUrl = writeReviewUrl(Platform.OS);
    const renderAbout = () => (
        <SettingsCard divided title="TusAnkim" description={l(`Sürüm ${Constants.expoConfig?.version ?? '1.0.0'} • Anki paketleriyle çalışan, verilerini cihazında tutan bağımsız bir kart uygulaması. Anki veya Ankitects ile bağlantılı değildir.`, `Version ${Constants.expoConfig?.version ?? '1.0.0'} • An independent flashcard app that works with Anki packages and keeps its data on your device. Not affiliated with Anki or Ankitects.`)}>
            <ListRow title={l('Yardım ve kullanım kılavuzu', 'Help and user guide')} onPress={() => router.push('/help')} />
            <ListRow title={l('Gizlilik politikası', 'Privacy Policy')} onPress={() => openExternalPage(PRIVACY_URL)} accessibilityRole="link" chevron={false} accessory={<ExternalLinkIcon color={colors.textMuted} />} />
            <ListRow title={l('Destek', 'Support')} onPress={() => openExternalPage(SUPPORT_URL)} accessibilityRole="link" chevron={false} accessory={<ExternalLinkIcon color={colors.textMuted} />} />
            {reviewUrl ? (
                <ListRow title={l('Uygulamayı puanla', 'Rate the app')} onPress={() => openExternalPage(reviewUrl)} accessibilityRole="link" chevron={false} accessory={<ExternalLinkIcon color={colors.textMuted} />} />
            ) : null}
        </SettingsCard>
    );

    return {
        renderAccessibility, renderData, renderAbout,
    };
}

export type DataSettings = ReturnType<typeof useDataSettings>;
