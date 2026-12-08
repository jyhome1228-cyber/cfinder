import {drafts,saveDraft,publish,publicCopy} from './drafts.mjs';
import {submit,list as listInquiries,detail,change} from './intake.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Pool } from 'pg';
import { AuthError, createAdminAuth } from './auth.mjs';
import {
  OperationError, readSettings, writeSettings, readPublicSettings, exportInquiries,
} from './operations.mjs';

const root = new URL('../', import.meta.url);
const staticPaths = new Set([
  '/admin/index.html', '/admin/admin.css', '/admin/admin.js', '/admin/model.js',
  '/admin/operations.js', '/admin/content.js', '/admin/inquiries.js', '/admin/events.js',
  '/admin/analytics.js', '/assets/config/site-settings.js', '/assets/config/measurement.js',
  '/assets/brand/cfinder-official-mark.svg', '/assets/brand/cfinder-official-logo.svg',
  '/assets/fonts/PretendardVariable.woff2',
]);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const privateConfig = "export const adminConfig=Object.freeze({apiBase:location.origin+'/api/',loginMode:'oidc',sections:['settings','export','accounts']});";
const json = (res, status, data) => {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'});
  res.end(JSON.stringify(data));
};
const redirect = (res, location, cookies) => {
  if (cookies) res.setHeader('Set-Cookie', cookies);
  res.writeHead(303, {Location: location});
  res.end();
};

async function jsonBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new OperationError(415, 'JSON 형식으로 요청해 주세요.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({destroyOnReturn: false})) {
    size += chunk.length;
    if (size > 32768) {
      req.resume();
      throw new OperationError(413, '입력한 내용이 너무 깁니다.');
    }
    chunks.push(chunk);
  }
  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new OperationError(400, '입력한 내용을 확인해 주세요.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new OperationError(400, '입력한 내용을 확인해 주세요.');
  }
  return value;
}

const routes = new Map([
  ['/api/auth/login', 'POST'], ['/api/auth/callback', 'GET'], ['/api/auth/session', 'GET'],
  ['/api/auth/logout', 'POST'], ['/api/admin/settings', 'GET, PUT'],
  ['/api/admin/export/inquiries', 'POST'], ['/api/settings', 'GET'],
]);

