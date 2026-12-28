import React, { useRef, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { OnboardingLayout, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useAppSettings } from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { formatCount } from '../../lib/i18n';
import {
    DAILY_NEW_CHOICES,
    REMINDER_TIMES,
    daysUntilExam,
    examDateLabel,
    newCardsByExam,
    type DailyNewChoice,
    type OnboardingThemeMode,
    type ReminderTime,
} from '../../lib/onboarding';
import { PET_ANIMALS, petAnimalName } from '../../lib/pets';
import { requestStudyNotificationPermission } from '../../lib/studyNotifications';
import { studyReminderCopy } from '../../lib/studyReminderSchedule';
import { PET_THUMBS } from '../pet/petAssets';
import PetSprite from '../pet/PetSprite';
import Sink from './Sink';
import { DataCard, FactLabel, OptionRow, PlainButton, PrimaryButton, ScreenFrame, Spacer, Stage, obText, useCountUp, type BearPose } from './parts';
import type { ScreenProps } from './screenProps';

const APP_MARK = require('../../assets/app-mark.png');

/** 10 · The new cards a day the learner aims for: a goal kept with the profile, not a limit. */
export function DailyScreen({ answers, set, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l, locale } = useI18n();
    const days = answers.examYmd ? daysUntilExam(answers.examYmd) : 0;
    const total = newCardsByExam(days, answers.dailyNew);
    const shown = useCountUp(total, { duration: 450, run: answers.dailyTouched });

    const names: Record<DailyNewChoice, string> = { 10: l('Hafif', 'Light'), 20: l('Düzenli', 'Steady'), 40: l('Yoğun', 'Intense') };
    let pose: BearPose = 'think';
    let title = l('Günde kaç yeni kart hedefleyelim?', 'How many new cards a day shall we aim for?');
    let note = l('Bu bir hedef; uygulama yeni kartı sınırlamaz.', 'It is a goal; the app does not cap new cards.');
    if (answers.dailyTouched) {
        pose = 'approve';
        [title, note] = ({
            10: [l('Hafif tempo.', 'A light pace.'), l('Aksatmamak, çok çözmekten önemli.', 'Showing up matters more than volume.')],
            20: [l('Dengeli bir tempo.', 'A balanced pace.'), l('Her gün aynı sayı, en kolay tutulan hedeftir.', 'The same number every day is the easiest goal to keep.')],
            40: [l('Yoğun tempo.', 'An intense pace.'), l('Tekrarlar da büyür; zorlarsa daha az çözersin.', 'Reviews grow with it; study fewer if it gets heavy.')],
        } as const)[answers.dailyNew];
    }

    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Bu tempoyla gidelim', 'Let’s go at this pace')} onPress={next} />}>
            <Stage pose={pose} title={title} note={note} />
            <View style={styles.options} accessibilityRole="radiogroup">
                {DAILY_NEW_CHOICES.map((choice) => (
                    <OptionRow
                        key={choice}
                        title={l(`${choice} yeni kart`, `${choice} new cards`)}
                        note={names[choice]}
                        selected={answers.dailyNew === choice}
                        onPress={() => set({ dailyNew: choice, dailyTouched: true })}
                    />
                ))}
            </View>
            {answers.examYmd ? (
                <DataCard style={styles.sum}>
                    <FactLabel>{l(`${examDateLabel(answers.examYmd, locale)} sınavına kadar`, `Until the ${examDateLabel(answers.examYmd, locale)} exam`)}</FactLabel>
                    <View style={styles.sumRow}>
                        <Text style={[obText.figureXL, { color: palette.ink }]}>{formatCount(Math.round(shown), locale)}</Text>
                        <Text style={[styles.sumUnit, { color: palette.secondary }]}>{l('yeni kart', 'new cards')}</Text>
                    </View>
                    <Text style={[styles.sumNote, { color: palette.secondary }]}>
                        {l(
                            `${formatCount(days, locale)} gün × ${answers.dailyNew} yeni kart. Tekrarlar buna eklenir.`,
                            `${formatCount(days, locale)} days × ${answers.dailyNew} new cards. Reviews come on top.`,
                        )}
                    </Text>
                </DataCard>
            ) : null}
            <Spacer />
        </ScreenFrame>
    );
}

