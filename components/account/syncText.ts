import { accountErrorMessage } from '../../lib/accountMessages';
import type { AccountErrorCode } from '../../lib/accountContract';
import { formatFileSize } from '../../lib/fileSize';
import { counterFor } from '../../lib/i18n';
import type { MediaSyncStatus } from '../../lib/sync/mediaEngine';
import type { SyncStatus } from '../../lib/sync/syncEngine';

/** What the account page says about sync (docs/HESAP_SENKRON.md §13, §17.6). */

type Localize = (turkish: string, english: string) => string;

/** `az önce`, `3 sn önce`, `12 dk önce`, `2 sa önce`, then the date. */
export function syncedAgo(at: number, now: number, l: Localize): string {
    const seconds = Math.max(0, Math.round((now - at) / 1000));
    if (seconds < 5) return l('az önce', 'just now');
    if (seconds < 60) return l(`${seconds} sn önce`, `${seconds} s ago`);
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return l(`${minutes} dk önce`, `${minutes} min ago`);
    const hours = Math.round(minutes / 60);
    if (hours < 24) return l(`${hours} sa önce`, `${hours} h ago`);
    return new Date(at).toLocaleDateString();
}

/** The status line: "Eşitlendi · 3 sn önce" or "12 değişiklik bekliyor". */
export function syncStatusLine(status: SyncStatus, now: number, l: Localize): string {
    if (status.phase === 'syncing') return l('Eşitleniyor…', 'Syncing…');
    if (status.phase === 'offline') {
        return status.pending > 0
            ? l(`Çevrimdışı · ${status.pending} değişiklik bekliyor`, `Offline · ${status.pending} changes waiting`)
            : l('Çevrimdışı · bağlantı gelince eşitlenecek', 'Offline · will sync when connected');
    }
    if (status.phase === 'error') return l('Eşitlenemedi · yeniden denenecek', 'Couldn’t sync · will try again');
    if (status.pending > 0) return l(`${counterFor(l)(status.pending)} değişiklik bekliyor`, `${counterFor(l)(status.pending)} changes waiting`);
    if (status.lastSyncedAt) return l(`Eşitlendi · ${syncedAgo(status.lastSyncedAt, now, l)}`, `Synced · ${syncedAgo(status.lastSyncedAt, now, l)}`);
    return l('Henüz eşitlenmedi', 'Not synced yet');
}

const files = (count: number, l: Localize) => l(`${counterFor(l)(count)} dosya`, count === 1 ? '1 file' : `${counterFor(l)(count)} files`);

/** The files' line: "3 dosya gönderiliyor", "2 dosya bekliyor" or "Eşitlendi". */
export function mediaStatusLine(media: MediaSyncStatus, l: Localize): string {
    const left = media.uploads + media.downloads;
    if (media.phase === 'offline') {
        return left > 0 ? l(`Çevrimdışı · ${files(left, l)} bekliyor`, `Offline · ${files(left, l)} waiting`) : l('Çevrimdışı', 'Offline');
    }
    if (media.phase === 'syncing') {
        const moving = [
            media.uploads > 0 ? l(`${files(media.uploads, l)} gönderiliyor`, `sending ${files(media.uploads, l)}`) : '',
            media.downloads > 0 ? l(`${files(media.downloads, l)} indiriliyor`, `downloading ${files(media.downloads, l)}`) : '',
        ].filter(Boolean).join(' · ');
        return moving ? moving.charAt(0).toUpperCase() + moving.slice(1) : l('Denetleniyor…', 'Checking…');
    }
    const kept = media.tooLarge.length + media.noRoom;
    if (kept > 0) return l(`${files(kept, l)} eşitlenmedi`, `${files(kept, l)} not synced`);
    if (left > 0) return l(`${files(left, l)} bekliyor`, `${files(left, l)} waiting`);
    if (media.phase === 'error') return l('Eşitlenemedi · yeniden denenecek', 'Couldn’t sync · will try again');
    if (media.waiting > 0) return l(`${files(media.waiting, l)} diğer cihazından bekleniyor`, `${files(media.waiting, l)} expected from your other device`);
    return media.used === null ? l('Henüz eşitlenmedi', 'Not synced yet') : l('Eşitlendi', 'Synced');
}

/** Limits are whole megabytes. */
const limitSize = (bytes: number): string => `${Math.round(bytes / 1024 / 1024)} MB`;

/** `34,2 MB / 250 MB kullanılıyor`; nothing before the server said. */
export function mediaSpaceLine(media: MediaSyncStatus, l: Localize, localeTag: string): string | undefined {
    if (media.used === null || media.quota === null) return undefined;
    const used = media.used === 0 ? '0 MB' : formatFileSize(media.used, localeTag);
    return l(`${used} / ${limitSize(media.quota)} kullanılıyor`, `${used} of ${limitSize(media.quota)} used`);
}

/** At most three names, then how many more. */
function named(names: readonly string[], l: Localize): string {
    const shown = names.slice(0, 3).join(', ');
    return names.length > 3 ? l(`${shown} ve ${names.length - 3} dosya daha`, `${shown} and ${names.length - 3} more`) : shown;
}

/** What the learner should know about files that did not move; empty when all is well. */
export function mediaProblems(media: MediaSyncStatus, l: Localize, localeTag: string): string[] {
    const problems: string[] = [];
    if (media.tooLarge.length > 0) {
        const limit = media.maxFile === null ? '' : limitSize(media.maxFile);
        problems.push(l(
            `Şu dosyalar tek dosya sınırını (${limit}) aşıyor ve yalnızca bu cihazda kalıyor: ${named(media.tooLarge, l)}. Notların eşitlenmeye devam ediyor.`,
            `These files are over the limit for one file (${limit}) and stay only on this device: ${named(media.tooLarge, l)}. Your notes keep syncing.`,
        ));
    }
    if (media.errorCode === 'quota_exceeded' || media.noRoom > 0) {
        problems.push(l(
            `Hesabında fotoğraf ve ses için yer kalmadı; ${files(Math.max(1, media.noRoom), l)} yalnızca bu cihazda duruyor. Notların eşitlenmeye devam ediyor. Kullanmadığın görselleri notlarından çıkarırsan yerleri en geç 30 gün sonra açılır.`,
            `Your account has no room left for photos and audio; ${files(Math.max(1, media.noRoom), l)} stay only on this device. Your notes keep syncing. If you take pictures you don’t need out of your notes, their space is freed within 30 days.`,
        ));
    } else if (media.errorCode === 'device_storage') {
        problems.push(l(
            'Diğer cihazlarındaki dosyalar bu cihaza yazılamadı. Cihazında yer açtıktan sonra yeniden denenecek; notların eşitlenmeye devam ediyor.',
            'Files from your other devices couldn’t be saved on this device. They will be tried again once there is free space; your notes keep syncing.',
        ));
    } else if (media.phase === 'error' && media.errorCode) {
        problems.push(accountErrorMessage(media.errorCode as AccountErrorCode, l));
    }
    return problems;
}
