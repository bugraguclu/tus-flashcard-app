import React from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { formatFileSize } from '../../lib/fileSize';
import type { MediaSyncStatus } from '../../lib/sync/mediaEngine';
import type { HeldObject } from '../../lib/sync/syncHeld';
import { Section } from '../ui/Card';
import { Notice } from '../ui/Feedback';
import { ListRow } from '../ui/Rows';
import { mediaProblems, mediaSpaceLine, mediaStatusLine } from './syncText';

/** Photos and audio beside the notes: what is moving, and how much of the space is used. */
export function MediaSyncRow({ media }: { media: MediaSyncStatus }) {
    const { l, localeTag } = useI18n();
    const colors = useThemeColors();
    if (!media.on) return null;
    return (
        <ListRow
            title={l('Fotoğraf ve sesler', 'Photos and audio')}
            summary={mediaSpaceLine(media, l, localeTag)}
            value={mediaStatusLine(media, l)}
            chevron={false}
            accessory={media.phase === 'syncing' ? <ActivityIndicator size="small" color={colors.textSecondary} /> : undefined}
        />
    );
}

export function MediaSyncNotices({ media }: { media: MediaSyncStatus }) {
    const { l, localeTag } = useI18n();
    return <>{mediaProblems(media, l, localeTag).map((text) => <Notice key={text} tone="warning">{text}</Notice>)}</>;
}

const SHOWN = 5;

/** Notes too large to sync, each opening in the editor, where a picture can be made smaller. */
export function HeldObjectsSection({ held }: { held: readonly HeldObject[] }) {
    const { l, localeTag } = useI18n();
    const router = useRouter();
    if (held.length === 0) return null;
    return (
        <Section
            label={l('Eşitlenmeyen büyük notlar', 'Notes too large to sync')}
            footnote={l(
                'Bir not en fazla 2 MB olabilir; bunlar daha büyük olduğu için yalnızca bu cihazda duruyor. Diğer her şey eşitlenmeye devam ediyor. Çoğunlukla nedeni metnin içine yapıştırılmış bir görseldir: görseli silip fotoğraf düğmesiyle yeniden eklersen not kendiliğinden eşitlenir.',
                'A note can be at most 2 MB; these are larger, so they stay only on this device. Everything else keeps syncing. The cause is usually a picture pasted into the text: delete it and add it again with the photo button, and the note syncs on its own.',
            )}
        >
            {held.slice(0, SHOWN).map((object) => (
                <ListRow
                    key={`${object.kind} ${object.id}`}
                    title={object.title || (object.kind === 'ntype' ? l('Not türü', 'Note type') : l('Adsız not', 'Untitled note'))}
                    value={formatFileSize(object.bytes, localeTag)}
                    onPress={object.cardId === null
                        ? undefined
                        : () => router.push({ pathname: '/editor', params: { cardId: String(object.cardId) } } as never)}
                    accessibilityHint={object.cardId === null ? undefined : l('Notu düzenleyicide açar', 'Opens the note in the editor')}
                />
            ))}
            {held.length > SHOWN ? (
                <ListRow title={l(`${held.length - SHOWN} not daha`, `${held.length - SHOWN} more`)} chevron={false} />
            ) : null}
        </Section>
    );
}
