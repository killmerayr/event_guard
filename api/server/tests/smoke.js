const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET ||= 'event-guard-smoke-test-secret';

const app = require('../server');

const request = (server, method, path, body, headers = {}) => new Promise((resolve, reject) => {
  const payload = body ? JSON.stringify(body) : '';
  const req = http.request({
    ...server,
    method,
    path,
    headers: {
      ...(body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
      ...headers
    }
  }, (res) => {
    let responseBody = '';
    res.setEncoding('utf8');
    res.on('data', chunk => { responseBody += chunk; });
    res.on('end', () => {
      let data = responseBody;
      try { data = responseBody ? JSON.parse(responseBody) : null; } catch {}
      resolve({ status: res.statusCode, headers: res.headers, data });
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
    assert.ok(!docs.data.paths['/api/v1/incidents/{id}'].get);
    assert.equal(docs.data.components.securitySchemes.cookieAuth.name, 'accessToken');
    assert.equal(docs.data.servers[0].url, '/');
    assert.deepEqual(docs.data.paths['/api/v1/auth/login'].post.requestBody.content['application/json'].schema, {
      $ref: '#/components/schemas/LoginRequest'
    });
    assert.deepEqual(docs.data.components.schemas.LoginRequest.required, ['login', 'password']);
    assert.ok(docs.data.paths['/api/v1/visitors'].get.security);
    assert.equal(docs.data.paths['/api/v1/venues'].get.security, undefined);
    assert.deepEqual(docs.data.components.schemas.ReferenceDataRequest.required, ['name']);

    const routeFiles = {
      'routes/auth.js': '/api/v1/auth',
      'routes/references.js': '/api/v1',
      'routes/main.js': '/api/v1',
      'routes/cameras.js': '/api/v1',
      'routes/windy.js': '/api/v1/windy'
    };
    const actualOperations = [];
    for (const [file, prefix] of Object.entries(routeFiles)) {
      const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
      for (const match of source.matchAll(/router\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/g)) {
        actualOperations.push({
          method: match[1],
          path: `${prefix}${match[2]}`.replace(/:([A-Za-z0-9_]+)/g, '{$1}')
        });
      }
    }

    for (const { method, path: routePath } of actualOperations) {
      assert.ok(docs.data.paths[routePath]?.[method], `Missing OpenAPI operation: ${method.toUpperCase()} ${routePath}`);
    }
    for (const [routePath, pathItem] of Object.entries(docs.data.paths)) {
      for (const [method, operation] of Object.entries(pathItem)) {
        if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue;
        assert.ok(Object.keys(operation.responses || {}).length, `Missing responses: ${method.toUpperCase()} ${routePath}`);
        const requestSchema = operation.requestBody?.content?.['application/json']?.schema?.$ref;
        if (requestSchema) {
          const schemaName = requestSchema.split('/').pop();
          assert.ok(docs.data.components.schemas[schemaName], `Missing request schema ${schemaName}: ${method.toUpperCase()} ${routePath}`);
        }
      }
    }
    assert.equal(
      actualOperations.length,
      Object.values(docs.data.paths).reduce((count, item) =>
        count + Object.keys(item).filter(method => ['get', 'post', 'put', 'patch', 'delete'].includes(method)).length, 0),
      'OpenAPI operations must match the declared API routes'
    );

    const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
    const patchPreflight = await request(base, 'OPTIONS', '/api/v1/events/1/position', null, {
      Origin: clientOrigin,
      'Access-Control-Request-Method': 'PATCH'
    });
    assert.equal(patchPreflight.status, 204);
    assert.match(patchPreflight.headers['access-control-allow-methods'], /PATCH/);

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

    const invalidTokenProfile = await request(base, 'GET', '/api/v1/auth/profile', null, {
      Authorization: 'Bearer invalid-token'
    });
    assert.equal(invalidTokenProfile.status, 401);

    const lowPrivilegeToken = jwt.sign({ account_id: 1, access_level_id: 1 }, process.env.JWT_SECRET);
    const deniedVenueCreate = await request(base, 'POST', '/api/v1/venues', {}, {
      Authorization: `Bearer ${lowPrivilegeToken}`
    });
    assert.equal(deniedVenueCreate.status, 403);
    assert.equal(deniedVenueCreate.data.message, 'Insufficient permissions');

    const rejectedOrigin = await request(base, 'POST', '/api/v1/auth/logout', {}, {
      Origin: 'https://attacker.example'
    });
    assert.equal(rejectedOrigin.status, 403);

    const missingOriginWithCookie = await request(base, 'POST', '/api/v1/auth/logout', {}, {
      Cookie: 'refreshToken=untrusted'
    });
    assert.equal(missingOriginWithCookie.status, 403);

    const sameOriginLogout = await request(base, 'POST', '/api/v1/auth/logout', {}, {
      Origin: clientOrigin
    });
    assert.equal(sameOriginLogout.status, 200);

    console.log('Server smoke test - OK');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
