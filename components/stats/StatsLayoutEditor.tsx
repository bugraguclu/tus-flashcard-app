import React from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { Button, IconButton } from '../ui/Button';
import { Card } from '../ui/Card';
import { SegmentedControl } from '../ui/Choice';
import { Notice } from '../ui/Feedback';
import { AppSwitch } from '../ui/Rows';
import { ArrowDownIcon, ArrowUpIcon } from '../ui/icons';
import { Type } from '../ui/tokens';
import type { StatsColumnCount, StatsLayoutConfig } from '../../lib/statsLayout';
import type { StatsSectionId } from '../../lib/statsSectionPriority';

/**
 * Statistics › Düzenle: every section as one short row, in the order it will be drawn, so the whole
 * page can be rearranged without scrolling past its charts. Save and Cancel are in the header,
 * which stays in view.
 */
export function StatsLayoutEditor({ layout, titleOf, canChooseColumns, onChangeColumns, onMove, onToggle, canReset, onReset, error, disabled = false }: {
    layout: StatsLayoutConfig;
    titleOf: (id: StatsSectionId) => string;
    /** Two columns only fit a wide window: a computer, or an iPad on its side. */
    canChooseColumns: boolean;
    onChangeColumns: (columns: StatsColumnCount) => void;
    onMove: (id: StatsSectionId, delta: -1 | 1) => void;
    onToggle: (id: StatsSectionId) => void;
    canReset: boolean;
    onReset: () => void;
    /** Why the last save did not go through. */
    error?: string;
    /** While a save is being written. */
    disabled?: boolean;
}) {
    const { l } = useI18n();
    const visibleCount = layout.order.length - layout.hidden.length;
    return (
        <View style={styles.editor}>
            {error ? <Notice tone="danger"><Text accessibilityRole="alert">{error}</Text></Notice> : null}
            {canChooseColumns ? (
                <SegmentedControl
                    options={[{ value: '1', label: l('1 sütun', '1 column') }, { value: '2', label: l('2 sütun', '2 columns') }]}
                    value={String(layout.columns)}
                    onChange={(value) => onChangeColumns(value === '2' ? 2 : 1)}
                    accessibilityLabel={l('Sütun düzeni', 'Column layout')}
                />
            ) : null}
            <Card
                divided
                title={l('Bölüm düzenini özelleştir', 'Customize sections')}
                description={l('Oklarla sırala, anahtarla göster veya gizle.', 'Use the arrows to reorder and the switch to show or hide.')}
            >
                {layout.order.map((id, index) => (
                    <SectionRow
                        key={id}
                        title={titleOf(id)}
                        index={index}
                        total={layout.order.length}
                        hidden={layout.hidden.includes(id)}
                        canHide={visibleCount > 1}
                        disabled={disabled}
                        onMove={(delta) => onMove(id, delta)}
                        onToggle={() => onToggle(id)}
                    />
                ))}
            </Card>
            <Button variant="secondary" label={l('Varsayılana dön', 'Reset defaults')} onPress={onReset} disabled={!canReset || disabled} />
        </View>
    );
}

function SectionRow({ title, index, total, hidden, canHide, disabled, onMove, onToggle }: {
    title: string;
    index: number;
    total: number;
    hidden: boolean;
    canHide: boolean;
    disabled: boolean;
    onMove: (delta: -1 | 1) => void;
    onToggle: () => void;
}) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const cramped = useCrampedText();
    const move = (delta: -1 | 1) => {
        const target = index + delta;
        if (disabled || target < 0 || target >= total) return;
        onMove(delta);
        // The row moves under the finger without a word; VoiceOver hears where it went.
        if (Platform.OS !== 'web') {
            AccessibilityInfo.announceForAccessibility(l(`${title}, ${target + 1} / ${total}`, `${title}, ${target + 1} of ${total}`));
        }
    };
    // With a keyboard, the arrow keys move the focused row.
    const keyboard = Platform.OS === 'web' ? {
        tabIndex: 0,
        onKeyDown: (event: { key: string; target: unknown; currentTarget: unknown; preventDefault: () => void }) => {
            if (event.target !== event.currentTarget) return;
            const delta = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : null;
            if (delta === null) return;
            event.preventDefault();
            move(delta);
        },
    } as object : {};
    return (
        <View {...keyboard} style={[styles.row, cramped && styles.rowWrapped]} accessibilityLabel={l(`${title}, ${index + 1} / ${total}`, `${title}, ${index + 1} of ${total}`)}>
            <Text style={[Type.rowTitle, cramped ? styles.titleAbove : styles.title, { color: hidden ? colors.textMuted : colors.textPrimary }]} numberOfLines={2}>{title}</Text>
            <IconButton accessibilityLabel={l(`${title} bölümünü yukarı taşı`, `Move ${title} up`)} onPress={() => move(-1)} disabled={disabled || index === 0}>
                <ArrowUpIcon color={colors.textSecondary} />
            </IconButton>
            <IconButton accessibilityLabel={l(`${title} bölümünü aşağı taşı`, `Move ${title} down`)} onPress={() => move(1)} disabled={disabled || index === total - 1}>
                <ArrowDownIcon color={colors.textSecondary} />
            </IconButton>
            {/* The last section left showing cannot be hidden: the page would be blank. */}
            <AppSwitch
                value={!hidden}
                onValueChange={onToggle}
                disabled={disabled || (!hidden && !canHide)}
                accessibilityLabel={l(`${title} bölümünü göster`, `Show ${title}`)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    editor: { gap: Spacing.md },
    row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingLeft: Spacing.lg, paddingRight: Spacing.lg },
    title: { flex: 1, minWidth: 0 },
    // Large text on a narrow window: the name has the line, its controls sit under it.
    rowWrapped: { flexWrap: 'wrap', justifyContent: 'flex-end', paddingVertical: Spacing.sm },
    titleAbove: { width: '100%' },
});
