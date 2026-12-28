import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from './AppText';
import {
    RecordingPresets,
    requestRecordingPermissionsAsync,
    setAudioModeAsync,
    setIsAudioActiveAsync,
    useAudioPlayer,
    useAudioPlayerStatus,
    useAudioRecorder,
    useAudioRecorderState,
    type RecordingOptions,
    type RecordingStatus,
} from 'expo-audio';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../constants/theme';
import { PRESS_OPACITY } from '../constants/motion';
import { alert, confirmAsync } from '../lib/confirm';
import { promptPermissionSettings } from '../lib/permissions';
import { saveMediaBytes, saveMediaFromUri } from '../lib/mediaStore';
import { sanitizeMediaFilename } from '../lib/mediaFilename';
import { getLegacyFileSystem } from '../lib/files';
import {
    MIN_RECORDING_MS,
    emptyLevels,
    formatRecordingTime,
    isEmptyLoadedTake,
    isUsableTake,
    levelFromMetering,
    pushLevel,
    recordingFileType,
    type RecorderPhase,
} from '../lib/audioRecording';
import { useI18n } from '../hooks/useI18n';
import { PauseIcon, PlayIcon, RetakeIcon } from './editor/AttachmentIcons';
import PressableScale from './PressableScale';
import { Button } from './ui/Button';
import { ProgressBar } from './ui/Feedback';
import { AppSheet } from './ui/Sheet';
import { HIT_TARGET, Radius } from './ui/tokens';
import { focusFaceProps } from './ui/focusFace';

interface AudioRecordModalProps {
    visible: boolean;
    onClose: () => void;
    /** Called with the saved media filename once a recording is kept. */
    onSaved: (filename: string) => void;
}

interface RecorderSheetProps extends AudioRecordModalProps {
    /** The sheet has slid away and its modal is gone, so the recorder can be let go. */
    onDismissed: () => void;
}

/** A voice note: one microphone needs one channel, which halves the file of the stereo preset. */
const VOICE_RECORDING: RecordingOptions = {
    ...RecordingPresets.HIGH_QUALITY,
    numberOfChannels: 1,
    bitRate: 96000,
    isMeteringEnabled: true,
};

type Take = { uri: string; durationMillis: number };

/**
 * What the player is given to let go of a take's file. iOS refuses `null` here ("cannot be cast to
 * AudioSource") although the types allow it; a source with no address unloads the player.
 */
const NO_TAKE = {};

/** Copy a finished take into the collection's media and return the name it is stored under. */
async function storeTake(uri: string): Promise<string> {
    if (Platform.OS === 'web') {
        const blob = await (await fetch(uri)).blob();
        const { extension, mimeType } = recordingFileType(blob.type);
        const filename = sanitizeMediaFilename(`${Date.now()}_kayit.${extension}`);
        await saveMediaBytes(filename, new Uint8Array(await blob.arrayBuffer()), mimeType);
        return filename;
    }
    const { extension, mimeType } = recordingFileType();
    const filename = sanitizeMediaFilename(`${Date.now()}_kayit.${extension}`);
    await saveMediaFromUri(filename, uri, mimeType);
    return filename;
}

/**
 * Hand the audio session back once the microphone is no longer needed. Left in record mode,
 * Bluetooth headphones stay in their low-quality call profile and other apps' audio stays off.
 */
async function releaseAudioSession(): Promise<void> {
    try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        await setIsAudioActiveAsync(false);
    } catch (error) {
        console.warn('[AudioRecordModal] could not release the audio session:', error);
    }
}

/** Delete a take from the recorder's cache folder once it is added or thrown away. A web take is a blob URL. */
function discardTakeFile(uri: string | null | undefined): void {
    if (!uri || Platform.OS === 'web' || !uri.startsWith('file://')) return;
    getLegacyFileSystem().deleteAsync(uri, { idempotent: true }).catch(() => undefined);
}