/** 11 · Appearance and the study buddy. A tap on an appearance changes the whole flow at once. */
export function LookScreen({ answers, set, next, back, progress, onTheme }: ScreenProps & { onTheme: (mode: OnboardingThemeMode) => void }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const [last, setLast] = useState<'theme' | 'pet' | null>(null);
    const cramped = useCrampedText();
    const petName = petAnimalName(answers.pet.animal, l);
    const onPad = Platform.OS === 'ios' && Platform.isPad;

    const themes: { mode: OnboardingThemeMode; name: string; say: [string, string] }[] = [
        { mode: 'light', name: l('Açık', 'Light'), say: [l('Açık görünüm.', 'Light appearance.'), l('Gündüz ve aydınlık ortam için.', 'For daytime and bright rooms.')] },
        { mode: 'dark', name: l('Koyu', 'Dark'), say: [l('Koyu görünüm.', 'Dark appearance.'), l('Gece çalışırken gözü yormaz.', 'Easy on the eyes at night.')] },
        { mode: 'system', name: l('Sistem', 'System'), say: [onPad ? l('iPad’in ayarını izlerim.', 'I follow your iPad’s setting.') : l('iPhone’un ayarını izlerim.', 'I follow your iPhone’s setting.'), l('Gündüz açık, gece koyu.', 'Light by day, dark by night.')] },
    ];
    let pose: BearPose = 'stand';
    let title = l('Nasıl görünsün, yanında kim dursun?', 'How should it look, and who stands by you?');
    let note = l('Dokunduğun an her yer değişir.', 'Everything changes the moment you tap.');
    if (last === 'theme') {
        pose = 'approve';
        [title, note] = themes.find((theme) => theme.mode === answers.themeMode)?.say ?? [title, note];
    } else if (last === 'pet') {
        pose = 'approve';
        title = l(`${petName} seninle.`, `${petName} is with you.`);
        note = l('Kronometre’yi başlatınca yanında durur.', 'It stands by you once you start the Kronometre.');
    }

    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} />}>
            <Stage small pose={pose} title={title} note={note} />
            <Text style={[obText.groupLabel, styles.groupLabel, { color: palette.secondary }]}>{l('Görünüm', 'Appearance')}</Text>
            <View style={[styles.themes, cramped && styles.stacked]} accessibilityRole="radiogroup" accessibilityLabel={l('Görünüm', 'Appearance')}>
                {themes.map((theme) => {
                    const selected = answers.themeMode === theme.mode;
                    return (
                        <Sink
                            key={theme.mode}
                            onPress={() => {
                                set({ themeMode: theme.mode });
                                setLast('theme');
                                onTheme(theme.mode);
                            }}
                            faceColor={selected ? palette.greenTint : palette.surface}
                            edgeColor={selected ? palette.greenDeep : palette.ink}
                            borderColor={selected ? palette.green : palette.ink}
                            radius={13}
                            style={cramped ? undefined : styles.theme}
                            faceStyle={styles.themeFace}
                            accessibilityRole="radio"
                            accessibilityLabel={theme.name}
                            checked={selected}
                        >
                            <View style={[styles.swatch, { borderColor: palette.swatchRing, backgroundColor: theme.mode === 'dark' ? palette.swatchDark : palette.swatchLight }]}>
                                {theme.mode === 'system' ? <View style={[styles.swatchHalf, { backgroundColor: palette.swatchDark }]} /> : null}
                            </View>
                            <Text style={[styles.themeName, { color: palette.ink }]}>{theme.name}</Text>
                        </Sink>
                    );
                })}
            </View>
            <View style={styles.petHead}>
                <Text style={[obText.groupLabel, { color: palette.secondary }]}>{l('Çalışma yoldaşı', 'Study buddy')}</Text>
                <Text style={[styles.petName, { color: palette.ink }]}>{petName}</Text>
            </View>
            <View style={styles.pets} accessibilityRole="radiogroup" accessibilityLabel={l('Çalışma yoldaşı', 'Study buddy')}>
                {PET_ANIMALS.map((animal) => {
                    const selected = answers.pet.animal === animal.id;
                    return (
                        <Sink
                            key={animal.id}
                            onPress={() => {
                                set({ pet: { ...answers.pet, animal: animal.id } });
                                setLast('pet');
                            }}
                            faceColor={selected ? palette.greenTint : palette.surface}
                            edgeColor="transparent"
                            borderColor={selected ? palette.green : palette.divider}
                            radius={12}
                            style={styles.pet}
                            faceStyle={styles.petFace}
                            accessibilityRole="radio"
                            accessibilityLabel={l(animal.tr, animal.en)}
                            checked={selected}
                        >
                            {selected
                                ? <PetSprite pet={{ ...answers.pet, accessories: [] }} size={46} kind="wave" />
                                : <Image source={PET_THUMBS[animal.id][1]} style={styles.petThumb} accessibilityIgnoresInvertColors />}
                        </Sink>
                    );
                })}
            </View>
            <Text style={[obText.helpCentered, styles.lookHelp, { color: palette.secondary }]}>
                {l(
                    'Yoldaşın Kronometre çalışırken yanında durur. İkisini de sonra Ayarlar’dan değiştirebilirsin.',
                    'Your buddy stands by you while the Kronometre runs. You can change both later in Settings.',
                )}
            </Text>
            <Spacer />
        </ScreenFrame>
    );
}

