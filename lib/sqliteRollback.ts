/**
 * A rollback with nothing left to roll back.
 *
 * When the device runs out of space, SQLite can end the transaction itself before the error
 * reaches us (https://www.sqlite.org/lang_transaction.html, "Response To Errors Within A
 * Transaction"). The `ROLLBACK` every write path then runs in its `catch` fails with "no
 * transaction is active", and that second error took the place of the first: the learner read "try
 * again" instead of being told that the device is full. The state is already the one asked for, so
 * that failure is not one.
 */
const NOTHING_TO_ROLL_BACK = /\bno transaction is active\b|\bno such savepoint\b/i;

/** Makes `ROLLBACK` on this handle succeed when SQLite has already rolled the transaction back. */
export function tolerateFinishedRollback<T extends { execSync(sql: string): void }>(db: T): T {
    const execSync = db.execSync.bind(db);
    db.execSync = (sql: string) => {
        try {
            execSync(sql);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            if (/^\s*ROLLBACK\b/i.test(sql) && NOTHING_TO_ROLL_BACK.test(message)) return;
            throw error;
        }
    };
    return db;
}
