import { useState, type Dispatch, type SetStateAction } from 'react';
import { Platform } from 'react-native';

/**
 * The measured height of the card on screen, null until its document reports one.
 *
 * In a browser a new card starts unmeasured. It is reset while rendering, never in an effect:
 * Safari loads and measures the new document before the effects of the component around the frame
 * run, so an effect would throw that measurement away and leave every card cut to its first line.
 * On iPhone one WebView shows card after card and every document it loads reports its own height,
 * so the frame waits for that report: two cards with the same text are one document, which is not
 * loaded, or measured, a second time.
 */
export function useCardContentHeight(cardKey: string): [number | null, Dispatch<SetStateAction<number | null>>] {
    const [height, setHeight] = useState<number | null>(null);
    const [measuredCard, setMeasuredCard] = useState(cardKey);
    if (measuredCard !== cardKey) {
        setMeasuredCard(cardKey);
        if (Platform.OS === 'web') setHeight(null);
    }
    return [height, setHeight];
}