/** 12 · One reminder a day, at a time the learner picks. "Hatırlat" opens the real iOS question. */
export function ReminderScreen({ answers, set, next, back, progress }: ScreenProps) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const { settings } = useAppSettings();
    const asking = useRef(false);
    const cramped = useCrampedText();
    const sample = studyReminderCopy(settings, answers.dailyNew);
    const names: Record<ReminderTime, string> = {
        '08:00': l('Sabah', 'Morning'),
        '13:00': l('Öğle', 'Noon'),
        '20:00': l('Akşam', 'Evening'),
        '22:30': l('Gece', 'Night'),
    };

    const remind = async () => {
        if (asking.current) return;
        asking.current = true;
        let granted = false;
        try {
            granted = (await requestStudyNotificationPermission()).allowsAlert;
        } catch (error) {
            console.warn('[Onboarding] notification permission failed:', error);
        }
        asking.current = false;
        set({ reminder: granted ? 'on' : 'off' });
        next();
    };

    return (
        <ScreenFrame
            onBack={back}
            progress={progress}
            footer={(
                <>
                    <PrimaryButton label={l('Hatırlat', 'Remind me')} onPress={() => { void remind(); }} />
                    <PlainButton
                        label={l('Şimdi değil', 'Not now')}
                        onPress={() => {
                            set({ reminder: 'off' });
                            next();
                        }}
                    />
                </>
            )}
        >
            <Stage
                pose="stopwatch"
                title={l('Günde bir kez hatırlatayım mı?', 'Shall I remind you once a day?')}
                note={l('Saatini sen seç.', 'You pick the time.')}
            />
            <View style={[styles.times, cramped && styles.wrapped]} accessibilityRole="radiogroup">
                {REMINDER_TIMES.map((time) => {
                    const selected = answers.reminderTime === time;
                    return (
                        <Sink
                            key={time}
                            onPress={() => set({ reminderTime: time })}
                            faceColor={selected ? palette.greenTint : palette.surface}
                            edgeColor={selected ? palette.greenDeep : palette.ink}
                            borderColor={selected ? palette.green : palette.ink}
                            radius={13}
                            style={[styles.time, cramped && styles.half]}
                            faceStyle={styles.timeFace}
                            accessibilityRole="radio"
                            accessibilityLabel={`${names[time]}, ${time}`}
                            checked={selected}
                        >
                            <Text style={[styles.timeName, { color: selected ? palette.chosenNote : palette.secondary }]}>{names[time]}</Text>
                            <Text style={[styles.timeClock, { color: palette.ink }]}>{time}</Text>
                        </Sink>
                    );
                })}
            </View>
            <View
                style={[styles.notice, { backgroundColor: palette.noticeSurface, borderColor: palette.noticeBorder }]}
                accessible
                accessibilityLabel={l(`Örnek bildirim: ${sample.title}. ${sample.body}`, `Sample notification: ${sample.title}. ${sample.body}`)}
            >
                <Image source={APP_MARK} style={styles.noticeMark} accessibilityIgnoresInvertColors />
                <View style={styles.noticeText}>
                    <View style={styles.noticeHead}>
                        <Text style={[styles.noticeTitle, { color: palette.noticeText }]} numberOfLines={2}>{sample.title}</Text>
                        <Text style={[styles.noticeTime, { color: palette.noticeMuted }]}>{answers.reminderTime}</Text>
                    </View>
                    <Text style={[styles.noticeBody, { color: palette.noticeText }]}>{sample.body}</Text>
                </View>
            </View>
            <Text style={[obText.helpCentered, styles.reminderHelp, { color: palette.secondary }]}>
                {l(
                    'Örnek bildirim. Tekrarı bekleyen kartın olduğu günlerde, günde bir kez gelir; Ayarlar’dan kapatırsın.',
                    'A sample. It comes once a day, on days with reviews waiting; turn it off in Settings.',
                )}
            </Text>
            <Spacer />
        </ScreenFrame>
    );
}

