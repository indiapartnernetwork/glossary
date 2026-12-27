// Makes the HTML of every page. All the text is written here, when the site is built, so that search engines and AI tools can read it without running a script.
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,f);
const {terms}=require('./terms.cjs'),words=require('./words.cjs'),{IPN,links:LINKS,words:SHARED}=require('./shared-words.cjs'),{BASE,LIVE}=require('./site.cjs');
const SVG=require('./footer-icons.json'),login=JSON.parse(fs.readFileSync(at('login.json')));
const langs=Object.keys(words),term=id=>terms.find(t=>t.id==id),ext='target="_blank" rel="noopener"';
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svg=(d,c)=>`<svg${c?` class="${c}"`:''} viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

// Addresses. English is at the top and Hindi under hi/; a term is a folder: outcome/ and hi/outcome/
const where=(l,id)=>(l=='en'?'':l+'/')+(id?id+'/':'');
const rel=(from,to)=>'../'.repeat(from.split('/').length-1)+to||'./';
const by=l=>[...terms].sort((a,b)=>a[l].name.localeCompare(b[l].name,l,{numeric:true}));
const letter=(t,l)=>{const c=t[l].name[0].toUpperCase();return/\d/.test(c)?'#':c};
// Other names. The Hindi pages always show the English name too, because that is the one on most forms.
const inEnglish=(s,l)=>l!='en'&&/^[\x20-\x7E]+$/.test(s)?`<span lang="en">${s}</span>`:s; // so that a screen reader says it in English
const others=(t,l)=>{const e=t[l];return l!='en'&&!e.also.concat(e.name).includes(t.en.name)?[t.en.name,...e.also]:e.also};

const top=(l,id,here)=>{const T=words[l];return `<div class="bar"><a class="home" href="${IPN}"><img src="${rel(here,'assets/header-logo.png')}" width="110" height="49" alt="India Partner Network"></a>
<nav class="menu" id="menu" aria-label="India Partner Network">${T.nav.map((t,i)=>`<a href="${LINKS.nav[i]}">${t}${i==T.nav.length-1?`<span class="new">${T.fresh}</span>`:''}</a>`).join('')}</nav>
<details class="lang"><summary><span aria-hidden="true">🌐</span>${T.name}</summary><div class="panel"><b>${T.language}</b><div>${langs.map(k=>`<a href="${rel(here,where(k,id))}" lang="${k}" hreflang="${k}"${k==l?' aria-current="page"':''}>${words[k].name}<small lang="en">${words[k].english}</small></a>`).join('')}</div></div></details>
<div class="join"><a href="${IPN}login">${T.login2}</a><a href="${IPN}registration">${T.signup}</a></div>
<button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="${T.menu}"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 7h22M4 15h22M4 23h22"/></svg><svg class="shut" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3L21 21M21 3L3 21"/></svg></button></div>`};
const foot=(l,here)=>{const T=SHARED[l],mail='mailto:info@indiapartnernetwork.org',social=[['Facebook','facebook','https://www.facebook.com/IndiaPartnerNetwork/'],['LinkedIn','linkedin','https://www.linkedin.com/company/india-partner-network'],['Instagram','instagram','https://www.instagram.com/indiapartnernetwork/'],['X','x','https://twitter.com/IndiaPartnerNet'],['Email','mail',mail]];
 return `<button class="up" type="button" hidden>${SVG.up}<span>${T.up}</span></button><div class="grid"><a class="brand" href="${IPN}"><img src="${rel(here,'assets/footer-logo.png')}" width="150" height="67" alt="India Partner Network, a Sattva initiative"></a>
<div class="about">${T.about.map(p=>`<p>${p}</p>`).join('')}</div>${T.foot.map((c,i)=>`<ul class="l${i+1}">${c.map((t,j)=>`<li><a href="${LINKS.foot[i][j]}" ${ext}>${t}</a></li>`).join('')}</ul>`).join('')}
<div class="contact"><a class="mail" href="${mail}">${SVG.at}info@indiapartnernetwork.org</a><ul class="social">${social.map(([n,k,u])=>`<li><a href="${u}" aria-label="${n}"${u==mail?'':' '+ext}>${SVG[k]}</a></li>`).join('')}</ul></div></div><div class="copy">©️ India Partner Network 2026</div>`};

// Everything in an entry below its plain meaning. H is the heading level; link(id) is where another term is, seen from this page.
function body(t,l,H,link){const W=words[l],e=t[l];
 const date=new Date(t.checked+'T00:00:00').toLocaleDateString(l=='hi'?'hi-IN-u-nu-latn':'en-IN',{day:'numeric',month:'long',year:'numeric'});
 const h=s=>`<${H}>${s}</${H}>`,other=([id,x])=>{if(id)return`<li><a href="${link(id)}">${term(id)[l].name}</a>${W.colon}${x}</li>`;const k=x.indexOf(': ');return`<li><b>${x.slice(0,k)}</b>${x.slice(k)}</li>`};
 return `<div class="tools"><p class="also">${W.also}${W.colon}<b>${others(t,l).map(s=>inEnglish(s,l)).join(', ')}</b></p><button type="button" class="link" data-u="${BASE+where(l,t.id)}">${svg('<path d="M9 15L15 9M8 11L5.500 13.500A3.500 3.500 0 0 0 10.500 18.500L13 16M11 8L13.500 5.500A3.500 3.500 0 0 1 18.500 10.500L16 13"/>')}${W.copy}</button><p class="said" role="status"></p></div>
