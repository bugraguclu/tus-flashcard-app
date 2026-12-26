import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useSync } from '../../contexts/SyncContext';
import { useI18n } from '../../hooks/useI18n';
import { isAccountRequestError } from '../../lib/accountApi';
import { accountErrorMessage } from '../../lib/accountMessages';
import { confirm } from '../../lib/confirm';
import type { SyncDeviceInfo } from '../../lib/syncContract';
import { Button } from '../ui/Button';
import { Section } from '../ui/Card';
import { Notice } from '../ui/Feedback';
import { ListRow } from '../ui/Rows';
import { HeldObjectsSection, MediaSyncNotices, MediaSyncRow } from './SyncDetails';
import { syncStatusLine, syncedAgo } from './syncText';
import { counterFor } from '../../lib/i18n';

/**
 * The account page's sync section: turning sync on (the first link, which says what it will
 * merge), its status, a manual round, turning it off, and the devices on the account.
 */
export default function AccountSyncSection() {
    const sync = useSync();
    const { l } = useI18n();
    const n = counterFor(l);
    const colors = useThemeColors();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [devicesOpen, setDevicesOpen] = useState(false);
    const [devices, setDevices] = useState<SyncDeviceInfo[] | null>(null);
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        if (!sync.status.enabled) return undefined;
        const timer = setInterval(() => setNow(Date.now()), 5_000);
        return () => clearInterval(timer);
    }, [sync.status.enabled]);

    const loadDevices = useCallback(async () => {
        try {
            setDevices(await sync.devices());
        } catch {
            setDevices([]);
        }
    }, [sync]);

    useEffect(() => {
        if (devicesOpen) void loadDevices();
    }, [devicesOpen, loadDevices]);

    if (!sync.available) return null;

    const turnOn = () => {
        const preview = sync.preview();
        const body = l(
            `Bu cihazdaki ${n(preview.studiedCards)} kart ilerlemesi, ${n(preview.reviews)} cevap ve ${n(preview.notes)} not hesabınla birleştirilecek. Diğer cihazlarındaki değişiklikler de buraya gelecek. Hiçbir şey silinmez; çevrimdışıyken çalışmaya devam edebilirsin.`,
            `This device’s progress on ${n(preview.studiedCards)} cards, ${n(preview.reviews)} reviews and ${n(preview.notes)} notes will be merged with your account. Changes from your other devices will arrive here too. Nothing is deleted; you can keep studying offline.`,
        );
        confirm(l('iPhone ve web eşitlensin mi?', 'Sync iPhone and web?'), body, () => {
            setBusy(true);
            setError(null);
            sync.enable()
                .catch((caught: unknown) => {
                    setError(isAccountRequestError(caught)
                        ? accountErrorMessage(caught.code, l, caught.retryAfter)
                        : l('Eşitleme açılamadı. Biraz sonra yeniden dene.', 'Sync couldn’t be turned on. Try again in a little while.'));
                })
                .finally(() => setBusy(false));
        }, { confirmLabel: l('Eşitlemeyi aç', 'Turn on sync') });
    };

    const turnOff = () => confirm(
        l('Eşitleme kapatılsın mı?', 'Turn off sync?'),
        l(
            'Bu cihazdaki kartların olduğu gibi kalır; yaptığın değişiklikler diğer cihazlarına gitmez. Yeniden açtığında kaldığı yerden devam eder.',
            'Your cards on this device stay as they are; changes you make won’t reach your other devices. Turning it on again picks up where it left off.',
        ),
        () => sync.disable(),
        { confirmLabel: l('Kapat', 'Turn off'), destructive: true },
    );

    const removeDevice = (device: SyncDeviceInfo) => confirm(
        l(`“${device.name}” kaldırılsın mı?`, `Remove “${device.name}”?`),
        l('Cihazdaki kartlar silinmez; o cihaz yeniden eşitlenirken kendini tekrar ekler.', 'Cards on that device aren’t deleted; it adds itself again the next time it syncs.'),
        () => { void sync.removeDevice(device.dev).then(loadDevices); },
        { confirmLabel: l('Kaldır', 'Remove'), destructive: true },
    );

    const statusError = sync.status.phase === 'error' && sync.status.errorCode
        ? accountErrorMessage(sync.status.errorCode as never, l)
        : null;

    // A server that does not keep files yet leaves them where they were added.
    const filesNote = sync.syncsMedia
        ? l(
            'Notlarına eklediğin fotoğraf ve sesler de eşitlenir.',
            'Photos and audio you add to your notes sync too.',
        )
        : l(
            'Eklediğin fotoğraf ve ses dosyaları eşitlenmez; eklendikleri cihazda kalır.',
            'Photos and audio you add do not sync; they stay on the device you added them on.',
        );

    return (
        <View style={styles.stack}>
            {error ? <Notice tone="danger">{error}</Notice> : null}
            {sync.status.backupBeforeDeletion ? (
                <Notice
                    tone="warning"
                    action={<Button variant="plain" size="compact" label={l('Tamam', 'OK')} onPress={sync.dismissDeletionBackup} />}
                >
                    {l(
                        'Hesabında büyük bir silme ya da geri yükleme yapıldı; uygulamadan önce bu cihazın önceki hâli yedeklendi (Ayarlar › Yedekler).',
                        'A large deletion or restore was made on your account; this device’s previous state was backed up first (Settings › Backups).',
                    )}
                </Notice>
            ) : null}
            {statusError ? <Notice tone="warning">{statusError}</Notice> : null}
            {sync.status.enabled ? <MediaSyncNotices media={sync.status.media} /> : null}
            <Section
                label={l('iPhone ve web eşitleme', 'iPhone and web sync')}
                footnote={`${sync.status.enabled
                    ? l(
                        'Kartların, çalışma geçmişin, destelerin, öğrenme ayarların ve Kronometre’n hesabında saklanır ve cihazların arasında kendiliğinden eşitlenir. Görünüm, hareket ve bildirim ayarları her cihazda ayrı kalır. TUS Kartları’nın içeriği hesaba gönderilmez; ilerlemen, etiketlerin ve düzenlediğin kartların metni eşitlenir.',
                        'Your cards, study history, decks, learning settings and Kronometre are kept in your account and sync between your devices on their own. Display, gesture and notification settings stay separate on each device. The TUS cards’ content is not sent; your progress, your tags and the text of cards you edit sync.',
                    )
                    : l(
                        'Açarsan aynı hesapla giriş yaptığın iPhone ve tarayıcı aynı kartları, ilerlemeyi ve Kronometre’yi gösterir. Kapalıyken kartların yalnızca bu cihazda kalır.',
                        'Turned on, the iPhone and browsers signed in to this account show the same cards, progress and Kronometre. Turned off, your cards stay only on this device.',
                    )} ${filesNote}`}
            >
                {sync.status.enabled ? (
                    <>
                        <ListRow
                            title={l('Durum', 'Status')}
                            value={syncStatusLine(sync.status, now, l)}
                            chevron={false}
                            accessory={sync.status.phase === 'syncing' ? <ActivityIndicator size="small" color={colors.textSecondary} /> : undefined}
                        />
                        <MediaSyncRow media={sync.status.media} />
                        <ListRow title={l('Şimdi eşitle', 'Sync now')} onPress={() => { void sync.syncNow(); }} chevron={false} disabled={sync.status.phase === 'syncing'} />
                        <ListRow title={l('Cihazlarım', 'My devices')} onPress={() => setDevicesOpen((open) => !open)} expanded={devicesOpen} />
                        {devicesOpen ? (devices ?? []).map((device) => (
                            <ListRow
                                key={device.dev}
                                title={device.current ? l(`${device.name} (bu cihaz)`, `${device.name} (this device)`) : device.name}
                                summary={l(`Son görülme: ${syncedAgo(Date.parse(device.lastSeenAt), now, l)}`, `Last seen: ${syncedAgo(Date.parse(device.lastSeenAt), now, l)}`)}
                                onPress={device.current ? undefined : () => removeDevice(device)}
                                chevron={false}
                            />
                        )) : null}
                        <ListRow title={l('Eşitlemeyi kapat', 'Turn off sync')} onPress={turnOff} chevron={false} destructive />
                    </>
                ) : (
                    <ListRow
                        title={l('Eşitlemeyi aç', 'Turn on sync')}
                        onPress={busy ? undefined : turnOn}
                        disabled={busy}
                        accessory={busy ? <ActivityIndicator size="small" color={colors.textSecondary} /> : undefined}
                    />
                )}
            </Section>
            {sync.status.enabled ? <HeldObjectsSection held={sync.status.held} /> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    stack: { gap: Spacing.md },
});
