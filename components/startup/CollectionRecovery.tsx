import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { LoadingState, Notice } from '../ui/Feedback';
import { ListRow } from '../ui/Rows';
import { Type } from '../ui/tokens';
import { ShieldAlertGlyph } from '../UiGlyphs';
import { Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useSystemI18n } from '../../hooks/useI18n';
import { displayBackupName, isPreRestoreBackup, listBackups, readBackup, type BackupInfo } from '../../lib/backup';
import { formatBackupDate } from '../../lib/backupDate';
import { assertRestorable, BackupRefusedError, restoreOverDamagedCollection, type RecoverySource } from '../../lib/collectionRecovery';
import { formatFileSize } from '../../lib/fileSize';
import { getImportPickerTypes, inferImportFileType } from '../../lib/importFile';
import { userFacingErrorMessage } from '../../lib/userFacingError';

/** How many backups the list opens with; the newest is nearly always the one to restore. */
const FIRST_BACKUPS = 4;

interface Chosen {
    /** How the confirmation names it: the backup's date, or the picked file's name. */
    label: string;
    source: RecoverySource;
}

/**
 * Web only: shown in place of the app when the collection stored in this browser is damaged. The
 * backups live in a store of their own, so they can still be read. It stands outside the app's
 * providers (settings, dialogs and navigation all need the collection), so the confirmation is a
 * step of this screen rather than a dialog. Restoring keeps the damaged file and reloads the page
 * (lib/collectionRecovery.ts).
 */
