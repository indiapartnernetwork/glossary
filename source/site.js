/* What the pages do in a browser. The text is already in the HTML: this opens terms in line, searches, filters and copies links. */
window.glossary=(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// The review file holds every page in one, so there the page comes before the term in the address: #hi/outcome. On the site it is hi/#outcome.
const one=()=>window.REVIEW?'#'+REVIEW.page:'';
const now=()=>{let h=location.hash.slice(1);if(window.REVIEW)h=h.slice(h.lastIndexOf('/')+1);try{return decodeURIComponent(h)}catch{return h}};
const address=id=>{history.replaceState({seen:1},'',id?(one()||'#')+id:one()||location.pathname+location.search);label(id)};
let home,data,index,rows,order,area,q,open,first;

/* Search. It runs here, in the page: nothing people type is sent anywhere. */
const clean=s=>s.normalize('NFKD').replace(/[\u093C\u0300-\u036F]/g,'').replace(/\u0901/g,'\u0902').toLowerCase().replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d)\s*-?\s*(?=([a-z]|ab|aa|bb|bd|be|जी|ए)(?![a-z\u0900-\u097F]))/g,'$1').replace(/[^a-z0-9\u0900-\u0963\u0966-\u097F]+/g,' ').trim();
const FILL=new Set(clean('what is are the a an of for in meaning mean means define definition and or vs versus aur ya kya hai ka ki ke matlab arth hota क्या है का की के मतलब अर्थ होता और या').split(' '));
function off(a,b,max){ // how many typing slips apart two words are: a letter wrong, missing, extra, or two swapped
 if(Math.abs(a.length-b.length)>max)return max+1;const d=[[...Array(b.length+1).keys()]];
 for(let i=1;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!=b[j-1]));if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}}return d[a.length][b.length]}
// How well a word matches a text: 3 the same, 2 its beginning, 1 with a typing slip. min is how many letters of a beginning are needed.
function word(w,text,min=2){let best=0;for(const x of text.split(' ')){if(x==w)return 3;if(x.startsWith(w)&&w.length>=min)best=Math.max(best,2);else if(w.length>(w>'~'?3:4)&&!/\d/.test(w)&&off(w,x,w.length>7?2:1)<=(w.length>7?2:1))best=Math.max(best,1)}return best}
const points=(w,e)=>Math.max(...e.name.map(x=>word(w,x)*10),...e.also.map(x=>word(w,x)*8),word(w,e.find,4)*5,word(w,e.text)==3?4:0);
// The terms that match every word, best first. If there are none, near is true and these are the closest ones, at most three.
function search(s){let all=clean(s);if(!all)return{ids:[]};let ws=all.split(' ').filter(w=>!FILL.has(w));if(!ws.length)ws=all.split(' ');
 const k=ws.join(' '),tight=x=>x.replace(/ /g,''),ids=l=>l.filter(r=>r.n).sort((a,b)=>b.n-a.n).map(r=>r.id);
 const full=ids(index.map(e=>{let n=0;
  for(const [f,v] of [[e.name,100],[e.also,80]])for(const x of f){if(x==k)n+=v*9;else if(x.startsWith(k))n+=v}
  if((' '+e.find+' ').includes(' '+k+' '))n+=60;
  if([...e.name,...e.also].some(x=>tight(x)==tight(k)))return{n:n+800,id:e.id}; // the same words, joined or split differently
  for(const w of ws){const s=points(w,e);if(!s)return{n:0};n+=s}
  return{n,id:e.id}}));
 if(full.length||ws.length<2)return{ids:full};
 const some=index.map(e=>({n:ws.filter(w=>w.length>1).map(w=>points(w,e)).filter(n=>n>10).reduce((a,b)=>a+b,0),id:e.id})),best=Math.max(...some.map(r=>r.n));
 return{near:true,ids:ids(some.filter(r=>r.n>best/2)).slice(0,3)}}

