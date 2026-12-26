import { randomInt } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SQLInputValue, StatementSync } from 'node:sqlite';

/*
 * The account database: one SQLite file, written synchronously. Every query runs to completion
 * before the event loop moves on, so a check followed by a write inside one call cannot interleave
 * with another request. Timestamps are integer milliseconds; the wire carries ISO strings.
 */

export type CodePurpose = 'verify' | 'reset';

export interface UserRow {
    id: string;
    email: string;
    name: string;
    /** Empty for an account made with Google or Apple that never set a password. */
    passwordHash: string;
    emailVerifiedAt: number | null;
    createdAt: number;
    updatedAt: number;
    /** Google's account ID (`sub`) once the account has signed in with Google. */
    googleSub: string | null;
    /** Apple's account ID (`sub`) once the account has signed in with Apple. */
    appleSub: string | null;
}

/** What it takes to revoke the app's Sign in with Apple access when the account is deleted. */
export interface AppleGrant {
    clientId: string;
    refreshToken: string;
}

export interface SessionRow {
    tokenHash: string;
    userId: string;
    createdAt: number;
    lastUsedAt: number;
    expiresAt: number;
    client: string | null;
}

export interface CodeRow {
    id: number;
    email: string;
    purpose: CodePurpose;
    codeHash: string;
    attempts: number;
    createdAt: number;
    expiresAt: number;
}

export interface EventRow {
    type: string;
    method: string | null;
    createdAt: number;
}

export interface ConsentRow {
    policyVersion: string;
    acceptedAt: number;
}

/** Applied in order; `PRAGMA user_version` records how many have run. Append, never edit. */
const MIGRATIONS = [
    `
    CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        email_verified_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
    );
    CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        last_used_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        client TEXT
    );
    CREATE INDEX sessions_by_user ON sessions(user_id);
    CREATE INDEX sessions_by_expiry ON sessions(expires_at);
    CREATE TABLE email_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        purpose TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
        code_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
    );
    CREATE INDEX email_codes_by_address ON email_codes(email, purpose);
    CREATE TABLE consents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        policy_version TEXT NOT NULL,
        accepted_at INTEGER NOT NULL
    );
    CREATE INDEX consents_by_user ON consents(user_id);
    CREATE TABLE account_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        method TEXT,
        created_at INTEGER NOT NULL
    );
    CREATE INDEX account_events_by_user ON account_events(user_id, id);
    `,
    // 2: Sign in with Google.
    `
    ALTER TABLE users ADD COLUMN google_sub TEXT;
    CREATE UNIQUE INDEX users_by_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;
    `,
    // 3: Sign in with Apple, with the refresh token that revokes it when the account is deleted.
    `
    ALTER TABLE users ADD COLUMN apple_sub TEXT;
    ALTER TABLE users ADD COLUMN apple_client_id TEXT;
    ALTER TABLE users ADD COLUMN apple_refresh_token TEXT;
    CREATE UNIQUE INDEX users_by_apple_sub ON users(apple_sub) WHERE apple_sub IS NOT NULL;
    `,
    // 4: Two-way sync. Each device gets a short number that breaks ties between equal stamps.
    `
    CREATE TABLE sync_devices (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        device_id TEXT NOT NULL,
        dev INTEGER NOT NULL,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, device_id),
        UNIQUE (user_id, dev)
    );
    `,
    // 5: Free Gold weeks and invitations (server/account/trial.ts, docs/DENEME_VE_DAVET.md).
    // The claim tables hold keyed hashes of addresses, not addresses, and outlive a deleted
    // account so that deleting and re-registering does not hand out the same week again.
    `
    ALTER TABLE users ADD COLUMN invite_code TEXT;
    ALTER TABLE users ADD COLUMN purchased_at INTEGER;
    CREATE UNIQUE INDEX users_by_invite_code ON users(invite_code) WHERE invite_code IS NOT NULL;
    CREATE TABLE gold_grants (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        source TEXT NOT NULL CHECK (source IN ('welcome', 'invited', 'inviter')),
        created_at INTEGER NOT NULL,
        started_at INTEGER,
        ends_at INTEGER,
        cards_started_at INTEGER
    );
    CREATE INDEX gold_grants_by_user ON gold_grants(user_id, created_at);
    CREATE UNIQUE INDEX gold_grants_one_welcome ON gold_grants(user_id) WHERE source = 'welcome';
    CREATE TABLE invites (
        invitee_id TEXT PRIMARY KEY,
        invitee_hash TEXT NOT NULL UNIQUE,
        inviter_id TEXT NOT NULL,
        code TEXT NOT NULL,
        created_at INTEGER NOT NULL
    );
    CREATE INDEX invites_by_inviter ON invites(inviter_id);
    CREATE TABLE welcome_claims (
        email_hash TEXT PRIMARY KEY,
        claimed_at INTEGER NOT NULL
    );
    `,
    // 6: Accounts whose files are still to be removed (server/account/upkeep.ts). Only these are:
    // a collection nobody seems to own may just as well mean that the wrong database was opened.
    `
    CREATE TABLE deleted_accounts (
        id TEXT PRIMARY KEY,
        deleted_at INTEGER NOT NULL
    );
    `,
];