<div class="cols"><div class="main"><section>${h(W.means)}<p>${e.means}</p></section>
<section class="eg">${h(W.eg)}<p>${e.eg}</p></section>
${e.changed?`<section class="new2">${h(W.changed)}<p>${e.changed.join(' ')}</p></section>`:''}
<section>${h(W.vs)}<ul class="vs">${e.vs.map(other).join('')}</ul></section></div>
<div class="side"><section>${h(W.next)}<ul class="steps">${e.next.map(([k,n,u,to])=>{const x=[to!=l?W.inLang[to]:'',login.includes(u)?W.login:''].filter(Boolean).join(' · ');return`<li><a href="${u}" ${ext}><small class="k">${W.kinds[k]}</small>${n}${x?`<small>${x}</small>`:''}</a></li>`}).join('')}</ul></section>
<section>${h(W.where)}<ul class="where">${e.where.map(x=>`<li>${x}</li>`).join('')}</ul></section></div></div>
<div class="fine">${t.legal?`<p><strong>${W.legal}</strong></p>`:''}<p>${W.checked}${W.colon}<time datetime="${t.checked}">${date}</time></p><p>${W.sources}${W.colon}${t.src.map(([n,u])=>`<a href="${u}" ${ext} lang="en">${n}</a>`).join('; ')}</p></div>`}

const suggest=l=>'mailto:info@indiapartnernetwork.org?subject='+encodeURIComponent('IPN Glossary: '+words[l].suggest);
function row(t,l,first,here){const e=t[l],all=others(t,l),few=all!=e.also?[t.en.name]:e.also.slice(0,2);
 return `<li id="${t.id}"${first?' class="first"':''} data-a="${t.area}"><div class="letter" aria-hidden="true">${first}</div><div class="item"><div class="head"><div><h2><a href="${rel(here,where(l,t.id))}" data-t="${t.id}">${e.name}</a></h2><small>${few.map(s=>inEnglish(s,l)).join(' · ')}</small></div><p class="plain">${e.plain}</p>${svg('<path d="M5 9L12 16L19 9"/>','go')}</div><div class="body" id="b-${t.id}">${body(t,l,'h3',id=>'#'+id)}</div></div></li>`}
function glossary(l){const W=words[l],here=where(l),list=by(l),has=list.map(t=>letter(t,l));
 // A to Z: every English letter, greyed out if it has no term; in Hindi, only the letters that have one.
 const az=l=='en'?['#',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']:[...new Set(has)];
 // What the search looks through, in both languages
 const index=list.map(t=>({id:t.id,name:langs.map(k=>t[k].name),also:langs.flatMap(k=>t[k].also),find:t.find,text:langs.map(k=>t[k].plain).join(' ')}));
 const say=Object.fromEntries(['title','count','found','near','none','noneHelp','suggest'].map(k=>[k,W[k]]));
 return `<div class="band"><div class="w"><h1 tabindex="-1">${W.h}</h1><p class="lead">${W.p}</p>
