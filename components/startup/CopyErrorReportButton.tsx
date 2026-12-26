import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { useThemeColors } from '../../constants/theme';
import { useSystemI18n } from '../../hooks/useI18n';
import { CopyGlyph } from '../UiGlyphs';
import { Button } from '../ui/Button';
import { CheckIcon } from '../ui/icons';

/** Copies an error report. For the screens that stand in for the app, where Settings is out of reach. */
export default function CopyErrorReportButton({ report }: { report: () => string }) {
    const { t } = useSystemI18n();
    const colors = useThemeColors();
    const [copied, setCopied] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

    const copy = async () => {
        try {
            await Clipboard.setStringAsync(report());
            setCopied(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2500);
        } catch {
            // The label simply stays "Copy": nothing was copied.
        }
    };

    return (
        <Button
            label={copied ? t('root.errorCopied') : t('root.copyError')}
            icon={copied
                ? <CheckIcon color={colors.accent} size={16} />
                : <CopyGlyph color={colors.textSecondary} size={16} />}
            variant="plain"
            tone={copied ? 'accent' : 'muted'}
            size="compact"
            onPress={() => { void copy(); }}
            accessibilityLabel={copied ? t('root.errorCopied') : t('root.copyError')}
        />
    );
}
