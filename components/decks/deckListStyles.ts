import { Platform, StyleSheet } from 'react-native';
import { FontSize, Spacing, type ColorScheme } from '../../constants/theme';
import { DISABLED_OPACITY, Radius, Shadow, Type } from '../ui/tokens';

/** The deck list's styles, shared by the pieces it is drawn from. */
export function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
    // The deck list is one white table under a white header, like a printed contents page:
    // separators and the count colours carry the structure, not tinted panels.
    container: { flex: 1, backgroundColor: colors.bgCard },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: Spacing.lg,
        paddingRight: Spacing.sm,
        paddingVertical: Spacing.sm,
        backgroundColor: colors.bgCard,
    },
    title: { fontSize: FontSize.xxl, fontWeight: '600', color: colors.textPrimary },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },

    listWrap: { flex: 1, position: 'relative' },
    deckList: { flex: 1 },
    deckRow: {
        position: 'relative',
        flexDirection: 'row',
        // Every control is 44 pt tall, so this is centring for a one-line row; when the counts
        // wrap under a long name, the chevron and buttons stay level with the name.
        alignItems: 'flex-start',
        paddingVertical: 4,
        paddingRight: Spacing.xs,
        backgroundColor: colors.bgCard,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
    },
    deckRowLast: { borderBottomWidth: 0 },
    deckNameRow: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
    lockedDeckCard: {
        flexDirection: 'row',
        alignItems: 'center',
        // Tight enough that "9.575 kart · 12 ders · 106 alt deste" stays on one line at 390 pt.
        marginHorizontal: Spacing.md,
        marginTop: Spacing.md,
        marginBottom: Spacing.sm,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.md,
        backgroundColor: colors.bgCard,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: Radius.card,
        minHeight: 72,
    },
    // The lock on its own, in a 36-point column; no tinted square behind it.
    // Large text on a narrow window: "Ücretsiz aç" goes under the copy, in line with it.
    lockedDeckCardWrapped: { flexWrap: 'wrap', alignItems: 'flex-start' },
    lockedDeckPriceBelow: { width: '100%', paddingLeft: 36 + Spacing.sm, paddingTop: Spacing.sm },
    lockedDeckIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    lockedDeckCopy: { flex: 1, marginHorizontal: Spacing.sm },
    lockedDeckName: { fontSize: FontSize.md, fontWeight: '600', color: colors.textPrimary },
    lockedDeckMeta: { fontSize: FontSize.sm, color: colors.textMuted, marginTop: Spacing.xxs },
    // The row's call to action as accent text with a chevron, not a filled pill.
    lockedDeckPricePill: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    lockedDeckPriceText: { color: colors.accent, fontSize: FontSize.sm, fontWeight: '600' },
    deckRowPressed: { backgroundColor: colors.rowPressed },
    deckRowDragging: { opacity: 0.22, transform: [{ scale: 0.99 }] },
    deckRowDropTarget: {
        backgroundColor: colors.accentLight,
        transform: [{ scale: 1.006 }],
    },
    deckDropLabel: {
        position: 'absolute',
        left: 42,
        right: 52,
        zIndex: 8,
        alignItems: 'flex-start',
    },
    deckDropLabelBefore: { top: -18 },
    deckDropLabelAfter: { bottom: -18 },
    deckDropLabelText: {
        maxWidth: '100%',
        overflow: 'hidden',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: Radius.control,
        backgroundColor: colors.accent,
        color: colors.onAccent,
        fontSize: FontSize.xs,
        fontWeight: '600',
    },
    deckInsideDropBadge: {
        position: 'absolute',
        left: 42,
        right: 52,
        top: 4,
        zIndex: 8,
        alignItems: 'flex-start',
    },
    deckInsideDropBadgeText: {
        maxWidth: '100%',
        overflow: 'hidden',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: Radius.control,
        backgroundColor: colors.accent,
        color: colors.onAccent,
        fontSize: FontSize.xs,
        fontWeight: '600',
    },
    expandBtn: { width: 34, height: undefined, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    // The name and its counts share a wrapping line: a name that does not fit beside the
    // counts gets the whole width (a word is never broken) and the counts move under it.
    // The name must not shrink: Yoga would rather narrow it than wrap the counts, which breaks
    // words on iPhone; maxWidth keeps a name longer than the row inside it instead.
    deckMain: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
    // Padding rather than margin: the browser adds a margin on top of maxWidth.
    deckNameTouchable: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto', maxWidth: '100%', paddingLeft: Spacing.xxs, minHeight: 44, justifyContent: 'center' },
    deckName: { flexShrink: 1, fontSize: FontSize.md, fontWeight: '500', color: colors.textPrimary },
    deckNameFiltered: { color: colors.info, fontStyle: 'italic' },
    // A line of its own under the name and counts: the wrapping row puts a full-width child below.
    deckHint: { width: '100%', paddingLeft: Spacing.xxs, paddingBottom: Spacing.xxs, fontSize: FontSize.sm, color: colors.textMuted },
    dragHandle: {
        width: 44,
        height: 44,
        borderRadius: Radius.control,
        alignItems: 'center',
        justifyContent: 'center',
        // A phone browser would otherwise claim the drag as a page scroll before the row moves.
        ...(Platform.OS === 'web' ? ({ cursor: 'grab', touchAction: 'none' } as object) : null),
    },
    dragHandleActive: { backgroundColor: colors.accentLight, transform: [{ scale: 1.08 }] },
    dragHandleDisabled: { opacity: DISABLED_OPACITY },

    rootDropZone: {
        position: 'absolute',
        top: -64,
        left: Spacing.md,
        right: Spacing.md,
        minHeight: 58,
        zIndex: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.accent,
        borderRadius: Radius.inset,
        backgroundColor: colors.bgCard,
        ...Shadow.floating,
    },
    rootDropZoneActive: {
        borderStyle: 'solid',
        backgroundColor: colors.accent,
        transform: [{ scale: 1.015 }],
    },
    rootDropZoneLabel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    rootDropZoneText: { color: colors.accent, fontSize: FontSize.sm, fontWeight: '600' },
    rootDropZoneTextActive: { color: colors.onAccent },
    mobileDragPreview: {
        position: 'absolute',
        top: 0,
        left: Spacing.lg,
        right: Spacing.lg,
        zIndex: 30,
        minHeight: 58,
        justifyContent: 'center',
        paddingHorizontal: Spacing.md,
        paddingVertical: 8,
        backgroundColor: colors.bgCard,
        borderWidth: 2,
        borderColor: colors.accent,
        borderRadius: Radius.inset,
        ...Shadow.floating,
    },
    mobileDragPreviewTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs + 2 },
    mobileDragPreviewTitle: { flex: 1, color: colors.textPrimary, fontSize: FontSize.md, fontWeight: '600' },
    mobileDragPreviewHint: {
        marginTop: 4,
        color: colors.accent,
        fontSize: FontSize.sm,
        fontWeight: '600',
    },
    mobileDragPreviewHintOrder: { color: colors.textSecondary },

    dragBanner: {
        position: 'absolute',
        bottom: 16,
        left: 16,
        right: 16,
        backgroundColor: colors.accent,
        borderRadius: Radius.inset,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        ...Shadow.floating,
    },
    dragBannerText: { color: colors.onAccent, fontWeight: '500', textAlign: 'center' },

    // The deck dialogs and the description sheet.
    dialogField: { gap: Spacing.xs },
    dialogFieldLabel: { ...Type.caption, fontWeight: '500', color: colors.textSecondary },
    descriptionInput: { minHeight: 150 },
    // A switch row set in a dialog or a sheet lines up with the fields there, not a card's inset.
    inlineRow: { paddingHorizontal: 0 },
    sheetForm: { gap: Spacing.md },
    sheetActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: Spacing.sm },
    });
}

export type DeckListStyles = ReturnType<typeof createStyles>;
