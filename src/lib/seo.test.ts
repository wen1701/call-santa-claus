import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { pageHead } from './seo';
import en from '../locales/en.json';
import { site } from './site';
const publicFile = (name:string) => readFileSync(new URL(`../../public/${name}`,import.meta.url),'utf8');
describe('public discovery and private page boundaries',()=>{
  it('uses one trusted canonical and share origin for every page',()=>{
    for(const key of Object.keys(en.seo) as (keyof typeof en.seo)[]){
      const head=pageHead(key);
      expect(head.links.find(link=>link.rel==='canonical')?.href).toBe(new URL(en.seo[key].path,site.origin).href);
      expect(head.meta.find(meta=>'name' in meta && meta.name==='robots')?.content).toBe(en.seo[key].index?'index, follow':'noindex, follow');
      expect(head.meta.find(meta=>'property' in meta && meta.property==='og:image')?.content).toBe(`${site.origin}/brand/og-image.jpg`);
    }
  });
  it('lists only real public indexable pages in the generated sitemap',()=>{
    const urls=[...publicFile('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
    expect(urls).toEqual(Object.values(en.seo).filter(page=>page.index).map(page=>new URL(page.path,site.origin).href));
    expect(publicFile('robots.txt')).toContain(`Sitemap: ${site.origin}/sitemap.xml`);
    expect(publicFile('robots.txt')).toContain('Disallow: /api/');
  });
  it('keeps machine readable product claims synchronized with the FAQ',()=>{
    for(const faq of en.publicContent.faq) expect(publicFile('llms-full.txt')).toContain(faq.answer);
    expect(publicFile('docs/product.md')).toContain('utm_content=product_docs');
    expect(publicFile('llms-full.txt')).toContain('utm_content=llms_full');
    const withoutPlacement = (text:string) => text.replace(/utm_content=(product_docs|llms_full)/g, 'utm_content=placement');
    expect(withoutPlacement(publicFile('docs/product.md'))).toBe(withoutPlacement(publicFile('llms-full.txt')));
  });
  it('provides valid JSON-LD without invented ratings or paid offers',()=>{
    const schema=JSON.parse(pageHead('home').scripts[0].children);
    expect(schema['@graph'].map((item:{'@type':string})=>item['@type'])).toEqual(['WebSite','WebApplication']);
    expect(schema['@graph'][1]).not.toHaveProperty('aggregateRating');
    expect(schema['@graph'][1]).not.toHaveProperty('offers');
  });
});


it('does not advertise retired activities in discovery files or app shortcuts', () => {
  for (const file of ['sitemap.xml', 'llms.txt', 'llms-full.txt', 'docs/product.md', 'manifest.webmanifest']) {
    expect(publicFile(file)).not.toContain('/activities');
  }
  for (const shortcut of JSON.parse(publicFile('manifest.webmanifest')).shortcuts ?? []) {
    expect(['/', '/parents']).toContain(shortcut.url);
  }
});
