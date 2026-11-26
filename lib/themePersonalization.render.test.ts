import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { contrastRatio, pickOnAccent } from './themeColorMath';
import { ANIMATED_THEMES, type ThemePersonalization } from './themePalettes';

const h = vi.hoisted(() => ({
    isDark: false,
    accent: '#3F72AF',
    reduceMotion: false,
    appState: 'active' as string,
    appStateListeners: new Set<(state: string) => void>(),
    loopStarts: 0,
    loopStops: 0,
}));

vi.mock('react-native', async () => {
    const base = (await import('../test/animatedMock')).animatedModules();
    const origLoop = base.Animated.loop;
    return {
        ...base,
        Animated: {
            ...base.Animated,
            loop: () => {
                const handle = origLoop();
                return {
                    start: (cb?: (result: { finished: boolean }) => void) => {
                        h.loopStarts += 1;
                        return handle.start(cb);
                    },
                    stop: () => {
                        h.loopStops += 1;
                        return handle.stop();
                    },
                };
            },
        },
        AppState: {
            get currentState() { return h.appState; },
            addEventListener: (_type: string, listener: (state: string) => void) => {
                h.appStateListeners.add(listener);
                return { remove: () => { h.appStateListeners.delete(listener); } };
            },
        },
        Platform: { OS: 'ios', select: (spec: Record<string, unknown>) => spec.ios ?? spec.default },
        useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
        StyleSheet: {
            create: (styles: unknown) => styles,
            flatten: (styles: any): any => Array.isArray(styles)
                ? Object.assign({}, ...styles.flat(Infinity).filter(Boolean))
                : styles,
            hairlineWidth: 1,
            absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
        },
        Pressable: 'Pressable',
        Text: 'Text',
        TextInput: 'TextInput',
        TouchableOpacity: 'TouchableOpacity',
        View: 'View',
    };
});
vi.mock('expo-haptics', () => ({ selectionAsync: async () => {} }));
vi.mock('react-native-svg', () => ({
    default: 'Svg',
    Circle: 'Circle',
    Defs: 'Defs',
    Line: 'Line',
    LinearGradient: 'LinearGradient',
    Path: 'Path',
    RadialGradient: 'RadialGradient',
    Rect: 'Rect',
    Stop: 'Stop',
}));
vi.mock('../components/AppText', () => ({ Text: 'Text', TextInput: 'TextInput' }));
vi.mock('../components/ui/icons', () => ({
    CheckIcon: 'CheckIcon',
    CloseIcon: 'CloseIcon',
    MinusIcon: 'MinusIcon',
}));
vi.mock('../hooks/useI18n', () => ({
    useI18n: () => ({ l: (tr: string) => tr }),
}));
vi.mock('../hooks/useReduceMotion', () => ({
    useReduceMotion: () => h.reduceMotion,
}));
vi.mock('../constants/theme', () => {
    const sizes = new Proxy({}, { get: () => 8 });
    return {
        useThemeColors: () => ({
            bgPrimary: h.isDark ? '#0B1018' : '#F3F5F6',
            bgSecondary: h.isDark ? '#121822' : '#F8F9FA',
            bgCard: h.isDark ? '#161C26' : '#FFFFFF',
            bgInput: h.isDark ? '#1E2530' : '#F1F3F4',
            border: h.isDark ? '#2E3744' : '#DDE1E4',
            textPrimary: h.isDark ? '#EEF1F2' : '#24292C',
            textSecondary: h.isDark ? '#B3BBBF' : '#596166',
            textMuted: h.isDark ? '#858E93' : '#858D92',
            accent: h.accent,
            accentLight: h.isDark ? '#16283E' : '#E3EEF9',
            onAccent: '#FFFFFF',
            warning: '#B8680F',
            warningBg: '#FCF1E3',
            danger: '#C94139',
            dangerBg: '#FCECEA',
            info: '#2B6EAB',
            infoBg: '#E3EDF7',
            segmentSelected: h.isDark ? '#30373B' : '#FFFFFF',
        }),
        useIsDarkTheme: () => h.isDark,
        Spacing: sizes,
        FontSize: sizes,
        BorderRadius: sizes,
        Shadows: new Proxy({}, { get: () => ({}) }),
    };
});

import ThemePersonalizationSection from '../components/settings/ThemePersonalizationSection';
import { GradientColorPicker } from '../components/ui/GradientColorPicker';
import { SolidSwatchCard } from '../components/ui/ThemeSwatchCard';
import { AnimatedThemeCanvas } from '../components/ui/AnimatedThemeCanvas';

function textOf(node: ReactTestInstance | string): string {
    if (typeof node === 'string') return node;
    return node.children.map(textOf).join('');
}

let renderer: TestRenderer.ReactTestRenderer | undefined;

beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

