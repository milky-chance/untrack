import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { donateParts } from '../scripts/donate.mjs';

const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'donate-'));
const cfg = (addresses) => {
  const f = join(dir, `d${Math.random().toString(36).slice(2)}.json`);
  const ids = ['btc', 'evm', 'sol', 'trx'];
  writeFileSync(f, JSON.stringify({ coins: ids.map((id) => ({ id, tab: id.toUpperCase(), network: id, accepts: id, warning: 'w', address: addresses[id] || '' })) }));
  return f;
};
// Format-only placeholders, generated for these offline tests.
const T = { btc: 'bc1' + 'q'.repeat(36), trx: 'T' + 'A'.repeat(33) };

test('no addresses → no donate button or sheet', async () => {
  const d = await donateParts(cfg({}));
  assert.deepEqual([d.pill, d.sheet], ['', '']);
});

test('only filled coins get a tab, each with a QR code and the full address', async () => {
  const d = await donateParts(cfg({ btc: T.btc, trx: T.trx }));
  assert.equal(d.coins.length, 2);
  assert.equal((d.sheet.match(/class="dn-tab"/g) || []).length, 2);
  assert.equal((d.sheet.match(/class="dn-qr-svg"/g) || []).length, 2);
  assert.ok(d.sheet.includes(`<div class="dn-addr">${T.btc}</div>`));
  assert.ok(d.sheet.includes(`data-addr="${T.trx}"`));
  assert.ok(d.pill.includes('id="donate-open"'));
});

test('a mistyped address stops the build', async () => {
  for (const [id, bad] of [['btc', 'bc1qshort'], ['evm', '0x123'], ['sol', 'invalid!'], ['trx', 'Txyz']]) {
    await assert.rejects(donateParts(cfg({ [id]: bad })), /does not look like a valid/);
  }
});
