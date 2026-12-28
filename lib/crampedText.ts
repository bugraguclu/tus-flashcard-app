/** The narrowest window, in points at the designed text size, that holds the designed rows. */
const ROOMY_WIDTH = 280;

/** See `hooks/useCrampedText.ts`. The narrowest iPhone (320) is roomy at the default text size. */
export function isCrampedText(windowWidth: number, textScale: number, roomyWidth = ROOMY_WIDTH): boolean {
    return windowWidth > 0 && windowWidth / textScale < roomyWidth;
}
