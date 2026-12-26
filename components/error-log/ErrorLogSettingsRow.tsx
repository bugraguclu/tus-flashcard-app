import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { errorLog } from '../../lib/errorReporter';
import { WarningGlyph } from '../UiGlyphs';
import { ListRow } from '../ui/Rows';

/** Settings › Data Management › Error log, with how many entries it holds. */
export default function ErrorLogSettingsRow() {
    const router = useRouter();
    const colors = useThemeColors();
    const { l } = useI18n();
    const [count, setCount] = useState(0);
    // Read again on the way back, where the log may just have been cleared.
    useFocusEffect(useCallback(() => { setCount(errorLog.entries().length); }, []));

    return (
        <ListRow
            icon={<WarningGlyph color={colors.accent} size={22} />}
            title={l('Hata kayıtları', 'Error log')}
            summary={count === 0
                ? l('Kayıt yok', 'No entries')
                : l(`${count} kayıt`, `${count} ${count === 1 ? 'entry' : 'entries'}`)}
            onPress={() => router.push('/error-log')}
        />
    );
}
