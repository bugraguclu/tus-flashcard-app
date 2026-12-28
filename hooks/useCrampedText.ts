import { useWindowDimensions } from 'react-native';
import { useLayoutTextScale } from '../components/AppText';
import { isCrampedText } from '../lib/crampedText';

/**
 * Whether the window is too narrow for the text size, so that a label no longer fits beside what
 * it stands next to: a 320-point window with a large text step, or a larger one with a system
 * accessibility size. A row then puts its control under the label, and a one-line label may take
 * a second line. Every other window keeps the designed layout.
 *
 * `roomyWidth` is for a row that holds more than a label and its control: the narrowest window, in
 * points of the designed text size, that still fits it.
 */
export function useCrampedText(roomyWidth?: number): boolean {
    const { width } = useWindowDimensions();
    return isCrampedText(width, useLayoutTextScale(), roomyWidth);
}
