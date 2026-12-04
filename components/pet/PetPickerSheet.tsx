import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Spacing } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { DEFAULT_STUDY_PET, petAnimalName, type StudyPet } from '../../lib/pets';
import { SheetScrollView } from '../SwipeDismissSheet';
import { AppSheet } from '../ui/Sheet';
import PetPicker from './PetPicker';
import PetSprite from './PetSprite';
import PetPop from './PetPop';
import PetStepper from './PetStepper';

/**
 * "Çalışma arkadaşı": the sheet that changes the study pet, from the Kronometre's settings and from
 * Settings › General. The pet at the top wears every change at once, and each change is kept at once.
 */
export default function PetPickerSheet({ visible, pet, onChange, onClose }: {
    visible: boolean;
    pet: StudyPet | undefined;
    onChange: (pet: StudyPet) => void;
    onClose: () => void;
}) {
    const { l } = useI18n();
    // The sheet keeps the choice itself, so taps in quick succession build on each other rather
    // than on a stored value that has not caught up yet. Each opening starts from what is stored.
    const [value, setValue] = useState<StudyPet>(pet ?? DEFAULT_STUDY_PET);
    // Reset while rendering the opening, so not even one frame shows the previous choice; the stored
    // value changing under the open sheet is this sheet's own write.
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setValue(pet ?? DEFAULT_STUDY_PET);
    }
    const change = (next: StudyPet) => {
        setValue(next);
        onChange(next);
    };
    return (
        <AppSheet
            visible={visible}
            onClose={onClose}
            title={l('Çalışma arkadaşı', 'Study buddy')}
            subtitle={petAnimalName(value.animal, l)}
        >
            <SheetScrollView style={styles.body} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <PetStepper pet={value} onChange={change}>
                    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={l(`Seçilen: ${petAnimalName(value.animal, l)}`, `Chosen: ${petAnimalName(value.animal, l)}`)}>
                        <PetPop pet={value} size={132}><PetSprite pet={value} size={132} /></PetPop>
                    </View>
                </PetStepper>
                <PetPicker value={value} onChange={change} />
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    body: { flexShrink: 1 },
    content: { gap: Spacing.md, paddingBottom: Spacing.lg },
});
