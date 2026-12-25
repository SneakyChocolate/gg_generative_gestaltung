import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT_MB = 100;
const SOURCES = ['src', 'tools', 'index.html', 'debug.html', 'vite.config.js', 'package.json', 'package-lock.json'];

const root = fileURLToPath(new URL('..', import.meta.url));
const zip = join(root, 'natural-selection.zip');
const stage = mkdtempSync(join(tmpdir(), 'pack-'));
const add = (from, to = from) => cpSync(join(root, from), join(stage, to), { recursive: true, filter: (path) => !path.endsWith('.DS_Store') });

execFileSync('npx', ['vite', 'build'], { cwd: root, stdio: 'inherit' });
add('dist/index.html', 'index.html');
add('README.md');
add('readme');
if (existsSync(join(root, 'video.mp4'))) add('video.mp4');
for (const path of SOURCES) add(path, join('quellcode', path));

rmSync(zip, { force: true });
execFileSync('zip', ['-qr', zip, '.'], { cwd: stage });
rmSync(stage, { recursive: true });

const megabytes = statSync(zip).size / 1e6;
console.log(`${zip}: ${megabytes.toFixed(1)} MB`);
if (megabytes >= LIMIT_MB) process.exit(1);
