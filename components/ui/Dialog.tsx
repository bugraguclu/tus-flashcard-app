import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { Text, TextScaleCap } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useI18n } from '../../hooks/useI18n';
import { useLeavingModalTouches } from '../../hooks/useLeavingModalTouches';
import { DialogActionRowProvider } from './actionRow';
import { CloseButton } from './Button';
import { DismissLayer } from './DismissLayer';
import { Radius, Type, Shadow } from './tokens';

interface AppDialogProps {
    visible: boolean;
    /** Asked to close: the backdrop, the close button or the system back action. */
    onClose: () => void;
    title: string;
    /** A sentence under the title. */
    message?: string;
    /** Puts a close button beside the title (pickers and help without a Cancel action). */
    closeButton?: boolean;
    /** Controls beside the title, before the close button: a picker's add or select-all. */
    headerAccessory?: React.ReactNode;
    /** Whether a tap on the backdrop closes it; off while a form would lose typed text. */
    dismissOnBackdrop?: boolean;
    /** Buttons at the bottom, right-aligned: a plain Cancel, then the primary action. */
    actions?: React.ReactNode;
    /** Spoken for the close button and the backdrop, e.g. "Yardımı kapat"; "Kapat" by default. */
    closeLabel?: string;
    /** Extra style for the card, e.g. a wider limit for a table. */
    cardStyle?: StyleProp<ViewStyle>;
    /**
     * Leaves at once, without its exit animation, when `visible` turns false: set by
     * `useModalHandoff` while it hands the screen to another modal, which UIKit would
     * otherwise hold back until this one has gone.
     */
    closeAtOnce?: boolean;
    onDismiss?: () => void;
    /**
     * Scrolls the children when the window is too short for them: a small phone, large text or an
     * open keyboard. Leave it off when they hold a scrolling list of their own.
     */
    scrolls?: boolean;
    children?: React.ReactNode;
}

/**
 * The one centred dialog for the app's own forms, pickers and explanations: a white card over the
 * dimmed screen. Confirmations go through `lib/confirm`, which uses the system alert on iPhone.
 */
export function AppDialog({
    visible,
    onClose,
    title,
    message,
    closeButton = false,
    headerAccessory,
    dismissOnBackdrop = true,
    actions,
    closeLabel,
    cardStyle,
    closeAtOnce = false,
    onDismiss,
    scrolls = false,
    children,
}: AppDialogProps) {
    const colors = useThemeColors();
    const { l } = useI18n();
    const cramped = useCrampedText();
    // A title beside two controls and the × needs more room than a plain one; they then go under it.
    const accessoryBelow = useCrampedText(ACCESSORY_ROOM);
    // A second tap while the dialog fades out must not press its button again.
    const cardRef = useLeavingModalTouches(visible);
    const spokenClose = closeLabel ?? l('Kapat', 'Close');
    return (
        <Modal
            visible={visible}
            transparent
            animationType={closeAtOnce && !visible ? 'none' : 'fade'}
            onRequestClose={onClose}
            onDismiss={onDismiss}
            statusBarTranslucent
        >
            <KeyboardAvoidingView
                style={[styles.layer, { backgroundColor: colors.scrim, pointerEvents: visible ? 'auto' : 'none' }]}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <DismissLayer
                    onPress={dismissOnBackdrop ? onClose : undefined}
                    accessibilityLabel={spokenClose}
                    hidden={!dismissOnBackdrop}
                />
                <View ref={cardRef} style={[styles.card, { backgroundColor: colors.bgCard }, cardStyle]} accessibilityViewIsModal>
                    <TextScaleCap>
                    <View style={styles.header}>
                        <Text style={[Type.title, styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
                            {title}
                        </Text>
                        {headerAccessory && !accessoryBelow ? <View style={styles.accessory}>{headerAccessory}</View> : null}
                        {closeButton ? (
                            <View style={styles.close}><CloseButton accessibilityLabel={spokenClose} onPress={onClose} /></View>
                        ) : null}
                    </View>
                    {headerAccessory && accessoryBelow ? <View style={[styles.accessory, styles.accessoryBelow]}>{headerAccessory}</View> : null}
                    </TextScaleCap>
                    {message ? (
                        // Large text can make the sentence taller than the card: it scrolls, so what
                        // follows it and the buttons stay in reach.
                        <ScrollView
                            style={cramped ? styles.messageScroll : styles.messageWhole}
                            scrollEnabled={cramped}
                            bounces={false}
                        >
                            <Text style={[Type.body, styles.message, { color: colors.textSecondary }]}>{message}</Text>
                        </ScrollView>
                    ) : null}
                    {scrolls ? (
                        <ScrollView
                            style={styles.body}
                            contentContainerStyle={styles.bodyContent}
                            keyboardShouldPersistTaps="handled"
                            bounces={false}
                        >
                            {children}
                        </ScrollView>
                    ) : children}
                    {actions ? (
                        <TextScaleCap>
                            <View style={styles.actions}>
                                <DialogActionRowProvider value>{actions}</DialogActionRowProvider>
                            </View>
                        </TextScaleCap>
                    ) : null}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

/** The narrowest window, at the designed text size, whose dialog holds a title and header controls on one line. */
const ACCESSORY_ROOM = 340;

const styles = StyleSheet.create({
    layer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
    card: {
        width: '100%',
        maxWidth: 440,
        maxHeight: '86%',
        borderRadius: Radius.card,
        padding: Spacing.xl,
        gap: Spacing.md,
        ...Shadow.floating,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1 },
    close: { marginVertical: -Spacing.sm, marginRight: -Spacing.sm },
    accessory: { flexDirection: 'row', alignItems: 'center', marginVertical: -Spacing.sm },
    accessoryBelow: { alignSelf: 'flex-end', marginRight: -Spacing.sm },
    message: { lineHeight: 20 },
    messageWhole: { flexGrow: 0, flexShrink: 0 },
    messageScroll: { flexGrow: 0, flexShrink: 1 },
    body: { flexGrow: 0, flexShrink: 1 },
    bodyContent: { gap: Spacing.md },
    actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: Spacing.sm },
});
