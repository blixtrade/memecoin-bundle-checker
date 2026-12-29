import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../cli.js', import.meta.url));
const mint = 'ABrJEpdra4jrzaVkY4BSHHkjuuoBCVDA2A5aT6fppump';
const cleanData = {
  mint,
  creator: '9QmbBoivTRkE3w7k8FSsQW1VH6EKX4RymwPb4pJpL2a2',
  bundlers: [],
  bundled_sol: 0,
  next_block_buyers: [],
  creator_bought_sol: 0.0973,
  fully_read: true,
};
const bundledData = {
  ...cleanData,
  bundlers: [{ wallet: 'BundlerWallet111111111111111111111111111111', sol: 1.5 }],
  bundled_sol: 1.5,
};

function runCli(args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { env });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (status, signal) => resolve({ status, signal, stdout, stderr }));
  });
}

async function runCliWithFixture(data, args) {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ data }));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const { port } = server.address();
    return await runCli(args, {
      ...process.env,
      MEMECOINAPI_KEY: 'c2a_test',
      MEMECOINAPI_URL: `http://127.0.0.1:${port}`,
    });
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
}

test('--exit-code returns 2 for a bundled launch', async () => {
  const r = await runCliWithFixture(bundledData, [mint, '--exit-code']);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stdout, /Verdict:  BUNDLED/);
});

test('--exit-code returns 0 for a clean launch', async () => {
  const r = await runCliWithFixture(cleanData, [mint, '--exit-code']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Verdict:  no same-block buyers found/);
});

test('errors still return exit status 1 with and without --exit-code', async () => {
  for (const args of [['not-an-address'], ['not-an-address', '--exit-code']]) {
    const r = await runCli(args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Error:/);
  }
});

test('missing or null bundlers are handled safely with --exit-code', async () => {
  for (const data of [{ ...cleanData, bundlers: undefined }, { ...cleanData, bundlers: null }]) {
    const r = await runCliWithFixture(data, [mint, '--exit-code']);
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /undefined/);
  }
});

test('without --exit-code a bundled launch keeps the existing exit status 0', async () => {
  const r = await runCliWithFixture(bundledData, [mint]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Verdict:  BUNDLED/);
});

test('--help documents --exit-code', async () => {
  const r = await runCli(['--help']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /--exit-code/);
});
