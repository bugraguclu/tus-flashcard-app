import type { ErrorLogStorage } from './errorLog';

/**
 * One small file in the app's cache folder. The cache survives a restart, but iOS leaves it out of
 * iCloud and computer backups, and may empty it when the device runs out of space. The file API is
 * the synchronous one, so the bytes are handed to the system before a fatal error ends the app.
 */
const FILE_NAME = 'tusankim-error-log.json';

function logFile() {
    // Loaded with the first error (or the log's own screen), not at startup.
    const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
    return new File(Paths.cache, FILE_NAME);
}

export const errorLogStorage: ErrorLogStorage = {
    read() {
        const file = logFile();
        return file.exists ? file.textSync() : null;
    },
    write(contents) {
        logFile().write(contents);
    },
    remove() {
        const file = logFile();
        if (file.exists) file.delete();
    },
};