const letter=id=>{const c=rows[id].querySelector('h2').textContent[0].toUpperCase();return/\d/.test(c)?'#':c};
const link=id=>rows[id].querySelector('h2 a');
const found=()=>q.trim()?search(q):{ids:order},inArea=(id,a)=>!a||rows[id].dataset.a==a;
const matches=()=>found().ids.filter(id=>inArea(id,area));
function results(){const W=data.say,n=(p,c)=>p[c==1?0:1].replace('{n}',c).replace('{q}',esc(q.trim())),all=found(),ids=all.ids.filter(id=>inArea(id,area)),typed=!!q.trim();
 $('#count').innerHTML=ids.length&&!all.near?n(typed?W.found:W.count,ids.length):(ids.length?W.near:W.none).replace('{q}',esc(q.trim())); // screen readers read this line out
 if(!ids.length)$('#out').innerHTML=`<div class="none"><p>${W.noneHelp}</p><a href="${esc($('.ask a').href+encodeURIComponent(' - '+q))}">${W.suggest}</a></div>`;
 else{const ul=document.createElement('ul');ul.className='list'+(typed?' flat':'');let last='';
  for(const id of ids){const k=letter(id),li=rows[id];li.classList.toggle('first',k!=last);li.querySelector('.letter').textContent=k==last?'':k;last=k;ul.append(li)}$('#out').replaceChildren(ul)}
 // A search is not in A to Z order, so it hides the letters.
 const has=ids.map(letter);$('#az').hidden=$('.try').hidden=typed;$$('#az button').forEach(b=>b.disabled=!has.includes(b.dataset.l));
 $('#clear').hidden=!q;$$('.chips button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.a==area);b.disabled=typed&&!!b.dataset.a&&!all.ids.some(id=>inArea(id,b.dataset.a))})}

/* Opening and closing. The address always names the term opened last, so it can be copied from the address bar too. */
function label(id){document.title=id?link(id).textContent+' | '+data.say.title:data.say.title;
 $$('.lang .panel a').forEach(a=>a.setAttribute('href',a.dataset.h+(id?(window.REVIEW?'':'#')+id:'')))} // changing the language keeps the term
function set(id,on){on?open.add(id):open.delete(id);rows[id].classList.toggle('open',on);link(id).setAttribute('aria-expanded',on)}
function fresh(){[...open].forEach(id=>set(id,false));address('');results()} // a new search or filter starts with every term closed
function land(id,focus){rows[id].scrollIntoView();if(focus)link(id).focus({preventScroll:true})}
async function copy(b){const url=b.dataset.u,s=b.parentNode.querySelector('.said'),[yes,no]=JSON.parse($('#main').dataset.said);let ok=true;try{await navigator.clipboard.writeText(url)}catch{const a=document.createElement('textarea');a.value=url;a.style.position='fixed';a.style.opacity=0;document.body.append(a);a.select();ok=document.execCommand('copy');a.remove();b.focus({preventScroll:true})}s.textContent=ok?yes:no.replace('{u}',url)}

/* Following a link to a term: open it in the list and go to it. Going back returns to where the person was. */
function go(){const id=now();if(id=='main'){$('#main').focus();return}if(!home)return;
 const known=Object.hasOwn(rows,id),past=history.state,back=!first&&past?.seen,was=known&&open.has(id);let draw=false;
 if(known){if(!matches().includes(id)){q=$('#q').value=area='';results();draw=true}set(id,true)}
 history.replaceState(past?.seen?past:{seen:1},'');label(known?id:'');
 if(known&&(draw||!was||!back))land(id,!first);
 else if(back&&past.from&&rows[past.from].isConnected)scrollBy(0,rows[past.from].getBoundingClientRect().top-past.y);
 if(first&&known)addEventListener('load',()=>document.fonts.ready.then(()=>land(id)),{once:true}); // the fonts change the height of the list
 first=false}

/* Sets up the page that is showing: the glossary, or the page of one term. */
function start(){const burger=$('.burger'),up=$('.up');burger.onclick=()=>burger.setAttribute('aria-expanded',$('.bar').classList.toggle('open'));
 up.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});up.hidden=scrollY<60;
 home=!!$('#data');first=true;if(!home)return;
 data=JSON.parse($('#data').textContent);index=data.index.map(e=>({id:e.id,name:e.name.map(clean),also:e.also.map(clean),find:clean(e.find),text:clean(e.text)}));
 rows={};order=$$('.list>li').map(li=>{const id=li.id;rows[id]=li;li.id='t-'+id;return id}); // a new id, so that the browser does not also scroll by itself, which would spoil going back
 area=q='';open=new Set();
 // With this script a term's name opens it here. Without it, or in a new tab, it leads to the term's own page.
 for(const id of order){const a=link(id);a.setAttribute('role','button');a.setAttribute('aria-expanded',false);a.setAttribute('aria-controls','b-'+id)}
 $$('.lang .panel a').forEach(a=>a.dataset.h=a.getAttribute('href'));
 const box=$('#q');box.value='';box.oninput=()=>{q=box.value;if(q)area='';fresh()};
 // The Search key puts the keyboard away and goes to the results.
 box.onkeydown=e=>{if(e.key!='Enter'||e.isComposing)return;e.preventDefault();const id=q.trim()&&matches()[0];if(!id)return box.blur();link(id).focus({preventScroll:true});$('#count').scrollIntoView()};
 $('#clear').onclick=()=>{q=box.value='';fresh();box.focus()};
 $('#az').onclick=e=>{const b=e.target.closest('button');if(b)land(matches().find(id=>letter(id)==b.dataset.l),true)};
 $$('.try button').forEach(b=>b.onclick=()=>{q=box.value=b.textContent;area='';fresh();box.focus()});
 $$('.chips button').forEach(b=>b.onclick=()=>{area=b.dataset.a;fresh()});go()}

addEventListener('scroll',()=>{const u=$('.up');if(u)u.hidden=scrollY<60},{passive:true});
document.addEventListener('click',e=>{const l=$('.lang');if(l&&!l.contains(e.target))l.open=false;
 if(e.target.closest('#skip')){e.preventDefault();$('#main').focus();return}
 if(e.target.closest('#past')){e.preventDefault();$('#out a').focus();return}
 const c=e.target.closest('.link');if(c)return copy(c);if(!home)return;
 const t=e.target.closest('.head h2 a'),a=e.target.closest('.vs a');
 if(t){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();const id=t.dataset.t,on=!open.has(id);set(id,on);if(on)address(id);else if(now()==id)address('')}
 if(a){const li=a.closest('li[data-a]');history.replaceState({seen:1,from:li.id.slice(2),y:li.getBoundingClientRect().top},'')} // for going back to this place, even if the other term opens above it
 if(a&&a.hash==location.hash){e.preventDefault();const id=now();set(id,true);land(id,true)}});
document.addEventListener('keydown',e=>{const l=$('.lang');if(e.key=='Escape'&&l.open){l.open=false;$('.lang summary').focus()}
 if(e.key==' '&&e.target.closest?.('.head h2 a[role=button]')){e.preventDefault();e.target.click()}}); // a button also answers to the space bar
if(!window.REVIEW){addEventListener('hashchange',go);start()}
return{start,go}})();
