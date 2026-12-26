import { Platform, useWindowDimensions } from 'react-native';
import { sheetPresentationFor, systemSheetHasGrabber, type SheetPresentation } from '../lib/sheetPresentation';

/**
 * How a sheet is shown in the current window: `dialog` on a wide one (desktop web, a tablet),
 * `sheet` on a phone. It follows the window as it is resized.
 */
export function useSheetPresentation(): SheetPresentation {
    const { width } = useWindowDimensions();
    return sheetPresentationFor(width);
}

/** Whether a system sheet on this window closes by its grabber alone; false asks for a close button. */
export function useSystemSheetHasGrabber(): boolean {
    const { width } = useWindowDimensions();
    return systemSheetHasGrabber(Platform.OS, width);
}
