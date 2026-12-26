/**
 * SHA-256 without dependencies, for two uses: the base64 digest a Content-Security-Policy hash
 * source expects (the web document head is rendered once at build time, before any asynchronous
 * Web Crypto call could return, and `crypto` is stubbed out of the Metro bundle), and the hash the
 * media sync knows a file by.
 */

const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8Bytes(text: string): Uint8Array {
    const bytes: number[] = [];
    for (let index = 0; index < text.length; index++) {
        let code = text.charCodeAt(index);
        // Combine a surrogate pair into one code point; a lone surrogate encodes as U+FFFD,
        // which is what TextEncoder (and therefore the browser) does with it.
        if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
            const low = text.charCodeAt(index + 1);
            if (low >= 0xdc00 && low <= 0xdfff) {
                code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
                index++;
            } else {
                code = 0xfffd;
            }
        } else if (code >= 0xd800 && code <= 0xdfff) {
            code = 0xfffd;
        }
        if (code < 0x80) bytes.push(code);
        else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
        else if (code < 0x10000) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
    return Uint8Array.from(bytes);
}

/**
 * SHA-256 fed piece by piece, for files that are read or received in chunks. In a browser
 * `crypto.subtle` is faster but needs the whole file at once and a secure page; iPhone's
 * JavaScript engine has neither.
 */
export class Sha256 {
    private readonly hash = new Int32Array([
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ]);
    private readonly words = new Int32Array(64);
    private readonly block = new Uint8Array(64);
    private pending = 0;
    private length = 0;

    update(bytes: Uint8Array): this {
        this.length += bytes.length;
        let offset = 0;
        if (this.pending > 0) {
            offset = Math.min(64 - this.pending, bytes.length);
            this.block.set(bytes.subarray(0, offset), this.pending);
            this.pending += offset;
            if (this.pending < 64) return this;
            this.compress(this.block, 0);
            this.pending = 0;
        }
        for (; offset + 64 <= bytes.length; offset += 64) this.compress(bytes, offset);
        if (offset < bytes.length) {
            this.block.set(bytes.subarray(offset), 0);
            this.pending = bytes.length - offset;
        }
        return this;
    }

    /** Ends the message; the hasher is not used again. */
    digest(): Uint8Array {
        const bitLength = this.length * 8;
        const padding = new Uint8Array((this.pending < 56 ? 56 : 120) - this.pending + 8);
        padding[0] = 0x80;
        const view = new DataView(padding.buffer);
        view.setUint32(padding.length - 8, Math.floor(bitLength / 0x100000000));
        view.setUint32(padding.length - 4, bitLength >>> 0);
        this.update(padding);
        const output = new Uint8Array(32);
        const outputView = new DataView(output.buffer);
        this.hash.forEach((word, index) => outputView.setInt32(index * 4, word));
        return output;
    }

    hex(): string {
        return Array.from(this.digest(), (byte) => byte.toString(16).padStart(2, '0')).join('');
    }

    private compress(bytes: Uint8Array, offset: number): void {
        const { hash, words } = this;
        for (let index = 0, at = offset; index < 16; index++, at += 4) {
            words[index] = (bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3];
        }
        for (let index = 16; index < 64; index++) {
            const x = words[index - 15];
            const y = words[index - 2];
            const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
            const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
            words[index] = (words[index - 16] + s0 + words[index - 7] + s1) | 0;
        }
        let a = hash[0];
        let b = hash[1];
        let c = hash[2];
        let d = hash[3];
        let e = hash[4];
        let f = hash[5];
        let g = hash[6];
        let h = hash[7];
        for (let index = 0; index < 64; index++) {
            const sum1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            const temp1 = (h + sum1 + ((e & f) ^ (~e & g)) + K[index] + words[index]) | 0;
            const sum0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            const temp2 = (sum0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
            h = g;
            g = f;
            f = e;
            e = (d + temp1) | 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) | 0;
        }
        hash[0] += a;
        hash[1] += b;
        hash[2] += c;
        hash[3] += d;
        hash[4] += e;
        hash[5] += f;
        hash[6] += g;
        hash[7] += h;
    }
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array): string {
    let out = '';
    for (let index = 0; index < bytes.length; index += 3) {
        const b0 = bytes[index];
        const b1 = index + 1 < bytes.length ? bytes[index + 1] : 0;
        const b2 = index + 2 < bytes.length ? bytes[index + 2] : 0;
        out += BASE64[b0 >> 2]
            + BASE64[((b0 & 3) << 4) | (b1 >> 4)]
            + (index + 1 < bytes.length ? BASE64[((b1 & 15) << 2) | (b2 >> 6)] : '=')
            + (index + 2 < bytes.length ? BASE64[b2 & 63] : '=');
    }
    return out;
}

/** Base64 SHA-256 digest of the UTF-8 encoding of `text`. */
export function sha256Base64(text: string): string {
    return toBase64(new Sha256().update(utf8Bytes(text)).digest());
}

/** The `'sha256-…'` source that allows exactly this inline script under a CSP. */
export function cspHashSource(script: string): string {
    return `'sha256-${sha256Base64(script)}'`;
}
