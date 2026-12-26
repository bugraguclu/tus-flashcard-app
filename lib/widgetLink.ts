import { isStudyActive } from './backupWindow';
import type { DeckListReturner } from './backNavigation';

/**
 * The addresses the iPhone widget (`tusankim://widget/study`) and the Kronometre's Live Activity
 * (`tusankim://widget/stopwatch`) open. Written in `modules/study-widget/widget/` as well.
 */
const WIDGET_URL = /^tusankim:\/\/widget\/(study|stopwatch)\/?$/i;

export type WidgetLinkTarget = 'study' | 'stopwatch';

export function widgetLinkTarget(url: string): WidgetLinkTarget | null {
    return (WIDGET_URL.exec(url)?.[1]?.toLowerCase() as WidgetLinkTarget | undefined) ?? null;
}

/**
 * Open what the widget shows. The widget counts every deck, so it opens the study of all of them
 * over the deck list; screens above it close first and one with unsaved work asks, as for a study
 * reminder. A learner already studying, or already on the Kronometre, is left where they are.
 */
export function openWidgetLink(
    target: WidgetLinkTarget,
    currentRouteName: string | undefined,
    router: DeckListReturner & { push: (href: any) => void },
    studying: () => boolean = isStudyActive,
): void {
    if (target === 'stopwatch') {
        if (currentRouteName !== 'stopwatch') router.push('/stopwatch');
        return;
    }
    if (studying()) return;
    if (router.canDismiss()) router.dismissAll();
    router.dismissTo({ pathname: '/', params: { all: '1' } });
}
