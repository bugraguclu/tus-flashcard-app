import type { ReactNode } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Text } from '../AppText';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import type { ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { KeyboardDismissIcon } from './EditorIcons';
import type { EditorStyles } from './editorStyles';
import type { EditorI18n } from './types';

interface KeyboardDoneProps {
    onPress: () => void;
    /** Moves the caret to the next field; null on the last one. */
    onNext: (() => void) | null;
    colors: ColorScheme;
    styles: EditorStyles;
    l: EditorI18n['l'];
}

interface BarActionProps extends Pick<KeyboardDoneProps, 'onPress' | 'styles'> {
    label: string;
    accessibilityLabel: string;
    icon?: ReactNode;
}

function BarAction({ onPress, styles, label, accessibilityLabel, icon }: BarActionProps) {
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={styles.keyboardDismissButton}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            // Drawn short to keep the toolbar compact; the slop makes it 44 points tall. Sideways it
            // stops where the action beside it begins.
            hitSlop={{ top: 9, bottom: 9, left: 4, right: 4 }}
        >
            {icon}
            <Text style={styles.keyboardDismissText}>{label}</Text>
        </TouchableOpacity>
    );
}

function DoneButton({ onPress, onNext, colors, styles, l }: KeyboardDoneProps) {
    return (
        <View style={styles.keyboardActions}>
            {onNext ? (
                <BarAction onPress={onNext} styles={styles} label={l('Sonraki', 'Next')} accessibilityLabel={l('Sonraki alana geç', 'Go to the next field')} />
            ) : null}
            <BarAction
                onPress={onPress}
                styles={styles}
                label={l('Kapat', 'Done')}
                accessibilityLabel={l('Klavyeyi kapat', 'Dismiss keyboard')}
                icon={<KeyboardDismissIcon color={colors.accent} size={20} />}
            />
        </View>
    );
}

/** The "Done" key inside the formatting toolbar. Shows itself while the keyboard is up. */
export function ToolbarKeyboardDoneButton(props: KeyboardDoneProps) {
    const keyboardVisible = useKeyboardVisible();
    return keyboardVisible ? <DoneButton {...props} /> : null;
}

/** The "Done" bar shown when the formatting toolbar is hidden. Shows itself while the keyboard is up. */
export function StandaloneKeyboardDoneBar(props: KeyboardDoneProps) {
    const keyboardVisible = useKeyboardVisible();
    if (!keyboardVisible) return null;
    return (
        <View style={props.styles.standaloneKeyboardDismissBar}>
            <DoneButton {...props} />
        </View>
    );
}
