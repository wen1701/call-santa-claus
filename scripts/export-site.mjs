import { readFile, writeFile, mkdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const en = await read('src/locales/en.json'), site = await read('src/lib/site.json');
const write = (path, value) => writeFile(new URL(`public/${path}`, root), value);
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
if (!/^https:\/\/[^/]+$/.test(site.origin)) throw new Error('Expected trusted HTTPS root origin');
await mkdir(new URL('public/docs/', root), {recursive:true});
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.values(en.seo).filter(p=>p.index).map(p=>`  <url><loc>${escape(new URL(p.path,site.origin).href)}</loc><lastmod>${site.pageUpdated?.[p.path] ?? site.contentUpdated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
await write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.origin}/sitemap.xml\n`);
const guide = en.publicContent, machine = en.machineReadable;
const referralHref = content => {
  const url = new URL(site.recipesUrl);
  for (const key of ['source', 'medium', 'campaign']) url.searchParams.set(`utm_${key}`, site.referral[key]);
  url.searchParams.set('utm_content', content);
  return url.href;
};
const product = content => `# ${en.common.callSantaClaus}\n\n${guide.intro}\n\n## ${guide.howTitle}\n\n${guide.steps.map((s,i)=>`${i+1}. **${s.title}** — ${s.body}`).join('\n')}\n\n## ${guide.faqTitle}\n\n${guide.faq.map(f=>`### ${f.question}\n\n${f.answer}`).join('\n\n')}\n\n## ${machine.links}\n\n- [${machine.website}](${site.origin}/)\n- [${machine.help}](${site.origin}/how-it-works)\n- [${machine.privacy}](${site.origin}/privacy)\n- [${machine.terms}](${site.origin}/terms)\n- ${machine.contact}: ${site.contactEmail}\n- [${machine.recipesCatalog}](${referralHref(content)}) — ${machine.recipesStatus}\n\n${machine.updated}: ${site.contentUpdated}. ${machine.publicNotice}\n`;
await write('docs/product.md', product('product_docs'));
await write('llms-full.txt', product('llms_full'));
await write('llms.txt', `# ${en.common.callSantaClaus}\n\n> ${en.seo.home.description}\n\n${guide.intro}\n\n## ${machine.productInformation}\n\n- [${machine.howItWorks}](${site.origin}/how-it-works): ${machine.howDescription}\n- [${machine.publicDocumentation}](${site.origin}/docs/product.md): ${machine.publicDescription}\n- [${machine.fullContext}](${site.origin}/llms-full.txt): ${machine.fullDescription}\n- [${machine.privacy}](${site.origin}/privacy): ${machine.privacyDescription}\n- [${machine.terms}](${site.origin}/terms): ${machine.termsDescription}\n\n## ${machine.limitationsTitle}\n\n${machine.limitations}\n`);
const manifest = await read('public/manifest.webmanifest');
manifest.description=en.seo.home.description;
manifest.shortcuts = [
  { name: en.common.callSantaClaus, url: '/' },
  { name: en.parents.yourCallSettings, url: '/parents' },
].map(shortcut => ({ ...shortcut, icons: [{ src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' }] }));
manifest.icons=manifest.icons.filter(i=>i.src!='/brand/maskable-192.png');
manifest.icons.push({src:'/brand/maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'});
await write('manifest.webmanifest', JSON.stringify(manifest,null,2)+'\n');
await write('offline.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#123d2f"><title>${escape(en.offline.pageTitle)}</title><style>*{box-sizing:border-box}body{margin:0;background:#fff9ee;color:#123d2f;font:18px/1.6 system-ui;min-height:100svh;min-height:100dvh;display:grid;place-items:center}main{width:min(100%,38rem);padding:max(32px,env(safe-area-inset-top)) max(24px,env(safe-area-inset-right)) max(32px,env(safe-area-inset-bottom)) max(24px,env(safe-area-inset-left))}img{border-radius:24px}h1{font:700 clamp(2rem,7vw,2.75rem)/1.15 Georgia}p{margin:1.5rem 0}button{font:inherit;display:block;width:100%;background:#a5253b;color:white;padding:.8rem 1.25rem;border:0;border-radius:40px;cursor:pointer;touch-action:manipulation}a{display:block;color:#123d2f;text-align:center;margin-top:12px;padding:12px;touch-action:manipulation}small{display:block;margin-top:2rem;color:#53684f}:focus-visible{outline:3px solid #007e9e;outline-offset:4px}</style></head><body><main><img src="/brand/icon-128.png" width="96" height="96" alt=""><h1>${escape(en.offline.title)}</h1><p id="network" role="status" data-online="${escape(en.offline.online)}" data-offline="${escape(en.offline.description)}">${escape(en.offline.description)}</p><button id="retry" type="button">${escape(en.offline.retry)}</button><a href="/">${escape(en.offline.home)}</a><small>${escape(en.offline.privacy)}</small></main><script>document.getElementById('retry').addEventListener('click',function(){location.reload()});function network(){var p=document.getElementById('network');p.textContent=navigator.onLine?p.dataset.online:p.dataset.offline}window.addEventListener('online',network);window.addEventListener('offline',network);</script></body></html>\n`);
console.log('Exported sitemap, robots, public AI documentation, manifest and offline page.');
