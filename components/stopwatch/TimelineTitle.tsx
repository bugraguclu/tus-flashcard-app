import { type StyleProp, View, type ViewStyle } from 'react-native';
import { Text, useLayoutTextScale } from '../AppText';
import { useThemeColors } from '../../constants/theme';
import { timelineStyles } from './timelineStyles';

/**
 * The first line of a timeline card: the subject, and its type ("1. Tekrar") at the right. With
 * large text the two no longer share a line ("Farmak… 1. Tekrar"), so the type goes under.
 */
export function TimelineTitle({ subject, type, style }: { subject: string; type: string; style?: StyleProp<ViewStyle> }) {
    const styles = timelineStyles(useThemeColors());
    const stacked = useLayoutTextScale() >= 1.15;
    return (
        <View style={[stacked ? styles.titleStack : styles.titleRow, style]}>
            <Text style={stacked ? styles.subjectStacked : styles.subject} numberOfLines={stacked ? 2 : 1}>{subject}</Text>
            <View style={styles.chip}>
                <Text style={styles.chipText}>{type}</Text>
            </View>
        </View>
    );
}
