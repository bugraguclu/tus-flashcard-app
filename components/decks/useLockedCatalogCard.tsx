import type { ImperativeRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useCrampedText } from '../../hooks/useCrampedText';
import { BKA_CATALOG_DEFAULT_ROOT_DECK } from '../../lib/bkaCatalog';
import { BKA_MANIFEST } from '../../lib/bkaManifest';
import { formatCount } from '../../lib/i18n';
import { Text } from '../AppText';
import LockGlyph from '../LockGlyph';
import { ChevronRightIcon } from '../ui/icons';
import type { DeckListStyles } from './deckListStyles';

interface LockedCatalogCardInput {
    styles: DeckListStyles;
    router: ImperativeRouter;
    l: (turkish: string, english: string) => string;
    catalogInstalling: boolean;
    colors: ColorScheme;
}

/**
 * The free catalog's row, shown where its deck would be until it is installed.
 */
export function useLockedCatalogCard({ styles, router, l, catalogInstalling, colors }: LockedCatalogCardInput) {
    const cramped = useCrampedText();
    /**
     * The optional catalog appears in the deck list exactly where a deck would, with its real
     * size and a clear free-unlock action instead of an ad banner above the tree.
     */
    const renderLockedCatalogCard = useCallback(() => (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[styles.lockedDeckCard, cramped && styles.lockedDeckCardWrapped]}
            onPress={() => router.push('/catalog' as any)}
            accessibilityRole="button"
            accessibilityLabel={l(
                `${BKA_CATALOG_DEFAULT_ROOT_DECK} hazır kart paketi, ${formatCount(BKA_MANIFEST.totals.cards, 'tr')} kart. Ücretsiz kurmak için dokun.`,
                `${BKA_CATALOG_DEFAULT_ROOT_DECK} ready-made card pack, ${formatCount(BKA_MANIFEST.totals.cards, 'en')} cards. Tap to install it for free.`,
            )}
        >
            <View style={styles.lockedDeckIcon}>
                {catalogInstalling
                    ? <ActivityIndicator size="small" color={colors.accent} />
                    : <LockGlyph color={colors.accent} size={20} />}
            </View>
            <View style={styles.lockedDeckCopy}>
                <Text style={styles.lockedDeckName} numberOfLines={cramped ? undefined : 1}>{BKA_CATALOG_DEFAULT_ROOT_DECK}</Text>
                <Text style={styles.lockedDeckMeta} numberOfLines={cramped ? undefined : 2}>
                    {catalogInstalling
                        ? l('Kartlar kuruluyor…', 'Installing cards…')
                        : l(
                            `${formatCount(BKA_MANIFEST.totals.cards, 'tr')} kart · ${BKA_MANIFEST.totals.courses} ders · ${BKA_MANIFEST.totals.topics} alt deste`,
                            `${formatCount(BKA_MANIFEST.totals.cards, 'en')} cards · ${BKA_MANIFEST.totals.courses} courses · ${BKA_MANIFEST.totals.topics} subdecks`,
                        )}
                </Text>
            </View>
            {!catalogInstalling && (
                <View style={[styles.lockedDeckPricePill, cramped && styles.lockedDeckPriceBelow]}>
                    <Text style={styles.lockedDeckPriceText}>{l('Ücretsiz aç', 'Unlock free')}</Text>
                    <ChevronRightIcon color={colors.accent} size={16} />
                </View>
            )}
        </TouchableOpacity>
    ), [catalogInstalling, colors.accent, cramped, l, router, styles]);

    return {
        renderLockedCatalogCard,
    };
}

export type LockedCatalogCard = ReturnType<typeof useLockedCatalogCard>;