/** Whether the take on disk has sound in it. A browser's take cannot be looked at this way and is trusted. */
async function takeHasSound(uri: string): Promise<boolean> {
    if (Platform.OS === 'web' || !uri.startsWith('file://')) return true;
    try {
        const info = await getLegacyFileSystem().getInfoAsync(uri);
        return isUsableTake({ exists: info.exists, size: info.exists && !info.isDirectory ? info.size : 0 });
    } catch (error) {
        console.warn('[AudioRecordModal] could not look at the take:', error);
        return false;
    }
}

/**
 * Record a voice note for a field: record, pause and resume, listen back, record again, add.
 * A take is never thrown away by a stray tap or swipe — closing with one asks first.
 *
 * Every field of the editor has its own attach button, so the recorder, its player and the
 * status polling they need exist only while this sheet is on screen and sliding away.
 */
export default function AudioRecordModal({ visible, onClose, onSaved }: AudioRecordModalProps) {
    const [mounted, setMounted] = useState(visible);
    useEffect(() => {
        if (visible) {
            setMounted(true);
            return;
        }
        // iOS reports the end of the slide through onDismiss; the timer covers a dismissal it misses.
        const timer = setTimeout(() => setMounted(false), Platform.OS === 'ios' ? 600 : 0);
        return () => clearTimeout(timer);
    }, [visible]);
    const dismissed = useCallback(() => setMounted(false), []);
    if (!visible && !mounted) return null;
    return <RecorderSheet visible={visible} onClose={onClose} onSaved={onSaved} onDismissed={dismissed} />;
}

