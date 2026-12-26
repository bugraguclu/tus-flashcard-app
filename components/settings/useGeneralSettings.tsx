import { useCallback, type RefObject } from 'react';
import { Platform, View, type ScrollView } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import type { Deck } from '../../lib/models';
import type { AppLanguage, AppSettings } from '../../lib/types';
import StudyPetSetting from '../pet/StudyPetSetting';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SegmentedControl } from '../ui/Choice';
import { SwitchRow } from '../ui/Rows';
import { AccentColorSetting } from './AccentColorSetting';
import TextSizeSlider from './TextSizeSlider';
import { ChoiceRow, RestoreIcon } from './settingsRows';
import type { SettingsStyles } from './settingsStyles';
import type { SettingsMaintenance } from './useSettingsMaintenance';

interface GeneralSettingsInput {
    maintenance: SettingsMaintenance;
    setting: string | undefined;
    focusedSettingRef: RefObject<string | undefined>;
    scrollRef: RefObject<ScrollView | null>;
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
    maintenance, setting, focusedSettingRef, scrollRef, l, settings, updateSetting, styles, colors,
}: GeneralSettingsInput) {
    const { handleResetSettings } = maintenance;

    const renderGeneral = useCallback(() => (
        <>
            <View onLayout={(event) => {
                if (setting === 'deckMovementEnabled' && focusedSettingRef.current !== setting) {
                    focusedSettingRef.current = setting;
                    scrollRef.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: false });
                }
            }} nativeID="deckMovementEnabled">
                <Card divided title={l('Desteler', 'Decks')}>
                    <SwitchRow title={l('Destelerini taşımaya izin ver', 'Allow moving decks')}
                        summary={l('Deste adına basılı tutup sürükleyerek taşı. TUS Kartları desteleri taşınamaz.', 'Touch and hold a deck name to drag it. TUS Cards decks cannot be moved.')}
                        value={settings.deckMovementEnabled === true}
                        onValueChange={(value) => updateSetting('deckMovementEnabled', value)} />
                </Card>
            </View>
            <Card padded title={l('Dil', 'Language')}>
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
            </Card>
            <Card padded title={l('Tema', 'Theme')}>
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
            </Card>
            <Card padded title={l('Vurgu rengi', 'Accent colour')}>
                <AccentColorSetting value={settings.accentColor} onChange={(value) => updateSetting('accentColor', value)} />
            </Card>
            <Card padded title={l('Yazı boyutu', 'Text size')}>
                <TextSizeSlider value={settings.textSizeLevel} onChange={(level) => updateSetting('textSizeLevel', level)} />
            </Card>
            <StudyPetSetting />
            <Card divided title={l('Düzenleme', 'Editing')}>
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
                <SwitchRow
                    title={l('Pano görsellerini PNG olarak yapıştır', 'Paste clipboard images as PNG')}
                    summary={l('Yapıştırılan görseller her zaman koleksiyon medyasına kaydedilir: açıkken PNG, kapalıyken JPEG olarak.', 'Pasted images are always saved as collection media: as PNG when on, as JPEG when off.')}
                    value={Boolean(settings.pasteClipboardImagesAsPng)}
                    onValueChange={(value) => updateSetting('pasteClipboardImagesAsPng', value)}
                />
                <SwitchRow
                    title={l('Yazarak cevap alanlarını devre dışı bırak', 'Never type answers')}
                    summary={l('Yazarak cevap şablonlarında klavyeyi açmadan normal kartı gösterir.', 'Shows type-answer cards without opening the answer keyboard.')}
                    value={Boolean(settings.neverTypeAnswer)}
                    onValueChange={(value) => updateSetting('neverTypeAnswer', value)}
                />
                {/* One row each, so the card draws a hairline between them. */}
                {!settings.neverTypeAnswer ? (
                    <SwitchRow
                        title={l('Cevabı kartın içine yaz', 'Type answer into the card')}
                        summary={l('Giriş alanını şablondaki {{type:Alan}} konumuna yerleştirir ve kartın #typeans stilini uygular.', 'Places the input at {{type:Field}} so the card’s #typeans styling applies.')}
                        value={Boolean(settings.typeAnswerInCard)}
                        onValueChange={(value) => updateSetting('typeAnswerInCard', value)}
                    />
                ) : null}
                {!settings.neverTypeAnswer ? (
                    <SwitchRow
                        title={l('Yazarak cevap alanına odaklan', 'Focus type-in-answer')}
                        summary={l('Yazarak cevap kartı açıldığında alanı seçer ve klavyeyi açar.', 'Selects the field and opens the keyboard when a type-answer card appears.')}
                        value={settings.focusTypeAnswer !== false}
                        onValueChange={(value) => updateSetting('focusTypeAnswer', value)}
                    />
                ) : null}
            </Card>
            <Card>
                <SwitchRow
                    title={l('Dosya adlarını göster', 'Show filenames')}
                    summary={l('Kart tarayıcısındaki soru/cevap alanlarında ses dosyası adlarını gösterir.', 'Displays audio filenames in the card browser question/answer fields.')}
                    value={Boolean(settings.showBrowserAudioFilenames)}
                    onValueChange={(value) => updateSetting('showBrowserAudioFilenames', value)}
                />
            </Card>
            {Platform.OS === 'android' ? (
                <Card divided title={l('Android gezinme', 'Android navigation')} description={l('Android’e özgü isteğe bağlı davranışlar.', 'Optional Android-specific behaviors.')}>
                    <SwitchRow title={l('Tam ekrandan sağa kaydırınca menüyü aç', 'Open menu with a full-screen right swipe')} value={Boolean(settings.fullScreenNavigationDrawer)} onValueChange={(value) => updateSetting('fullScreenNavigationDrawer', value)} />
                    <SwitchRow title={l('Geri/çıkış için iki kez geri bas', 'Press back twice to go back/exit')} value={Boolean(settings.doubleBackToExit)} onValueChange={(value) => updateSetting('doubleBackToExit', value)} />
                </Card>
            ) : null}
            <Button
                variant="secondary"
                icon={<RestoreIcon color={colors.textPrimary} size={20} styles={styles} />}
                label={l('Varsayılan ayarlara dön', 'Restore default settings')}
                onPress={handleResetSettings}
            />
        </>
    ), [colors, handleResetSettings, l, settings, styles, updateSetting, setting]);

    return {
        renderGeneral,
    };
}

export type GeneralSettings = ReturnType<typeof useGeneralSettings>;
