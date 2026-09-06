const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server');

const request = (server, method, path, body) => new Promise((resolve, reject) => {
  const payload = body ? JSON.stringify(body) : '';
  const req = http.request({
    ...server,
    method,
    path,
    headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}
  }, (res) => {
    let responseBody = '';
    res.setEncoding('utf8');
    res.on('data', chunk => { responseBody += chunk; });
    res.on('end', () => {
      let data = responseBody;
      try { data = responseBody ? JSON.parse(responseBody) : null; } catch {}
      resolve({ status: res.statusCode, data });
    });
  });
  req.on('error', reject);
  req.end(payload);
});

(async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const base = { host: address.address, port: address.port };

    const docs = await request(base, 'GET', '/api-docs.json');
    assert.equal(docs.status, 200);
    assert.equal(docs.data.openapi, '3.0.3');
    assert.ok(docs.data.paths['/api/v1/auth/login']);

    const docsUi = await request(base, 'GET', '/api-docs/');
    assert.equal(docsUi.status, 200);
    assert.match(docsUi.data, /swagger-ui\.css/);

    const missingLogin = await request(base, 'POST', '/api/v1/auth/login', {});
    assert.equal(missingLogin.status, 400);
    assert.equal(missingLogin.data.success, false);

    const missingRegistration = await request(base, 'POST', '/api/v1/auth/register', {});
    assert.equal(missingRegistration.status, 400);
    assert.equal(missingRegistration.data.success, false);

    const protectedProfile = await request(base, 'GET', '/api/v1/auth/profile');
    assert.equal(protectedProfile.status, 401);
    assert.equal(protectedProfile.data.success, false);

    console.log('Server smoke test - OK');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
