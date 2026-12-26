import { Platform } from 'react-native';
import { type ErrorLogEntry, formatErrorReport } from './errorLog';
import { getLegacyFileSystem, shareOrDownloadFileWeb } from './files';

export const ERROR_REPORT_FILE_NAME = 'tusankim-hata-kayitlari.txt';

/** Hands the log to the system share sheet as a text file; a desktop browser downloads it. */
export async function shareErrorLog(entries: readonly ErrorLogEntry[]): Promise<void> {
    const report = `${formatErrorReport(entries)}\n`;
    if (Platform.OS === 'web') {
        await shareOrDownloadFileWeb(ERROR_REPORT_FILE_NAME, report, 'text/plain');
        return;
    }
    const Sharing = await import('expo-sharing');
    const fs = getLegacyFileSystem();
    const uri = `${fs.cacheDirectory ?? ''}${ERROR_REPORT_FILE_NAME}`;
    try {
        await fs.writeAsStringAsync(uri, report, { encoding: fs.EncodingType.UTF8 });
        await Sharing.shareAsync(uri, { mimeType: 'text/plain', UTI: 'public.plain-text', dialogTitle: ERROR_REPORT_FILE_NAME });
    } finally {
        await fs.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
    }
}
