import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Animated,
    Keyboard,
    Platform,
    ScrollView,
    type StyleProp,
    TouchableWithoutFeedback,
    useWindowDimensions,
    View,
    type ViewStyle,
} from 'react-native';
import { useLayoutTextScale } from '../AppText';
import { type TapSide, type GesturePickerTarget } from './settingsRows';
import { createSettingsStyles as createStyles } from './settingsStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useThemeColors } from '../../constants/theme';
import { searchSettingsCategories, settingToOpen } from '../../lib/settingsSearch';
import { settingsCategories, type SettingsSectionId } from './settingsCategories';
import { useSettingsDraft } from './SettingsDraft';
import { useAppSettingsActions, useCatalogStatus, useCollectionInvalidation } from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import type {
    KeyBindings,
} from '../../lib/types';
import GearGlyph from '../GearGlyph';
import CardsGlyph from '../CardsGlyph';
import BrainGlyph from '../BrainGlyph';
import BellGlyph from '../BellGlyph';
import HandTapGlyph from '../HandTapGlyph';
import AccessibilityGlyph from '../AccessibilityGlyph';
import ArchiveBoxGlyph from '../ArchiveBoxGlyph';
import InfoCircleGlyph from '../InfoCircleGlyph';
import ScreenHeader, { LargeTitle } from '../ScreenHeader';
import { useCollapsingTitle } from '../../hooks/useCollapsingTitle';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState, LoadingState } from '../ui/Feedback';
import { SearchField } from '../ui/Fields';
import AccountSettingsRow from '../account/AccountSettingsRow';
import InviteSettingsRow from '../gold/InviteSettingsRow';
import { ListRow } from '../ui/Rows';
import { CheckIcon } from '../ui/icons';
import { DATA_EXPORT_ROUTE, DATA_IMPORT_ROUTE } from '../../lib/dataManagementRoutes';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import { useSuccessPulse } from '../../hooks/useSuccessPulse';

import { useSettingsLabels } from './useSettingsLabels';
import { useStudyNotificationSetting } from './useStudyNotificationSetting';
import { useSettingsMaintenance } from './useSettingsMaintenance';
import { useGeneralSettings } from './useGeneralSettings';
import { useStudySettings } from './useStudySettings';
import { useControlsSettings } from './useControlsSettings';
import { useDataSettings } from './useDataSettings';
import { SettingsDialogs } from './SettingsDialogs';
import { SettingFocusProvider } from './SettingAnchor';
import { StudyScreenPreview } from './StudyScreenPreview';
import { KEYBOARD_DISMISS_MODE } from '../../lib/keyboardDismiss';

type SectionId = SettingsSectionId;

function CategoryGlyph({ id, color }: { id: SectionId; color: string }) {
    switch (id) {
        case 'general':
            return <GearGlyph color={color} size={22} />;
        case 'newStudy':
            return <CardsGlyph color={color} size={22} />;
        case 'reviewing':
            return <BrainGlyph color={color} size={22} />;
        case 'notifications':
            return <BellGlyph color={color} size={22} />;
        case 'controls':
            return <HandTapGlyph color={color} size={22} />;
        case 'accessibility':
            return <AccessibilityGlyph color={color} size={22} />;
        case 'data':
            return <ArchiveBoxGlyph color={color} size={22} />;
        case 'about':
            return <InfoCircleGlyph color={color} size={22} />;
        default:
            return <GearGlyph color={color} size={22} />;
    }
}


type MemoizedSectionProps = { render: () => React.ReactNode };

const GeneralSettingsSection = React.memo(function GeneralSettingsSection({ render }: MemoizedSectionProps) {
    return <>{render()}</>;
});

const ReviewingSettingsSection = React.memo(function ReviewingSettingsSection({ render }: MemoizedSectionProps) {
    return <>{render()}</>;
});

const ControlsSettingsSection = React.memo(function ControlsSettingsSection({ render }: MemoizedSectionProps) {
    return <>{render()}</>;
});

