import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const xdgDir = path.join(ROOT_DIR, 'backend', '.wrangler', 'xdg');
fs.mkdirSync(xdgDir, { recursive: true });
const childEnv = { ...process.env, XDG_CONFIG_HOME: xdgDir, WRANGLER_HIDE_BANNER: 'true' };

const backendProc = spawn('npm --prefix backend run dev', {
  cwd: ROOT_DIR,
  env: childEnv,
  stdio: 'inherit',
  shell: true,
});

const frontendProc = spawn('npm --prefix frontend run dev', {
  cwd: ROOT_DIR,
  env: childEnv,
  stdio: 'inherit',
  shell: true,
});

function shutdown() {
  backendProc.kill();
  frontendProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
