import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function release({ token, publisher, item, mode, zip }, { request = fetch, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
  if (!token || !publisher || !/^[a-p]{32}$/.test(item ?? '') || !['status', 'upload', 'publish'].includes(mode)) {
    throw new Error('Set CWS_ACCESS_TOKEN, CWS_PUBLISHER_ID, CWS_EXTENSION_ID and CWS_MODE (status, upload or publish).');
  }
  const base = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(publisher)}/items/${item}`;
  async function call(url, options = {}) {
    const response = await request(url, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers }, signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`Chrome Store API HTTP ${response.status}: ${await response.text()}`);
    return response.json();
  }
  if (mode === 'status') return call(`${base}:fetchStatus`);
  const body = await readFile(zip);
  let result = await call(base.replace('/v2/', '/upload/v2/') + ':upload', { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body });
  for (let attempt = 0; result.uploadState === 'IN_PROGRESS' && attempt < 30; attempt++) {
    await sleep(10_000);
    result = await call(`${base}:fetchStatus`);
  }
  if (result.uploadState !== 'SUCCEEDED') throw new Error(`Upload did not succeed: ${JSON.stringify(result)}`);
  if (mode === 'publish') {
    return call(`${base}:publish`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ publishType: 'DEFAULT_PUBLISH' }) });
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await release({ token: process.env.CWS_ACCESS_TOKEN, publisher: process.env.CWS_PUBLISHER_ID, item: process.env.CWS_EXTENSION_ID, mode: process.env.CWS_MODE, zip: process.env.CWS_ZIP });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