const DataManagementSettingsSection = React.memo(function DataManagementSettingsSection({ render }: MemoizedSectionProps) {
    return <>{render()}</>;
});

/**
 * One page of Settings: the category list (`section` null) or a category. Each is a screen of its
 * own in the Settings stack, so the back swipe on a category returns to the list; the draft they
 * edit is shared through `SettingsDraftProvider`.
 */
export default function SettingsScreen({ section: activeSection, focusSetting: setting }: { section: SectionId | null; focusSetting?: string }) {
    const router = useRouter();
    const scrollRef = useRef<ScrollView>(null);
    const { refreshSettings: refreshData } = useAppSettingsActions();
    const { invalidateCollection, markSchedulingStale } = useCollectionInvalidation();
    const { refreshCatalogAccess } = useCatalogStatus();
    const { t, l } = useI18n();
    const colors = useThemeColors();
    const collapsing = useCollapsingTitle();
    const textScale = useLayoutTextScale();
    const { width, height } = useWindowDimensions();
    const styles = useMemo(() => createStyles(colors, textScale, width), [colors, textScale, width]);
    const {
        settings,
        setSettings,
        updateSettings,
        updateSetting,
        markSaved,
        loading,
        saving,
        isDirty,
        showSaved,
        showSavedState,
        save: handleSaveSettings,
        showingPage,
    } = useSettingsDraft();
    useFocusEffect(useCallback(() => { showingPage(activeSection); }, [activeSection, showingPage]));
    const [search, setSearch] = useState('');
    const [controlsHelpVisible, setControlsHelpVisible] = useState(false);
    const [gesturePickerTarget, setGesturePickerTarget] = useState<GesturePickerTarget | null>(null);
    const [tapSide, setTapSide] = useState<TapSide>('question');
    const [notificationThresholdPickerVisible, setNotificationThresholdPickerVisible] = useState(false);
    const [maintenanceAction, setMaintenanceAction] = useState<'check' | 'audit' | 'optimize' | 'reset' | null>(null);
    // "✓ Kaydedildi" confirms the save with a single beat as it appears.
    const savedPulse = useSuccessPulse(showSaved);

    const labels = useSettingsLabels({ l });

    const handleKeyBindingsChange = useCallback((bindings: KeyBindings) => {
        updateSetting('keyBindings', bindings);
    }, [updateSetting]);

    // A category is a page of its own, so the back swipe returns to this list where it was.
    // A result of the search opens the page on the setting it found.
    const openSection = useCallback((section: SectionId, focus?: string) => {
        Keyboard.dismiss();
        router.push(`/settings/${section}${focus ? `?setting=${encodeURIComponent(focus)}` : ''}` as any);
    }, [router]);

    // iOS 26 makes a rightward drag anywhere on a screen a back swipe, and decides so as the
    // finger lands, before a slider here can claim it. Pages with a slider (text size,
    // swipe sensitivity) keep only the edge swipe; every other page gets the platform default.
    const navigation = useNavigation();
    const pageHasSlider = activeSection === 'general' || activeSection === 'controls';
    useEffect(() => {
        if (Platform.OS !== 'ios') return;
        navigation.setOptions({ fullScreenGestureEnabled: pageHasSlider ? false : undefined });
    }, [navigation, pageHasSlider]);

    const reminder = useStudyNotificationSetting({ settings, l, updateSetting, updateSettings, t, setNotificationThresholdPickerVisible });

    const categories = useMemo(() => settingsCategories(l), [l]);

    const activeCategory = categories.find((item) => item.id === activeSection) ?? null;
    const searchResults = useMemo(() => searchSettingsCategories(categories, search), [categories, search]);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
            return;
        }
        router.replace('/decks' as any);
    };

    const handleExport = useCallback(() => router.push(DATA_EXPORT_ROUTE), [router]);
    const handleImport = useCallback(() => router.push(DATA_IMPORT_ROUTE), [router]);

    const maintenance = useSettingsMaintenance({
        l, maintenanceAction, setMaintenanceAction, invalidateCollection, setSettings, markSaved,
        refreshData, markSchedulingStale, showSavedState, refreshCatalogAccess, t,
    });

    const generalSettings = useGeneralSettings({
        maintenance, l, settings, updateSetting, styles, colors,
    });
    const { renderGeneral } = generalSettings;

    const studySettings = useStudySettings({
        reminder, labels, l, settings, updateSetting, styles, setNotificationThresholdPickerVisible,
    });
    const { renderNewStudy, renderReviewing, renderNotifications } = studySettings;

    const controlsSettings = useControlsSettings({
        labels, settings, updateSettings, l, setControlsHelpVisible, styles, tapSide, setTapSide,
        setGesturePickerTarget, colors, updateSetting, handleKeyBindingsChange,
    });
    const { renderControls } = controlsSettings;

    const dataSettings = useDataSettings({
        maintenance, l, settings, updateSetting, styles, colors, router, handleExport, handleImport,
        maintenanceAction,
    });
    const { renderAccessibility, renderData, renderAbout } = dataSettings;

    const renderActiveSection = () => {
        switch (activeSection) {
            case 'general': return <GeneralSettingsSection render={renderGeneral} />;
            case 'newStudy': return renderNewStudy();
            case 'reviewing': return <ReviewingSettingsSection render={renderReviewing} />;
            case 'notifications': return renderNotifications();
            case 'controls': return <ControlsSettingsSection render={renderControls} />;
            case 'accessibility': return renderAccessibility();
            case 'data': return <DataManagementSettingsSection render={renderData} />;
            case 'about': return renderAbout();
            default: return null;
        }
    };

    // The two pages that change how a card is shown carry a small study screen. It stays in place
    // above the settings, so each change is seen as it is made; on a short window or at a large
    // text size it scrolls with them instead of taking half the page.
    const preview = activeSection === 'newStudy' || activeSection === 'accessibility'
        ? <StudyScreenPreview settings={settings} showImage={activeSection === 'accessibility'} />
        : null;
    const previewPinned = height >= 700 && textScale <= 1.3;
    // A pinned preview would come between the header and a large title, so there the header keeps its own.
    const largeTitle = !(preview && previewPinned);

    if (loading) {
        return <SafeAreaView style={styles.container}><LoadingState style={styles.loading} /></SafeAreaView>;
    }

    return (
        <KeyboardDismissArea>
        <SafeAreaView style={styles.container}>
            <ScreenHeader
                collapse={largeTitle ? collapsing.header : undefined}
                title={activeCategory?.title ?? l('Ayarlar', 'Settings')}
                backAccessibilityLabel={activeSection ? l('Ayarlara dön', 'Back to settings') : l('Geri dön', 'Go back')}
                onBack={handleBack}
                actions={activeSection || isDirty ? (
                    // "Kaydedildi" confirms the save with a single beat; the pulse sits on a wrapper,
                    // since the browser's TouchableOpacity is not animated.
                    <Animated.View style={{ transform: [{ scale: savedPulse }] }}>
                        <Button
                            size="compact"
                            variant="plain"
                            tone={showSaved ? 'muted' : undefined}
                            icon={showSaved ? <CheckIcon color={colors.success} size={16} /> : undefined}
                            label={showSaved ? l('Kaydedildi', 'Saved') : l('Kaydet', 'Save')}
                            numberOfLines={1}
                            onPress={handleSaveSettings}
                            disabled={!isDirty && !showSaved}
                            busy={saving}
                            accessibilityLabel={showSaved ? l('Ayarlar kaydedildi', 'Settings saved') : l('Ayarları kaydet', 'Save settings')}
                            style={styles.headerSaveButton}
                        />
                    </Animated.View>
                ) : undefined}
            />
            {preview && previewPinned ? <PinnedPreview style={styles.pinnedPreview}>{preview}</PinnedPreview> : null}
            <Animated.ScrollView {...collapsing.scrollProps}
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                contentInsetAdjustmentBehavior="never"
                automaticallyAdjustContentInsets={false}
                automaticallyAdjustKeyboardInsets={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={KEYBOARD_DISMISS_MODE}
            >
                {largeTitle ? <LargeTitle title={activeCategory?.title ?? l('Ayarlar', 'Settings')} onLayout={collapsing.onLargeTitleLayout} /> : null}
                {activeSection && activeCategory ? (
                    <SettingFocusProvider target={setting} scrollRef={scrollRef} style={styles.sections}>
                        {preview && !previewPinned ? preview : null}
                        {renderActiveSection()}
                    </SettingFocusProvider>
                ) : (
                    <>
                        <AccountSettingsRow />
                        <InviteSettingsRow />
                        <SearchField
                            value={search}
                            onChangeText={setSearch}
                            placeholder={l('Ara…', 'Search…')}
                            accessibilityLabel={l('Ayarlarda ara', 'Search settings')}
                            clearLabel={l('Aramayı temizle', 'Clear search')}
                            autoCapitalize="none"
                        />
                        {searchResults.length > 0 ? (
                            <Card divided>
                                {searchResults.map((result) => {
                                    const { category, matchedSettings } = result;
                                    // A match on a single setting names it, so the row says where the setting is.
                                    const detail = matchedSettings.length > 0 ? matchedSettings.join(' • ') : category.summary;
                                    return (
                                        <ListRow
                                            key={category.id}
                                            icon={<CategoryGlyph id={category.id} color={colors.accent} />}
                                            title={category.title}
                                            // At a large text size the contents wrap; a no-break space keeps each
                                            // separator with the heading after it, so no line ends on a bullet.
                                            summary={detail.replaceAll(' • ', ' •\u00A0')}
                                            onPress={() => openSection(category.id, settingToOpen(result, search))}
                                            accessibilityLabel={category.title}
                                            accessibilityHint={detail}
                                        />
                                    );
                                })}
                            </Card>
                        ) : (
                            <EmptyState
                                body={l(
                                    'Eşleşen ayar bulunamadı. Bir ayarın veya kategorinin adıyla ara; örneğin “bildirim” veya “zaman kutusu”.',
                                    'No matching settings found. Search by the name of a setting or a category, for example “notification” or “timebox”.',
                                )}
                            />
                        )}
                    </>
                )}
            </Animated.ScrollView>
            <SettingsDialogs
                labels={labels}
                reminder={reminder}
                controlsHelpVisible={controlsHelpVisible}
                setControlsHelpVisible={setControlsHelpVisible}
                l={l}
                styles={styles}
                settings={settings}
                colors={colors}
                gesturePickerTarget={gesturePickerTarget}
                setGesturePickerTarget={setGesturePickerTarget}
                updateSetting={updateSetting}
                notificationThresholdPickerVisible={notificationThresholdPickerVisible}
                setNotificationThresholdPickerVisible={setNotificationThresholdPickerVisible}
            />
        </SafeAreaView>
        </KeyboardDismissArea>
    );
}

/**
 * The bar that keeps the preview above the scrolling settings. It makes way while a number is
 * typed: the keyboard needs the room, and without the preview the field moves up, clear of it.
 */
function PinnedPreview({ style, children }: { style: StyleProp<ViewStyle>; children: React.ReactNode }) {
    return useKeyboardVisible() ? null : <View style={style}>{children}</View>;
}

/**
 * Closes the iPhone keyboard when the learner taps outside a field. On web the same press also
 * fires for the click that focuses a field and would blur it at once, so the web build leaves it out.
 */
function KeyboardDismissArea({ children }: { children: React.ReactElement }) {
    if (Platform.OS === 'web') return children;
    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            {children}
        </TouchableWithoutFeedback>
    );
}
