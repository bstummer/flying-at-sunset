// The bench's page in headless Chromium, for render.mjs and check.mjs: page/ served from this machine alone (modules and
// fetched shaders need http; a .wgsl file is answered with its includes resolved, as the piece's build does: tools/wgsl.js),
// opened with the repo's launcher (tools/browser.js: the machine's GPU, the shaders compiled as visitors' Chrome compiles
// them), and watched: a WebGPU error or a shader that does not compile fails the run when it is closed.

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../../tools/browser.js';
import { resolveWgsl } from '../../tools/wgsl.js';

const PAGE = join(dirname(fileURLToPath(import.meta.url)), '..', 'page');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.wgsl': 'text/plain' };

// -> { page, problems, close }: page.evaluate reaches window.bench (page/main.js); close() ends the browser and the server
// and throws if the page reported a problem
export async function openBench() {
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
    const file = resolve(PAGE, '.' + path.replace(/\/$/, '/index.html'));
    if (!file.startsWith(PAGE + sep) || !existsSync(file) || !TYPES[extname(file)]) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)], 'cache-control': 'no-store' });
    res.end(extname(file) === '.wgsl' ? resolveWgsl(file) : readFileSync(file));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { browser, gl } = await launch('hardware', () => {});
  const page = await browser.newPage();
  const problems = [];
  page.on('console', (m) => {
    const text = m.text();
    if (/^GPUERR|^WGSL .* error /.test(text) || m.type() === 'error') problems.push(text);
    console.log('[page]', text);
  });
  page.on('pageerror', (e) => { problems.push(e.message); console.log('[page error]', e.message); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 120000 });
  const close = async () => {
    await browser.close();
    server.close();
    if (problems.length) throw new Error(`the page reported ${problems.length} problem(s), the first: ${problems[0]}`);
  };
  return { page, gl, problems, close };
}

// the page's functions hand pixels back as base64 text
export const bytes = (base64) => Buffer.from(base64, 'base64');
