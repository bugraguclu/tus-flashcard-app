import { StyleSheet } from 'react-native';
import { FontSize, Spacing, type ColorScheme } from '../../constants/theme';
import { Radius } from '../ui/tokens';

/**
 * Styles the browser's note tools add inside the kit's dialog (components/ui/Dialog.tsx): the
 * field selector, notices, progress and the duplicate groups.
 */
export function createNoteToolStyles(colors: ColorScheme) {
    return StyleSheet.create({
        body: { flexGrow: 0, flexShrink: 1 },
        // A field's label keeps clear of the field above it.
        nextLabel: { marginTop: Spacing.md },
        label: { marginBottom: Spacing.xs },
        // The select row sits in the dialog's own padding, not a card's inset.
        selectRow: { paddingHorizontal: 0 },
        selectList: {
            maxHeight: 220,
            backgroundColor: colors.bgSecondary,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: Radius.inset,
        },
        notice: { marginTop: Spacing.sm, color: colors.textSecondary, fontSize: FontSize.sm, lineHeight: 19 },
        noticeError: { color: colors.danger },
        hint: { marginTop: Spacing.xs, color: colors.textMuted, fontSize: FontSize.xs, lineHeight: 17 },
        busyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md },
        busyText: { flex: 1, color: colors.textSecondary, fontSize: FontSize.sm },
        searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
        searchInput: { flex: 1 },
        resultSummary: { marginTop: Spacing.md, color: colors.textPrimary, fontSize: FontSize.sm, fontWeight: '600' },
        groupList: { flexGrow: 0, flexShrink: 1, marginTop: Spacing.xs },
        groupRow: {
            // The dialog's own padding is the row's.
            paddingHorizontal: 0,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.borderLight,
        },
        // How many notes share it: small, so the question keeps the room.
        groupCount: { fontSize: FontSize.xs },
        // The shared value is a whole question: body text, so two lines hold more of it.
        groupValue: { fontWeight: '400', fontSize: FontSize.sm, lineHeight: 19 },
    });
}

export type NoteToolStyles = ReturnType<typeof createNoteToolStyles>;
