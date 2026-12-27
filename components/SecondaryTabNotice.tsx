import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Colors, Spacing } from '../constants/theme';
import { Button } from './ui/Button';
import { Type } from './ui/tokens';
import { WarningGlyph } from './UiGlyphs';

interface SecondaryTabNoticeProps {
    message: string;
    /** What the learner can do about it, as a text button after the line. */
    action?: { label: string; onPress: () => void };
}

/**
 * The web's line over the whole app when this page's changes are not being saved: it is a second
 * tab, or the browser refused the save. A warning sign and muted text over a hairline, not a blue
 * strip. Drawn before the theme is known, so on the base colours.
 */
export default function SecondaryTabNotice({ message, action }: SecondaryTabNoticeProps) {
    return (
        <View style={styles.bar} accessibilityRole="alert">
            <View style={styles.sign}><WarningGlyph color={Colors.warning} size={16} /></View>
            <Text style={styles.text}>{message}</Text>
            {action ? <Button label={action.label} variant="plain" size="compact" onPress={action.onPress} /> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        paddingVertical: Spacing.s6,
        paddingHorizontal: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.border,
    },
    // A long line must not squeeze the sign.
    sign: { flexShrink: 0 },
    text: { ...Type.caption, flexShrink: 1, color: Colors.textMuted, textAlign: 'center' },
});
