import assert from 'node:assert/strict';
const site='https://cfinder.co.kr/';
const paths=['','overview/','types/','research/','programs/','about/','contact/'];
const get=async path=>{
  const response=await fetch(new URL(path,site),{signal:AbortSignal.timeout(18000),redirect:'follow'});
  assert.ok(response.ok,path+': HTTP '+response.status);
  assert.equal(new URL(response.url).origin,new URL(site).origin,path+': canonical origin');
  return {response,body:await response.text()};
};
for(const path of paths){
  const {response,body}=await get(path);
  const url=site+path;
  assert.ok(body.includes('rel="canonical" href="'+url+'"'),path+' canonical');
  assert.match(body,/<meta name="robots" content="index,follow/);
  assert.match(body,/<title>[^<]+<\/title>/);
  assert.match(body,/<h1\b/);
  const data=[...body.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  assert.ok(data.some(x=>x['@graph']?.some(y=>y['@id']===url+'#webpage')),path+' WebPage schema');
  if(!path)assert.ok(body.includes('name="naver-site-verification" content="523e62c87226cda96852e7f1986d50017060002b"'));
  console.log('PUBLIC_PAGE_OK '+url+' '+response.status);
}
const {body:sitemap}=await get('sitemap.xml');
for(const path of paths)assert.ok(sitemap.includes('<loc>'+site+path+'</loc>'));
assert.equal((sitemap.match(/<loc>/g)||[]).length,7);
const {body:robots}=await get('robots.txt');
assert.match(robots,/Disallow: \/admin\//);
assert.ok(robots.includes('Sitemap: '+site+'sitemap.xml'));
const {body:llms}=await get('llms.txt');
assert.ok(llms.includes('C-Finder')&&llms.includes(site+'overview/'));
const {body:admin}=await get('admin/');
assert.match(admin,/<meta name="robots" content="noindex,nofollow"/);
const redirect=await fetch('http://cfinder.co.kr/',{redirect:'manual',signal:AbortSignal.timeout(18000)});
console.log('HTTP_REDIRECT_STATUS '+redirect.status+' '+(redirect.headers.get('location')||'none'));
console.log('PUBLIC_SEARCH_AUDIT_PASS: canonical HTML, sitemap, robots, llms and Naver verification tag.');