const USER_COLUMNS = `id, email, name, password_hash AS passwordHash, email_verified_at AS emailVerifiedAt,
    created_at AS createdAt, updated_at AS updatedAt, google_sub AS googleSub, apple_sub AS appleSub`;
const SESSION_COLUMNS = `token_hash AS tokenHash, user_id AS userId, created_at AS createdAt,
    last_used_at AS lastUsedAt, expires_at AS expiresAt, client`;
const CODE_COLUMNS = `id, email, purpose, code_hash AS codeHash, attempts, created_at AS createdAt, expires_at AS expiresAt`;

export function isUniqueEmailViolation(error: unknown): boolean {
    return error instanceof Error && /UNIQUE constraint failed: users\.email/.test(error.message);
}

export interface SyncDeviceRow {
    deviceId: string;
    dev: number;
    name: string;
    createdAt: number;
    lastSeenAt: number;
}

export type GoldGrantSourceColumn = 'welcome' | 'invited' | 'inviter';

export interface GoldGrantRow {
    id: string;
    userId: string;
    source: GoldGrantSourceColumn;
    createdAt: number;
    startedAt: number | null;
    endsAt: number | null;
    cardsStartedAt: number | null;
}

/** Synced devices one account may have; past it the one unheard from the longest is forgotten and registers anew. */
const MAX_DEVICES_PER_USER = 100;

const GRANT_COLUMNS = `id, user_id AS userId, source, created_at AS createdAt, started_at AS startedAt,
    ends_at AS endsAt, cards_started_at AS cardsStartedAt`;

export class AccountStore {
    readonly path: string;
    private readonly db: DatabaseSync;
    private readonly statements = new Map<string, StatementSync>();

    constructor(path: string) {
        this.path = path;
        if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
        this.db = new DatabaseSync(path);
        this.db.exec('PRAGMA foreign_keys = ON');
        this.db.exec('PRAGMA busy_timeout = 5000');
        if (path !== ':memory:') this.db.exec('PRAGMA journal_mode = WAL');
        this.db.exec('PRAGMA synchronous = FULL');
        this.migrate();
        this.identify();
    }

    /**
     * Gives this database a number of its own, once. Its backup copies carry the same number, so a
     * server started on an empty or a wrong disk does not overwrite another one's backups
     * (server/account/backup.ts).
     */
    private identify(): void {
        const row = this.one<{ application_id: number }>('PRAGMA application_id');
        if (!row?.application_id) this.db.exec(`PRAGMA application_id = ${randomInt(1, 2 ** 31)}`);
    }

    private migrate(): void {
        const row = this.db.prepare('PRAGMA user_version').get() as { user_version: number } | undefined;
        const applied = Number(row?.user_version ?? 0);
        if (applied > MIGRATIONS.length) {
            throw new Error(`Account database is from a newer server (schema ${applied}, this server knows ${MIGRATIONS.length})`);
        }
        for (let index = applied; index < MIGRATIONS.length; index += 1) {
            this.transaction(() => {
                this.db.exec(MIGRATIONS[index]);
                this.db.exec(`PRAGMA user_version = ${index + 1}`);
            });
        }
    }

