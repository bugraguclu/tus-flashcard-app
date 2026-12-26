import { translateActive } from './i18n';

const MAX_USER_MESSAGE_LENGTH = 600;

/**
 * Runtime, database and bundler diagnostics belong in the developer console, never in the UI.
 * Keep the rules deliberately narrow enough to preserve short domain/validation messages.
 */
const TECHNICAL_ERROR_PATTERNS = [
    /<!doctype|<html\b|<head\b|<body\b|<style\b/i,
    /node_modules[\\/]|(?:^|[?&])platform=|transform\.engine|unstable_transformProfile/i,
    /failed to load (?:split )?bundle|error response|message:\s*file not found/i,
    /https?:\/\/(?:localhost|127\.0\.0\.1|192\.168\.|10\.)/i,
    /\b(?:TypeError|ReferenceError|SyntaxError|RangeError|Invariant Violation)\b/i,
    /\b(?:SQLITE|ERR)_[A-Z0-9_]+\b/,
    /\b(?:SQLite|IndexedDB|sql\.js|JSZip|Hermes|Metro|webpack)\b/i,
    /\b(?:Cannot find module|Native module|Network request failed|Failed to fetch|ENOENT|EACCES)\b/i,
    /(?:^|\n)\s*at\s+(?:async\s+)?[^\n]+:\d+:\d+/,
    /\b(?:stack trace|unhandled promise rejection)\b/i,
    /\b(?:Element type is invalid|Check the render method|mixed up default and named imports)\b/i,
    /\b(?:Minified React error|Rendered (?:more|fewer) hooks|Objects are not valid as a React child)\b/i,
    /\b(?:Maximum update depth exceeded|Cannot update a component while rendering)\b/i,
    /\b(?:expected a string \(for built-in components\)|for composite components)\b/i,
    /\b(?:undefined is not an object|null is not an object|is not a function|cannot read propert(?:y|ies))\b/i,
    /\b(?:React\.createElement|createNavigatorFactory|ExpoRouter)\b/i,
    // SQLite's and the archive reader's own words, which carry no product name to match on.
    /\bSQL (?:get|run|exec|prepare)\w*(?:Sync|Async)? failed\b|(?:^|\n)\s*SQL:\s/i,
    /\b(?:file is not a database|database disk image is malformed|disk I\/O error|database (?:table )?is locked|attempt to write a readonly database|no such (?:table|column)|constraint failed)\b/i,
    /\bcorrupted zip\b|\bend of (?:data reached|central directory)\b|\binvalid (?:zip|zstd) data\b/i,
];

/** SQLite's SQLITE_FULL, a browser's storage quota, and the file system's own "no space". */
const STORAGE_FULL = /\bdatabase or disk is full\b|\bSQLITE_FULL\b|\bQuotaExceeded(?:Error)?\b|\bquota (?:has been |was )?exceeded\b|\bexceeded the (?:storage )?quota\b|\bENOSPC\b|\bno space left on device\b/i;

function isStorageFull(value: unknown, message: string): boolean {
    const name = value && typeof value === 'object' && 'name' in value ? String(value.name) : '';
    return STORAGE_FULL.test(name) || STORAGE_FULL.test(message);
}

function looksLikeDiagnostics(message: string): boolean {
    return TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export function isTechnicalErrorMessage(message: string): boolean {
    const normalized = message.trim();
    if (!normalized) return true;
    if (normalized.length > MAX_USER_MESSAGE_LENGTH) return true;
    return looksLikeDiagnostics(normalized);
}

/**
 * The text a dialog shows. The app writes it, so its length is never a reason to hide it: a
 * Repair confirmation or its result runs past the 600-character cap in English, and replacing it
 * would have the learner approve a destructive repair while reading an error. Diagnostics that
 * reach a dialog are still replaced. The cap stays on `userFacingErrorMessage`, for raw errors.
 */
export function userFacingDialogText(
    message: string,
    fallback: string = translateActive('common.genericError'),
): string {
    const normalized = typeof message === 'string' ? message.trim() : '';
    return !normalized || looksLikeDiagnostics(normalized) ? fallback : normalized;
}

/** Return a concise user-safe message while callers keep the original error for console logs. */
export function userFacingErrorMessage(
    value: unknown,
    fallback: string = translateActive('common.genericError'),
): string {
    const raw = value instanceof Error
        ? value.message
        : typeof value === 'string'
            ? value
            : value && typeof value === 'object' && 'message' in value
                ? String(value.message)
                : '';
    const message = raw.trim();
    // The one failure the learner can fix, so it is said even where the caller has a fallback.
    if (isStorageFull(value, message)) return translateActive('common.storageFull');
    return isTechnicalErrorMessage(message) ? fallback : message;
}
