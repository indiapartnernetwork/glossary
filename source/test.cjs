// Opens the site and the review file in a real browser and tries everything a visitor can do. Needs Playwright; every line but the last few is a problem.
//   node test.cjs ../docs [../review.html]
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');const {terms,others}=require('./render.cjs'),W=require('./words.cjs'),{BASE,LIVE}=require('./site.cjs');
const [dir,file]=process.argv.slice(2).map(p=>path.resolve(p));let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
// The site is served under the same path as its real address, so a link that only works at the top of a domain fails here.
const BASEPATH=new URL(BASE).pathname;
const PAGES=2*(terms.length+1);
const TYPE={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png',woff2:'font/woff2',ico:'image/x-icon',xml:'application/xml',txt:'text/plain'};
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(!u.startsWith(BASEPATH)){r.writeHead(404);return r.end()}let f=path.join(dir,'/',u.slice(BASEPATH.length));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':TYPE[f.split('.').pop()]||'text/plain'});r.end(e?'':b)})});

// What a reader without JavaScript gets, and what search engines and link previews read.
async function plain(b,root){const cx=await b.newContext({javaScriptEnabled:false,viewport:{width:390,height:800}}),p=await cx.newPage(),titles=new Set(),descs=new Set(),strip=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 const local=u=>u.replace(BASE,root),status=u=>fetch(u).then(async r=>(await r.arrayBuffer(),r.status)),seen=new Map(),check=async(u,m)=>{if(!seen.has(u))seen.set(u,status(u));ok(await seen.get(u)==200,m+' '+u)};
 for(const l of ['en','hi'])for(const t of [null,...terms]){const at=(l=='en'?'':l+'/')+(t?t.id+'/':''),raw=await fetch(root+at).then(r=>r.text()),text=strip(raw.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g,''));
  for(const x of t?[t]:terms){const e=x[l];for(const s of [e.name,e.plain,e.means,e.eg,...(e.changed||[]),...e.where,...others(x,l),...e.vs.map(v=>v[1].split(': ').pop()),...e.next.map(v=>v[1]),...x.src.map(v=>v[0])])ok(text.includes(strip(s)),`${at} HTML is missing "${s.slice(0,40)}"`)}
  await p.goto(root+at);const m=await p.evaluate(()=>{const g=s=>document.querySelector(s),c=s=>g(s)?.content;return{lang:document.documentElement.lang,title:document.title,h1:[...document.querySelectorAll('h1')].map(h=>h.textContent),desc:c('meta[name=description]'),robots:c('meta[name=robots]'),canon:g('link[rel=canonical]').href,alt:[...document.querySelectorAll('link[rel=alternate]')].map(a=>[a.hreflang,a.getAttribute('href')]),img:c('meta[property="og:image"]'),url:c('meta[property="og:url"]'),ld:g('script[type="application/ld+json"]').textContent,links:[...document.querySelectorAll('a')].map(a=>a.href).filter(h=>h.startsWith(location.origin)),wide:document.documentElement.scrollWidth-innerWidth,shown:document.body.innerText}});
  ok(m.lang==l&&m.h1.length==1&&m.h1[0]==(t?t[l].name:W[l].h),'heading '+at);ok(m.canon==BASE+at&&m.url==m.canon,'canonical '+at);titles.add(m.title);descs.add(m.desc);
  ok(m.alt.map(a=>a[0]).join()=='en,hi,x-default'&&m.alt[0][1]==BASE+(t?t.id+'/':'')&&m.alt[1][1]==BASE+'hi/'+(t?t.id+'/':'')&&m.alt[2][1]==m.alt[0][1],'language tags '+at);
  ok(LIVE?!m.robots:m.robots=='noindex','robots tag '+at);ok(m.desc.length>40&&m.desc.length<230,`description ${at} is ${m.desc.length} long`);ok(m.wide<=0,'too wide without JavaScript '+at);
  const g=JSON.parse(m.ld)['@graph'];ok(g[0].url==m.canon&&(t?g[0].mainEntity.name==t[l].name:g[0].mainEntity.hasDefinedTerm.length==terms.length),'structured data '+at);
  for(const e of t?[t]:terms)ok(m.shown.includes(e[l].means)&&m.shown.includes(e[l].plain),`${at} hides ${e.id} without JavaScript`);
  ok(!/undefined|\{[tnqu]\}|\[object/.test(m.shown+m.title+m.desc),'raw text '+at);ok(!(m.links.some(h=>/index\.html/.test(h))),'tidy links '+at);
  if(!t)for(const x of terms)ok(m.links.includes(root+(l=='en'?'':l+'/')+x.id+'/'),`${at} does not link to ${x.id}`);
  await check(local(m.img),'preview');for(const h of m.links)await check(h.split('#')[0],'link on '+at)}
 ok(titles.size==PAGES&&descs.size==PAGES,`${titles.size} titles and ${descs.size} descriptions, all should differ`);
 const map=await fetch(root+'sitemap.xml').then(r=>r.text()),locs=[...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);ok(locs.length==PAGES,'sitemap has '+locs.length);for(const u of locs)await check(local(u),'sitemap');
 ok((await fetch(root+'robots.txt').then(r=>r.text())).includes(`Sitemap: ${BASE}sitemap.xml`),'robots.txt');await cx.close()}

// The page of one term, in a browser with JavaScript
async function pages(b,u,one){const cx=await b.newContext(),errs=[];await cx.grantPermissions(one?[]:['clipboard-read','clipboard-write']);
 await Promise.all([360,768,1024,1280].map(async w=>{const p=await cx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));await p.setViewportSize({width:w,height:900});if(one)await p.goto(u);
  for(const l of ['','hi/'])for(const t of terms){if(one){await p.evaluate(h=>location.hash=h,l+t.id+'/');await p.waitForTimeout(20)}else await p.goto(u+l+t.id+'/');
   const r=await p.evaluate(()=>({o:document.documentElement.scrollWidth-innerWidth,h:document.querySelector('h1').textContent,l:document.documentElement.lang,b:document.querySelector('.cols').offsetHeight,y:scrollY,vs:[...document.querySelectorAll('.vs a')].map(a=>a.getAttribute('href')),t:document.title}));
   ok(r.o<=0,`${w} ${l}${t.id}/ overflows by ${r.o}`);ok(r.h==t[l?'hi':'en'].name&&r.l==(l?'hi':'en')&&r.b>100&&r.y==0&&r.t.startsWith(r.h),'term page '+l+t.id);ok(r.vs.every(h=>h.endsWith('/')),'links to term pages '+l+t.id)}
  await p.close()}));
 const p=await cx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.setViewportSize({width:1280,height:900});const H=(l,id)=>p.waitForFunction(([l,h])=>document.documentElement.lang==l&&document.querySelector('h1').textContent==h,[l,id?terms.find(t=>t.id==id)[l].name:W[l].h],{timeout:3000}).then(()=>ok(true),()=>ok(false,`expected ${l} ${id}`));
 await p.goto(one?u+'#theory-of-change/':u+'theory-of-change/');await H('en','theory-of-change');await p.click('.vs a');await H('en','logframe');await p.goBack();await H('en','theory-of-change');
 await p.click('.lang summary');await p.click('.lang a[lang=hi]');await H('hi','theory-of-change');
 await p.click('.link');await p.waitForTimeout(80);ok(await p.textContent('.said')==W.hi.copied,'copied note on a term page');if(!one)ok(await p.evaluate(()=>navigator.clipboard.readText())==BASE+'hi/theory-of-change/','copied link on a term page');
 await p.click('.back');await H('hi','');ok(await p.locator('.list>li').count()==terms.length&&await p.locator('.list>li.open').count()==0,'all terms');
 // a term's name opens it here on a click, and is a true link for a new tab
 const [tab]=await Promise.all([cx.waitForEvent('page'),p.click('.head [data-t=fcra]',{modifiers:['Control']})]);await tab.waitForLoadState();ok(await tab.textContent('h1')=='FCRA'&&await tab.locator('.cols').count()==1,'new tab opens the term page');await tab.close();ok(await p.locator('.list>li.open').count()==0,'and leaves the list alone');
 await p.focus('.head [data-t=fcra]');await p.keyboard.press('Space');ok(await p.locator('#t-fcra.open').count()==1,'space bar opens');
 ok(!errs.length,'errors '+errs);await cx.close()}

