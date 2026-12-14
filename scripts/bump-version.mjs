import fs from 'fs';
import semver from 'semver';

const [mode, flag] = process.argv.slice(2);
const pkgPath = new URL('../package.json', import.meta.url);
const config = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

if (mode === 'dev') {
  config.version = `${semver.inc(config.version, 'patch')}.dev`;
} else if (mode === 'release') {
  config.version = config.version.replace(/.dev$/, '');
}

if (flag !== '--dry-run') {
  fs.writeFileSync(pkgPath, `${JSON.stringify(config, null, 2)}\n`);
}

console.log(config.version);
