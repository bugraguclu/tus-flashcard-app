import { Image, StyleSheet, type StyleProp, type ImageStyle } from 'react-native';

/**
 * The bear in a lab coat, the same drawings the first-run flow and Kart Planı use
 * (`assets/onboarding/`). Outside those flows it appears only on the reviewer's "Bugünlük bitti"
 * screen, where it stands in for the check glyph, at one size, never next to data or on a
 * control. It is decorative: the title beside it says what the screen means.
 */
const POSES = {
    approve: require('../assets/onboarding/bear-onay.png'),
} as const;

export type MascotPose = keyof typeof POSES;

export const MASCOT_SIZE = 112;

export default function Mascot({ pose, size = MASCOT_SIZE, style }: { pose: MascotPose; size?: number; style?: StyleProp<ImageStyle> }) {
    return (
        <Image
            source={POSES[pose]}
            style={[styles.image, { width: size, height: size }, style]}
            resizeMode="contain"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            accessibilityIgnoresInvertColors
        />
    );
}

const styles = StyleSheet.create({
    image: { alignSelf: 'center' },
});
