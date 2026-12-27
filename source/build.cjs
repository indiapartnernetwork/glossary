// Builds the site, and one file for review that holds every page. Needs only Node.
//   node build.cjs <folder for the site> [<review file.html>]
const fs=require('fs'),path=require('path'),crypto=require('crypto');const [out,review]=process.argv.slice(2).map(p=>path.resolve(p));process.chdir(__dirname);
if(!out){console.error('Say where the site should go: node build.cjs ../docs ../review.html');process.exit(1)}
const {page,frame,terms,words,langs,where}=require('./render.cjs'),{BASE,LIVE}=require('./site.cjs');
// Checks: the build stops if an entry is incomplete.
const ids=new Set(terms.map(t=>t.id)),bad=[],taken=['main','menu','top','foot','note','skip','past','q','az','clear','count','out','data','assets',...langs];if(ids.size!=terms.length)bad.push('two terms share an id');
if(!BASE.endsWith('/'))bad.push('site.cjs: the address must end in a slash');
for(const t of terms){if(taken.includes(t.id)||!/^[a-z0-9-]+$/.test(t.id))bad.push(t.id+': cannot be used as an address');if(!t.src.length||!t.checked)bad.push(t.id+': no source or date');for(const l of langs){const e=t[l];
 for(const k of ['name','also','plain','means','eg','vs','where','next'])if(!e||!e[k]||!e[k].length)bad.push(`${t.id} (${l}): no ${k}`);
 for(const [v,x] of e.vs){if(v&&!ids.has(v))bad.push(`${t.id} (${l}): no term called ${v}`);if(!v&&!x.includes(': '))bad.push(`${t.id} (${l}): "${x.slice(0,30)}" needs a name and a colon`)}
 if(!!e.changed!=!!t.en.changed||e.vs.length!=t.en.vs.length)bad.push(`${t.id} (${l}): not the same shape as the English`)}}
// Preview pictures are made by previews.cjs, which notes the words on each one.
const {text}=require('./previews.cjs'),made=fs.existsSync('assets/previews/made.json')?JSON.parse(fs.readFileSync('assets/previews/made.json')):{};
for(const l of langs)for(const t of [null,...terms]){const n=`${l}-${t?.id||'glossary'}`;if(made[n]!=JSON.stringify(text(l,t))||!fs.existsSync(`assets/previews/${n}.png`))bad.push(`${n}: preview picture missing or out of date. Run node previews.cjs`)}
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
const FONTS=[['Merriweather','merriweather-latin-wght-normal','U+0000-00FF,U+2000-206F'],['Rubik','rubik-latin-wght-normal','U+0000-00FF,U+2000-206F,U+2122,U+2212'],['Noto Sans Devanagari','noto-sans-devanagari-devanagari-wght-normal','U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF']];
const fonts=src=>FONTS.map(([n,f,r])=>`@font-face{font-family:'${n}';font-weight:300 900;font-display:swap;src:url(${src(f)}) format('woff2');unicode-range:${r}}`).join('\n');
const styles=fs.readFileSync('shared.css','utf8')+fs.readFileSync('glossary.css','utf8'),css=fonts(f=>`fonts/${f}.woff2`)+'\n'+styles,js=fs.readFileSync('site.js','utf8');
const v=crypto.createHash('sha256').update(css+js).digest('hex').slice(0,8),pages=langs.flatMap(l=>[page(l,null,v),...terms.map(t=>page(l,t,v))]);
const put=(f,s)=>{f=path.join(out,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
// The folder is cleared first, so that a removed term does not stay. It must be empty or an earlier build.
if(fs.existsSync(out)){const x=fs.readdirSync(out);if(x.length&&!x.includes('.nojekyll')){console.error(out+' holds something else, so it was left alone.');process.exit(1)}for(const f of x)if(f!='.git'&&f!='CNAME')fs.rmSync(path.join(out,f),{recursive:true})}
for(const p of pages)put(p.path+'index.html',p.html);
put('.nojekyll','');put('assets/site.css',css);put('assets/site.js',js);
fs.cpSync('assets',path.join(out,'assets'),{recursive:true});fs.rmSync(path.join(out,'assets/previews/made.json'));
put('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
const last=t=>t?t.checked:terms.map(t=>t.checked).sort().pop();
put('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${langs.flatMap(l=>[null,...terms].map(t=>` <url>
  <loc>${BASE+where(l,t?.id)}</loc>
  <lastmod>${last(t)}</lastmod>
${[...langs,'x-default'].map(k=>`  <xhtml:link rel="alternate" hreflang="${k}" href="${BASE+where(k=='x-default'?'en':k,t?.id)}"/>`).join('\n')}
 </url>`)).join('\n')}
</urlset>
`);
console.log(`${out}: ${pages.length} pages for ${BASE}, ${LIVE?'LIVE: search engines may list them':'hidden from search engines'}`);

// The review file: every page in one, so that it opens with a double click. The page comes first in its address: #outcome/ is a term's page, #outcome opens the term in line.
if(review){const b64=f=>fs.readFileSync(f).toString('base64'),png=f=>'data:image/png;base64,'+b64(`assets/${f}.png`),feet=Object.fromEntries(langs.map(l=>[l,pages.find(p=>p.lang==l).foot]));
 const store=Object.fromEntries(pages.map(p=>[p.path,{lang:p.lang,title:p.title,body:frame({...p,foot:'%FOOT%'})}])),safe=x=>JSON.stringify(x).replace(/</g,'\\u003c');
 fs.writeFileSync(review,`<!DOCTYPE html>
<html lang="en" class="js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>IPN Glossary</title>
<link rel="icon" href="data:image/x-icon;base64,${b64('assets/favicon.ico')}">
<style>${styles}</style>
</head>
<body>
<script>
window.REVIEW={page:null,pages:${safe(store)},feet:${safe(feet)},img:${safe({'header-logo':png('header-logo'),'footer-logo':png('footer-logo')})}};
${js}
(()=>{const R=REVIEW,part=()=>{const h=location.hash.slice(1),i=h.lastIndexOf('/')+1,p=h.slice(0,i);return p in R.pages?p:''};
function show(){const p=part();if(p===R.page)return glossary.go();const was=R.page;R.page=p;const x=R.pages[p];document.documentElement.lang=x.lang;document.title=x.title;
 document.body.innerHTML=x.body.replace('%FOOT%',()=>R.feet[x.lang]).replace(/src="[^"]*assets\\/([a-z-]+)\\.png"/g,(m,f)=>'src="'+R.img[f]+'"');
 for(const a of document.querySelectorAll('a[href]')){const h=a.getAttribute('href');if(/^[a-z]+:/.test(h))continue;const u=new URL(h,'http://x/'+p);a.setAttribute('href','#'+u.pathname.slice(1)+u.hash.slice(1))}
 if(was!==null)scrollTo(0,0);glossary.start()}
addEventListener('hashchange',show);show()})();
</script>
<style>${fonts(f=>'data:font/woff2;base64,'+b64(`assets/fonts/${f}.woff2`))}</style>
</body>
</html>
`);console.log(`${review}: ${Math.round(fs.statSync(review).size/1024)} KB`)}
