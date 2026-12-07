import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { readSettings, readPublicSettings, writeSettings, exportInquiries, OperationError } from '../backend/operations.mjs';

const migration = name => readFile(new URL('../backend/' + name, import.meta.url), 'utf8');
const status = code => error => error instanceof OperationError && error.status === code;

test('private settings and export run against the PostgreSQL schema', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const query = db.query.bind(db);
  const pool = { query, connect: async () => ({ query, release() {} }) };
  for (const file of ['schema.sql', '004-operations.sql', '005-initialize-settings.sql']) {
    await db.exec(await migration(file));
  }
  const actor = 'test-operator';
  const approved = new Set(['school.example']);
  const defaults = { maintenanceEnabled: true, middleUrl: '', highUrl: '', purchaseUrl: '' };

  await t.test('settings initialize once, validate destinations and atomically advance the version', async () => {
    const initial = await readSettings(pool);
    assert.deepEqual(await readPublicSettings(pool, approved), defaults);
    const update = { ...defaults, maintenanceEnabled: false, middleUrl: 'https://school.example/middle', expectedVersion: initial.version };
    await assert.rejects(writeSettings(pool, '', update, approved), status(403));
    for (const middleUrl of ['https://other.example/middle', 'https://school.example:8080/middle', 'http://school.example/middle']) {
      await assert.rejects(writeSettings(pool, actor, { ...update, middleUrl }, approved), status(400));
    }
    const saved = await writeSettings(pool, actor, update, approved);
    assert.notEqual(saved.version, initial.version);
    await assert.rejects(writeSettings(pool, actor, update, approved), status(409));
    await db.exec(await migration('005-initialize-settings.sql'));
    assert.deepEqual(await readSettings(pool), saved);
    const { version, ...publicFields } = saved;
    assert.deepEqual(await readPublicSettings(pool, approved), publicFields);
    assert.equal((await readPublicSettings(pool, new Set())).middleUrl, '');
    assert.deepEqual((await query('SELECT actor_id, action FROM admin_audit')).rows, [
      { actor_id: actor, action: 'settings_update' }
    ]);
  });

  await t.test('failed audit writes cannot commit settings or deliver an export', async () => {
    const previous = await readSettings(pool);
    await db.exec("ALTER TABLE admin_audit ADD CONSTRAINT test_audit CHECK (actor_id <> 'test-rejected')");
    try {
      await assert.rejects(writeSettings(pool, 'test-rejected', { ...defaults, expectedVersion: previous.version }, approved), { code: '23514' });
      assert.deepEqual(await readSettings(pool), previous);
      await assert.rejects(exportInquiries(pool, 'test-rejected', { from: '2024-02-29', to: '2024-02-29' }), { code: '23514' });
    } finally {
      await db.exec('ALTER TABLE admin_audit DROP CONSTRAINT test_audit');
    }
  });

  const customer = (await query(`
    INSERT INTO customers (name,email,role) VALUES ('테스트','fixture@example.invalid','교사')
    RETURNING id`)).rows[0].id;
  const range = { from: '2024-02-29', to: '2024-02-29' };
  await t.test('exports use inclusive Korean calendar days and omit unrequested columns', async () => {
    for (const [name, instant] of [
      ['전날', '2024-02-28 14:59:59.999Z'], ['시작', '2024-02-28 15:00:00Z'],
      ['끝', '2024-02-29 14:59:59.999Z'], ['다음날', '2024-02-29 15:00:00Z']
    ]) {
      await query(`
        INSERT INTO inquiries (customer_id, role, name, email, phone, message, consent_at, consent_version, created_at)
        VALUES ($1, '교사', $2, 'fixture@example.invalid', 'fixture', 'fixture body', now(), 'fixture', $3)`,
      [customer, name, instant]);
    }
    const result = await exportInquiries(pool, actor, range);
    assert.equal(result.truncated, false);
    assert.deepEqual(result.items.map(row => row.name), ['끝', '시작']);
    assert.deepEqual(Object.keys(result.items[0]).sort(), ['count', 'createdAt', 'grade', 'name', 'role', 'school', 'status']);
    const contacts = await exportInquiries(pool, actor, { ...range, includeContact: true });
    assert.equal(contacts.items[0].email, 'fixture@example.invalid');
    assert.equal(contacts.items[0].phone, 'fixture');
    assert.ok(!Object.hasOwn(contacts.items[0], 'message'));
    assert.deepEqual((await query(`
      SELECT record_count, includes_contact FROM admin_audit
       WHERE action = 'inquiry_export' ORDER BY includes_contact`)).rows, [
      { record_count: 2, includes_contact: false }, { record_count: 2, includes_contact: true }
    ]);
    await assert.rejects(exportInquiries(pool, actor, { ...range, includeContact: 'true' }), status(400));
    await assert.rejects(exportInquiries(pool, actor, { ...range, to: '2024-02-30' }), status(400));
    await assert.rejects(exportInquiries(pool, actor, { from: '2024-01-01', to: '2025-01-01' }), status(400));
  });

  await t.test('10,000 complete rows can be exported and an oversized result is rejected', async () => {
    const insert = `
      INSERT INTO inquiries (customer_id, role, name, email, consent_at, consent_version, created_at)
      SELECT $1, '기타', '테스트', 'fixture@example.invalid', now(), 'fixture', '2025-04-01 12:00Z'
        FROM generate_series(1, $2::integer)`;
    const day = { from: '2025-04-01', to: '2025-04-01' };
    await query(insert, [customer, 10000]);
    const complete = await exportInquiries(pool, actor, day);
    assert.equal(complete.items.length, 10000);
    assert.equal(complete.truncated, false);
    await query(insert, [customer, 1]);
    await assert.rejects(exportInquiries(pool, actor, day), status(422));
    const audits = await query("SELECT record_count FROM admin_audit WHERE action = 'inquiry_export' AND record_count >= 10000");
    assert.deepEqual(audits.rows, [{ record_count: 10000 }]);
  });
});
