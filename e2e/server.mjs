// Serves a finished web export (`npm run build:web`, which writes dist/) the way the hosting
// does: /editor answers with editor.html, unknown paths with the not-found page. No build step
// runs here, so the screen tests drive exactly the bundle that ships.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, request as forward } from 'node:http';
import path from 'node:path';

const root = path.resolve(process.env.E2E_DIST || 'dist');
const port = Number(process.env.E2E_PORT || 4391);
if (!existsSync(path.join(root, 'index.html'))) {
    console.error(`No web export at ${root}. Run \`npm run build:web\` first.`);
    process.exit(1);
}

const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.apkg': 'application/zip',
};

function resolveFile(urlPath) {
    const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
    const candidates = [clean, `${clean}.html`, path.join(clean, 'index.html')];
    for (const candidate of candidates) {
        const file = path.join(root, candidate);
        if (file.startsWith(root) && existsSync(file) && statSync(file).isFile()) return file;
    }
    const notFound = path.join(root, '+not-found.html');
    return existsSync(notFound) ? notFound : path.join(root, 'index.html');
}

// The published page may only call its own origin or an HTTPS account server, so the account tests
// reach the local one through this server: `/v1/…` is passed on to E2E_API_PORT.
const apiPort = Number(process.env.E2E_API_PORT || 0);
function passOn(request, response) {
    const upstream = forward(
        { host: '127.0.0.1', port: apiPort, path: request.url, method: request.method, headers: request.headers },
        (answer) => {
            response.writeHead(answer.statusCode ?? 502, answer.headers);
            answer.pipe(response);
        },
    );
    upstream.on('error', () => { response.destroy(); });
    response.on('close', () => { upstream.destroy(); });
    request.pipe(upstream);
}

createServer((request, response) => {
    if (apiPort && request.url?.startsWith('/v1/')) {
        passOn(request, response);
        return;
    }
    const file = resolveFile(new URL(request.url ?? '/', 'http://localhost').pathname);
    response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Serving ${root} on http://127.0.0.1:${port}`));
