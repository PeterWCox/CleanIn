import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { release } from './chrome-store.mjs';

const config = { token: 'test-token', publisher: 'publisher', item: 'nhnfpheccmajiphgfdehelakpblamgjp', mode: 'status' };
function mock(responses) {
  const calls = [];
  return { calls, sleep: async () => {}, request: async (url, options) => {
    calls.push({ url, ...options });
    const response = responses.shift();
    assert.ok(response, 'unexpected API request');
    return new Response(JSON.stringify(response.body), { status: response.status ?? 200 });
  } };
}

test('status is read-only and sends authorization', async () => {
  const api = mock([{ body: { uploadState: 'SUCCEEDED' } }]);
  await release(config, api);
  assert.equal(api.calls.length, 1);
  assert.match(api.calls[0].url, /:fetchStatus$/);
  assert.equal(api.calls[0].method, undefined);
  assert.equal(api.calls[0].headers.Authorization, 'Bearer test-token');
});

test('missing configuration never reaches the API', async () => {
  const api = mock([]);
  await assert.rejects(release({ ...config, token: '' }, api), /Set CWS/);
  assert.equal(api.calls.length, 0);
});

for (const scenario of ['upload', 'publish', 'failed', 'timeout', 'http']) {
  test(scenario, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cws-test-'));
    const zip = join(dir, 'extension.zip');
    await writeFile(zip, 'test ZIP payload');
    try {
      const responses = scenario === 'http' ? [{ status: 403, body: { error: 'denied' } }]
        : scenario === 'failed' ? [{ body: { uploadState: 'FAILED' } }]
        : scenario === 'timeout' ? Array.from({ length: 31 }, () => ({ body: { uploadState: 'IN_PROGRESS' } }))
        : [{ body: { uploadState: 'IN_PROGRESS' } }, { body: { uploadState: 'SUCCEEDED' } }, ...(scenario === 'publish' ? [{ body: { state: 'PENDING_REVIEW' } }] : [])];
      const api = mock(responses);
      const result = release({ ...config, zip, mode: scenario === 'upload' ? 'upload' : 'publish' }, api);
      if (['failed', 'timeout', 'http'].includes(scenario)) {
        await assert.rejects(result, /Upload did not succeed|HTTP 403/);
        assert.ok(api.calls.every(call => !call.url.endsWith(':publish')));
      } else {
        await result;
        assert.equal(api.calls.length, scenario === 'publish' ? 3 : 2);
        if (scenario === 'publish') assert.equal(JSON.parse(api.calls[2].body).publishType, 'DEFAULT_PUBLISH');
      }
      assert.match(api.calls[0].url, /\/upload\/v2\/.*:upload$/);
      assert.equal(api.calls[0].method, 'POST');
      assert.equal(api.calls[0].body.toString(), 'test ZIP payload');
    } finally {
      await rm(dir, { recursive: true });
    }
  });
}
