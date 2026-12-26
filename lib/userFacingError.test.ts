import { beforeEach, describe, expect, it } from 'vitest';
import { setActiveLocale } from './i18n';
import { isTechnicalErrorMessage, userFacingDialogText, userFacingErrorMessage } from './userFacingError';

describe('user-facing error boundary', () => {
    beforeEach(() => setActiveLocale('tr'));

    it('replaces Metro split-bundle HTML responses with a concise localized message', () => {
        const metroResponse = `Failed to load split bundle from URL:
http://192.168.1.103:8081/node_modules/jszip/dist/jszip.min.bundle?platform=ios
<!DOCTYPE HTML><html><body><h1>Error response</h1><p>Error code: 404</p></body></html>`;

        expect(isTechnicalErrorMessage(metroResponse)).toBe(true);
        expect(userFacingErrorMessage(metroResponse)).toBe(
            'İşlem tamamlanamadı. Lütfen tekrar dene.',
        );
    });

    it('hides stack traces, database codes and runtime exception names', () => {
        expect(userFacingErrorMessage(new Error('SQLITE_CONSTRAINT_UNIQUE: notes.guid')))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage('TypeError: undefined is not an object'))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage('SQLite migration v4 failed'))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage('Network request failed'))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage('Error\n    at saveCard (/app/editor.tsx:12:4)'))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage(
            'Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: object. Check the render method of `EditorScreen`.',
        )).toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage('Objects are not valid as a React child (found: object with keys {id, name}).'))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingErrorMessage('Rendered fewer hooks than during the previous render.'))
            .toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
    });

    it('preserves short domain and validation messages', () => {
        expect(userFacingErrorMessage('Bu adda bir deste zaten var.'))
            .toBe('Bu adda bir deste zaten var.');
        expect(userFacingErrorMessage('Dosya çok büyük (en fazla 200 MB).'))
            .toBe('Dosya çok büyük (en fazla 200 MB).');
    });

    it('caps the length of a raw error, never of dialog text the app wrote', () => {
        const findings = `Bulunanlar:\n${'Sahipsiz kart: 1\n'.repeat(40)}`.trim();
        expect(findings.length).toBeGreaterThan(600);

        expect(userFacingErrorMessage(new Error(findings))).toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingDialogText(findings)).toBe(findings);
        expect(userFacingDialogText('SQLITE_BUSY: database is locked')).toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
        expect(userFacingDialogText('  ')).toBe('İşlem tamamlanamadı. Lütfen tekrar dene.');
    });

    it('uses a caller-provided contextual fallback', () => {
        expect(userFacingErrorMessage('<html>404</html>', 'Dışa aktarma tamamlanamadı.'))
            .toBe('Dışa aktarma tamamlanamadı.');
    });

    it('hides the archive reader’s and SQLite’s own English', () => {
        const fallback = 'İçe aktarma tamamlanamadı.';
        for (const raw of [
            "Corrupted zip: can't find end of central directory",
            'End of data reached (data length = 0, asked index = 4). Corrupted zip ?',
            'file is not a database',
            'database disk image is malformed',
            'SQL getAllSync failed: file is not a database\nSQL: SELECT value FROM settings WHERE key = ?',
            'no such table: col',
            'disk I/O error',
        ]) expect(userFacingErrorMessage(new Error(raw), fallback), raw).toBe(fallback);
        // The app's own sentences about the same subjects stay.
        for (const own of ['Dosyada geçerli bir Anki koleksiyonu bulunamadı.', 'The file is not a valid Anki package.']) {
            expect(userFacingErrorMessage(new Error(own), fallback)).toBe(own);
        }
    });

    it('says when the device is out of space, whatever the caller’s fallback is', () => {
        const full = 'Cihazda boş yer kalmadığı için kaydedilemedi. Yer açıp tekrar dene.';
        expect(userFacingErrorMessage(new Error('database or disk is full'), 'Kaydedilemedi.')).toBe(full);
        expect(userFacingErrorMessage(new DOMException('The quota has been exceeded.', 'QuotaExceededError'))).toBe(full);
        expect(userFacingErrorMessage(new DOMException('x', 'QuotaExceededError'))).toBe(full);
        expect(userFacingErrorMessage(new Error('ENOSPC: no space left on device, write'))).toBe(full);
        // A deck that is full of cards is not a full disk.
        expect(userFacingErrorMessage(new Error('Deste dolu.'))).toBe('Deste dolu.');
    });
});
