/** A size in the language's own separators: 12,3 MB in Turkish, 12.3 MB in English. */
export function formatFileSize(bytes: number, localeTag: string): string {
    if (bytes >= 1024 * 1024) {
        return `${new Intl.NumberFormat(localeTag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(bytes / 1024 / 1024)} MB`;
    }
    return `${new Intl.NumberFormat(localeTag).format(Math.max(1, Math.round(bytes / 1024)))} KB`;
}
