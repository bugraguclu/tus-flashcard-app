/** When a backup was taken, as the backup lists write it ("26 Aralık 2026 14:30"); empty when unknown. */
export function formatBackupDate(epochMs: number, localeTag: string): string {
    if (!epochMs) return '';
    return new Date(epochMs).toLocaleString(localeTag, {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}
