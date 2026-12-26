/**
 * Whether sync runs for the signed-in learner. The server says so in its settings; a launch that
 * cannot reach it (on a plane, while the server restarts) does not know them. A collection that
 * already syncs with this account then keeps syncing: its changes are recorded from the first
 * answer and go up once the server is back.
 */
export function syncIsAvailable(input: {
    userId: string | null;
    /** The server's settings; null when it has not answered in this launch. */
    config: { sync: boolean } | null;
    /** The account this collection syncs with, if any (`syncedAccountId`). */
    syncedWith: string | null;
}): boolean {
    if (!input.userId) return false;
    return input.config ? input.config.sync : input.syncedWith === input.userId;
}
