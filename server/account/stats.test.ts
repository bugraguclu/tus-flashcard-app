import { describe, expect, it } from 'vitest';
import { LOW_DISK_BYTES, SLOW_LOOP_MS, describeVitals } from './stats.ts';

const healthy = { accounts: 1200, connected: 340, openCollections: 300, loopP99Ms: 4, loopMaxMs: 31, rssMB: 210, freeDiskBytes: 40 * 1024 ** 3 };

describe('vital signs', () => {
    it('writes one line of counts', () => {
        expect(describeVitals(healthy)).toEqual({
            level: 'info',
            line: '[account] vitals: 1200 accounts, 340 connected, 300 open collections, loop p99 4 ms max 31 ms, 210 MB, 40.0 GB free',
        });
    });

    it('warns before the disk is full and when one job held every request up', () => {
        expect(describeVitals({ ...healthy, freeDiskBytes: LOW_DISK_BYTES - 1 })).toMatchObject({ level: 'warn', line: expect.stringContaining('LOW DISK') });
        expect(describeVitals({ ...healthy, loopMaxMs: SLOW_LOOP_MS + 1 })).toMatchObject({ level: 'warn', line: expect.stringContaining('SLOW') });
    });
});
