import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApiApp } from '../src/server/app.ts';

let server: http.Server;
let baseUrl: string;

before(async () => {
  const app = createApiApp({
    nodeEnv: 'test',
    port: 0,
    appUrl: 'http://localhost',
    corsAllowedOrigin: null,
    databaseConfigured: false,
    authConfigured: false,
    storageProvider: 'local',
    storageLocalDir: './var/uploads',
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Could not bind test HTTP server.');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('Phase 1 REST API contracts', () => {
  it('returns safe health status without exposing secrets', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.status, 'ok');
    assert.equal(body.databaseConfigured, false);
    assert.equal('SQL_PASSWORD' in body, false);
  });

  it('returns all 14 planned architectural modules', async () => {
    const res = await fetch(`${baseUrl}/api/v1/architecture/modules`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { data: unknown[] };
    assert.equal(body.data.length, 14);
  });

  it('returns all 8 RBAC role definitions', async () => {
    const res = await fetch(`${baseUrl}/api/v1/architecture/roles`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { data: unknown[] };
    assert.equal(body.data.length, 8);
  });

  it('fails closed with 501 on unimplemented Phase 2+ tenant endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/v1/architecture/schools`);
    assert.equal(res.status, 501);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'NOT_IMPLEMENTED_PHASE_1');
  });

  it('returns 404 JSON for unknown /api routes', async () => {
    const res = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'NOT_FOUND');
  });
});
