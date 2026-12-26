import { afterEach, describe, expect, it, vi } from 'vitest';
import { appStoreId, writeReviewUrl } from './appStoreLink';

afterEach(() => vi.unstubAllEnvs());

describe('the write-review page', () => {
    it('exists only on iPhone in a build that names the App Store ID', () => {
        vi.stubEnv('EXPO_PUBLIC_APP_STORE_ID', '');
        expect(writeReviewUrl('ios')).toBeNull();
        vi.stubEnv('EXPO_PUBLIC_APP_STORE_ID', '1234567890');
        expect(writeReviewUrl('ios')).toBe('https://apps.apple.com/app/id1234567890?action=write-review');
        expect(writeReviewUrl('web')).toBeNull();
    });

    it('takes digits only', () => {
        for (const value of [undefined, '', 'id1234567890', 'https://apps.apple.com', '12']) expect(appStoreId(value)).toBeNull();
        expect(appStoreId(' 1234567890 ')).toBe('1234567890');
    });
});
