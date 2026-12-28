import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useThemeColors } from '../../constants/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useSystemSheetHasGrabber } from '../../hooks/useSheetPresentation';
import { SheetGrabber } from './SheetGrabber';

/**
 * Whole screens that open over the current one without a route: a work surface or a long form
 * (`FullScreenModal`) and a preview (`PageSheet`). Their content draws its own header.
 */

interface FullScreenModalProps {
    visible: boolean;
    /** The system's request to close (Esc on the web, Android's back). */
    onRequestClose: () => void;
    /** Runs once the screen has gone, e.g. to open what waits behind it. */
    onDismiss?: () => void;
    children: React.ReactNode;
}

/** A full-screen form or work surface: it slides up, or cross-fades with Reduce Motion. */
export function FullScreenModal({ visible, onRequestClose, onDismiss, children }: FullScreenModalProps) {
    const reduceMotion = useReduceMotion();
    return (
        <Modal
            visible={visible}
            animationType={reduceMotion ? 'fade' : 'slide'}
            presentationStyle="fullScreen"
            onRequestClose={onRequestClose}
            onDismiss={onDismiss}
        >
            {children}
        </Modal>
    );
}

interface PageSheetProps {
    visible: boolean;
    onClose: () => void;
    /** Spoken for the grabber, e.g. "Önizlemeyi kapat". */
    closeLabel: string;
    /** What the sheet's content stands on, so the strip behind the grabber has the same colour. */
    surface?: 'card' | 'page';
    children: React.ReactNode;
}

/**
 * The native page sheet that previews something: a card, an attached file. UIKit pulls it down to
 * dismiss it on iPhone, so there its grabber is all the chrome it needs. Elsewhere (an iPad's card,
 * the web's full screen) its header holds a close button: ask `useSystemSheetHasGrabber`.
 */
export function PageSheet({ visible, onClose, closeLabel, surface = 'card', children }: PageSheetProps) {
    const colors = useThemeColors();
    const hasGrabber = useSystemSheetHasGrabber();
    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            allowSwipeDismissal
            onRequestClose={onClose}
        >
            <View style={[styles.page, { backgroundColor: surface === 'page' ? colors.bgPrimary : colors.bgCard }]}>
                {hasGrabber ? <SheetGrabber onPress={onClose} accessibilityLabel={closeLabel} /> : null}
                {children}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1 },
});
