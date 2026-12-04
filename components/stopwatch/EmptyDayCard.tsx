import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { DEFAULT_STUDY_PET, type StudyPet } from '../../lib/pets';
import PetSprite from '../pet/PetSprite';
import { ClockIcon, MinusIcon } from './StopwatchIcons';
import { timelineStyles } from './timelineStyles';

interface EmptyDayCardProps {
    /**
     * `noStudy`: a day, today or before, with no session ("Hiç çalışman yok!", a red minus on
     * the line). `noPlan`: a day, today or after, with nothing planned ("Planlanmış çalışma yok!",
     * a red clock on the line).
     */
    kind: 'noStudy' | 'noPlan';
    /** The learner's study pet, drawn asleep on a day without study and waiting on one without plans. */
    pet?: StudyPet;
}

/** A timeline row for a day with nothing in it, as TUSBuddy's stopwatch and calendar draw it. */
export default function EmptyDayCard({ kind, pet = DEFAULT_STUDY_PET }: EmptyDayCardProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const shared = timelineStyles(colors);
    const noStudy = kind === 'noStudy';
    return (
        <View style={shared.row}>
            <View style={shared.gutter}>
                <View style={shared.line} />
                <View style={[shared.nodeSlot, { pointerEvents: 'none' }]}>
                    <View style={shared.node}>
                        {noStudy ? <MinusIcon color={colors.danger} size={18} /> : <ClockIcon color={colors.danger} size={18} />}
                    </View>
                </View>
            </View>
            <View style={shared.column}>
                <View style={[shared.card, styles.card]}>
                    <PetSprite pet={pet} size={52} kind={noStudy ? 'sleep' : 'base'} />
                    <Text style={[styles.text, { color: colors.textSecondary }]}>
                        {noStudy ? l('Hiç çalışman yok!', 'No study this day!') : l('Planlanmış çalışma yok!', 'Nothing planned!')}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { alignItems: 'center' },
    text: { flex: 1, fontSize: FontSize.md },
});