function RecorderSheet({ visible, onClose, onSaved, onDismissed }: RecorderSheetProps) {
    const { t, l } = useI18n();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const systemEndRef = useRef<(status: RecordingStatus) => void>(() => undefined);
    const recorder = useAudioRecorder(VOICE_RECORDING, (status) => systemEndRef.current(status));
    const recorderState = useAudioRecorderState(recorder, 100);
    // expo-audio hands the audio session back 100 ms after any player pauses unless the player
    // keeps it, and it does not count a recorder as a reason to keep it. The pause before every
    // take therefore switched the session off just as the microphone started: on an iPhone the
    // take never began ("Kayıt başlatılamadı") or came back silent and would not play. This sheet
    // releases the session itself when it closes.
    const player = useAudioPlayer(null, { updateInterval: 100, keepAudioSessionActive: true });
    const playback = useAudioPlayerStatus(player);
    const [phase, setPhase] = useState<RecorderPhase>('idle');
    const [take, setTake] = useState<Take | null>(null);
    const [levels, setLevels] = useState(emptyLevels);
    const [busy, setBusy] = useState(false);
    const phaseRef = useRef<RecorderPhase>('idle');
    const takeRef = useRef<Take | null>(null);
    const elapsedRef = useRef(0);
    const sessionClaimedRef = useRef(false);
    // Polls in a row that found the microphone stopped while the sheet said it was recording.
    const silentPollsRef = useRef(0);
    phaseRef.current = phase;
    takeRef.current = take;

    /** The phase, for the next render and at once for the recorder's own events. */
    const changePhase = (next: RecorderPhase) => {
        phaseRef.current = next;
        setPhase(next);
    };

    const keepTake = (next: Take | null) => {
        takeRef.current = next;
        setTake(next);
    };

    // Leaving the editor with the sheet open still gives the microphone's audio session back and
    // drops the take nobody added.
    useEffect(() => () => {
        if (sessionClaimedRef.current) void releaseAudioSession();
        discardTakeFile(takeRef.current?.uri);
    }, []);

    useEffect(() => {
        if (phase !== 'recording') {
            silentPollsRef.current = 0;
            return;
        }
        elapsedRef.current = Math.max(elapsedRef.current, recorderState.durationMillis);
        setLevels((current) => pushLevel(current, levelFromMetering(recorderState.metering)));
        // A call, Siri or another app can take the microphone away mid-take. The recorder only
        // pauses then, so the sheet says so and Resume carries on from where it stopped.
        if (Platform.OS !== 'ios') return;
        silentPollsRef.current = recorder.isRecording ? 0 : silentPollsRef.current + 1;
        if (silentPollsRef.current < 3) return;
        silentPollsRef.current = 0;
        try {
            recorder.pause();
        } catch (error) {
            console.warn('[AudioRecordModal] could not settle an interrupted take:', error);
        }
        changePhase('paused');
    }, [phase, recorder, recorderState.durationMillis, recorderState.metering]);

    // iOS stops the microphone when the app leaves the screen; pausing first keeps the take whole
    // and leaves the sheet saying what actually happened.
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state !== 'background' || phaseRef.current !== 'recording') return;
            try {
                recorder.pause();
                changePhase('paused');
            } catch (error) {
                console.warn('[AudioRecordModal] pause on background failed:', error);
            }
        });
        return () => subscription.remove();
    }, [recorder]);

    // A take that loads as nothing (the microphone never fed it) is not offered for adding.
    useEffect(() => {
        if (phase !== 'recorded' || !take) return;
        if (!isEmptyLoadedTake(playback)) return;
        rejectEmptyTake();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase, take, playback.isLoaded, playback.duration, playback.playbackState]);

    const rejectEmptyTake = () => {
        discardTakeFile(takeRef.current?.uri);
        keepTake(null);
        player.replace(NO_TAKE);
        changePhase('idle');
        alert(
            t('common.error'),
            l(
                'Kayıtta ses yok; mikrofon ses almamış olabilir. Lütfen yeniden kaydet.',
                'The recording has no sound in it; the microphone may not have picked anything up. Please record again.',
            ),
        );
    };

    const startRecording = async () => {
        setBusy(true);
        const previous = takeRef.current;
        try {
            const permission = await requestRecordingPermissionsAsync();
            if (!permission.granted) {
                await promptPermissionSettings({
                    title: l('İzin gerekli', 'Permission Required'),
                    message: l(
                        'Ses kaydetmek için mikrofon izni vermen gerekiyor. Ayarlardan mikrofon iznini açabilirsin.',
                        'Allow microphone access to record audio. You can enable microphone access in Settings.',
                    ),
                    settingsLabel: l('Ayarları Aç', 'Open Settings'),
                    cancelLabel: t('common.cancel'),
                });
                return;
            }
            // The take being listened to stops, and the player lets go of its file.
            if (player.playing) player.pause();
            if (previous) player.replace(NO_TAKE);
            sessionClaimedRef.current = true;
            await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
            // Every take is a new file, so a retake never writes over the one it replaces.
            await recorder.prepareToRecordAsync(VOICE_RECORDING);
            recorder.record();
            // iOS can refuse the microphone without an error, to a call or another app holding it.
            if (Platform.OS === 'ios' && !recorder.isRecording) throw new Error('The recorder did not start.');
            keepTake(null);
            discardTakeFile(previous?.uri);
            setLevels(emptyLevels());
            elapsedRef.current = 0;
            changePhase('recording');
        } catch (error) {
            console.warn('[AudioRecordModal] start failed:', error);
            try {
                if (recorder.isRecording) await recorder.stop();
            } catch {
                // Nothing was recording.
            }
            // A failed retake leaves the earlier take to listen to and add.
            if (previous) {
                player.replace({ uri: previous.uri });
                await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
            }
            alert(
                t('common.error'),
                l(
                    'Kayıt başlatılamadı. Mikrofonu kullanan bir arama ya da başka bir uygulama varsa kapatıp yeniden dene.',
                    'Could not start recording. If a call or another app is using the microphone, end it and try again.',
                ),
            );
        } finally {
            setBusy(false);
        }
    };

    const pauseOrResume = () => {
        try {
            if (phase === 'recording') {
                recorder.pause();
                changePhase('paused');
            } else if (phase === 'paused') {
                recorder.record();
                if (Platform.OS === 'ios' && !recorder.isRecording) {
                    alert(t('common.error'), l('Kayda devam edilemedi; mikrofon şu anda kullanılamıyor.', 'Could not resume; the microphone is not available right now.'));
                    return;
                }
                changePhase('recording');
            }
        } catch (error) {
            console.warn('[AudioRecordModal] pause/resume failed:', error);
        }
    };

    /**
     * Stop the microphone and keep what it recorded, ready to be heard or added. Listening back
     * uses the ordinary playback route — the loudspeaker, or headphones in their full-quality
     * profile rather than the call profile a microphone needs.
     */
    const finishTake = async (): Promise<Take | null> => {
        const durationMillis = Math.max(elapsedRef.current, recorder.getStatus().durationMillis);
        changePhase('recorded');
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch((error) => {
            console.warn('[AudioRecordModal] could not switch to playback:', error);
        });
        const uri = recorder.uri;
        if (!uri || !(await takeHasSound(uri))) {
            discardTakeFile(uri);
            keepTake(null);
            changePhase('idle');
            return null;
        }
        const finished = { uri, durationMillis };
        keepTake(finished);
        player.replace({ uri });
        return finished;
    };

    // The recorder's own report that a take ended. One this sheet stopped is already past
    // recording by then; one the system ended (its media services reset, the take cut short) is
    // kept up to where it stopped when it holds sound, and otherwise reported.
    systemEndRef.current = (status) => {
        if (!status.isFinished) return;
        if (phaseRef.current !== 'recording' && phaseRef.current !== 'paused') return;
        if (status.hasError || status.mediaServicesDidReset) {
            changePhase('idle');
            keepTake(null);
            alert(t('common.error'), l('Kayıt yarıda kesildi. Lütfen yeniden kaydet.', 'The recording was cut off. Please record again.'));
            return;
        }
        void finishTake().then((kept) => {
            if (!kept) rejectEmptyTake();
        }).catch((error) => console.warn('[AudioRecordModal] could not keep an interrupted take:', error));
    };

    const stopRecording = async () => {
        setBusy(true);
        try {
            if (!(await finishTake())) rejectEmptyTake();
        } catch (error) {
            console.warn('[AudioRecordModal] stop failed:', error);
            changePhase('idle');
            alert(t('common.error'), l('Kayıt durdurulamadı.', 'Could not stop the recording.'));
        } finally {
            setBusy(false);
        }
    };

    const togglePlayback = () => {
        if (playback.playing) {
            player.pause();
            return;
        }
        if (playback.duration > 0 && playback.currentTime >= playback.duration - 0.05) void player.seekTo(0);
        player.play();
    };

    const close = async () => {
        if (player.playing) player.pause();
        if (sessionClaimedRef.current) {
            sessionClaimedRef.current = false;
            await releaseAudioSession();
        }
        onClose();
    };

    const add = async () => {
        setBusy(true);
        try {
            const kept = phase === 'recording' || phase === 'paused' ? await finishTake() : take;
            if (!kept) {
                rejectEmptyTake();
                return;
            }
            if (player.playing) player.pause();
            const filename = await storeTake(kept.uri);
            keepTake(null);
            discardTakeFile(kept.uri);
            onSaved(filename);
            await close();
        } catch (error) {
            console.warn('[AudioRecordModal] save failed:', error);
            alert(t('common.error'), l('Ses kaydı kaydedilemedi.', 'Could not save the audio recording.'));
        } finally {
            setBusy(false);
        }
    };

    const requestClose = async () => {
        if (busy) return;
        if (phase !== 'idle') {
            const discard = await confirmAsync(
                l('Kayıt silinsin mi?', 'Discard the recording?'),
                l('Kaydettiğin ses alana eklenmeden silinecek.', 'What you recorded will be deleted without being added.'),
                { destructive: true, confirmLabel: l('Sil', 'Delete') },
            );
            if (!discard) return;
            try {
                if (phaseRef.current === 'recording' || phaseRef.current === 'paused') {
                    changePhase('idle');
                    await recorder.stop();
                    discardTakeFile(recorder.uri);
                }
            } catch (error) {
                console.warn('[AudioRecordModal] discard failed:', error);
            }
            discardTakeFile(takeRef.current?.uri);
            keepTake(null);
        }
        await close();
    };

    const recordedMs = phase === 'idle'
        ? 0
        : phase === 'recorded'
            ? take?.durationMillis ?? 0
            : Math.max(elapsedRef.current, recorderState.durationMillis);
    const listening = phase === 'recorded' && (playback.playing || playback.currentTime > 0);
    const clockMs = listening ? playback.currentTime * 1000 : recordedMs;
    const progress = listening && playback.duration > 0 ? Math.min(1, playback.currentTime / playback.duration) : 0;
    const canAdd = !busy && ((phase === 'recorded' && take !== null) || ((phase === 'recording' || phase === 'paused') && recordedMs >= MIN_RECORDING_MS));

    const status = phase === 'idle'
        ? l('Başlamak için dokun. Bitirdiğinde dinleyip ekleyebilirsin.', 'Tap to start. When you stop, you can listen back and add it.')
        : phase === 'recording'
            ? l('Kaydediliyor', 'Recording')
            : phase === 'paused'
                ? l('Duraklatıldı', 'Paused')
                : playback.playing
                    ? l('Dinleniyor', 'Playing')
                    : l('Dinleyip ekleyebilirsin', 'Listen back, then add');

    const secondary = phase === 'recording' || phase === 'paused' || phase === 'recorded' ? (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={styles.secondaryButton}
            onPress={phase === 'recorded' ? startRecording : pauseOrResume}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={phase === 'recording'
                ? l('Kaydı duraklat', 'Pause recording')
                : phase === 'paused'
                    ? l('Kayda devam et', 'Resume recording')
                    : l('Yeniden kaydet', 'Record again')}
        >
            <View style={styles.secondaryCircle} {...focusFaceProps}>
                {phase === 'recording' ? <PauseIcon color={colors.textPrimary} size={20} />
                    : phase === 'paused' ? <View style={styles.resumeDot} />
                        : <RetakeIcon color={colors.textPrimary} size={22} />}
            </View>
            <Text style={styles.secondaryLabel}>
                {phase === 'recording' ? l('Duraklat', 'Pause') : phase === 'paused' ? l('Devam', 'Resume') : l('Yeniden', 'Redo')}
            </Text>
        </TouchableOpacity>
    ) : null;

    const primary = phase === 'recorded' ? (
        <PressableScale
            style={[styles.primaryButton, styles.playButton]}
            activeOpacity={PRESS_OPACITY.face}
            onPress={togglePlayback}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={playback.playing ? l('Dinlemeyi durdur', 'Pause playback') : l('Kaydı dinle', 'Play the recording')}
        >
            {playback.playing ? <PauseIcon color={colors.onAccent} size={28} /> : <PlayIcon color={colors.onAccent} size={30} />}
        </PressableScale>
    ) : (
        <PressableScale
            style={styles.primaryButton}
            activeOpacity={PRESS_OPACITY.face}
            onPress={phase === 'idle' ? startRecording : stopRecording}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={phase === 'idle' ? l('Kaydı başlat', 'Start recording') : l('Kaydı bitir', 'Stop recording')}
        >
            <View style={phase === 'idle' ? styles.recordDot : styles.stopSquare} />
        </PressableScale>
    );

    // The Add button spins while a take is being finished or stored, and is faded only when there
    // is nothing to add.
    const adding = busy && phase !== 'idle';

    return (
        // A stray swipe never throws a take away: the sheet is pulled down only while it is empty,
        // and Cancel (a wide window's close button) and the backdrop ask first when there is
        // something recorded.
        <AppSheet
            scrolls
            visible={visible}
            onClose={requestClose}
            title={l('Ses kaydet', 'Record Audio')}
            cancelLabel={l('Vazgeç', 'Cancel')}
            cancelDisabled={busy}
            swipeEnabled={phase === 'idle' && !busy}
            backdropLabel={l('Ses kaydı penceresini kapat', 'Close audio recording dialog')}
            onDismiss={onDismissed}
        >
            <View style={styles.body}>
                <Text style={styles.clock} accessibilityRole="timer">{formatRecordingTime(clockMs)}</Text>
                <View style={styles.statusRow}>
                    {phase === 'recording' ? <View style={styles.liveDot} /> : null}
                    <Text style={styles.status}>{status}</Text>
                </View>

                {/* The clock speaks the time; the bar and the meter are only for the eye. */}
                {phase === 'recorded' ? (
                    <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                        <ProgressBar value={progress} />
                    </View>
                ) : (
                    <View style={styles.meter} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                        {levels.map((level, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.meterBar,
                                    { height: 4 + level * 32 },
                                    phase === 'recording' && styles.meterBarLive,
                                ]}
                            />
                        ))}
                    </View>
                )}

                <View style={styles.controls}>
                    <View style={styles.sideSlot}>{secondary}</View>
                    {primary}
                    <View style={styles.sideSlot} />
                </View>
            </View>
            <Button
                label={l('Ekle', 'Add')}
                onPress={add}
                disabled={!adding && !canAdd}
                busy={adding}
                style={styles.add}
            />
        </AppSheet>
    );
}

