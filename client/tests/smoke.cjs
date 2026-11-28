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
const apiSource = fs.readFileSync(path.join(clientRoot, 'src/services/api.js'), 'utf8');
assert.match(appSource, /AuthProvider/);
assert.match(appSource, /Route path="\/login"/);
for (const route of ['/dashboard', '/events/create', '/profile', '/management']) {
  assert.ok(appSource.includes(`path="${route}"`), `SPA route ${route} is missing`);
}
assert.match(appSource, /ProtectedRoute/);
assert.match(apiSource, /baseURL:\s*API_BASE_URL/);
assert.match(apiSource, /withCredentials:\s*true/);
assert.match(apiSource, /\/auth\/refresh-token/);

console.log('Client smoke test - OK');
