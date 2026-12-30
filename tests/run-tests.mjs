import { register } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(__dirname);

// 1. Syntax-check every JS/MJS file in src/ and tests/
const filesToCheck = [
  ...readdirSync(join(repoRoot, 'src'))
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => join(repoRoot, 'src', f)),
  ...readdirSync(join(repoRoot, 'tests'))
    .filter((f) => f.endsWith('.mjs'))
    .sort()
    .map((f) => join(repoRoot, 'tests', f))
];

console.log(`Syntax-checking ${filesToCheck.length} ES module files...`);
for (const file of filesToCheck) {
  execFileSync(process.execPath, ['--check', '--input-type=module'], {
    input: readFileSync(file, 'utf8'),
    stdio: ['pipe', 'inherit', 'inherit']
  });
}
console.log(`PASS syntax check (${filesToCheck.length}/${filesToCheck.length} files)\n`);

// 2. Register lightweight 'three' stub loader and minimal DOM canvas shim for headless Node unit tests
if (typeof globalThis.document === 'undefined') {
  const noopCtx = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'measureText') return () => ({ width: 10 });
        return () => {};
      }
    }
  );
  globalThis.document = {
    createElement() {
      return { width: 96, height: 64, getContext: () => noopCtx };
    }
  };
}
register(pathToFileURL(join(__dirname, 'three-mock-loader.mjs')).href);

const { runAllTests } = await import(pathToFileURL(join(__dirname, 'tests.mjs')).href);
const worldSource = readFileSync(join(repoRoot, 'src', 'world.js'), 'utf8');
const indexHtmlSource = readFileSync(join(repoRoot, 'index.html'), 'utf8');
const mainSource = readFileSync(join(repoRoot, 'src', 'main.js'), 'utf8');
const summary = await runAllTests({ worldSource, indexHtmlSource, mainSource });

for (const r of summary.results) {
  if (r.passed) {
    console.log(`  PASS  ${r.name}`);
  } else {
    console.error(`  FAIL  ${r.name}\n        ${r.error}`);
  }
}

console.log(`\nTests: ${summary.passed}/${summary.total} passed, ${summary.failed} failed`);
if (summary.failed > 0) {
  process.exit(1);
}
