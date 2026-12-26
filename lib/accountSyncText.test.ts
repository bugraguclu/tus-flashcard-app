import { describe, expect, it } from 'vitest';
import { NO_MEDIA_STATUS, type MediaSyncStatus } from './sync/mediaEngine';
import { mediaProblems, mediaSpaceLine, mediaStatusLine } from '../components/account/syncText';

const tr = (turkish: string) => turkish;
const en = (_turkish: string, english: string) => english;
const media = (patch: Partial<MediaSyncStatus>): MediaSyncStatus => ({ ...NO_MEDIA_STATUS, on: true, used: 0, quota: 250 * 1024 * 1024, maxFile: 25 * 1024 * 1024, ...patch });

describe('the files’ line on the account page', () => {
    it('says what is moving, what waits and what is done', () => {
        expect(mediaStatusLine(media({ phase: 'syncing', uploads: 3, downloads: 1 }), tr)).toBe('3 dosya gönderiliyor · 1 dosya indiriliyor');
        expect(mediaStatusLine(media({ phase: 'syncing', downloads: 1 }), en)).toBe('Downloading 1 file');
        expect(mediaStatusLine(media({ phase: 'syncing' }), tr)).toBe('Denetleniyor…');
        expect(mediaStatusLine(media({ phase: 'offline', uploads: 2 }), tr)).toBe('Çevrimdışı · 2 dosya bekliyor');
        expect(mediaStatusLine(media({ waiting: 4 }), tr)).toBe('4 dosya diğer cihazından bekleniyor');
        expect(mediaStatusLine(media({ phase: 'error', errorCode: 'server_error' }), tr)).toBe('Eşitlenemedi · yeniden denenecek');
        expect(mediaStatusLine(media({ tooLarge: ['a.mp4'], noRoom: 1 }), tr)).toBe('2 dosya eşitlenmedi');
        expect(mediaStatusLine(media({}), tr)).toBe('Eşitlendi');
        expect(mediaStatusLine(media({ used: null }), tr)).toBe('Henüz eşitlenmedi');
    });

    it('gives the used space in the language’s own numbers', () => {
        expect(mediaSpaceLine(media({ used: 1.5 * 1024 * 1024 }), tr, 'tr-TR')).toBe('1,5 MB / 250 MB kullanılıyor');
        expect(mediaSpaceLine(media({}), en, 'en-US')).toBe('0 MB of 250 MB used');
        expect(mediaSpaceLine(media({ used: null }), tr, 'tr-TR')).toBeUndefined();
    });
});

describe('problems with files', () => {
    it('names files over the limit, and says the notes go on', () => {
        const [text] = mediaProblems(media({ tooLarge: ['a.mp4', 'b.mp4', 'c.mp4', 'd.mp4'] }), tr, 'tr-TR');
        expect(text).toContain('a.mp4, b.mp4, c.mp4 ve 1 dosya daha');
        expect(text).toContain('(25 MB)');
        expect(text).toContain('Notların eşitlenmeye devam ediyor');
    });

    it('explains a full account, a full device and other failures', () => {
        expect(mediaProblems(media({ noRoom: 3, errorCode: 'quota_exceeded' }), tr, 'tr-TR')[0]).toContain('3 dosya');
        expect(mediaProblems(media({ phase: 'error', errorCode: 'device_storage' }), en, 'en-US')[0]).toContain('free space');
        expect(mediaProblems(media({ phase: 'error', errorCode: 'storage_full' }), tr, 'tr-TR')[0]).toContain('Sunucuda');
        // Being offline is said by the status line alone.
        expect(mediaProblems(media({ phase: 'offline', errorCode: 'offline' }), tr, 'tr-TR')).toEqual([]);
        expect(mediaProblems(media({}), tr, 'tr-TR')).toEqual([]);
    });
});
