import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const MAX_TOTAL_BYTES = 15 * 1024 * 1024;
const MAX_JAVASCRIPT_BYTES = 2 * 1024 * 1024;

const files = await walk(DIST_DIR);
const totalBytes = files.reduce((total, file) => total + file.bytes, 0);
const javascriptBytes = files
  .filter((file) => file.path.endsWith('.js'))
  .reduce((total, file) => total + file.bytes, 0);

console.log(
  `Bundle budget: ${formatMb(totalBytes)} total, ${formatMb(javascriptBytes)} JavaScript.`,
);

const failures = [];
if (totalBytes > MAX_TOTAL_BYTES) {
  failures.push(
    `dist is ${formatMb(totalBytes)}; budget is ${formatMb(MAX_TOTAL_BYTES)}.`,
  );
}
if (javascriptBytes > MAX_JAVASCRIPT_BYTES) {
  failures.push(
    `JavaScript is ${formatMb(javascriptBytes)}; budget is ${formatMb(MAX_JAVASCRIPT_BYTES)}.`,
  );
}
if (failures.length > 0) {
  failures.forEach((failure) => console.error(failure));
  process.exitCode = 1;
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return walk(entryPath);
      }
      const metadata = await stat(entryPath);
      return [{ path: entryPath, bytes: metadata.size }];
    }),
  );
  return nested.flat();
}

function formatMb(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
