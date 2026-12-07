import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { readSettings, writeSettings, exportInquiries } from '../backend/operations.mjs';

const migration = name => readFile(new URL('../backend/' + name, import.meta.url), 'utf8');

test('a non-owner API login can administer settings, exports and sessions under scoped RLS', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const file of ['schema.sql', '002-consultation-analytics.sql', '003-events-content.sql', '004-operations.sql', '005-initialize-settings.sql', '006-auth.sql']) {
    await db.exec(await migration(file));
  }
  await db.exec(`
    CREATE ROLE cfinder_admin_runtime NOLOGIN;
    CREATE ROLE fixture_service LOGIN;
    GRANT cfinder_admin_runtime TO fixture_service;
    CREATE ROLE fixture_unrelated NOLOGIN;
    WITH customer AS (
      INSERT INTO customers (role,name,email) VALUES ('교사','테스트','fixture@example.invalid') RETURNING id
    )
    INSERT INTO inquiries (customer_id, role, name, email, consent_at, consent_version, created_at)
    SELECT id, '교사', '테스트', 'fixture@example.invalid', now(), 'fixture', '2024-01-01 12:00Z' FROM customer;`);
  const access = await migration('007-runtime-access.sql');
  await db.exec(access);
  await db.exec(access);
  const query = db.query.bind(db);
  const pool = { query, connect: async () => ({ query, release() {} }) };

  await db.exec('SET ROLE fixture_service');
  const { rows: [role] } = await query("SELECT current_user AS name, row_security_active('inquiries') AS rls");
  assert.deepEqual(role, { name: 'fixture_service', rls: true });
  const settings = await readSettings(pool);
  const saved = await writeSettings(pool, 'fixture-operator', { ...settings, expectedVersion: settings.version, maintenanceEnabled: false });
  assert.equal(saved.maintenanceEnabled, false);
  const { items } = await exportInquiries(pool, 'fixture-operator', { from: '2024-01-01', to: '2024-01-01', includeContact: true });
  assert.equal(items[0].email, 'fixture@example.invalid');

  // Exercise authorization-flow creation, expiry checks, atomic consumption and session revocation.
  await db.exec(`
    BEGIN;
    LOCK TABLE admin_oidc_flows IN SHARE ROW EXCLUSIVE MODE;
    INSERT INTO admin_oidc_flows (browser_hash,state,nonce,verifier,expires_at)
    SELECT 'fixture','fixture','fixture','fixture', now() + interval '1 minute'
    WHERE (SELECT count(*) FROM admin_oidc_flows) < 256 RETURNING browser_hash;
    COMMIT;`);
  assert.equal((await query("DELETE FROM admin_oidc_flows WHERE browser_hash = 'fixture' AND expires_at > now() RETURNING state,nonce,verifier")).rows.length, 1);
  await db.exec(`
    WITH revoked AS (DELETE FROM admin_sessions WHERE token_hash = 'prior-fixture')
    INSERT INTO admin_sessions (token_hash,issuer,subject,acr,email,expires_at)
    VALUES ('fixture','issuer','user','acr','fixture@example.invalid',now() + interval '1 minute');`);
  assert.equal((await query("SELECT subject FROM admin_sessions WHERE token_hash = 'fixture' AND expires_at > now()")).rows.length, 1);
  await db.exec("DELETE FROM admin_sessions WHERE token_hash = 'fixture'");

  for (const forbidden of [
    'SELECT message FROM inquiries', 'SELECT email FROM customers',
    'DELETE FROM inquiries', 'DELETE FROM site_settings', 'SELECT * FROM admin_audit',
    "UPDATE admin_sessions SET subject = 'other'",
    "INSERT INTO admin_audit (actor_id,action) VALUES ('fixture', 'consultation_update')"
  ]) {
    await assert.rejects(query(forbidden), { code: '42501' });
  }

  await db.exec('RESET ROLE; SET ROLE fixture_unrelated');
  await assert.rejects(readSettings(pool), { code: '42501' });
  await assert.rejects(query('SELECT name FROM inquiries'), { code: '42501' });
  await assert.rejects(query('SELECT subject FROM admin_sessions'), { code: '42501' });
});