    private statement(sql: string): StatementSync {
        let prepared = this.statements.get(sql);
        if (!prepared) {
            prepared = this.db.prepare(sql);
            this.statements.set(sql, prepared);
        }
        return prepared;
    }

    private run(sql: string, ...params: SQLInputValue[]): number {
        return Number(this.statement(sql).run(...params).changes);
    }

    private one<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
        return this.statement(sql).get(...params) as T | undefined;
    }

    private all<T>(sql: string, ...params: SQLInputValue[]): T[] {
        return this.statement(sql).all(...params) as T[];
    }

    /** Runs `work` atomically; it must not await, as the database is held for its duration. */
    transaction<T>(work: () => T): T {
        this.db.exec('BEGIN IMMEDIATE');
        try {
            const result = work();
            this.db.exec('COMMIT');
            return result;
        } catch (error) {
            this.db.exec('ROLLBACK');
            throw error;
        }
    }

    /** A trivial read, for the health check. */
    ping(): void {
        this.one<{ n: number }>('SELECT COUNT(*) AS n FROM sqlite_master');
    }

    close(): void {
        this.statements.clear();
        this.db.close();
    }

    // --- Users ----------------------------------------------------------------------------

    findUserByEmail(email: string): UserRow | undefined {
        return this.one<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE email = ?`, email);
    }

    findUserById(id: string): UserRow | undefined {
        return this.one<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, id);
    }

    findUserByGoogleSub(sub: string): UserRow | undefined {
        return this.one<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE google_sub = ?`, sub);
    }

    findUserByAppleSub(sub: string): UserRow | undefined {
        return this.one<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE apple_sub = ?`, sub);
    }

    insertUser(user: UserRow): void {
        this.run(
            `INSERT INTO users (id, email, name, password_hash, email_verified_at, created_at, updated_at, google_sub, apple_sub)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            user.id, user.email, user.name, user.passwordHash, user.emailVerifiedAt, user.createdAt, user.updatedAt,
            user.googleSub, user.appleSub,
        );
    }

    setGoogleSub(userId: string, sub: string, now: number): void {
        this.run('UPDATE users SET google_sub = ?, updated_at = ? WHERE id = ?', sub, now, userId);
    }

    setAppleSub(userId: string, sub: string, now: number): void {
        this.run('UPDATE users SET apple_sub = ?, updated_at = ? WHERE id = ?', sub, now, userId);
    }

    setAppleGrant(userId: string, grant: AppleGrant): void {
        this.run('UPDATE users SET apple_client_id = ?, apple_refresh_token = ? WHERE id = ?', grant.clientId, grant.refreshToken, userId);
    }

    appleGrant(userId: string): AppleGrant | undefined {
        const row = this.one<{ clientId: string | null; refreshToken: string | null }>(
            'SELECT apple_client_id AS clientId, apple_refresh_token AS refreshToken FROM users WHERE id = ?',
            userId,
        );
        return row?.clientId && row.refreshToken ? { clientId: row.clientId, refreshToken: row.refreshToken } : undefined;
    }

    setPassword(userId: string, passwordHash: string, now: number): void {
        this.run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', passwordHash, now, userId);
    }

    /** Keeps the first verification time when the address is confirmed again. */
    markVerified(userId: string, now: number): void {
        this.run(
            'UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?',
            now, now, userId,
        );
    }

    setName(userId: string, name: string, now: number): void {
        this.run('UPDATE users SET name = ?, updated_at = ? WHERE id = ?', name, now, userId);
    }

    /**
     * Removes the account; its sessions, consents and events go with it, and its id stays until its
     * files are gone too (`forgetDeletedAccount`). Call it inside a transaction.
     */
    deleteUser(userId: string, now: number): void {
        if (this.run('DELETE FROM users WHERE id = ?', userId) === 0) return;
        this.run('INSERT OR IGNORE INTO deleted_accounts (id, deleted_at) VALUES (?, ?)', userId, now);
    }

    deletedAccountIds(): string[] {
        return this.all<{ id: string }>('SELECT id FROM deleted_accounts').map((row) => row.id);
    }

    forgetDeletedAccount(userId: string): void {
        this.run('DELETE FROM deleted_accounts WHERE id = ?', userId);
    }

    userIds(): Set<string> {
        return new Set(this.all<{ id: string }>('SELECT id FROM users').map((row) => row.id));
    }

    countUsers(): number {
        return Number(this.one<{ count: number }>('SELECT COUNT(*) AS count FROM users')?.count ?? 0);
    }

    // --- Sessions -------------------------------------------------------------------------

    insertSession(session: SessionRow): void {
        this.run(
            `INSERT INTO sessions (token_hash, user_id, created_at, last_used_at, expires_at, client)
             VALUES (?, ?, ?, ?, ?, ?)`,
            session.tokenHash, session.userId, session.createdAt, session.lastUsedAt, session.expiresAt, session.client,
        );
    }

    findSession(tokenHash: string): SessionRow | undefined {
        return this.one<SessionRow>(`SELECT ${SESSION_COLUMNS} FROM sessions WHERE token_hash = ?`, tokenHash);
    }

    touchSession(tokenHash: string, now: number, expiresAt: number): void {
        this.run('UPDATE sessions SET last_used_at = ?, expires_at = ? WHERE token_hash = ?', now, expiresAt, tokenHash);
    }

    deleteSession(tokenHash: string): number {
        return this.run('DELETE FROM sessions WHERE token_hash = ?', tokenHash);
    }

    deleteUserSessions(userId: string): number {
        return this.run('DELETE FROM sessions WHERE user_id = ?', userId);
    }

    /** Keeps the account's `keep` most recently used sessions. */
    trimSessions(userId: string, keep: number): number {
        return this.run(
            `DELETE FROM sessions WHERE token_hash IN (
                SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY last_used_at DESC, rowid DESC LIMIT -1 OFFSET ?
            )`,
            userId, keep,
        );
    }

    countSessions(userId: string): number {
        return Number(this.one<{ count: number }>('SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?', userId)?.count ?? 0);
    }

    // --- E-mailed codes -------------------------------------------------------------------

    insertCode(code: Omit<CodeRow, 'id' | 'attempts'>): number {
        const result = this.statement(
            `INSERT INTO email_codes (email, purpose, code_hash, attempts, created_at, expires_at)
             VALUES (?, ?, ?, 0, ?, ?)`,
        ).run(code.email, code.purpose, code.codeHash, code.createdAt, code.expiresAt);
        return Number(result.lastInsertRowid);
    }

    latestCode(email: string, purpose: CodePurpose): CodeRow | undefined {
        return this.one<CodeRow>(
            `SELECT ${CODE_COLUMNS} FROM email_codes WHERE email = ? AND purpose = ? ORDER BY id DESC LIMIT 1`,
            email, purpose,
        );
    }

    /** Counts one wrong guess and returns how many the code has had. */
    addCodeAttempt(id: number): number {
        this.run('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?', id);
        return Number(this.one<{ attempts: number }>('SELECT attempts FROM email_codes WHERE id = ?', id)?.attempts ?? 0);
    }

    deleteCode(id: number): number {
        return this.run('DELETE FROM email_codes WHERE id = ?', id);
    }

    /** Every code for the address, or only those for one purpose. */
    deleteCodes(email: string, purpose?: CodePurpose): number {
        return purpose
            ? this.run('DELETE FROM email_codes WHERE email = ? AND purpose = ?', email, purpose)
            : this.run('DELETE FROM email_codes WHERE email = ?', email);
    }

    countCodes(email: string): number {
        return Number(this.one<{ count: number }>('SELECT COUNT(*) AS count FROM email_codes WHERE email = ?', email)?.count ?? 0);
    }

    // --- Consents and events --------------------------------------------------------------

    insertConsent(userId: string, policyVersion: string, now: number): void {
        this.run('INSERT INTO consents (user_id, policy_version, accepted_at) VALUES (?, ?, ?)', userId, policyVersion, now);
    }

    listConsents(userId: string): ConsentRow[] {
        return this.all<ConsentRow>(
            'SELECT policy_version AS policyVersion, accepted_at AS acceptedAt FROM consents WHERE user_id = ? ORDER BY id',
            userId,
        );
    }

    insertEvent(userId: string, type: string, method: string | null, now: number): void {
        this.run('INSERT INTO account_events (user_id, type, method, created_at) VALUES (?, ?, ?, ?)', userId, type, method, now);
    }

    /** Newest first. */
    listEvents(userId: string, limit: number): EventRow[] {
        return this.all<EventRow>(
            'SELECT type, method, created_at AS createdAt FROM account_events WHERE user_id = ? ORDER BY id DESC LIMIT ?',
            userId, limit,
        );
    }

    // --- Sync devices ---------------------------------------------------------------------

    findSyncDevice(userId: string, deviceId: string): SyncDeviceRow | undefined {
        return this.one<SyncDeviceRow>(
            `SELECT device_id AS deviceId, dev, name, created_at AS createdAt, last_seen_at AS lastSeenAt
             FROM sync_devices WHERE user_id = ? AND device_id = ?`,
            userId, deviceId,
        );
    }

    /** The device's number, registering it with the next free number on first sight. */
    registerSyncDevice(userId: string, deviceId: string, name: string, now: number): SyncDeviceRow {
        return this.transaction(() => {
            const existing = this.findSyncDevice(userId, deviceId);
            if (existing) {
                this.run(
                    'UPDATE sync_devices SET name = ?, last_seen_at = ? WHERE user_id = ? AND device_id = ?',
                    name, now, userId, deviceId,
                );
                return { ...existing, name, lastSeenAt: now };
            }
            // One account's devices are a handful; a script asking with new ids must not fill the table.
            this.run(
                `UPDATE sync_devices SET device_id = 'removed:' || dev, name = '' WHERE user_id = ? AND dev IN (
                    SELECT dev FROM sync_devices WHERE user_id = ? AND device_id NOT LIKE 'removed:%'
                    ORDER BY last_seen_at DESC, dev DESC LIMIT -1 OFFSET ?
                 )`,
                userId, userId, MAX_DEVICES_PER_USER - 1,
            );
            this.dropSpareDeviceNumbers(userId);
            const next = Number(this.one<{ n: number }>('SELECT COALESCE(MAX(dev), 0) + 1 AS n FROM sync_devices WHERE user_id = ?', userId)?.n ?? 1);
            this.run(
                'INSERT INTO sync_devices (user_id, device_id, dev, name, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)',
                userId, deviceId, next, name, now, now,
            );
            return { deviceId, dev: next, name, createdAt: now, lastSeenAt: now };
        });
    }

    /** Only the highest number has to stay taken for the next one to be new. */
    private dropSpareDeviceNumbers(userId: string): void {
        this.run(
            `DELETE FROM sync_devices WHERE user_id = ? AND device_id LIKE 'removed:%'
             AND dev < (SELECT MAX(dev) FROM sync_devices WHERE user_id = ?)`,
            userId, userId,
        );
    }

    touchSyncDevices(seen: ReadonlyArray<{ userId: string; deviceId: string; at: number }>): void {
        this.transaction(() => {
            for (const { userId, deviceId, at } of seen) {
                this.run('UPDATE sync_devices SET last_seen_at = ? WHERE user_id = ? AND device_id = ?', at, userId, deviceId);
            }
        });
    }

    listSyncDevices(userId: string): SyncDeviceRow[] {
        return this.all<SyncDeviceRow>(
            `SELECT device_id AS deviceId, dev, name, created_at AS createdAt, last_seen_at AS lastSeenAt
             FROM sync_devices WHERE user_id = ? AND device_id NOT LIKE 'removed:%' ORDER BY last_seen_at DESC`,
            userId,
        );
    }

    /** Forgets a device. Its number is never handed out again, as MAX(dev) only grows. */
    removeSyncDevice(userId: string, dev: number): number {
        // Keep a placeholder so the number stays taken; only the name and id are dropped.
        return this.run(
            "UPDATE sync_devices SET device_id = 'removed:' || dev, name = '' WHERE user_id = ? AND dev = ? AND device_id NOT LIKE 'removed:%'",
            userId, dev,
        );
    }

    // --- Gold weeks and invitations ------------------------------------------------------

    inviteCode(userId: string): string | null {
        return this.one<{ code: string | null }>('SELECT invite_code AS code FROM users WHERE id = ?', userId)?.code ?? null;
    }

    /** False when another account already holds `code` (the unique index refused it). */
    trySetInviteCode(userId: string, code: string): boolean {
        try {
            return this.run('UPDATE users SET invite_code = ? WHERE id = ? AND invite_code IS NULL', code, userId) === 1;
        } catch (error) {
            if (error instanceof Error && /UNIQUE constraint failed: users\.invite_code/.test(error.message)) return false;
            throw error;
        }
    }

    findUserIdByInviteCode(code: string): string | undefined {
        return this.one<{ id: string }>('SELECT id FROM users WHERE invite_code = ?', code)?.id;
    }

    purchasedAt(userId: string): number | null {
        return this.one<{ at: number | null }>('SELECT purchased_at AS at FROM users WHERE id = ?', userId)?.at ?? null;
    }

    markPurchased(userId: string, now: number): void {
        this.run('UPDATE users SET purchased_at = COALESCE(purchased_at, ?) WHERE id = ?', now, userId);
    }

    listGoldGrants(userId: string): GoldGrantRow[] {
        return this.all<GoldGrantRow>(
            `SELECT ${GRANT_COLUMNS} FROM gold_grants WHERE user_id = ? ORDER BY created_at, rowid`,
            userId,
        );
    }

    findGoldGrant(userId: string, id: string): GoldGrantRow | undefined {
        return this.one<GoldGrantRow>(`SELECT ${GRANT_COLUMNS} FROM gold_grants WHERE user_id = ? AND id = ?`, userId, id);
    }

    insertGoldGrant(grant: GoldGrantRow): void {
        this.run(
            `INSERT INTO gold_grants (id, user_id, source, created_at, started_at, ends_at, cards_started_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            grant.id, grant.userId, grant.source, grant.createdAt, grant.startedAt, grant.endsAt, grant.cardsStartedAt,
        );
    }

    startGoldGrant(id: string, startedAt: number, endsAt: number): void {
        this.run('UPDATE gold_grants SET started_at = ?, ends_at = ? WHERE id = ? AND started_at IS NULL', startedAt, endsAt, id);
    }

    setGoldCardsStarted(id: string, at: number): void {
        this.run('UPDATE gold_grants SET cards_started_at = ? WHERE id = ?', at, id);
    }

    hasWelcomeClaim(emailHash: string): boolean {
        return Boolean(this.one('SELECT 1 AS x FROM welcome_claims WHERE email_hash = ?', emailHash));
    }

    insertWelcomeClaim(emailHash: string, now: number): void {
        this.run('INSERT OR IGNORE INTO welcome_claims (email_hash, claimed_at) VALUES (?, ?)', emailHash, now);
    }

    /** The code this account (or an earlier account with the same address) redeemed. */
    redeemedInvite(userId: string, inviteeHash: string): string | null {
        return this.one<{ code: string }>(
            'SELECT code FROM invites WHERE invitee_id = ? OR invitee_hash = ? LIMIT 1',
            userId, inviteeHash,
        )?.code ?? null;
    }

    countSuccessfulInvites(inviterId: string): number {
        return Number(this.one<{ count: number }>('SELECT COUNT(*) AS count FROM invites WHERE inviter_id = ?', inviterId)?.count ?? 0);
    }

    insertInvite(invite: { inviteeId: string; inviteeHash: string; inviterId: string; code: string; createdAt: number }): void {
        this.run(
            'INSERT INTO invites (invitee_id, invitee_hash, inviter_id, code, created_at) VALUES (?, ?, ?, ?, ?)',
            invite.inviteeId, invite.inviteeHash, invite.inviterId, invite.code, invite.createdAt,
        );
    }

    // --- Housekeeping ---------------------------------------------------------------------

    /** Drops sessions and codes that can no longer be used. */
    purgeExpired(now: number): { sessions: number; codes: number } {
        return {
            sessions: this.run('DELETE FROM sessions WHERE expires_at <= ?', now),
            codes: this.run('DELETE FROM email_codes WHERE expires_at <= ?', now),
        };
    }
}
