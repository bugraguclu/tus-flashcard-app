import { generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ACCOUNT_POLICY_VERSION } from '../../lib/accountContract.ts';
import { GoogleKeys, GoogleTokenError, verifyGoogleIdToken } from './google.ts';
import type { GoogleKeySource, JsonWebKey } from './google.ts';
import { AccountError } from './service.ts';
import { createHarness, PASSWORD, registration } from './testing.ts';

const CLIENT_ID = 'test-ios.apps.googleusercontent.com';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const PUBLIC_JWK = { ...publicKey.export({ format: 'jwk' }), kid: 'key-1', alg: 'RS256' } as JsonWebKey;
const keys: GoogleKeySource = { key: async (kid) => (kid === 'key-1' ? PUBLIC_JWK : null) };

function b64(value: object): string {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/** A token shaped like Google's, signed with the test key unless told otherwise. */
function googleToken(claims: Record<string, unknown> = {}, header: Record<string, unknown> = {}, nowMs = Date.UTC(2026, 10, 8, 9, 0, 0)): string {
    const now = Math.floor(nowMs / 1000);
    const head = b64({ alg: 'RS256', kid: 'key-1', typ: 'JWT', ...header });
    const body = b64({
        iss: 'https://accounts.google.com',
        aud: CLIENT_ID,
        sub: 'google-123',
        email: 'ayse@example.com',
        email_verified: true,
        name: 'Ayşe Yılmaz',
        iat: now - 10,
        exp: now + 3600,
        ...claims,
    });
    const signature = sign('RSA-SHA256', Buffer.from(`${head}.${body}`), privateKey).toString('base64url');
    return `${head}.${body}.${signature}`;
}

const NOW = Date.UTC(2026, 10, 8, 9, 0, 0);
const verify = (token: string, now = NOW) => verifyGoogleIdToken(token, { clientIds: [CLIENT_ID], keys, now });

async function refused(work: () => Promise<unknown>): Promise<string> {
    try {
        await work();
    } catch (error) {
        if (error instanceof GoogleTokenError) return error.message;
        throw error;
    }
    throw new Error('expected the token to be refused');
}

async function accountFailure(work: () => unknown): Promise<AccountError> {
    try {
        await work();
    } catch (error) {
        if (error instanceof AccountError) return error;
        throw error;
    }
    throw new Error('expected an AccountError');
}

describe('Google ID token check', () => {
    it('accepts a token Google signed for our client', async () => {
        await expect(verify(googleToken())).resolves.toEqual({
            subject: 'google-123',
            email: 'ayse@example.com',
            emailVerified: true,
            name: 'Ayşe Yılmaz',
            audience: CLIENT_ID,
        });
    });

    it('refuses forged, foreign, stale and malformed tokens', async () => {
        const genuine = googleToken();
        const [head, , signature] = genuine.split('.');
        expect(await refused(() => verify(`${head}.${b64({ sub: 'other' })}.${signature}`))).toBe('bad signature');
        expect(await refused(() => verify(googleToken({ aud: 'someone-else.apps.googleusercontent.com' })))).toBe('wrong audience');
        expect(await refused(() => verify(googleToken({ iss: 'https://evil.example' })))).toBe('wrong issuer');
        expect(await refused(() => verify(googleToken(), NOW + 2 * 3600_000))).toBe('expired');
        expect(await refused(() => verify(googleToken({}, { alg: 'none' })))).toBe('unexpected algorithm');
        expect(await refused(() => verify(googleToken({}, { kid: 'retired' })))).toBe('unknown signing key');
        expect(await refused(() => verify('not-a-token'))).toBe('malformed token');
    });

    it('caches Google keys for as long as Google allows', async () => {
        let fetches = 0;
        let now = NOW;
        const source = new GoogleKeys(async () => {
            fetches += 1;
            return {
                ok: true,
                headers: { get: () => 'public, max-age=600' },
                json: async () => ({ keys: [PUBLIC_JWK] }),
            };
        }, () => now);
        expect(await source.key('key-1')).toEqual(PUBLIC_JWK);
        expect(await source.key('key-1')).toEqual(PUBLIC_JWK);
        expect(fetches).toBe(1);
        now += 601_000;
        await source.key('key-1');
        expect(fetches).toBe(2);
        expect(await source.key('missing')).toBeNull();
    });

    it('does not ask Google again for every made-up key, and still finds a new one a minute later', async () => {
        let fetches = 0;
        let now = NOW;
        let published: JsonWebKey[] = [PUBLIC_JWK];
        const source = new GoogleKeys(async () => {
            fetches += 1;
            return { ok: true, headers: { get: () => 'max-age=3600' }, json: async () => ({ keys: published }) };
        }, () => now);
        for (let index = 0; index < 5; index += 1) expect(await source.key(`made-up-${index}`)).toBeNull();
        expect(fetches).toBe(1);
        published = [PUBLIC_JWK, { ...PUBLIC_JWK, kid: 'key-2' }];
        now += 61_000;
        expect(await source.key('key-2')).toMatchObject({ kid: 'key-2' });
    });
});

describe('Sign in with Google', () => {
    const harness = () => createHarness({ googleClientIds: [CLIENT_ID] }, { googleKeys: keys });

    it('is off, and says so, without client IDs', async () => {
        const { service, context } = createHarness({}, { googleKeys: keys });
        expect(service.publicConfig().googleSignIn).toBe(false);
        expect((await accountFailure(() => service.googleSignIn({ idToken: googleToken() }, context))).code).toBe('not_found');
    });

    it('creates a verified account without a password on first use, then signs in to it', async () => {
        const { service, context } = harness();
        expect(service.publicConfig().googleSignIn).toBe(true);
        expect((await accountFailure(() => service.googleSignIn({ idToken: googleToken() }, context))).details.fields)
            .toEqual({ consent: 'consent_required' });

        const first = await service.googleSignIn({ idToken: googleToken(), consent: true, policyVersion: ACCOUNT_POLICY_VERSION }, context);
        expect(first.created).toBe(true);
        expect(first.user).toMatchObject({ email: 'ayse@example.com', name: 'Ayşe Yılmaz', emailVerified: true, hasPassword: false, google: true });

        const again = await service.googleSignIn({ idToken: googleToken() }, context);
        expect(again.created).toBe(false);
        expect(again.user.id).toBe(first.user.id);

        // Without a password, the address cannot be used to sign in with one.
        expect((await accountFailure(() => service.login({ email: 'ayse@example.com', password: PASSWORD }, context))).code)
            .toBe('invalid_credentials');
    });

    it('ends the password and sessions of an account whose address was never verified', async () => {
        const { service, context, mailer } = harness();
        // Somebody signs up with an address that is not theirs and waits for its owner.
        const stranger = await service.register(registration(), context) as { token: string; user: { id: string } };
        const waitingCode = mailer.lastCode('verify');

        const owner = await service.googleSignIn({ idToken: googleToken() }, context);
        expect(owner.user).toMatchObject({ id: stranger.user.id, emailVerified: true, hasPassword: false, google: true });
        expect((await accountFailure(() => service.sessionInfo(stranger.token))).code).toBe('unauthorized');
        expect((await accountFailure(() => service.login({ email: 'ayse@example.com', password: PASSWORD }, context))).code)
            .toBe('invalid_credentials');
        expect((await accountFailure(() => service.confirmVerification({ email: 'ayse@example.com', code: waitingCode }, null, context))).code)
            .toBe('code_expired');
        expect(service.sessionInfo(owner.token).user?.id).toBe(owner.user.id);
    });

    it('links an existing, verified account with the same address and keeps its password', async () => {
        const { service, context, mailer } = harness();
        const made = await service.register(registration(), context) as { token: string; user: { id: string } };
        await service.confirmVerification({ code: mailer.lastCode('verify') }, made.token, context);
        const grant = await service.googleSignIn({ idToken: googleToken() }, context);
        expect(grant.created).toBe(false);
        expect(grant.user).toMatchObject({ id: made.user.id, emailVerified: true, hasPassword: true, google: true });
        // The password still works too.
        await expect(service.login({ email: 'ayse@example.com', password: PASSWORD }, context)).resolves.toBeTruthy();
    });

    it('does not open an account linked to another Google account that once had the address', async () => {
        const { service, store, context } = createHarness({ googleClientIds: [CLIENT_ID] }, { googleKeys: keys });
        const first = await service.googleSignIn({ idToken: googleToken(), consent: true }, context);
        // The school gave ayse@example.com to somebody new: same address, another Google account.
        const error = await accountFailure(() => service.googleSignIn({ idToken: googleToken({ sub: 'google-999' }), consent: true }, context));
        expect([error.code, error.status]).toEqual(['google_failed', 400]);
        expect(store.findUserById(first.user.id)?.googleSub).toBe('google-123');
        await expect(service.googleSignIn({ idToken: googleToken() }, context)).resolves.toMatchObject({ created: false });
    });

    it('refuses addresses Google has not verified and tokens it did not sign', async () => {
        const { service, context } = harness();
        expect((await accountFailure(() => service.googleSignIn({ idToken: googleToken({ email_verified: false }), consent: true }, context))).code)
            .toBe('google_failed');
        expect((await accountFailure(() => service.googleSignIn({ idToken: 'forged', consent: true }, context))).code).toBe('google_failed');
    });

    it('deletes a password-less account only with a fresh token for the same Google account', async () => {
        const { service, context, store } = harness();
        const grant = await service.googleSignIn({ idToken: googleToken(), consent: true }, context);
        expect((await accountFailure(() => service.deleteAccount(grant.token, { password: 'anything' }))).code).toBe('wrong_password');
        expect((await accountFailure(() => service.deleteAccount(grant.token, { googleIdToken: googleToken({ sub: 'someone-else' }) }))).code)
            .toBe('google_failed');
        await service.deleteAccount(grant.token, { googleIdToken: googleToken() });
        expect(store.countUsers()).toBe(0);
    });
});