<div class="find" role="search">${svg('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>')}<input type="search" id="q" aria-label="${W.search}" placeholder="${W.search}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" id="clear" aria-label="${W.clear}" hidden>×</button></div>
<p class="try">${W.tries}${W.colon.trim()}${W.tryList.map(t=>`<button type="button">${t}</button>`).join('')}</p></div></div>
<a class="skip" href="#out" id="past">${W.past}</a><div class="w"><div class="az" id="az" role="group" aria-label="${W.jump}">${az.map(c=>`<button type="button" data-l="${c}"${has.includes(c)?'':' disabled'}>${c}</button>`).join('')}</div>
<div class="chips" role="group" aria-label="${W.filter}">${['',...Object.keys(W.areas)].map(a=>`<button type="button" data-a="${a}" aria-pressed="${!a}">${a?W.areas[a]:W.all}</button>`).join('')}</div>
<p class="count" id="count" role="status">${W.count[1].replace('{n}',list.length)}</p><div id="out"><ul class="list">${list.map((t,i)=>row(t,l,has[i]==has[i-1]?'':has[i],here)).join('\n')}</ul></div>
<p class="ask" style="margin:0"><span>${W.suggestLine}</span><a href="${suggest(l)}">${W.suggest}</a></p></div>
<script type="application/json" id="data">${JSON.stringify({index,say}).replace(/</g,'\\u003c')}</script>`}
function termPage(t,l){const W=words[l],here=where(l,t.id);
 return `<article class="term"><div class="band"><div class="w"><a class="back" href="${rel(here,where(l))}">${svg('<path d="M15 5L8 12L15 19"/>')}${W.back}</a><h1>${t[l].name}</h1><p class="lead">${t[l].plain}</p></div></div>
<div class="w page">${body(t,l,'h2',id=>rel(here,where(l,id)))}</div></article>`}

// One page in full. v is a short code made from the shared files, so that browsers fetch them again when they change.
const org={'@type':'Organization',name:'India Partner Network',url:IPN};
function page(l,t,v){const W=words[l],id=t?.id,here=where(l,id),url=BASE+here,home=BASE+where(l),e=t?.[l];
 const title=t?W.termTitle.replace('{t}',e.name):W.title,desc=t?`${e.plain} ${W.also}${W.colon}${others(t,l).join(', ')}${l=='hi'?'।':'.'}`:W.p+' '+W.descMore;
 const image=BASE+`assets/previews/${l}-${id||'glossary'}.png`,share=t?`${e.name} | ${W.short}`:W.title;
 const set={'@type':'DefinedTermSet','@id':home+'#set',name:W.short,url:home},def=(x,full)=>({'@type':'DefinedTerm','@id':BASE+where(l,x.id)+'#term',name:x[l].name,description:x[l].plain,url:BASE+where(l,x.id),inLanguage:l,...(full?{alternateName:others(x,l),inDefinedTermSet:set}:{})});
 const ld={'@context':'https://schema.org','@graph':t?[
  {'@type':'WebPage','@id':url,url,name:title,description:desc,inLanguage:l,dateModified:t.checked,isAccessibleForFree:true,publisher:org,citation:t.src.map(s=>s[1]),mainEntity:def(t,true)},
  {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:W.short,item:home},{'@type':'ListItem',position:2,name:e.name,item:url}]}]
  :[{'@type':'WebPage','@id':url,url,name:title,description:desc,inLanguage:l,isAccessibleForFree:true,publisher:org,mainEntity:{...set,hasDefinedTerm:by(l).map(x=>def(x))}}]};
 const main=t?termPage(t,l):glossary(l);
 const head=`<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${LIVE?'':'<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${url}">
${[...langs,'x-default'].map(k=>`<link rel="alternate" hreflang="${k}" href="${BASE+where(k=='x-default'?'en':k,id)}">`).join('\n')}
<meta property="og:type" content="${t?'article':'website'}">
<meta property="og:site_name" content="India Partner Network">
<meta property="og:title" content="${esc(share)}">
<meta property="og:description" content="${esc(t?e.plain:W.p)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${l}_IN">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(share)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${rel(here,'assets/favicon.ico')}">
<link rel="preload" href="${rel(here,'assets/fonts/rubik-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.className='js'</script>
<link rel="stylesheet" href="${rel(here,'assets/site.css')}?v=${v}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>`;
 const parts={lang:l,title,top:top(l,id,here),note:LIVE?'':`<div class="note" id="note">${W.draft}</div>`,main,foot:foot(l,here),skip:W.skip,said:JSON.stringify([W.copied,W.notCopied])};
 return{path:here,url,...parts,html:`<!DOCTYPE html>
<html lang="${l}">
<head>
${head}
</head>
<body>
${frame(parts)}
<script src="${rel(here,'assets/site.js')}?v=${v}"></script>
</body>
</html>
`}}
const frame=p=>`<a class="skip" href="#main" id="skip">${p.skip}</a>
<header class="top" id="top">${p.top}</header>
${p.note}
<main id="main" tabindex="-1" style="outline:0" data-said="${esc(p.said)}">${p.main}</main>
<footer class="foot" id="foot">${p.foot}</footer>`;
module.exports={page,frame,terms,words,langs,where,others,esc};
