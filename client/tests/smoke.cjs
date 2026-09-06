const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const clientRoot = path.resolve(__dirname, '..');
const packageJson = JSON.parse(fs.readFileSync(path.join(clientRoot, 'package.json'), 'utf8'));
const sourceFiles = [
  'src/main.jsx',
  'src/App.jsx',
  'src/services/api.js',
  'src/pages/Login.jsx',
  'src/pages/Register.jsx'
];

assert.equal(typeof packageJson.scripts.build, 'string');
assert.equal(typeof packageJson.scripts.dev, 'string');
for (const file of sourceFiles) {
  assert.equal(fs.existsSync(path.join(clientRoot, file)), true, `${file} is missing`);
}

const appSource = fs.readFileSync(path.join(clientRoot, 'src/App.jsx'), 'utf8');
assert.match(appSource, /AuthProvider/);
assert.match(appSource, /Route path="\/login"/);

console.log('Client smoke test - OK');