const styles = StyleSheet.create({
    options: { gap: 10, marginTop: 16 },
    sum: { paddingHorizontal: 16, paddingTop: 15, paddingBottom: 14 },
    sumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 },
    sumUnit: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
    sumNote: { marginTop: 8, fontSize: 13.5, lineHeight: 18, fontWeight: '500' },

    groupLabel: { marginTop: 16, marginHorizontal: 2 },
    themes: { flexDirection: 'row', gap: 8, marginTop: 8 },
    theme: { flex: 1 },
    themeFace: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
    themeName: { fontSize: 15, lineHeight: 19, fontWeight: '700', letterSpacing: -0.1 },
    swatch: { width: 22, height: 28, borderRadius: 6, borderWidth: OnboardingLayout.border, overflow: 'hidden' },
    swatchHalf: { position: 'absolute', left: 9, top: -8, width: 30, height: 44, transform: [{ rotate: '38deg' }] },
    petHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 16, marginHorizontal: 2 },
    petName: { fontSize: 13.5, lineHeight: 17, fontWeight: '700', letterSpacing: -0.1 },
    pets: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 4, marginTop: 8 },
    pet: { width: '18.6%' },
    petFace: { height: 58, alignItems: 'center', justifyContent: 'center' },
    petThumb: { width: 46, height: 46 },
    lookHelp: { marginTop: 10 },

    // Large text on a narrow phone: the four times stand two by two, the appearances one to a row.
    wrapped: { flexWrap: 'wrap' },
    half: { flexBasis: '45%' },
    stacked: { flexDirection: 'column' },
    times: { flexDirection: 'row', gap: 8, marginTop: 16 },
    time: { flex: 1 },
    timeFace: { minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 4 },
    timeName: { fontSize: 12, lineHeight: 14, fontWeight: '600' },
    timeClock: { fontSize: 16.5, lineHeight: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
    notice: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 22, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },
    noticeMark: { width: 38, height: 38, borderRadius: 9 },
    noticeText: { flex: 1 },
    noticeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
    noticeTitle: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '600' },
    noticeTime: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
    noticeBody: { fontSize: 14.5, lineHeight: 19, fontWeight: '400', marginTop: 1 },
    reminderHelp: { marginTop: 12 },
});
