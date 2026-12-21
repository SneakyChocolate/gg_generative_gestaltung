import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const [seconds, output, url = 'http://localhost:5173/?seed=1'] = process.argv.slice(2);
if (!seconds || !output) {
  console.error('usage: node tools/record.mjs <sekunden> <ausgabe.mp4> [url]');
  process.exit(1);
}

const size = { width: 1280, height: 720 };
mkdirSync(dirname(output), { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const context = await browser.newContext({ viewport: size, recordVideo: { dir: dirname(output), size } });
const page = await context.newPage();
page.on('console', (message) => {
  if (message.type() === 'error') console.error('console error:', message.text(), message.location().url);
});
page.on('pageerror', (error) => console.error('pageerror:', error.message));
await page.goto(url);
await page.waitForTimeout(Number(seconds) * 1000);
await context.close();
await browser.close();

const webm = await page.video().path();
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', output]);
rmSync(webm);

const duration = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', output]));
const sheet = output.replace(/\.mp4$/, '') + '.png';
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', output, '-vf', `fps=6/${duration},scale=640:-1,tile=3x2`, '-frames:v', '1', sheet]);

console.log(`${output} (${duration.toFixed(1)} s), ${sheet}`);