export default function CollectionRecovery() {
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const { t, l, localeTag } = useSystemI18n();
    const [backups, setBackups] = useState<BackupInfo[] | null>(null);
    const [listFailed, setListFailed] = useState(false);
    const [showAll, setShowAll] = useState(false);
    const [chosen, setChosen] = useState<Chosen | null>(null);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        listBackups().then(
            (found) => { if (mounted) setBackups(found); },
            (error) => {
                console.warn('[Recovery] listing backups failed:', error);
                if (!mounted) return;
                setBackups([]);
                setListFailed(true);
            },
        );
        return () => { mounted = false; };
    }, []);

    const explain = (error: unknown): string => {
        if (error instanceof BackupRefusedError) {
            if (error.reason === 'recovery-only') {
                return l(
                    'Bu yedek hasarlı satırlar içeren bir kurtarma kopyası; geri yüklenemez. Başka bir yedek seç.',
                    'This backup is a recovery copy with damaged rows and cannot be restored. Choose another one.',
                );
            }
            return l(
                'Bu dosya geri yüklenebilir bir yedek değil. Bir koleksiyon paketi (.colpkg) veya başka bir yedek seç.',
                'This file is not a backup that can be restored. Choose a collection package (.colpkg) or another backup.',
            );
        }
        return userFacingErrorMessage(error, l('Yedek geri yüklenemedi. Hiçbir şey değiştirilmedi.', 'The backup could not be restored. Nothing was changed.'));
    };

    /** Read and check a backup before asking about it, so only one that can be restored is offered. */
    const choose = async (read: () => Promise<Chosen | null>) => {
        if (busy) return;
        setBusy(true);
        setProblem(null);
        try {
            const next = await read();
            if (next) {
                await assertRestorable(next.source);
                setChosen(next);
            }
        } catch (error) {
            console.warn('[Recovery] backup refused:', error);
            setProblem(explain(error));
        } finally {
            setBusy(false);
        }
    };

    const chooseStored = (backup: BackupInfo) => choose(async () => ({
        label: formatBackupDate(backup.createdAt, localeTag) || displayBackupName(backup.name),
        source: { kind: 'backup', contents: await readBackup(backup.name) },
    }));

    /** An exported collection (.colpkg), or a backup of the app as it is stored (.json). */
    const chooseFile = () => choose(async () => {
        const picked = await DocumentPicker.getDocumentAsync({ type: [...getImportPickerTypes('web'), 'application/json'], base64: false });
        const asset = picked.canceled ? undefined : picked.assets?.[0];
        if (!asset) return null;
        const file: Blob = asset.file ?? await (await fetch(asset.uri)).blob();
        if (inferImportFileType(asset.name) === 'colpkg') {
            return { label: asset.name, source: { kind: 'package', bytes: new Uint8Array(await file.arrayBuffer()) } };
        }
        if (!/\.json$/i.test(asset.name)) throw new BackupRefusedError('unknown-format');
        return { label: asset.name, source: { kind: 'backup', contents: await file.text() } };
    });

    const restore = async () => {
        if (!chosen || busy) return;
        setBusy(true);
        setProblem(null);
        try {
            await restoreOverDamagedCollection(chosen.source);
            // Every screen, cache and startup step begins again from the restored collection.
            window.location.reload();
        } catch (error) {
            console.warn('[Recovery] restore failed:', error);
            setProblem(explain(error));
            setChosen(null);
            setBusy(false);
        }
    };

    const shown = showAll ? backups ?? [] : (backups ?? []).slice(0, FIRST_BACKUPS);

    return (
        <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
            <View style={styles.column}>
                <View style={styles.icon}><ShieldAlertGlyph color={colors.accent} size={38} /></View>
                <Text style={styles.title} accessibilityRole="header">
                    {chosen ? l('Bu yedek geri yüklensin mi?', 'Restore this backup?') : l('Koleksiyonun açılamadı', 'Your collection could not be opened')}
                </Text>
                <Text style={styles.message}>
                    {chosen
                        ? l(
                            `“${chosen.label}” yedeği, koleksiyonunun ve uygulama ayarlarının yerini alacak. Bu yedekten sonra yaptığın çalışmalar geri gelmez.`,
                            `The backup “${chosen.label}” will take the place of your collection and app settings. Anything you studied after it will not come back.`,
                        )
                        : l(
                            'Bu tarayıcıda kayıtlı veritabanı dosyası bozulmuş. Bir yedeği geri yükleyerek devam edebilirsin. Bozuk dosyanın bir kopyası bu tarayıcıda saklanır.',
                            'The database file saved in this browser is damaged. You can go on by restoring a backup. A copy of the damaged file is kept in this browser.',
                        )}
                </Text>

                {problem ? <Notice tone="danger" style={styles.block}>{problem}</Notice> : null}

                {chosen ? (
                    <View style={styles.buttons}>
                        <Button label={l('Geri yükle', 'Restore')} onPress={() => { void restore(); }} busy={busy} />
                        <Button label={t('common.cancel')} variant="secondary" onPress={() => setChosen(null)} disabled={busy} />
                    </View>
                ) : (
                    <>
                        {backups === null ? <LoadingState /> : null}
                        {backups !== null && backups.length === 0 ? (
                            <Notice style={styles.block}>
                                {listFailed
                                    ? l('Bu tarayıcıdaki yedekler okunamadı.', 'The backups in this browser could not be read.')
                                    : l('Bu tarayıcıda yedek bulunamadı.', 'No backups were found in this browser.')}
                            </Notice>
                        ) : null}
                        {shown.length > 0 ? (
                            <Card divided style={styles.block}>
                                {shown.map((backup) => (
                                    <ListRow
                                        key={backup.name}
                                        title={formatBackupDate(backup.createdAt, localeTag) || displayBackupName(backup.name)}
                                        summary={[
                                            isPreRestoreBackup(backup.name) ? l('Geri yükleme öncesi kopya', 'Pre-restore snapshot') : l('Koleksiyon yedeği', 'Collection backup'),
                                            formatFileSize(backup.size, localeTag),
                                        ].join(' · ')}
                                        onPress={() => { void chooseStored(backup); }}
                                        disabled={busy}
                                    />
                                ))}
                            </Card>
                        ) : null}
                        <View style={styles.buttons}>
                            {backups !== null && backups.length > shown.length ? (
                                <Button
                                    label={l(`Bütün yedekleri göster (${backups.length})`, `Show all backups (${backups.length})`)}
                                    variant="plain"
                                    onPress={() => setShowAll(true)}
                                />
                            ) : null}
                            <Button label={l('Dosyadan yedek seç', 'Choose a backup file')} variant="secondary" onPress={() => { void chooseFile(); }} disabled={busy} />
                            <Button label={t('common.retry')} variant="secondary" onPress={() => window.location.reload()} disabled={busy} />
                        </View>
                    </>
                )}
            </View>
        </ScrollView>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        screen: { flex: 1, backgroundColor: colors.bgPrimary },
        content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
        column: { width: '100%', maxWidth: 420, alignItems: 'center' },
        icon: { marginBottom: Spacing.lg },
        title: { ...Type.title, color: colors.textPrimary, textAlign: 'center', marginBottom: Spacing.sm },
        message: { ...Type.body, lineHeight: 22, color: colors.textSecondary, textAlign: 'center', marginBottom: Spacing.xl },
        block: { width: '100%', marginBottom: Spacing.lg },
        buttons: { width: '100%', gap: Spacing.sm },
    });
}
