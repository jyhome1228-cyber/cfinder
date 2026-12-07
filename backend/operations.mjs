import { exportPayload } from '../admin/operations.js';
import { normalizeSettings, safeExternalUrl } from '../assets/config/site-settings.js';

const settingsColumns = `
  maintenance_enabled AS "maintenanceEnabled", middle_url AS "middleUrl",
  high_url AS "highUrl", purchase_url AS "purchaseUrl", version`;
const urlFields = ['middleUrl', 'highUrl', 'purchaseUrl'];
const versionPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export class OperationError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'OperationError';
    this.status = status;
  }
}

function requireActor(actor) {
  if (typeof actor !== 'string' || !actor.trim()) {
    throw new OperationError(403, '관리자 권한을 확인해 주세요.');
  }
}

async function transaction(pool, operation) {
  const client = await pool.connect();
  let connectionError;
  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      connectionError = rollbackError;
    }
    throw error;
  } finally {
    client.release(connectionError);
  }
}

export async function readSettings(pool) {
  const { rows } = await pool.query(`SELECT ${settingsColumns} FROM site_settings WHERE singleton`);
  if (!rows.length) throw new OperationError(503, '운영 설정 초기화가 필요합니다.');
  return rows[0];
}

// Compare the canonical HTTPS host including any non-default port.
function allowedUrl(value, allowedHosts) {
  const url = safeExternalUrl(value);
  if (url && (url.length > 2048 || !allowedHosts.has(new URL(url).host))) {
    throw new OperationError(400, '승인된 HTTPS 주소를 입력해 주세요.');
  }
  return url;
}

export async function readPublicSettings(pool, allowedHosts = new Set()) {
  const stored = await readSettings(pool);
  const result = { maintenanceEnabled: stored.maintenanceEnabled };
  for (const key of urlFields) {
    try {
      result[key] = allowedUrl(stored[key], allowedHosts);
    } catch {
      result[key] = '';
    }
  }
  return result;
}

export async function writeSettings(pool, actor, payload, allowedHosts = new Set()) {
  requireActor(actor);
  if (typeof payload?.expectedVersion !== 'string' || !versionPattern.test(payload.expectedVersion)) {
    throw new OperationError(400, '최신 설정을 다시 확인해 주세요.');
  }
  let settings;
  try {
    settings = normalizeSettings(payload);
    for (const key of urlFields) allowedUrl(settings[key], allowedHosts);
  } catch {
    throw new OperationError(400, '설정값과 승인된 HTTPS 주소를 확인해 주세요.');
  }
  return transaction(pool, async client => {
    const { rows } = await client.query(`
      UPDATE site_settings
         SET maintenance_enabled = $1, middle_url = $2, high_url = $3, purchase_url = $4,
             updated_by = $5, updated_at = now(), version = gen_random_uuid()
       WHERE singleton AND version = $6::uuid
       RETURNING ${settingsColumns}`, [
      settings.maintenanceEnabled, settings.middleUrl, settings.highUrl,
      settings.purchaseUrl, actor, payload.expectedVersion
    ]);
    if (!rows.length) throw new OperationError(409, '설정이 변경되었습니다. 다시 조회해 주세요.');
    await client.query(
      "INSERT INTO admin_audit (actor_id, action) VALUES ($1, 'settings_update')", [actor]
    );
    return rows[0];
  });
}

export async function exportInquiries(pool, actor, payload) {
  requireActor(actor);
  if (!payload || (Object.hasOwn(payload, 'includeContact') && typeof payload.includeContact !== 'boolean')) {
    throw new OperationError(400, '연락처 포함 여부를 확인해 주세요.');
  }
  let range;
  try {
    range = exportPayload(payload.from, payload.to, payload.includeContact ?? false);
  } catch {
    throw new OperationError(400, '조회 기간은 유효한 날짜로 최대 366일까지 선택해 주세요.');
  }
  return transaction(pool, async client => {
    const contactColumns = range.includeContact ? ', email, phone' : '';
    const { rows } = await client.query(`
      SELECT created_at AS "createdAt", role, name, school, grade, count, status${contactColumns}
        FROM inquiries
       WHERE created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Seoul')
         AND created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Seoul')
       ORDER BY created_at DESC, id
       LIMIT 10001`, [range.from, range.to]);
    if (rows.length > 10000) throw new OperationError(422, '조회 결과가 1만 건을 초과합니다. 기간을 줄여 주세요.');
    await client.query(`
      INSERT INTO admin_audit (actor_id, action, record_count, includes_contact)
      VALUES ($1, 'inquiry_export', $2, $3)`, [actor, rows.length, range.includeContact]);
    return { items: rows, truncated: false };
  });
}
