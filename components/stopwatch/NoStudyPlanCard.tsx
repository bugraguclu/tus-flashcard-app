import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { ClockIcon } from './StopwatchIcons';
import { timelineStyles } from './timelineStyles';
import { ChevronRightIcon } from '../ui/icons';
import { Button } from '../ui/Button';

interface NoStudyPlanCardProps {
    /** Whether the learner has plans for other days; then today only has none. */
    hasPlans: boolean;
    /** Opens the "Çalışma Planlama" wizard, or the plans when there are some. */
    onPress: () => void;
}

/**
 * Today's timeline entry while no plan falls on today, as TUSBuddy shows it: a red clock on the
 * line and a card that says so, with a button that creates a plan — or, when the learner has
 * plans for other days, opens them.
 */
function NoStudyPlanCard({ hasPlans, onPress }: NoStudyPlanCardProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const styles = timelineStyles(colors);

    return (
        <View style={styles.row}>
            <View style={styles.gutter}>
                <View style={styles.line} />
                <View style={[styles.nodeSlot, { pointerEvents: 'none' }]}>
                    <View style={styles.node}>
                        <ClockIcon color={colors.danger} size={18} />
                    </View>
                </View>
            </View>
            <View style={styles.column}>
                <View style={[styles.card, local.card]}>
                    <View style={local.titleRow}>
                        <Text style={[local.title, { color: colors.textPrimary }]} accessibilityRole="header">
                            {hasPlans ? l('Bugün için planın yok', 'Nothing planned for today') : l('Çalışma planın yok', 'You have no study plan')}
                        </Text>
                        <Button
                            variant="plain"
                            label={hasPlans ? l('Planlar', 'Plans') : l('Oluştur', 'Create')}
                            trailingIcon={<ChevronRightIcon color={colors.accent} size={16} />}
                            onPress={onPress}
                            accessibilityLabel={hasPlans ? l('Çalışma planlarını aç', 'Open the study plans') : l('Çalışma planı oluştur', 'Create a study plan')}
                            style={local.button}
                        />
                    </View>
                    <Text style={[local.hint, { color: colors.textSecondary }]}>
                        {hasPlans
                            ? l('Planlarına bugün için bir çalışma ekleyebilirsin.', 'You can add a session for today to your plans.')
                            : l(
                                'Çalışma planı oluştur, hangi gün ne çalışacağını TusAnkim söylesin.',
                                'Create a study plan and let TusAnkim tell you what to study each day.',
                            )}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const local = StyleSheet.create({
    card: { flexDirection: 'column', gap: Spacing.xs },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1, fontSize: FontSize.md, fontWeight: '600' },
    // The kit's text button; its boxless hit area overlaps the card's padding.
    button: { marginRight: -Spacing.md, marginVertical: -Spacing.md },
    // In a browser, clear of the focus ring around that button.
    hint: { fontSize: FontSize.sm, lineHeight: 18, marginTop: Platform.OS === 'web' ? Spacing.xs : 0 },
});

export default React.memo(NoStudyPlanCard);
