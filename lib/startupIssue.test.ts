import { isPressableHost } from '../test/pressable';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
    status: {
        startupError: null as 'timeout' | 'failed' | 'damaged' | null,
        isLoading: false,
        startupActionPending: false,
        continueStartupWait: (() => undefined) as () => void,
        retryStartup: (() => undefined) as () => void,
    },
}));

vi.mock('react-native', () => ({
    Platform: { OS: 'ios' },
    StyleSheet: { flatten: (style: unknown) => Object.assign({}, ...[style].flat(Infinity)), create: (styles: unknown) => styles },
    useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
    ActivityIndicator: 'ActivityIndicator', Text: 'Text', TextInput: 'TextInput',
    TouchableOpacity: 'TouchableOpacity', View: 'View',
}));
vi.mock('../constants/theme', () => ({
    useThemeColors: () => new Proxy({}, { get: () => '#000' }),
    BorderRadius: { md: 10 }, Shadows: {}, FontSize: { sm: 12, md: 14, lg: 16 }, Spacing: { sm: 8, md: 12, lg: 16, xl: 24 },
}));
vi.mock('../contexts/AppContext', () => ({ useStartupStatus: () => h.status }));
vi.mock('../hooks/useI18n', async () => {
    const { translate } = await import('./i18n');
    return { useI18n: () => ({ t: (key: Parameters<typeof translate>[1]) => translate('tr', key) }) };
});
// The kit's real button draws the action; only what it never shows here is left out.
vi.mock('../components/PressableScale', () => ({ default: 'PressableScale' }));
vi.mock('../components/ui/icons', () => ({ CloseIcon: 'CloseIcon' }));
vi.mock('../components/ui/WaitFade', () => ({ default: 'WaitFade', WaitFade: 'WaitFade' }));
vi.mock('../components/startup/CollectionRecovery', () => ({ default: 'CollectionRecovery' }));
vi.mock('../components/UiGlyphs', () => ({ HourglassGlyph: 'HourglassGlyph', WarningGlyph: 'WarningGlyph' }));

import StartupIssueScreen from '../components/StartupIssueScreen';
import { startupIssueView } from './startupIssue';
import { translate } from './i18n';

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
let renderer: TestRenderer.ReactTestRenderer | undefined;
afterEach(() => { if (renderer) act(() => renderer?.unmount()); renderer = undefined; });

function mount(startupError: 'timeout' | 'failed' | 'damaged' | null, startupActionPending = false) {
    const continueStartupWait = vi.fn();
    const retryStartup = vi.fn();
    h.status = { startupError, isLoading: false, startupActionPending, continueStartupWait, retryStartup };
    act(() => { renderer = TestRenderer.create(React.createElement(StartupIssueScreen)); });
    return { continueStartupWait, retryStartup };
}
const texts = () => renderer!.root.findAll((node) => (node.type as string) === 'Text')
    .map((node) => node.children.join(''));
const buttons = () => renderer!.root.findAll((node) => (
    isPressableHost(node) && node.props.accessibilityRole === 'button'
));
const press = (button: ReactTestInstance) => act(() => { button.props.onPress(); });

describe('startup screen', () => {
    it('lets the learner keep waiting while a long migration is still running', () => {
        const actions = mount('timeout');
        expect(texts()).toContain('Başlatma uzun sürüyor');
        expect(texts().join(' ')).toContain('Hazır olunca kendiliğinden açılır.');
        expect(texts()).not.toContain('Beklenmeyen Bir Hata Oluştu');
        expect(buttons().map((button) => button.props.accessibilityLabel)).toEqual(['Beklemeye devam et']);

        press(buttons()[0]);
        expect(actions.continueStartupWait).toHaveBeenCalledOnce();
        expect(actions.retryStartup).not.toHaveBeenCalled();
    });

    it('offers a retry when startup failed', () => {
        const actions = mount('failed');
        expect(texts()).toContain('Beklenmeyen Bir Hata Oluştu');
        expect(texts().join(' ')).toContain('Verilerin silinmedi.');
        expect(buttons().map((button) => button.props.accessibilityLabel)).toEqual(['Tekrar dene']);

        press(buttons()[0]);
        expect(actions.retryStartup).toHaveBeenCalledOnce();
        expect(actions.continueStartupWait).not.toHaveBeenCalled();
    });

    it('hands a damaged collection to the restore screen, with no retry of its own', () => {
        mount('damaged');
        expect(renderer!.root.findAllByType('CollectionRecovery' as never)).toHaveLength(1);
        expect(renderer!.root.findAll(isPressableHost)).toHaveLength(0);
    });

    it('holds the button while the attempt it started is being watched', () => {
        mount('failed', true);
        const [button] = buttons();
        expect(button.props.disabled).toBe(true);
        expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });
    });

    it('draws nothing once startup has no issue', () => {
        mount(null);
        expect(renderer!.toJSON()).toBeNull();
    });

    it('words both states in English too', () => {
        const english = (key: Parameters<typeof translate>[1]) => translate('en', key);
        expect(startupIssueView('timeout', english)).toMatchObject({
            title: 'Startup is taking longer than usual',
            action: 'keepWaiting',
            actionLabel: 'Keep waiting',
        });
        expect(startupIssueView('failed', english)).toMatchObject({
            title: 'Something went wrong',
            action: 'retry',
            actionLabel: 'Try Again',
        });
        // This screen stands in for the app's navigation, so it never points at Settings.
        expect(startupIssueView('failed', english).message).toContain('Your data has not been deleted.');
        expect(startupIssueView('failed', english).message).not.toContain('Settings');
    });
});
