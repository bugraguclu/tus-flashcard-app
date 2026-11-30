import type { useI18n } from '../../hooks/useI18n';
import type { HelpLinkTarget } from '../../lib/helpTypes';

/** The screen's two-language copy: `l('Türkçe', 'English')`. */
export type Localize = ReturnType<typeof useI18n>['l'];

/** The app's keyed copy: `t('common.cancel')`. */
export type Translate = ReturnType<typeof useI18n>['t'];

/** One choice in a select row: the stored key and the label shown for it. */
export type SelectOption = { key: string; label: string };

/** The guide behind an option card's "?" button. */
export type OptionHelp = {
    title: string;
    summary: string;
    points: string[];
    note?: string;
    noteLabel: string;
    dismissLabel: string;
    more?: HelpLinkTarget;
};