beforeEach(() => {
    h.isDark = false;
    h.accent = '#3F72AF';
    h.reduceMotion = false;
    h.appState = 'active';
    h.appStateListeners.clear();
    h.loopStarts = 0;
    h.loopStops = 0;
});

afterEach(() => {
    if (renderer) act(() => renderer?.unmount());
    renderer = undefined;
});

describe('ThemePersonalizationSection UI behavior', () => {
    it('filters all 24 curated palettes by category chips and reflects useIsDarkTheme()', () => {
        h.isDark = true;
        const onChange = vi.fn();
        act(() => {
            renderer = TestRenderer.create(
                React.createElement(ThemePersonalizationSection, {
                    value: { kind: 'default' },
                    onChange,
                }),
            );
        });

        expect(textOf(renderer!.root)).toContain('Koyu uyumlu');

        const paletteRadios = () => renderer!.root.findAll(
            (n) => (n.type as unknown) === 'Pressable' && n.props.accessibilityRole === 'radio',
        );
        // Default + 24 curated palettes = 25 tiles in "Tümü"
        expect(paletteRadios()).toHaveLength(25);

        const chipByLabel = (label: string) => renderer!.root.findAll(
            (n) => (n.type as unknown) === 'TouchableOpacity' && n.props.accessibilityLabel === label,
        )[0];

        act(() => chipByLabel('Topluluk paletleri').props.onPress());
        expect(paletteRadios()).toHaveLength(7);

        act(() => chipByLabel('Color Hunt paletleri').props.onPress());
        expect(paletteRadios()).toHaveLength(17);

        act(() => chipByLabel('Gece ve derin paletler').props.onPress());
        expect(paletteRadios().length).toBeGreaterThanOrEqual(10);

        act(() => chipByLabel('Tüm paletler').props.onPress());
        expect(paletteRadios()).toHaveLength(25);
    });

    it('seeds the Custom tab from the active theme accent and resets activeTab cleanly on external reset to default', () => {
        h.accent = '#7AA2F7';
        let currentValue: ThemePersonalization = { kind: 'palette', paletteId: 'tokyo-night' };
        const onChange = vi.fn((next: ThemePersonalization) => {
            currentValue = next;
        });

        const renderWith = (value: ThemePersonalization) => {
            if (!renderer) {
                act(() => {
                    renderer = TestRenderer.create(
                        React.createElement(ThemePersonalizationSection, { value, onChange }),
                    );
                });
            } else {
                act(() => {
                    renderer!.update(React.createElement(ThemePersonalizationSection, { value, onChange }));
                });
            }
        };

        renderWith(currentValue);

        // Switch to Custom tab -> should seed from active accent (#7AA2F7) rather than hardcoded default.
        const customTab = renderer!.root.find(
            (n) => (n.type as unknown) === 'Pressable' && n.props.accessibilityRole === 'tab' && textOf(n) === 'Özel',
        );
        act(() => customTab.props.onPress());
        expect(onChange).toHaveBeenCalledWith({ kind: 'custom', customHex: '#7AA2F7' });

        renderWith(currentValue);
        expect(renderer!.root.findAllByType(GradientColorPicker)).toHaveLength(1);

        // External settings reset returning to default must bring activeTab back to 'palette'.
        renderWith({ kind: 'default' });
        expect(renderer!.root.findAllByType(GradientColorPicker)).toHaveLength(0);
        const paletteTab = renderer!.root.find(
            (n) => (n.type as unknown) === 'Pressable' && n.props.accessibilityRole === 'tab' && textOf(n) === 'Paletler',
        );
        expect(paletteTab.props.accessibilityState).toEqual({ selected: true });
    });
});

