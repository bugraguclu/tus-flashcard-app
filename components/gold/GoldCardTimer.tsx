import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../AppText';
import { useCatalogStatus } from '../../contexts/AppContext';
import { useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { formatGoldRemaining, spokenGoldRemaining } from '../../lib/goldFormat';
import { Type } from '../ui/tokens';

/**
 * The card hours left on a free Gold-week catalog card, as one quiet line beside the card's
 * topic (docs/DENEME_VE_DAVET.md). Shown only on catalog cards while the hours run; a purchase or
 * the learner's own cards show nothing.
 */
export default function GoldCardTimer({ owner }: { owner: { catalogPack?: string } | null | undefined }) {
    const colors = useThemeColors();
    const { l } = useI18n();
    const { catalogAccess } = useCatalogStatus();
    const gold = catalogAccess.access === 'gold' ? catalogAccess.gold : null;
    if (!owner?.catalogPack || !gold?.cardsOpen) return null;
    const left = gold.cardMinutesLeft * 60_000;
    return (
        <Text
            style={[styles.text, { color: colors.textMuted }]}
            numberOfLines={1}
            accessibilityLabel={l(
                `Ücretsiz deneme, kartlar için ${spokenGoldRemaining(left, l)} kaldı`,
                `Free trial, ${spokenGoldRemaining(left, l)} left for the cards`,
            )}
        >
            {l(`Deneme · ${formatGoldRemaining(left, l)}`, `Trial · ${formatGoldRemaining(left, l)}`)}
        </Text>
    );
}

const styles = StyleSheet.create({
    text: {
        ...Type.caption,
        flexShrink: 0,
        fontVariant: ['tabular-nums'],
    },
});
