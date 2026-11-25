// Fails when package.json's "@vitip/web-framework": exact version pin differs from the vendored
// framework/package.json version (npm would silently install a second copy from the registry otherwise).
import { readFileSync } from 'node:fs';

const app = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const fw = JSON.parse(readFileSync(new URL('../framework/package.json', import.meta.url), 'utf8'));
const pin = app.dependencies['@vitip/web-framework'];
if (pin !== fw.version) {
  console.error(`@vitip/web-framework pin is ${pin}, framework/package.json is ${fw.version}`);
  process.exit(1);
}
console.log(`@vitip/web-framework pinned at ${fw.version}`);
