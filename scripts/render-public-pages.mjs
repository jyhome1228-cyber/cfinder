import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderView } from '../assets/ui/views.js';
import { renderHome, TYPES } from '../assets/ui/home.js';
import { resolveTenant } from '../assets/config/tenants.js';

// Render the same public views into HTML so visitors and text readers see the
// approved content even before JavaScript runs. No separate marketing copy.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const startMarker = '<!-- cf:public-start -->';
const endMarker = '<!-- cf:public-end -->';
const tenant = resolveTenant('');
const pages = [['index.html', 'home'], ['overview/index.html', 'overview'], ['types/index.html', 'types']];
const plain = value => value.replace(/<(?:br|\/p|\/li)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function appRange(html) {
  const marked = html.indexOf(startMarker);
  if (marked !== -1) return [marked, html.indexOf(endMarker, marked) + endMarker.length];
  const start = html.indexOf('<div id="app"');
  if (start < 0) throw new Error('Missing public app shell');
  const divs = /<\/?div\b[^>]*>/g;
  divs.lastIndex = start;
  let depth = 0;
  for (let match; (match = divs.exec(html));) {
    depth += match[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return [start, divs.lastIndex];
  }
  throw new Error('Unclosed public app shell');
}

function fallback(page) {
  const prefix = page === 'home' ? './' : '../';
  const typeCopy = page === 'types' ? `<section class="cf-noscript-types"><h2>유형별 설명</h2>${TYPES.map(type => `<article><h3>${type.code} · ${type.name}</h3><p>${type.trait}</p><p>${type.activity}</p><p>관련 직업: ${type.jobs.join(', ')}</p></article>`).join('')}</section>` : '';
  return `<noscript><style>.site-header :is(.cf-menu-toggle,.menu-toggle){display:none!important}.site-header .header-inner{height:auto!important;flex-wrap:wrap;padding-block:16px!important}.site-header .main-nav{display:flex!important;position:static!important;flex-flow:row wrap!important;max-height:none!important;width:100%!important;gap:8px 18px!important;padding:0!important;border:0!important;box-shadow:none!important}.site-header .main-nav>a{height:auto!important;min-height:40px!important}.cf-noscript-help,.cf-noscript-types{max-width:1440px;padding:24px var(--cf-frame-gutter);margin:0 auto;box-sizing:border-box}.cf-noscript-types article{padding:16px 0;border-bottom:1px solid #e2e6ed}</style><p class="cf-noscript-help">결과지는 <a href="${prefix}assets/reports/cfinder-sample-high-v1-261123.pdf">원본 PDF</a>로도 확인할 수 있습니다.</p>${typeCopy}</noscript>`;
}

for (const [file, page] of pages) {
  const path = resolve(root, file);
  const original = await readFile(path, 'utf8');
  let html = original;
  const [start, end] = appRange(html);
  const shell = `${startMarker}\n<div id="app" data-initial-page="${page}">${renderView({page}, {tenant})}${fallback(page)}</div>\n${endMarker}`.replace(/[\t ]+$/gm, '');
  html = html.slice(0, start) + shell + html.slice(end);
  if (page === 'home') {
    const entries = [...renderHome().matchAll(/<details><summary>([\s\S]*?)<\/summary><div class="lab-faq-answer">([\s\S]*?)<\/div><\/details>/g)];
    const schema = {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      '@id': 'https://cfinder.co.kr/#faq', url: 'https://cfinder.co.kr/', inLanguage: 'ko',
      mainEntity: entries.map(([, name, answer]) => ({'@type': 'Question', name: plain(name), acceptedAnswer: {'@type': 'Answer', text: plain(answer)}}))
    };
    const tag = `<script id="cf-home-faq-schema" type="application/ld+json">\n${JSON.stringify(schema, null, 2).replace(/</g, '\\u003c')}\n</script>`;
    const existing = /<script id="cf-home-faq-schema" type="application\/ld\+json">[\s\S]*?<\/script>/;
    html = existing.test(html) ? html.replace(existing, tag) : html.replace('</head>', tag + '\n</head>');
  }
  if (check && html !== original) throw new Error(`${file}: run npm run render:public to refresh the public HTML.`);
  if (!check && html !== original) await writeFile(path, html);
}
console.log(check ? 'Public HTML matches the rendered views.' : 'Rendered home, overview and types with matching public copy.');
