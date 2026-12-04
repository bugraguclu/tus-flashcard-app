import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { petAnimalName, type StudyPet } from '../../lib/pets';
import PetPicker from '../pet/PetPicker';
import PetSprite from '../pet/PetSprite';
import PetPop from '../pet/PetPop';
import PetStepper from '../pet/PetStepper';
import { Button, IconButton } from '../ui/Button';
import { BackIcon } from '../ui/icons';
import { Type } from '../ui/tokens';

/**
 * A first-run page after the welcome: the study buddy that keeps the learner company on the
 * Kronometre. The big pet at the top is the preview; the arrows either side, the animal grid and its five
 * looks change it at once. Only Continue keeps the choice; accessories wait in Settings.
 */
export default function PetChoiceScreen({ pet, onChange, onContinue, onBack }: {
    pet: StudyPet;
    onChange: (pet: StudyPet) => void;
    onContinue: () => void;
    /** Back to the welcome page, keeping the pet picked so far. */
    onBack: () => void;
}) {
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const { l } = useI18n();
    const name = petAnimalName(pet.animal, l);

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: colors.bgPrimary }}
            contentContainerStyle={[
                styles.content,
                { paddingTop: insets.top + Spacing.xxl, paddingBottom: Math.max(insets.bottom, Spacing.lg) + Spacing.xs },
            ]}
            showsVerticalScrollIndicator={false}
        >
            <View style={[styles.back, { top: insets.top + Spacing.xs }]}>
                <IconButton accessibilityLabel={l('Geri', 'Back')} onPress={onBack}>
                    <BackIcon color={colors.accent} />
                </IconButton>
            </View>
            <View style={styles.column}>
                <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
                    {l('Çalışma arkadaşını seç', 'Pick your study buddy')}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                    {l(
                        'Kronometrede seninle çalışır, hedefine ulaşınca sevinir.',
                        'It studies with you on the stopwatch and cheers when you reach your goal.',
                    )}
                </Text>

                <View style={styles.preview}>
                    <PetStepper pet={pet} onChange={onChange}>
                        <View style={styles.chosen} accessible accessibilityLiveRegion="polite" accessibilityLabel={l(`Seçilen: ${name}`, `Chosen: ${name}`)}>
                            <PetPop pet={pet} size={168}><PetSprite pet={pet} size={168} kind="wave" /></PetPop>
                            <Text style={[styles.name, { color: colors.textPrimary }]}>{name}</Text>
                        </View>
                    </PetStepper>
                </View>

                <PetPicker value={pet} onChange={onChange} sections="animal" />

                <View style={styles.footer}>
                    <Button label={l('Devam et', 'Continue')} onPress={onContinue} style={styles.continue} />
                    <Text style={[Type.caption, styles.hint, { color: colors.textMuted }]}>
                        {l(
                            'Steteskop, bone, gözlük gibi aksesuarları istediğin zaman Ayarlar’dan seçebilirsin.',
                            'You can pick accessories such as a stethoscope, a cap or glasses any time in Settings.',
                        )}
                    </Text>
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    content: { flexGrow: 1, paddingHorizontal: Spacing.xxl },
    back: { position: 'absolute', left: Spacing.sm, zIndex: 1 },
    column: { flexGrow: 1, width: '100%', maxWidth: 420, alignSelf: 'center' },
    title: { fontSize: FontSize.title, lineHeight: 38, fontWeight: '700', textAlign: 'center' },
    subtitle: { fontSize: FontSize.lg, lineHeight: 23, textAlign: 'center', marginTop: Spacing.md, alignSelf: 'center', maxWidth: 320 },
    preview: { flexGrow: 1, justifyContent: 'center', paddingVertical: Spacing.xl },
    chosen: { alignItems: 'center' },
    name: { fontSize: FontSize.lg, fontWeight: '600', marginTop: Spacing.xs },
    footer: { paddingTop: Spacing.xxl, gap: Spacing.sm, alignItems: 'center' },
    continue: { alignSelf: 'stretch' },
    hint: { textAlign: 'center' },
});