// The glossary, where terms open in line. In the review file (one) the page comes before the term in the address: #hi/outcome. On the site it is hi/#outcome.
async function glossary(b,u,one){const root=u;const full=h=>{const m=h.match(/^hi(?:\/(.*))?$/),id=m?m[1]||'':h;return one?u+'#'+(m?'hi/':'')+id:u+(m?'hi/':'')+(id?'#'+id:'')};
const to=async(p,h)=>{const g=full(h),[x,y]=[p.url(),g].map(s=>s.split('#')[0]);if(x==y){await p.evaluate(h=>location.hash=h,g.split('#')[1]||'');await p.waitForTimeout(25)}else await p.goto(g)};
const cx=await b.newContext({viewport:{width:1280,height:900}});const p=await cx.newPage();const errs=[],net=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));p.on('request',r=>/^http/.test(r.url())&&!r.url().startsWith(root)&&net.push(r.url()));
const nav=async h=>{await to(p,h)};
await p.goto(u);
// every term at four widths, side by side to save time
await Promise.all([360,768,1024,1280].map(async w=>{const p=await cx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.setViewportSize({width:w,height:900});await p.goto(u);const nav=async h=>{await to(p,h)};
for(const l of ['','hi/'])for(const id of ['',...terms.map(t=>t.id)]){await nav(l&&!id?'hi':l+id);const r=await p.evaluate(()=>({o:document.documentElement.scrollWidth-innerWidth,h:document.querySelector('h1').textContent,l:document.documentElement.lang,t:document.body.innerText}));
 ok(r.o<=0,`${w} ${l}${id} overflows by ${r.o}`);ok(r.l==(l?'hi':'en'),'lang '+l+id);ok(!/undefined|\{[nqu]\}|\[object/.test(r.t),'raw text '+l+id);if(id){const e=await p.evaluate(id=>{const li=document.getElementById('t-'+id);return{n:li.querySelector('h2').textContent,x:li.querySelector('.head h2 a').getAttribute('aria-expanded'),v:li.querySelector('.body').offsetHeight,y:li.getBoundingClientRect().top}},id);ok(e.n==terms.find(t=>t.id==id)[l?'hi':'en'].name&&e.x=='true'&&e.v>100,'opens '+l+id);ok(e.y>=-1&&e.y<880,'in view '+l+id+' '+e.y)}}
 // the mouse: the arrow and the space around it open and close the term
 for(const id of ['logframe','fcra','12a-registration']){await nav('');const b=p.locator(`.head [data-t="${id}"]`),x=()=>b.getAttribute('aria-expanded');if(await x()=='true')await b.click();for(const want of ['true','false']){await p.locator(`#t-${id} .go`).scrollIntoViewIfNeeded();const g=await p.locator(`#t-${id} .go`).boundingBox(),X=g.x+g.width/2,Y=g.y+g.height/2;
  for(const [dx,dy] of [[0,0],[-8,-8],[8,8],[-8,8],[13,0],[0,-13]])ok(await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return getComputedStyle(e).cursor=='pointer'&&!!e.closest('.head h2 a')},[X+dx,Y+dy]),`${w} ${id} arrow at ${dx},${dy} before ${want}`);
  await p.mouse.click(X,Y);ok(await x()==want,`${w} ${id} arrow click should give ${want}`);await p.waitForTimeout(200)}}
 await p.close()}));