function createStyles(colors: ColorScheme) {
    const record = colors.danger;
    return StyleSheet.create({
        body: { alignItems: 'center' },
        clock: {
            marginTop: Spacing.sm,
            fontSize: 44,
            fontWeight: '300',
            color: colors.textPrimary,
            fontVariant: ['tabular-nums'],
        },
        statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.s6, minHeight: 20 },
        liveDot: { width: 8, height: 8, borderRadius: Radius.pill, backgroundColor: record },
        status: { flexShrink: 1, fontSize: FontSize.sm, color: colors.textMuted, textAlign: 'center' },
        meter: {
            height: 40,
            marginTop: Spacing.lg,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
        },
        meterBar: { width: 3, borderRadius: 2, backgroundColor: colors.border },
        meterBarLive: { backgroundColor: record },
        // As tall as the meter it replaces, so the controls below stay where they were.
        track: {
            alignSelf: 'stretch',
            marginTop: Spacing.lg + 17,
            marginBottom: 17,
            marginHorizontal: Spacing.xl,
        },
        controls: {
            marginTop: Spacing.xl,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
        },
        sideSlot: { width: 96, alignItems: 'center' },
        // The recorder's own round controls, drawn like the system's voice recorder.
        primaryButton: {
            width: 76,
            height: 76,
            borderRadius: Radius.pill,
            borderWidth: 4,
            borderColor: colors.borderLight,
            alignItems: 'center',
            justifyContent: 'center',
        },
        playButton: { borderWidth: 0, backgroundColor: colors.accent },
        recordDot: { width: 56, height: 56, borderRadius: Radius.pill, backgroundColor: record },
        stopSquare: { width: 28, height: 28, borderRadius: Radius.control, backgroundColor: record },
        secondaryButton: { minHeight: HIT_TARGET, alignItems: 'center', gap: Spacing.s6 },
        secondaryCircle: {
            width: 48,
            height: 48,
            borderRadius: Radius.pill,
            backgroundColor: colors.bgSecondary,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
        },
        resumeDot: { width: 18, height: 18, borderRadius: Radius.pill, backgroundColor: record },
        secondaryLabel: { fontSize: FontSize.xs, color: colors.textMuted, fontWeight: '500' },
        add: { marginTop: Spacing.xl },
    });
}
