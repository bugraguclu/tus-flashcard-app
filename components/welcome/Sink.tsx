import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, View, type AccessibilityRole, type StyleProp, type ViewStyle } from 'react-native';
import { NATIVE_DRIVER } from '../../constants/motion';
import { OnboardingLayout, OnboardingMotion } from '../../constants/onboardingTheme';

/**
 * The flow's one pressable: a face standing 2 points above an edge of a darker colour. Under the
 * finger the face sinks onto the edge in 80 ms and comes back as the finger lifts; `sunk` keeps it
 * down (a grade already given). Everything that can be tapped in the flow is drawn with this, and
 * nothing that cannot be tapped has the edge. The move is 2 points and answers a touch, so Reduce
 * Motion keeps it.
 */
export default function Sink({
    onPress, disabled = false, sunk = false, faceColor, edgeColor, borderColor, radius = OnboardingLayout.radius,
    style, faceStyle, children, accessibilityRole = 'button', accessibilityLabel, selected, checked, testID,
}: {
    onPress: () => void;
    disabled?: boolean;
    sunk?: boolean;
    faceColor: string;
    edgeColor: string;
    /** The face's outline; the edge colour unless given. */
    borderColor?: string;
    radius?: number;
    style?: StyleProp<ViewStyle>;
    faceStyle?: StyleProp<ViewStyle>;
    children: React.ReactNode;
    accessibilityRole?: AccessibilityRole;
    accessibilityLabel?: string;
    selected?: boolean;
    checked?: boolean;
    testID?: string;
}) {
    const press = useRef(new Animated.Value(0)).current;
    const settle = (toValue: number) => {
        Animated.timing(press, { toValue, duration: OnboardingMotion.sink, useNativeDriver: NATIVE_DRIVER, isInteraction: false }).start();
    };
    const drop = sunk ? OnboardingLayout.edge : press.interpolate({ inputRange: [0, 1], outputRange: [0, OnboardingLayout.edge] });

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            onPressIn={() => settle(1)}
            onPressOut={() => settle(0)}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled, ...(selected === undefined ? null : { selected }), ...(checked === undefined ? null : { checked }) }}
            aria-checked={checked}
            testID={testID}
            style={[styles.target, style]}
        >
            <View style={styles.edge}>
                <View style={[styles.edgeLayer, { backgroundColor: edgeColor, borderRadius: radius }]} />
                <Animated.View
                    style={[
                        styles.face,
                        { backgroundColor: faceColor, borderColor: borderColor ?? edgeColor, borderRadius: radius, transform: [{ translateY: drop }] },
                        faceStyle,
                    ]}
                >
                    {children}
                </Animated.View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    target: { minHeight: 44 },
    edge: { flexGrow: 1, paddingBottom: OnboardingLayout.edge },
    // The edge is the face's own shape, 2 points lower: the sunk face covers it exactly.
    edgeLayer: { position: 'absolute', left: 0, right: 0, top: OnboardingLayout.edge, bottom: 0 },
    face: { flexGrow: 1, borderWidth: OnboardingLayout.border },
});