export function createAdminServer({pool, auth, origin, allowedHosts, enablePublishing = false, enableDrafts = false, intakePolicy = "", publishSettings = false}) {
  return createServer({requestTimeout: 15000, headersTimeout: 10000}, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    let path;
    try {
      if (!req.url.startsWith('/') || req.url.startsWith('//') || req.url.includes('\\')) {
        return json(res, 400, {error: '주소를 확인해 주세요.'});
      }
      const url = new URL(req.url, origin);
      path = url.pathname;
      const match=path.match(/^\/api\/admin\/inquiries\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})(\/consultation)?$/);
      const draftRoute=enableDrafts && path.match(/^\/api\/admin\/content\/(programs|research|announcement)\/draft$/);
      const publishing=enableDrafts&&enablePublishing;
      const publication=publishing&&path.match(/^\/api\/admin\/content\/(programs|research|announcement)\/publication$/);
      const allowed = routes.get(path) || (publication?'PUT':publishing&&path==='/api/content'?'GET':null) || (enableDrafts && path==='/api/admin/content'?'GET':draftRoute?'PUT':null) || (intakePolicy && (path==='/api/inquiries'?'GET, POST':path==='/api/admin/inquiries'?'GET':match?(match[2]?'POST':'GET'):null));
      if (!allowed) {
        if (!['GET', 'HEAD'].includes(req.method)) return json(res, 404, {error: '주소를 확인해 주세요.'});
        if (path === '/') return redirect(res, 'https://jyhome1228-cyber.github.io/cfinder/');
        if (path === '/admin') return redirect(res, '/admin/');
        const file = path === '/admin/' ? '/admin/index.html' : path;
        if (!staticPaths.has(file) && file !== '/admin/config.js') return json(res, 404, {error: '주소를 확인해 주세요.'});
        const config=enableDrafts?privateConfig.replace("sections:[","sections:['content',"):privateConfig;
        const body = file === '/admin/config.js' ? (intakePolicy ? config.replace("sections:[","sections:['inquiries',") : config) : await readFile(new URL(file.slice(1), root));
        if (file === '/admin/index.html') res.setHeader('Referrer-Policy', 'same-origin');
        res.writeHead(200, {'Content-Type': types[extname(file)]});
        return res.end(req.method === 'HEAD' ? undefined : body);
      }
      if (path === '/api/settings' && !publishSettings) return json(res, 404, {error: '주소를 확인해 주세요.'});
      if (!allowed.split(', ').includes(req.method)) {
        res.setHeader('Allow', allowed);
        return json(res, 405, {error: '요청 방식을 확인해 주세요.'});
      }
      // Build a canonical URL from deployment configuration. The proxy host header is untrusted.
      const headers = new Headers();
      for (const key of ['cookie', 'origin', 'x-csrf-token']) {
        if (typeof req.headers[key] === 'string') headers.set(key, req.headers[key]);
      }
      const request = new Request(url, {method: req.method, headers});
      if(path==='/api/inquiries'){
        if(req.method==='GET')return json(res,200,{policy:intakePolicy});
        if(req.headers.origin!==origin)return json(res,403,{error:'origin'});
        return json(res,201,await submit(pool,await jsonBody(req),intakePolicy));
      }
      if(publishing&&path==='/api/content')return json(res,200,await publicCopy(pool));
      switch (path) {
        case '/api/auth/login': {
          const {authorizationUrl, cookie} = await auth.begin(request);
          return redirect(res, authorizationUrl, cookie);
        }
        case '/api/auth/callback': {
          const {cookies} = await auth.callback(request);
          return redirect(res, '/admin/', cookies);
        }
        case '/api/auth/session':
          return json(res, 200, await auth.session(request));
        case '/api/auth/logout': {
          const {cookie} = await auth.logout(request);
          res.setHeader('Set-Cookie', cookie);
          return json(res, 200, {ok: true});
        }
        case '/api/settings':
          return json(res, 200, await readPublicSettings(pool, allowedHosts));
        default: {
          const {actor} = await auth.authorize(request);
          if(publication)return json(res,200,await publish(pool,publication[1],actor,await jsonBody(req)));
          if(draftRoute)return json(res,200,await saveDraft(pool,draftRoute[1],actor,await jsonBody(req)));
          if(enableDrafts&&path==='/api/admin/content')return json(res,200,await drafts(pool,publishing));
          if(path==='/api/admin/inquiries')return json(res,200,await listInquiries(pool,url.searchParams));
          if(match)return json(res,200,match[2]?await change(pool,match[1],actor,await jsonBody(req)):await detail(pool,match[1]));
          if (path === '/api/admin/export/inquiries') {
            return json(res, 200, await exportInquiries(pool, actor, await jsonBody(req)));
          }
          const settings = req.method === 'GET' ? await readSettings(pool)
            : await writeSettings(pool, actor, await jsonBody(req), allowedHosts);
          return json(res, 200, settings);
        }
      }
    } catch (error) {
      if (path === '/api/auth/callback' && error instanceof AuthError && [400, 401, 403].includes(error.status)) {
        return redirect(res, '/admin/?login=failed');
      }
      if (error instanceof OperationError || error instanceof AuthError) {
        return json(res, error.status, {error: error.message});
      }
      return json(res, 503, {error: '관리 서비스에 연결할 수 없습니다.'});
    }
  });
}

function required(env, key) {
  if (!env[key]?.trim()) throw Error('Missing ' + key);
  return env[key];
}
function list(value) {
  return value.split(',').map(item => item.trim()).filter(Boolean);
}

export function startPrivateAdmin(env = process.env) {
  const origin = required(env, 'ADMIN_ORIGIN');
  const allowedHosts = new Set(list(env.APPROVED_LINK_HOSTS || '').map(host => {
    const url = new URL('https://' + host);
    if (host !== url.host || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw Error('Invalid APPROVED_LINK_HOSTS');
    }
    return url.host;
  }));
  const port = Number(env.PORT || 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT');
  const pool = new Pool({connectionString: required(env, 'DATABASE_URL'), max: 8, connectionTimeoutMillis: 5000, statement_timeout: 10000});
  pool.on('error', () => console.error('A private database connection closed unexpectedly.'));
  const auth = createAdminAuth({
    pool, origin, issuer: required(env, 'OIDC_ISSUER'), clientId: required(env, 'OIDC_CLIENT_ID'),
    clientSecret: required(env, 'OIDC_CLIENT_SECRET'), redirectUri: new URL('/api/auth/callback', origin).href,
    allowedSubjects: list(required(env, 'OIDC_ADMIN_SUBJECTS')), allowedAcrs: list(required(env, 'OIDC_MFA_ACRS')),
  });
  const server = createAdminServer({pool, auth, origin, allowedHosts, enablePublishing:env.ENABLE_PUBLICATION==='true', enableDrafts:env.ENABLE_DRAFTS==='true', intakePolicy:env.INQUIRY_NOTICE?.trim(), publishSettings: env.PUBLISH_SETTINGS === 'true'});
  server.listen(port, env.HOST || '127.0.0.1');
  const stop = () => server.close(() => pool.end());
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    startPrivateAdmin();
  } catch {
    console.error('Cannot start the private C-Finder admin service. Check its database, HTTPS origin and OIDC configuration.');
    process.exitCode = 1;
  }
}


