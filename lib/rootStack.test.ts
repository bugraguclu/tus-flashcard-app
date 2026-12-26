import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('root stack', () => {
    it('names no card presentation, which iOS pushes underneath an open sheet or form', () => {
        const layout = fs.readFileSync(path.join(process.cwd(), 'app/_layout.tsx'), 'utf8');
        const options = layout.split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
        expect(options).toContain('<Stack.Screen');
        expect(options).not.toMatch(/presentation: ['"]card['"]/);
    });
});
