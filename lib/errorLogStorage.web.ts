import type { ErrorLogStorage } from './errorLog';

/** The browser's synchronous store, apart from the collection (IndexedDB), which may be what failed. */
const STORAGE_KEY = 'tusankim_error_log_v1';

export const errorLogStorage: ErrorLogStorage = {
    read: () => window.localStorage.getItem(STORAGE_KEY),
    write: (contents) => window.localStorage.setItem(STORAGE_KEY, contents),
    remove: () => window.localStorage.removeItem(STORAGE_KEY),
};