// search: [language, typed, first result]
const S=[['','12AB','12a-registration'],['','12 a','12a-registration'],['','admin costs','overheads'],['','DPDP','dpdp'],['','PII','personal-data'],['','12 AB','12a-registration'],['','PAN','form-10be'],['','restricted funding','restricted-funding'],['','target','indicator'],['','audit report','statutory-audit'],['','direct costs','overheads'],['','donation receipt','form-10be'],['','foreign donation','fcra'],['','FCRA renewal','fcra'],['','DPDP consent','dpdp'],['','theory of change template','theory-of-change'],['','monitoring and evaluation','mel'],['hi','विदेशी चंदा','fcra'],['hi','उपयोगिता प्रमाणपत्र','utilisation-certificate'],['hi','८०जी','80g-approval'],['','80 जी','80g-approval'],['','10BE','form-10be'],['','form 114','form-10be'],['','M&E','mel'],['','POSH','posh-policy'],['','audit','statutory-audit'],['','darpan id','ngo-darpan'],['','donor database','crm'],['','board of trustees','governing-board'],['','salary benchmarking','pay-benchmarking'],['','ZCZP','zczp'],['','csr1','csr-1'],['hi','ऑडिट','statutory-audit'],['hi','दर्पण','ngo-darpan'],['hi','डेटा सुरक्षा','dpdp'],['hi','swayamsevak','volunteer-management'],['','upyogita','utilisation-certificate'],['','UC','utilisation-certificate'],['','what is outcome','outcome'],['','outcom','outcome'],['','utilization certificate','utilisation-certificate'],['','thoery of change','theory-of-change'],['','ToC','theory-of-change'],['','overhed','overheads'],['','80 G','80g-approval'],['','foreign funding','fcra'],['','csr kya hai','csr'],['','SSE','social-stock-exchange'],['','log frame','logframe'],['','flexible funding','unrestricted-funding'],['hi','प्रशासनिक खर्च','overheads'],['hi','upyogita','utilisation-certificate'],['hi','आउटकम क्या है','outcome'],['hi','निजी डाटा','personal-data'],['hi','एफसीआरए','fcra'],['hi','baseline','baseline'],['hi','लॉगफ्रेम','logframe']];
for(const [l,q,id] of S){await nav('csr');await nav(l);await p.fill('#q',q);const g=await p.evaluate(()=>[...document.querySelectorAll('.head h2 a')].map(b=>b.dataset.t));ok(g[0]==id,`search "${q}" gave ${g.slice(0,4)||'nothing'}`)}
for(const l of ['','hi']){await nav(l);for(const t of terms){const q=t[l||'en'].name;await p.fill('#q',q);const g=await p.evaluate(()=>[...document.querySelectorAll('.head h2 a')].map(b=>b.dataset.t));ok(g[0]==t.id,`its own name "${q}" gave ${g.slice(0,4)||'nothing'}`)}}
for(const q of ['zebra','<img src=x onerror=alert(1)>','(((']){await nav('');await p.fill('#q',q);ok(await p.locator('.none').count()==1,'no result for '+q);ok(await p.locator('#out img').count()==0,'escaped')}
ok((await p.locator('.none a').getAttribute('href')).startsWith('mailto:info@'),'suggest link');
ok((await p.textContent('#count')).includes('((('),'a miss is read out');
// Two terms in one search show both, and a search with no full match says so.
const found=()=>p.evaluate(()=>[...document.querySelectorAll('.head h2 a')].map(b=>b.dataset.t));
for(const [q,...ids] of [['output vs outcome','output','outcome'],['output and outcome','output','outcome'],['12A vs 80G','12a-registration','80g-approval']]){await nav('');await p.fill('#q',q);const g=await found();ok(ids.every(id=>g.includes(id))&&g.length<4&&(await p.textContent('#count')).startsWith('Closest'),`"${q}" gave ${g}`)}
await p.fill('#q','fcra');ok(await p.isDisabled('[data-a=tech]')&&await p.isEnabled('[data-a=law]')&&!await p.isVisible('.try'),'topics without a match are off, and the examples are hidden');
await p.press('#q','Enter');ok(await p.evaluate(()=>document.activeElement.dataset.t=='fcra'),'the Search key goes to the first result');await p.click('#clear');ok(await p.isVisible('.try'),'examples return');
await p.evaluate(()=>document.querySelector('#past').focus());await p.keyboard.press('Enter');ok(await p.evaluate(()=>!!document.activeElement.dataset.t),'skip to the terms');
// On a phone the first meaning shows before any scrolling, and the way up stays in reach.
const size=p.viewportSize();for(const [w,h] of [[360,740],[390,844]])for(const l of ['','hi']){await p.setViewportSize({width:w,height:h});await nav(l);await p.evaluate(()=>scrollTo(0,0));const y=await p.evaluate(()=>document.querySelector('.list>li .plain').getBoundingClientRect().bottom);ok(y<=h,`first meaning ends at ${y} of ${h} ${l}`);
 await p.fill('#q','grant');ok(await p.evaluate(()=>document.querySelector('.list>li .plain').getBoundingClientRect().width)>w*.7,'results use the width of a phone');await p.click('#clear');
 await p.evaluate(()=>scrollTo(0,3000));await p.waitForTimeout(100);ok(await p.evaluate(()=>{const r=document.querySelector('.up').getBoundingClientRect();return r.height>0&&r.bottom<=innerHeight&&r.top>0}),'up button on a phone')}
