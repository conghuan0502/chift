// Draws the words the site shows by itself, and saves them in stitch/readyCharts.ts.
// Needs `npm run dev` in another window, and Chrome or Edge. CHROME can hold the path to another one.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { packGrid } from '../src/features/stitch/packed.ts';

const SITE = process.env.SITE ?? 'http://localhost:3000';
const PAGES = [['en', '/'], ['vi', '/vi'], ['en', '/explore'], ['vi', '/vi/explore']];
const BROWSERS = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = BROWSERS.find((file) => file && existsSync(file));
if (!browser) throw new Error('No Chrome or Edge found. Put its path in CHROME.');

const profile = await mkdtemp(path.join(tmpdir(), 'chift-charts-'));
const child = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1600,1200', 'about:blank'], {
  stdio: ['ignore', 'ignore', 'pipe'],
});

const address = await new Promise((resolve, reject) => {
  let output = '';
  child.stderr.on('data', (data) => {
    output += data;
    const found = output.match(/ws:\/\/(\S+?)\/devtools/);
    if (found) resolve(found[1]);
  });
  child.on('exit', () => reject(new Error('The browser closed too early.')));
});

const tab = await (await fetch(`http://${address}/json/new?about:blank`, { method: 'PUT' })).json();
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener('open', resolve));
const answers = new Map();
socket.addEventListener('message', ({ data }) => {
  const { id, result, error } = JSON.parse(data);
  answers.get(id)?.(error ? { error } : result);
});
let lastId = 0;
const send = (method, params = {}) =>
  new Promise((resolve) => {
    answers.set(++lastId, resolve);
    socket.send(JSON.stringify({ id: lastId, method, params }));
  });

// Only words. Shapes are drawn by hand already.
const READ = `JSON.stringify([...(globalThis.chiftCharts ?? [])].filter(([key, grid]) => grid && key.includes('|')).map(([key, { cols, rows, cells }]) => [key, { cols, rows, cells: [...cells] }]))`;

try {
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.chiftRedraw = true' });
  const charts = new Map();
  for (const [locale, page] of PAGES) {
    await send('Network.setCookie', { name: 'NEXT_LOCALE', value: locale, url: SITE });
    await send('Page.navigate', { url: SITE + page });
    let before = '';
    let steady = 0;
    // Done when nothing was added for two seconds.
    for (let tries = 0; tries < 60 && steady < 4; tries++) {
      await wait(500);
      const { result } = await send('Runtime.evaluate', { expression: READ });
      const now = result?.value ?? '[]';
      steady = now === before && now !== '[]' ? steady + 1 : 0;
      before = now;
    }
    if (steady < 4) throw new Error(`${page} did not finish drawing.`);
    const found = JSON.parse(before);
    found.forEach(([key, grid]) => charts.set(key, packGrid(grid)));
    console.log(`${page}: ${found.length} charts`);
  }
  const lines = [...charts].sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, packed]) => `  ${JSON.stringify(key)}: '${packed}',`);
  const file = new URL('../src/features/stitch/readyCharts.ts', import.meta.url);
  await writeFile(file, `// Made by \`npm run charts\`. Do not edit by hand.\nexport const READY_CHARTS: Record<string, string> = {\n${lines.join('\n')}\n};\n`);
  console.log(`Saved ${charts.size} charts.`);
} finally {
  const closed = new Promise((resolve) => child.on('exit', resolve));
  void send('Browser.close');
  await Promise.race([closed, wait(5000)]);
  child.kill();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
process.exit(0);