describe('GradientColorPicker accessibility, 2-color gradient mode, and HEX validation', () => {
    it('supports VoiceOver increment/decrement actions on both the side Hue bar and 2D gradient pad', () => {
        const onChange = vi.fn();
        act(() => {
            renderer = TestRenderer.create(
                React.createElement(GradientColorPicker, {
                    value: '#00ADB5',
                    onChange,
                }),
            );
        });

        const adjustables = renderer!.root.findAll(
            (n) => (n.type as unknown) === 'View' && n.props.accessibilityRole === 'adjustable',
        );
        expect(adjustables).toHaveLength(2);
        const [pad, hueBar] = adjustables;

        expect(pad.props.accessibilityActions).toEqual([{ name: 'increment' }, { name: 'decrement' }]);
        expect(hueBar.props.accessibilityActions).toEqual([{ name: 'increment' }, { name: 'decrement' }]);

        act(() => hueBar.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
        expect(onChange).toHaveBeenCalledTimes(1);
        const afterHueStep = onChange.mock.calls[0][0];
        expect(afterHueStep).not.toBe('#00ADB5');

        act(() => pad.props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
        expect(onChange).toHaveBeenCalledTimes(2);
        expect(onChange.mock.calls[1][0]).not.toBe(afterHueStep);
    });

    it('enables 2-color gradient mode, swaps stops atomically, and validates malformed HEX input', () => {
        const onChange = vi.fn();
        const onSecondaryChange = vi.fn();
        const onSwapStops = vi.fn();

        act(() => {
            renderer = TestRenderer.create(
                React.createElement(GradientColorPicker, {
                    value: '#4D96FF',
                    secondaryValue: undefined,
                    onChange,
                    onSecondaryChange,
                    onSwapStops,
                }),
            );
        });

        // Switch to 2-Color Gradient mode
        const gradModeTab = renderer!.root.find(
            (n) => (n.type as unknown) === 'Pressable' && n.props.accessibilityRole === 'tab' && textOf(n) === '2 Renkli Gradyan',
        );
        act(() => gradModeTab.props.onPress());
        expect(onSecondaryChange).toHaveBeenCalledTimes(1);
        const generatedSecondary = onSecondaryChange.mock.calls[0][0];
        expect(generatedSecondary).toMatch(/^#[0-9A-F]{6}$/);

        // Re-render with the active secondary color and test Swap button
        act(() => {
            renderer!.update(
                React.createElement(GradientColorPicker, {
                    value: '#4D96FF',
                    secondaryValue: '#FF6B6B',
                    onChange,
                    onSecondaryChange,
                    onSwapStops,
                }),
            );
        });

        const swapBtn = renderer!.root.find(
            (n) => (n.type as unknown) === 'TouchableOpacity' && n.props.accessibilityLabel === 'Ana ve ikincil renkleri değiştir',
        );
        act(() => swapBtn.props.onPress());
        expect(onSwapStops).toHaveBeenCalledWith('#FF6B6B', '#4D96FF');

        // Enter an invalid HEX code -> shows validation error, does not emit invalid hex
        const hexInput = renderer!.root.find((n) => (n.type as unknown) === 'TextInput');
        onChange.mockClear();
        onSecondaryChange.mockClear();
        act(() => hexInput.props.onChangeText('#12'));
        expect(onChange).not.toHaveBeenCalled();
        expect(onSecondaryChange).not.toHaveBeenCalled();
        expect(textOf(renderer!.root)).toContain('Geçerli bir 6 haneli HEX kodu girin');
    });
});

describe('SolidSwatchCard contrast', () => {
    it('picks accessible checkmark ink via pickOnAccent(hex) for both light and dark swatches', () => {
        for (const hex of ['#FFD93D', '#F5F0BB', '#4F46E5', '#0F9D76']) {
            act(() => {
                renderer = TestRenderer.create(
                    React.createElement(SolidSwatchCard, {
                        title: 'Test',
                        hex,
                        selected: true,
                        onPress: () => {},
                    }),
                );
            });
            const check = renderer!.root.findByType('CheckIcon' as any);
            expect(check.props.color).toBe(pickOnAccent(hex));
            expect(contrastRatio(check.props.color, hex)).toBeGreaterThanOrEqual(4.5);
            act(() => renderer?.unmount());
            renderer = undefined;
        }
    });
});

describe('AnimatedThemeCanvas rendering and battery hygiene', () => {
    it('renders all 10 animated themes cleanly in both Light and Dark mode', () => {
        for (const theme of ANIMATED_THEMES) {
            for (const isDark of [false, true]) {
                act(() => {
                    renderer = TestRenderer.create(
                        React.createElement(AnimatedThemeCanvas, {
                            theme,
                            isDark,
                            variant: 'ambient',
                        }),
                    );
                });
                expect(renderer!.root.findAllByType('Svg' as any).length).toBeGreaterThan(0);
                act(() => renderer?.unmount());
                renderer = undefined;
            }
        }
    });

    it('pauses running animations when AppState enters background and resumes on active', () => {
        const aurora = ANIMATED_THEMES[0];
        act(() => {
            renderer = TestRenderer.create(
                React.createElement(AnimatedThemeCanvas, {
                    theme: aurora,
                    isDark: true,
                    variant: 'ambient',
                }),
            );
        });
        expect(h.loopStarts).toBe(3);

        act(() => {
            h.appState = 'background';
            h.appStateListeners.forEach((fn) => fn('background'));
        });
        expect(h.loopStops).toBeGreaterThanOrEqual(3);

        const startsBeforeResume = h.loopStarts;
        act(() => {
            h.appState = 'active';
            h.appStateListeners.forEach((fn) => fn('active'));
        });
        expect(h.loopStarts).toBe(startsBeforeResume + 3);
    });

    it('does not start animation loops when Reduce Motion is enabled', () => {
        h.reduceMotion = true;
        act(() => {
            renderer = TestRenderer.create(
                React.createElement(AnimatedThemeCanvas, {
                    theme: ANIMATED_THEMES[3],
                    isDark: false,
                    variant: 'preview',
                }),
            );
        });
        expect(h.loopStarts).toBe(0);
    });
});
