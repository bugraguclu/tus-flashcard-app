import { useCallback } from 'react';
import { Platform } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import type { Deck } from '../../lib/models';
import type { AppLanguage, AppSettings } from '../../lib/types';
import StudyPetSetting from '../pet/StudyPetSetting';
import { Button } from '../ui/Button';
import { SegmentedControl } from '../ui/Choice';
import { AccentColorSetting } from './AccentColorSetting';
import { SettingAnchor, SettingsCard, SettingSwitchRow } from './SettingAnchor';
import TextSizeSlider from './TextSizeSlider';
import { ChoiceRow, RestoreIcon } from './settingsRows';
import type { SettingsStyles } from './settingsStyles';
import type { SettingsMaintenance } from './useSettingsMaintenance';

interface GeneralSettingsInput {
    maintenance: SettingsMaintenance;
    l: (turkish: string, english: string) => string;
    settings: AppSettings;
    updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
    styles: SettingsStyles;
    colors: ColorScheme;
}

/**
 * The General page: language, theme, text size and the study screen's look.
 */
export function useGeneralSettings({
    maintenance, l, settings, updateSetting, styles, colors,
}: GeneralSettingsInput) {
    const { handleResetSettings } = maintenance;

    const renderGeneral = useCallback(() => (
        <>
            <SettingsCard divided title={l('Desteler', 'Decks')}>
                <SettingSwitchRow title={l('Destelerini taşımaya izin ver', 'Allow moving decks')}
                    also={['deckMovementEnabled']}
                    summary={l('Deste adına basılı tutup sürükleyerek taşı. TUS Kartları desteleri taşınamaz.', 'Touch and hold a deck name to drag it. TUS Cards decks cannot be moved.')}
                    value={settings.deckMovementEnabled === true}
                    onValueChange={(value) => updateSetting('deckMovementEnabled', value)} />
            </SettingsCard>
            <SettingsCard padded title={l('Dil', 'Language')}>
                <SegmentedControl
                    fill
                    accessibilityLabel={l('Dil', 'Language')}
                    value={settings.language}
                    onChange={(value) => updateSetting('language', value)}
                    options={[
                        { value: 'system' as AppLanguage, label: l('Sistem', 'System') },
                        { value: 'tr' as AppLanguage, label: 'Türkçe' },
                        { value: 'en' as AppLanguage, label: 'English' },
                    ]}
                />
            </SettingsCard>
            <SettingsCard padded title={l('Tema', 'Theme')}>
                <SegmentedControl
                    fill
                    accessibilityLabel={l('Tema', 'Theme')}
                    value={settings.themeMode}
                    onChange={(value) => updateSetting('themeMode', value)}
                    options={[
                        { value: 'system' as const, label: l('Sistem', 'System') },
                        { value: 'light' as const, label: l('Açık', 'Light') },
                        { value: 'dark' as const, label: l('Koyu', 'Dark') },
                    ]}
                />
            </SettingsCard>
            <SettingsCard padded title={l('Vurgu rengi', 'Accent colour')}>
                <AccentColorSetting value={settings.accentColor} onChange={(value) => updateSetting('accentColor', value)} />
            </SettingsCard>
            <SettingsCard padded title={l('Yazı boyutu', 'Text size')} also={[l('Uygulama metinleri', 'App text')]}>
                <TextSizeSlider value={settings.textSizeLevel} onChange={(level) => updateSetting('textSizeLevel', level)} />
            </SettingsCard>
            <SettingAnchor names={[l('Çalışma arkadaşı', 'Study buddy'), l('Aksesuarlar', 'Accessories')]} highlight={false}>
                <StudyPetSetting />
            </SettingAnchor>
            <SettingsCard divided title={l('Düzenleme', 'Editing')}>
                <ChoiceRow
                    label={l('Yeni kartların destesi', 'Deck for new cards')}
                    summary={l('Kart ekleme ekranı bir desteden açılmadığında başlangıç destesini seçer. Geçerli deste en son çalıştığın destedir.', 'Picks the starting deck when the add-card screen is not opened from a deck. Current deck is the deck you studied last.')}
                    value={settings.newCardDeckMode ?? 'current'}
                    options={[
                        { value: 'current', label: l('Geçerli deste', 'Current deck') },
                        { value: 'default', label: l('Varsayılan', 'Default') },
                    ]}
                    onChange={(value) => updateSetting('newCardDeckMode', value)}
                    styles={styles}
                />
                <ChoiceRow
                    label={l('Yeni kartların soru tipi', 'Question type for new cards')}
                    summary={l('Kart ekleme ekranı bu tiple açılır; ekrandaki anahtarla tek dokunuşla değiştirebilirsin. Klasik kartta destede en son kullandığın tür (Temel, Boşluklu…) hatırlanır.', 'The add-card screen opens with this type; switch it with one tap on that screen. For classic cards the type you last used in the deck (Basic, Cloze…) is remembered.')}
                    value={settings.newCardQuestionType ?? 'classic'}
                    options={[
                        { value: 'classic', label: l('Klasik kart', 'Classic card') },
                        { value: 'multipleChoice', label: l('5 şıklı soru', 'Five-option') },
                    ]}
                    onChange={(value) => updateSetting('newCardQuestionType', value)}
                    styles={styles}
                />
                <SettingSwitchRow
                    title={l('Pano görsellerini PNG olarak yapıştır', 'Paste clipboard images as PNG')}
                    summary={l('Yapıştırılan görseller her zaman koleksiyon medyasına kaydedilir: açıkken PNG, kapalıyken JPEG olarak.', 'Pasted images are always saved as collection media: as PNG when on, as JPEG when off.')}
                    value={Boolean(settings.pasteClipboardImagesAsPng)}
                    onValueChange={(value) => updateSetting('pasteClipboardImagesAsPng', value)}
                />
                <SettingSwitchRow
                    title={l('Yazarak cevap alanlarını devre dışı bırak', 'Never type answers')}
                    also={settings.neverTypeAnswer ? [l('Cevabı kartın içine yaz', 'Type answer into the card'), l('Yazarak cevap alanına odaklan', 'Focus type-in-answer')] : []}
                    summary={l('Yazarak cevap şablonlarında klavyeyi açmadan normal kartı gösterir.', 'Shows type-answer cards without opening the answer keyboard.')}
                    value={Boolean(settings.neverTypeAnswer)}
                    onValueChange={(value) => updateSetting('neverTypeAnswer', value)}
                />
                {/* One row each, so the card draws a hairline between them. */}
                {!settings.neverTypeAnswer ? (
                    <SettingSwitchRow
                        title={l('Cevabı kartın içine yaz', 'Type answer into the card')}
                        summary={l('Giriş alanını şablondaki {{type:Alan}} konumuna yerleştirir ve kartın #typeans stilini uygular.', 'Places the input at {{type:Field}} so the card’s #typeans styling applies.')}
                        value={Boolean(settings.typeAnswerInCard)}
                        onValueChange={(value) => updateSetting('typeAnswerInCard', value)}
                    />
                ) : null}
                {!settings.neverTypeAnswer ? (
                    <SettingSwitchRow
                        title={l('Yazarak cevap alanına odaklan', 'Focus type-in-answer')}
                        summary={l('Yazarak cevap kartı açıldığında alanı seçer ve klavyeyi açar.', 'Selects the field and opens the keyboard when a type-answer card appears.')}
                        value={settings.focusTypeAnswer !== false}
                        onValueChange={(value) => updateSetting('focusTypeAnswer', value)}
                    />
                ) : null}
            </SettingsCard>
            <SettingsCard divided title={l('Kart tarayıcısı', 'Card browser')}>
                <SettingSwitchRow
                    title={l('Dosya adlarını göster', 'Show filenames')}
                    summary={l('Kart tarayıcısındaki soru/cevap alanlarında ses dosyası adlarını gösterir.', 'Displays audio filenames in the card browser question/answer fields.')}
                    value={Boolean(settings.showBrowserAudioFilenames)}
                    onValueChange={(value) => updateSetting('showBrowserAudioFilenames', value)}
                />
            </SettingsCard>
            {Platform.OS === 'android' ? (
                <SettingsCard divided title={l('Android gezinme', 'Android navigation')} description={l('Android’e özgü isteğe bağlı davranışlar.', 'Optional Android-specific behaviors.')}>
                    <SettingSwitchRow title={l('Tam ekrandan sağa kaydırınca menüyü aç', 'Open menu with a full-screen right swipe')} value={Boolean(settings.fullScreenNavigationDrawer)} onValueChange={(value) => updateSetting('fullScreenNavigationDrawer', value)} />
                    <SettingSwitchRow title={l('Geri/çıkış için iki kez geri bas', 'Press back twice to go back/exit')} value={Boolean(settings.doubleBackToExit)} onValueChange={(value) => updateSetting('doubleBackToExit', value)} />
                </SettingsCard>
            ) : null}
            <SettingAnchor names={[l('Varsayılan ayarlara dön', 'Restore default settings')]} highlight={false}>
                <Button
                    variant="secondary"
                    icon={<RestoreIcon color={colors.textPrimary} size={20} styles={styles} />}
                    label={l('Varsayılan ayarlara dön', 'Restore default settings')}
                    onPress={handleResetSettings}
                />
            </SettingAnchor>
        </>
    ), [colors, handleResetSettings, l, settings, styles, updateSetting]);

    return {
        renderGeneral,
    };
}

export type GeneralSettings = ReturnType<typeof useGeneralSettings>;
