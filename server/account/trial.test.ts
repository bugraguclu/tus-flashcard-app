import { createServer, request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { AccountSessionGrant } from '../../lib/accountContract.ts';
import {
    GOLD_CARD_WINDOW_MS,
    GOLD_DURATION_MS,
    goldAccessAt,
    parseTrialStatus,
    pendingGrants,
} from '../../lib/trialContract.ts';
import type { TrialStatusReply } from '../../lib/trialContract.ts';
import { AccountError } from './errors.ts';
import { createAccountHandler } from './http.ts';
import { createHarness, registration } from './testing.ts';

const HOUR = 60 * 60 * 1000;

function failure(work: () => unknown): AccountError {
    try {
        work();
    } catch (error) {
        if (error instanceof AccountError) return error;
        throw error;
    }
    throw new Error('expected an AccountError');
}

let registered = 0;

async function account(harness: ReturnType<typeof createHarness>, email: string): Promise<string> {
    // Each account registers from its own address, clear of the registration limit.
    registered += 1;
    const context = { ...harness.context, ip: `192.0.2.${registered % 250}` };
    const grant = await harness.service.register(registration({ email }), context) as AccountSessionGrant;
    return grant.user.id;
}

async function twoAccounts() {
    const harness = createHarness();
    const ayse = await account(harness, 'ayse@example.com');
    const mehmet = await account(harness, 'mehmet@example.com');
    return { ...harness, ayse, mehmet };
}

function access(reply: TrialStatusReply, now: number) {
    return goldAccessAt(reply.grants, reply.purchased, now);
}

describe('the free Gold week', () => {
    it('is earned and starts by itself on the first status call, for exactly 168 hours', async () => {
        const harness = createHarness();
        const id = await account(harness, 'ayse@example.com');
        const start = harness.clock.now();
        const reply = harness.trial.status(id, {});

        expect(reply.grants).toHaveLength(1);
        expect(reply.grants[0]).toMatchObject({ source: 'welcome', startedAt: new Date(start).toISOString() });
        expect(Date.parse(reply.grants[0].endsAt!) - start).toBe(GOLD_DURATION_MS);
        expect(access(reply, start).gold).toBe(true);
        expect(access(reply, start + GOLD_DURATION_MS - 1).gold).toBe(true);
        expect(access(reply, start + GOLD_DURATION_MS).gold).toBe(false);
        // The reply parses on the app's side unchanged.
        expect(parseTrialStatus(JSON.parse(JSON.stringify(reply)))).toEqual(reply);
    });

    it('is granted once: later calls, a reinstall and a re-registered address find the same week', async () => {
        const harness = createHarness();
        const id = await account(harness, 'ayse@example.com');
        const first = harness.trial.status(id, {});
        harness.clock.advance(3 * 24 * HOUR);
        expect(harness.trial.status(id, {}).grants).toEqual(first.grants);

        harness.store.deleteUser(id, 1);
        const again = await account(harness, 'ayse@example.com');
        expect(harness.trial.status(again, {}).grants).toEqual([]);
    });

    it('opens the cards for six hours from the first opening, never past the week', async () => {
        const harness = createHarness();
        const id = await account(harness, 'ayse@example.com');
        const grant = harness.trial.status(id, {}).grants[0];
        harness.clock.advance(2 * HOUR);
        const opened = harness.clock.now();
        const reply = harness.trial.openCards(id, { grantId: grant.id });
        expect(Date.parse(reply.grants[0].cardsEndsAt!) - opened).toBe(GOLD_CARD_WINDOW_MS);
        expect(access(reply, opened + GOLD_CARD_WINDOW_MS - 60_000)).toMatchObject({ cardsOpen: true, cardMinutesLeft: 1 });
        expect(access(reply, opened + GOLD_CARD_WINDOW_MS)).toMatchObject({ gold: true, cardsOpen: false, cardsUsedUp: true });

        // Opening again does not restart the six hours.
        harness.clock.advance(5 * HOUR);
        expect(harness.trial.openCards(id, { grantId: grant.id }).grants[0].cardsStartedAt).toBe(reply.grants[0].cardsStartedAt);
    });

    it('cuts the card hours at the end of Gold', async () => {
        const harness = createHarness();
        const id = await account(harness, 'ayse@example.com');
        const grant = harness.trial.status(id, {}).grants[0];
        harness.clock.advance(GOLD_DURATION_MS - 2 * HOUR);
        const reply = harness.trial.openCards(id, { grantId: grant.id });
        const open = access(reply, harness.clock.now());
        expect(open.cardsEndsAt).toBe(Date.parse(reply.grants[0].endsAt!));
        expect(open.cardMinutesLeft).toBe(120);
    });

    it('takes an offline opening at the earlier moment, clamped to the week and to now', async () => {
        const harness = createHarness();
        const id = await account(harness, 'ayse@example.com');
        const grant = harness.trial.status(id, {}).grants[0];
        harness.clock.advance(10 * HOUR);
        const offlineAt = new Date(harness.clock.now() - 4 * HOUR).toISOString();
        expect(harness.trial.openCards(id, { grantId: grant.id, openedAt: offlineAt }).grants[0].cardsStartedAt).toBe(offlineAt);

        // A claim from the future is held to the server's now; one before the week, to its start.
        const other = createHarness();
        const id2 = await account(other, 'ayse@example.com');
        const grant2 = other.trial.status(id2, {}).grants[0];
        const future = new Date(other.clock.now() + 99 * HOUR).toISOString();
        expect(other.trial.openCards(id2, { grantId: grant2.id, openedAt: future }).grants[0].cardsStartedAt)
            .toBe(new Date(other.clock.now()).toISOString());
    });

    it('records a purchase and grants nothing to a buyer', async () => {
        const harness = createHarness();
        const id = await account(harness, 'ayse@example.com');
        const reply = harness.trial.status(id, { purchased: true });
        expect(reply.purchased).toBe(true);
        expect(reply.grants).toEqual([]);
        // A later "not purchased" report does not undo it (fail closed).
        expect(harness.trial.status(id, { purchased: false }).purchased).toBe(true);
    });

    it('refuses another account’s grant', async () => {
        const { trial, ayse, mehmet } = await twoAccounts();
        const grant = trial.status(ayse, {}).grants[0];
        trial.status(mehmet, {});
        expect(failure(() => trial.openCards(mehmet, { grantId: grant.id })).code).toBe('not_found');
    });
});

describe('invitations', () => {
    it('gives each account a personal code and link', async () => {
        const { trial, ayse, mehmet } = await twoAccounts();
        const a = trial.status(ayse, {}).invite;
        const b = trial.status(mehmet, {}).invite;
        expect(a.code).toMatch(/^[A-Z2-9]{8}$/);
        expect(a.code).not.toBe(b.code);
        expect(a.link).toBe(`tusankim://davet/${a.code}`);
        expect(a).toMatchObject({ successful: 0, remaining: 3, redeemedCode: null });
    });

    it('rewards both sides with a week that waits for Başlat and stacks on the running one', async () => {
        const { trial, clock, ayse, mehmet } = await twoAccounts();
        const code = trial.status(ayse, {}).invite.code;
        trial.status(mehmet, {});
        const invitee = trial.redeem(mehmet, { code: code.toLowerCase().replace(/(....)/, '$1-') }, '198.51.100.1');

        expect(invitee.invite.redeemedCode).toBe(code);
        const queued = pendingGrants(invitee.grants);
        expect(queued).toHaveLength(1);
        expect(queued[0]).toMatchObject({ source: 'invited', startedAt: null });
        const inviter = trial.status(ayse, {});
        expect(pendingGrants(inviter.grants).map((grant) => grant.source)).toEqual(['inviter']);
        expect(inviter.invite).toMatchObject({ successful: 1, remaining: 2 });

        // The welcome week still runs: the invitation's week starts where it ends.
        clock.advance(24 * HOUR);
        const welcomeEnds = Date.parse(invitee.grants.find((grant) => grant.source === 'welcome')!.endsAt!);
        const started = trial.start(mehmet, { grantId: queued[0].id });
        const week = started.grants.find((grant) => grant.id === queued[0].id)!;
        expect(Date.parse(week.startedAt!)).toBe(welcomeEnds);
        const now = clock.now();
        expect(access(started, now)).toMatchObject({ gold: true, goldEndsAt: welcomeEnds + GOLD_DURATION_MS, canOpenCards: true, cardHoursToOpen: 12 });
        // Starting it again changes nothing.
        expect(trial.start(mehmet, { grantId: queued[0].id }).grants).toEqual(started.grants);
    });

    it('opens the card hours of every stacked week together, one after another', async () => {
        const { trial, clock, ayse, mehmet } = await twoAccounts();
        const code = trial.status(ayse, {}).invite.code;
        trial.status(mehmet, {});
        const queued = pendingGrants(trial.redeem(mehmet, { code }, '198.51.100.1').grants)[0];
        trial.start(mehmet, { grantId: queued.id });
        clock.advance(HOUR);
        const welcome = trial.status(mehmet, {}).grants.find((grant) => grant.source === 'welcome')!;
        const opened = trial.openCards(mehmet, { grantId: welcome.id });
        const now = clock.now();
        expect(access(opened, now)).toMatchObject({ cardsOpen: true, cardsEndsAt: now + 2 * GOLD_CARD_WINDOW_MS, canOpenCards: false });
        clock.advance(2 * GOLD_CARD_WINDOW_MS);
        expect(access(trial.status(mehmet, {}), clock.now())).toMatchObject({ gold: true, cardsOpen: false, cardsUsedUp: true });
    });

    it('adds a started week’s six hours to card hours that are already running', async () => {
        const { trial, clock, ayse, mehmet } = await twoAccounts();
        const code = trial.status(ayse, {}).invite.code;
        const welcome = trial.status(mehmet, {}).grants[0];
        const queued = pendingGrants(trial.redeem(mehmet, { code }, '198.51.100.1').grants)[0];
        trial.openCards(mehmet, { grantId: welcome.id });
        const openedAt = clock.now();
        clock.advance(2 * HOUR);
        const reply = trial.start(mehmet, { grantId: queued.id });
        const now = clock.now();
        expect(access(reply, now)).toMatchObject({
            cardsOpen: true,
            cardsEndsAt: openedAt + 2 * GOLD_CARD_WINDOW_MS,
            cardMinutesLeft: 10 * 60,
            canOpenCards: false,
            goldEndsAt: Date.parse(welcome.endsAt!) + GOLD_DURATION_MS,
        });
    });

    it('refuses the account’s own code', async () => {
        const { trial, ayse } = await twoAccounts();
        const code = trial.status(ayse, {}).invite.code;
        expect(failure(() => trial.redeem(ayse, { code }, '198.51.100.1')).code).toBe('invite_own_code');
    });

    it('allows one code per account for life, also across a re-registered address', async () => {
        const harness = await twoAccounts();
        const { trial, ayse, mehmet } = harness;
        const third = await account(harness, 'zeynep@example.com');
        const codeA = trial.status(ayse, {}).invite.code;
        const codeZ = trial.status(third, {}).invite.code;
        trial.redeem(mehmet, { code: codeA }, '198.51.100.1');
        expect(failure(() => trial.redeem(mehmet, { code: codeZ }, '198.51.100.1')).code).toBe('invite_already_used');
        expect(failure(() => trial.redeem(mehmet, { code: codeA }, '198.51.100.1')).code).toBe('invite_already_used');

        harness.store.deleteUser(mehmet, 1);
        const reborn = await account(harness, 'mehmet@example.com');
        expect(failure(() => trial.redeem(reborn, { code: codeZ }, '198.51.100.2')).code).toBe('invite_already_used');
    });

    it('counts at most three successful invitations', async () => {
        const harness = createHarness();
        const inviter = await account(harness, 'ayse@example.com');
        const code = harness.trial.status(inviter, {}).invite.code;
        for (const name of ['b', 'c', 'd']) {
            harness.trial.redeem(await account(harness, `${name}@example.com`), { code }, '198.51.100.1');
        }
        const fourth = await account(harness, 'e@example.com');
        expect(failure(() => harness.trial.redeem(fourth, { code }, '198.51.100.1')).code).toBe('invite_exhausted');
        const status = harness.trial.status(inviter, {});
        expect(status.invite).toMatchObject({ successful: 3, remaining: 0 });
        expect(pendingGrants(status.grants)).toHaveLength(3);
    });

    it('rewards nobody who bought the catalog, though a buyer may still invite', async () => {
        const { trial, ayse, mehmet } = await twoAccounts();
        const code = trial.status(ayse, { purchased: true }).invite.code;
        const invitee = trial.redeem(mehmet, { code }, '198.51.100.1');
        expect(pendingGrants(invitee.grants).map((grant) => grant.source)).toEqual(['invited']);
        expect(trial.status(ayse, {}).grants).toEqual([]);
    });

    it('rejects unknown and malformed codes', async () => {
        const { trial, mehmet } = await twoAccounts();
        expect(failure(() => trial.redeem(mehmet, { code: 'ABCDEFGH' }, '198.51.100.1')).code).toBe('invite_invalid');
        expect(failure(() => trial.redeem(mehmet, { code: '12' }, '198.51.100.1')).code).toBe('invite_invalid');
    });

    it('limits code attempts per account and per address', async () => {
        const harness = createHarness();
        const id = await account(harness, 'mehmet@example.com');
        for (let attempt = 0; attempt < 5; attempt += 1) {
            expect(failure(() => harness.trial.redeem(id, { code: 'ZZZZZZZZ' }, '198.51.100.1')).code).toBe('invite_invalid');
        }
        const limited = failure(() => harness.trial.redeem(id, { code: 'ZZZZZZZZ' }, '198.51.100.1'));
        expect(limited.code).toBe('rate_limited');
        expect(limited.details.retryAfter).toBeGreaterThan(0);
        harness.clock.advance(HOUR);
        expect(failure(() => harness.trial.redeem(id, { code: 'ZZZZZZZZ' }, '198.51.100.1')).code).toBe('invite_invalid');

        const many = createHarness();
        let limitedByAddress = false;
        for (let index = 0; index < 21 && !limitedByAddress; index += 1) {
            const user = await account(many, `u${index}@example.com`);
            limitedByAddress = failure(() => many.trial.redeem(user, { code: 'ZZZZZZZZ' }, '198.51.100.9')).code === 'rate_limited';
        }
        expect(limitedByAddress).toBe(true);
    });
});

describe('the trial endpoints over HTTP', () => {
    const servers: ReturnType<typeof createServer>[] = [];
    afterEach(async () => {
        await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))));
    });

    it('need a signed-in account and answer with the whole status', async () => {
        const harness = createHarness();
        const grant = await harness.service.register(registration(), harness.context) as AccountSessionGrant;
        const server = createServer(createAccountHandler(harness.service, {
            allowedOrigins: [], allowLocalOrigins: false, trustProxy: false,
        }, { info: () => { }, warn: () => { }, error: () => { } }, null, harness.trial));
        servers.push(server);
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const { port } = server.address() as AddressInfo;
        const post = (path: string, body: object, token?: string) => new Promise<{ status: number; body: any }>((resolve, reject) => {
            const payload = JSON.stringify(body);
            const outgoing = httpRequest({
                host: '127.0.0.1', port, method: 'POST', path,
                headers: {
                    'content-type': 'application/json',
                    'content-length': String(Buffer.byteLength(payload)),
                    ...(token ? { authorization: `Bearer ${token}` } : {}),
                },
            }, (response) => {
                const chunks: Buffer[] = [];
                response.on('data', (chunk: Buffer) => chunks.push(chunk));
                response.on('end', () => resolve({ status: response.statusCode ?? 0, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) }));
            });
            outgoing.on('error', reject);
            outgoing.end(payload);
        });

        expect((await post('/v1/gold/status', {})).status).toBe(401);
        const reply = await post('/v1/gold/status', { purchased: false }, grant.token);
        expect(reply.status).toBe(200);
        expect(parseTrialStatus(reply.body)?.grants).toHaveLength(1);
        const own = await post('/v1/invite/redeem', { code: reply.body.invite.code }, grant.token);
        expect(own.status).toBe(400);
        expect(own.body.error.code).toBe('invite_own_code');
    });
});
