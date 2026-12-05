import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {pages} from '../src/pages/shared/pages.js';
import {navigation} from '../src/pages/shared/navigation.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'dist');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});fs.cpSync(path.join(root,'public'),out,{recursive:true});
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
// Deterministic zero-dependency build: concatenate modular ES modules in dependency order.
// This project uses no external runtime packages.
let js=['src/pages/shared/navigation.js','src/pages/shared/network.js','src/pages/shared/pages.js']
 .map(f=>read(f).replaceAll(/\bexport\s+(?=const\s)/g,'')).join('\n');
js+='\n'+read('src/pages/shared/market-trackers.js');
const roadmapData=JSON.parse(read('src/config/roadmap.json'));
js+='\nconst roadmapData='+JSON.stringify(roadmapData)+';';
js+='\nconst pageRegistry = Object.create(null);\n';
const manifest=JSON.parse(read('src/pages/shared/route-manifest.json'));
js+='\n'+manifest.map(entry=>read(entry.js)).join('\n');
js+='\n'+read('src/pages/home.js').replace(/^import .*;\s*$/gm,'').replaceAll(/\bexport\s+(?=function\s)/g,'');
js+='\n'+read('src/features/poscan/finality-meter.js').replace(/^export class /m,'class ');
js+='\n'+read('src/features/poscan/live-asteroid.js').replace(/^import .*;\s*$/gm,'').replaceAll(/\bexport\s+(?=(function|async function)\s)/g,'');
js+='\n'+read('src/features/poscan/geometry-demo.js').replaceAll(/\bexport\s+(?=function\s)/g,'');
js+='\n'+read('src/main.js').replace(/^import .*;\s*$/gm,'');
fs.mkdirSync(path.join(out,'assets'),{recursive:true});
fs.writeFileSync(path.join(out,'assets/app.js'),js);
fs.writeFileSync(path.join(out,'assets/app.css'),read('src/styles/global.css')+'\n'+read('src/pages/home.css')+'\n'+read('src/styles/inner-pages.css')+'\n'+manifest.map(entry=>read(entry.css)).join('\n')+'\n'+read('src/styles/theme-cards.css')+'\n'+read('src/styles/final-polish.css')+'\n'+read('src/styles/consensus.css'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const routes=['/',...manifest.map(entry=>entry.path)];
const sitemapRoutes=[...routes,'/whitepaper/read'];
const navLinks=navigation.map(g=>`<section><h2>${esc(g.title)}</h2><ul>${g.links.map(([title,url])=>`<li><a href="${esc(url)}">${esc(title)}</a></li>`).join('')}</ul></section>`).join('');
const fallback=(route)=>{
 if(route==='/poscan-live'){const registry={};new Function('pageRegistry',read('src/pages/poscan-live.js'))(registry);return registry[route]();}
 if(route==='/numn'||route==='/objects'){const registry={};const source=read('src/pages/numn.js')+'\n'+read('src/pages/objects.js');new Function('pageRegistry',source)(registry);return registry[route]();}
 if(route==='/roadmap'){const registry={};new Function('pageRegistry','roadmapData',read('src/pages/roadmap.js'))(registry,roadmapData);return registry[route]();}
 if(route==='/about')return read('src/pages/about.js').split('=>`')[1].split('`;')[0];
 if(route==='/')return `<main id="main-content"><h1>Numen Network — Proof of Scan Layer 1</h1><p>A public Layer 1 combining geometric Proof-of-Work, GRANDPA finality and Ethereum-compatible smart contracts.</p><p>Every block is real work you can see.</p><a href="/mining">Discover Proof of Scan</a><section aria-labelledby="story-static-title"><h2 id="story-static-title">Objects have shapes. Blockchains usually see only data.</h2><p>A photo, description or token does not independently prove physical authenticity or ownership.</p><article><h3>A digital record is not the object.</h3><p>Traditional tokens can store claims about art, collectibles, products or property, but these claims need independent verification.</p><img src="/assets/story/digital-record.webp" alt="3D-scanned vase with a digital object record" width="480" height="240" loading="lazy"/></article><article><h3>Geometry becomes part of the infrastructure.</h3><p>Numen combines 3D geometry-based Proof of Scan mining with on-chain model registration capability and EVM smart contracts. Public registry access is not yet enabled.</p><img src="/assets/story/geometry-infrastructure.webp" alt="Asteroid shape processed into 3D geometry" width="480" height="240" loading="lazy"/></article><article><h3>Make 3D records programmable.</h3><p>Potential applications include NFTs, digital twins, product histories and RWA workflows. Physical authenticity and legal ownership require independent evidence.</p><img src="/assets/story/programmable-3d.webp" alt="Mechanical 3D model connected to blockchain applications" width="480" height="240" loading="lazy"/></article></section></main><nav aria-label="Site directory">${navLinks}</nav>`;
 if(route==='/whitepaper')return `<main id="main-content"><h1>Numen Technical Whitepaper</h1><p>Explore the Numen technical whitepaper editions.</p><h2>Whitepaper Version 1</h2><p>v1.1 · September 2026 · Published</p><a href="/whitepaper/read/">Read online</a> · <a href="/whitepaper.pdf">Original PDF</a><h2>Whitepaper Version 2</h2><p>Coming soon — not yet published.</p></main>`;
 const p=pages[route]; if(!p)return `<main id="main-content"><h1>${esc(route.split('/').filter(Boolean).pop()?.replaceAll('-',' ')||'Numen Network')}</h1><p>Explore Numen Network.</p></main><nav aria-label="Site directory">${navLinks}</nav>`;
 return `<main id="main-content"><article><header><p>${esc(p.eyebrow||'Numen Network')}</p><h1>${esc(p.title)}</h1><p>${esc(p.lead||'')}</p></header>${(p.sections||[]).map(([title,description])=>`<section><h2>${esc(title)}</h2><p>${esc(description)}</p></section>`).join('')}${p.stats?`<dl>${p.stats.map(([value,label])=>`<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`).join('')}</dl>`:''}</article><p><a href="/whitepaper">Technical whitepaper</a></p></main>`;
};
const assetRevision=createHash('sha256').update(js).update(fs.readFileSync(path.join(out,'assets/app.css'))).digest('hex').slice(0,12);
let template=read('index.html').replace('/src/main.js','/assets/app.js?v=303-'+assetRevision).replace('</head>','<link rel="stylesheet" href="/assets/app.css?v=303-'+assetRevision+'"/></head>');
const canonicalUrl=route=>'https://numen-network.org'+(route==='/'?'/':route+'/');
for(const route of routes){
 const p=pages[route];const title=route==='/'?'Numen Network | Proof of Scan Layer 1':`${p?.title|| (route==='/whitepaper'?'Technical Whitepaper':route.split('/').filter(Boolean).pop().replaceAll('-',' '))} | Numen Network`;
 const desc=p?.lead||'Numen Network: geometric Proof of Scan, GRANDPA finality, EVM, wallets, mining, developer tools and ecosystem.';
 const canonical=canonicalUrl(route);
 let html=template.replace(/<title>[^<]*<\/title>/,`<title>${esc(title)}</title>`).replace(/<meta name="description" content="[^"]*"\/>/,`<meta name="description" content="${esc(desc)}"/>`).replace(/<meta property="og:title" content="[^"]*"\/>/,`<meta property="og:title" content="${esc(title)}"/>`).replace(/<meta property="og:description" content="[^"]*"\/>/,`<meta property="og:description" content="${esc(desc)}"/>`).replace('</head>',`<link rel="canonical" href="${esc(canonical)}"/><meta property="og:url" content="${esc(canonical)}"/><meta name="robots" content="index,follow"/><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':route==='/'?'WebSite':'WebPage',name:title,url:canonical,description:desc}).replaceAll('<','\\u003c')}</script></head>`).replace('<div id="app"></div>',`<div id="app"><div class="static-fallback">${fallback(route)}</div></div>`);
 const dest=route==='/'?path.join(out,'index.html'):path.join(out,route.slice(1),'index.html');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html);

}
fs.writeFileSync(path.join(out,'404.html'),template.replace('<div id="app"></div>','<main><h1>Page not found</h1><a href="/">Go home</a></main>'));
fs.writeFileSync(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapRoutes.map(route=>`<url><loc>${esc(canonicalUrl(route))}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: https://numen-network.org/sitemap.xml\n');
console.log(`Build completed: ${routes.length} pre-rendered routes + assets in dist/`);

fs.mkdirSync(path.join(out,'docs'),{recursive:true});
fs.writeFileSync(path.join(out,'docs/index.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=https://doc.numen-network.org/en/"><meta name="robots" content="noindex,follow"><title>Numen Docs</title></head><body><a href="https://doc.numen-network.org/en/">Open Numen Docs</a></body></html>`);
