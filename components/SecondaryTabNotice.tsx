import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Colors, Spacing } from '../constants/theme';
import { Type } from './ui/tokens';
import { WarningGlyph } from './UiGlyphs';

/**
 * The web's "open in another tab" line over a second tab of the app: a warning sign and muted
 * text over a hairline, not a blue strip. Drawn before the theme is known, so on the base colours.
 */
export default function SecondaryTabNotice({ message }: { message: string }) {
    return (
        <View style={styles.bar} accessibilityRole="alert">
            <WarningGlyph color={Colors.warning} size={16} />
            <Text style={styles.text}>{message}</Text>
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
    text: { ...Type.caption, flexShrink: 1, color: Colors.textMuted, textAlign: 'center' },
});