await p.setViewportSize(size);await nav('');await p.fill('#q','x');
await p.click('#clear');ok(await p.locator('.list>li').count()==terms.length,'clear shows all');
let sum=0;for(const a of Object.keys(W.en.areas)){await p.click(`[data-a=${a}]`);const c=await p.locator('.list>li').count();sum+=c;ok(c>0&&await p.getAttribute(`[data-a=${a}]`,'aria-pressed')=='true','filter '+a)}ok(sum==terms.length,'filters add up to '+sum);await p.click('[data-a=""]');
for(const l of ['en','hi']){await nav(l=='en'?'':'hi');for(const t of W[l].tryList){await p.click(`.try button:text-is("${t}")`);ok(await p.locator('.list>li').count()>0,'try '+t);await p.click('#clear')}}
// A to Z
await nav('');await p.click('[data-a=""]');ok(await p.locator('#az button').count()==27,'27 letters');
for(const l of ['','hi']){await nav(l);for(const c of await p.$$eval('#az button:not(:disabled)',x=>x.map(b=>b.dataset.l))){await p.click(`#az [data-l="${c}"]`);const r=await p.evaluate(()=>{const li=document.activeElement.closest('li'),y=li?.getBoundingClientRect().top;return{c:li?.querySelector('.letter').textContent,ok:y>=0&&y<innerHeight-60}});ok(r.c==c&&r.ok,'letter '+c+' went to '+r.c)}}
await nav('');await p.click('[data-a=law]');ok(await p.isDisabled('#az [data-l=B]')&&await p.isEnabled('#az [data-l=F]'),'letters follow the filter');await p.click('[data-a=""]');await p.fill('#q','csr');ok(!await p.isVisible('#az'),'search hides the letters');await p.click('#clear');ok(await p.isVisible('#az'),'letters return');
// opening in line: the place, the address and the other open terms stay as they are
const at=()=>p.evaluate(()=>scrollY),hash=()=>new URL(p.url()).hash.replace('#hi/','#'),isOpen=id=>p.getAttribute(`.head [data-t="${id}"]`,'aria-expanded').then(x=>x=='true'),tap=id=>p.click(`.head [data-t="${id}"]`);
await p.goto('about:blank');await p.goto(u);const n0=await p.evaluate(()=>history.length);
await p.locator('.head [data-t=logframe]').scrollIntoViewIfNeeded();const y0=await at();await tap('logframe');ok(await at()==y0,'opening does not move the page');ok(hash()=='#logframe'&&await isOpen('logframe'),'address names the open term');
await tap('outcome');ok(await isOpen('logframe')&&await isOpen('outcome')&&hash()=='#outcome','two open at once');ok((await p.title()).startsWith('Outcome'),'title');
await tap('logframe');ok(hash()=='#outcome'&&!await isOpen('logframe'),'closing another keeps the address');await tap('outcome');ok(!hash()&&!await isOpen('outcome'),'closing clears the address');ok(await p.evaluate(()=>history.length)==n0,'opening adds nothing to history');
await p.focus('.head [data-t=fcra]');await p.keyboard.press('Enter');ok(await isOpen('fcra'),'keyboard opens');await p.keyboard.press('Enter');
// a link inside a term opens the other one, and Back returns
await tap('theory-of-change');await p.locator('#b-theory-of-change .vs a').scrollIntoViewIfNeeded();const seenAt=()=>p.evaluate(()=>document.getElementById('t-theory-of-change').getBoundingClientRect().top),y1=await seenAt();await p.click('#b-theory-of-change .vs a');await p.waitForTimeout(100);ok(hash()=='#logframe'&&await isOpen('logframe')&&await isOpen('theory-of-change'),'link opens the other term');await p.goBack();await p.waitForTimeout(150);ok(hash()=='#theory-of-change'&&Math.abs(await seenAt()-y1)<60,'back returns the term to '+await seenAt()+' from '+y1);
// a link to a term that a search or filter hides still opens it
await nav('');await p.fill('#q','theory of change');ok(!hash(),'search clears the address');await tap('theory-of-change');await p.click('#b-theory-of-change .vs a');await p.waitForTimeout(80);ok(await isOpen('logframe')&&await p.inputValue('#q')=='','link leaves the search');
await p.goto('about:blank');await p.goto(u+'#utilisation-certificate');await p.waitForTimeout(400);ok(await isOpen('utilisation-certificate')&&await p.evaluate(()=>{const y=document.getElementById('t-utilisation-certificate').getBoundingClientRect().top;return y>=0&&y<60}),'shared link opens at its term');
await nav('nothing-here');ok(await p.locator('.list>li').count()==terms.length,'unknown term shows the list');
await nav('fcra');await p.click('.lang summary');await p.click('.lang a[lang=hi]');await p.waitForTimeout(80);ok(p.url()==full('hi/fcra')&&await isOpen('fcra'),'switch keeps term');await p.click('.lang summary');await p.keyboard.press('Escape');ok(!await p.evaluate(()=>document.querySelector('.lang').open),'escape closes');
if(!one)await cx.grantPermissions(['clipboard-read','clipboard-write']);await p.click('#b-fcra .link');await p.waitForTimeout(100);if(!one)ok(await p.evaluate(()=>navigator.clipboard.readText())==BASE+'hi/fcra/','copied link');ok(await p.textContent('#b-fcra .said')==W.hi.copied,'copied note');
ok(await p.locator('a[href*="wa.me"]').count()==0,'no WhatsApp button');
await p.setViewportSize({width:390,height:800});await p.click('.burger');ok(await p.locator('.menu').isVisible(),'phone menu');
ok(!errs.length,'errors '+errs);ok(!net.length,'network '+net);await cx.close()}

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch(),root=`http://127.0.0.1:${server.address().port}${BASEPATH}`,run=(m,f)=>f.catch(e=>ok(false,m+': '+e.message));
await Promise.all([run('no JavaScript',plain(b,root)),run('site',glossary(b,root)),run('site, term pages',pages(b,root)),...(file?[run('review file',glossary(b,'file://'+file,true)),run('review file, term pages',pages(b,'file://'+file,true))]:[])]);
console.log(`${n-bad} of ${n} checks passed`);await b.close();process.exit(bad?1:0)})();
