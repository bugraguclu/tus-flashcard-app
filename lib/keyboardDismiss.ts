import { Platform } from 'react-native';

/**
 * What a form's scroll view does with the keyboard while it scrolls. The iPhone pulls it down with
 * the finger. In a browser it must do nothing: react-native-web answers `on-drag` by taking focus
 * from the field on any scroll, also the one the browser makes itself to bring the field that was
 * just tapped or tabbed to into view, so the field lost focus the moment it got it.
 */
export const KEYBOARD_DISMISS_MODE = Platform.select({
    ios: 'interactive',
    web: 'none',
    default: 'on-drag',
} as const);
