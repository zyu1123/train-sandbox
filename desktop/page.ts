import { join, normalize, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { net, protocol } from 'electron';

/** The page as vite has packed it, and the address that it has in the application. */
const FOLDER = join(import.meta.dirname, '../dist');
export const PAGE = 'app://sandbox/index.html';

/** All that the page may load: its own files, what it draws for itself, and what somebody has given it. Nothing comes from the net. */
const RULES = "default-src 'self'; connect-src 'self' data: blob:; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'";

// What it keeps, it keeps under this address: with another one everybody would start with an empty table again.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } },
]);

/** Hands out the files of the page. Call once, when the application is ready. */
export function servePage(): void {
  protocol.handle('app', async ({ url }) => {
    const file = normalize(join(FOLDER, decodeURIComponent(new URL(url).pathname)));
    if (!file.startsWith(FOLDER + sep)) return new Response(null, { status: 404 });
    const { body, headers } = await net.fetch(pathToFileURL(file).href);
    return new Response(body, { headers: { 'Content-Type': headers.get('Content-Type') ?? '', 'Content-Security-Policy': RULES } });
  });
}
