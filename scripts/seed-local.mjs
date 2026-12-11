import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const ZIPS_DIR = path.join(ROOT_DIR, 'upload-zips');

const devVarsPath = path.join(BACKEND_DIR, '.dev.vars');
const devVarsExamplePath = path.join(BACKEND_DIR, '.dev.vars.example');
const xdgDir = path.join(BACKEND_DIR, '.wrangler', 'xdg');
fs.mkdirSync(xdgDir, { recursive: true });
const childEnv = { ...process.env, XDG_CONFIG_HOME: xdgDir, WRANGLER_HIDE_BANNER: 'true' };

if (!fs.existsSync(devVarsPath) && fs.existsSync(devVarsExamplePath)) {
  fs.copyFileSync(devVarsExamplePath, devVarsPath);
  console.log('Created backend/.dev.vars from .dev.vars.example');
}

if (!fs.existsSync(ZIPS_DIR)) {
  console.error('Missing upload-zips/. Place your .zip files there or run "npm run prepare-archives" first.');
  process.exit(1);
}

console.log('Applying D1 migrations locally...');
execSync('npx wrangler d1 migrations apply DB --local', {
  cwd: BACKEND_DIR,
  env: childEnv,
  stdio: 'inherit',
});

const zipFiles = fs.readdirSync(ZIPS_DIR).filter((f) => f.endsWith('.zip'));
if (zipFiles.length === 0) {
  console.log('No .zip files found in upload-zips/. Add your .zip archives or run "npm run prepare-archives" for samples.');
}
for (const filename of zipFiles) {
  const filePath = path.join(ZIPS_DIR, filename);
  console.log(`Seeding local R2: archives/${filename}`);
  execSync(
    `npx wrangler r2 object put "techie07-private-archives/archives/${filename}" --file="${filePath}" --local`,
    {
      cwd: BACKEND_DIR,
      env: childEnv,
      stdio: 'inherit',
    }
  );
}

console.log('\nLocal D1 & Private R2 seed complete.');
