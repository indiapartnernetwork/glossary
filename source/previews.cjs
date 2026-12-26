// Makes the picture that WhatsApp, LinkedIn and others show for a shared link, one per page. Run after changing a name or a plain meaning: node previews.cjs   (needs Playwright)
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,f),{terms}=require('./terms.cjs'),words=require('./words.cjs');
const text=(l,t)=>t?[t[l].name,t[l].plain,words[l].short]:[words[l].h,words[l].p,words[l].short];
module.exports={text};
if(require.main==module)(async()=>{const {chromium}=require('playwright'),b64=f=>fs.readFileSync(at('assets/'+f)).toString('base64');
 const font=(n,f)=>`@font-face{font-family:'${n}';font-weight:300 900;src:url(data:font/woff2;base64,${b64(`fonts/${f}-wght-normal.woff2`)})}`;
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:630}}),made={},dir=at('assets/previews');fs.mkdirSync(dir,{recursive:true});
 await p.setContent(`<style>${font('M','merriweather-latin')}${font('R','rubik-latin')}${font('N','noto-sans-devanagari-devanagari')}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#104782;color:#fff;font:400 38px/1.45 R,N;display:flex;flex-direction:column}
div{flex:1;padding:0 72px;display:flex;flex-direction:column;justify-content:center}h1{font:900 84px/1.2 M,N;margin-bottom:24px;text-wrap:balance}
footer{height:118px;background:#fff;color:#0d487f;display:flex;align-items:center;justify-content:space-between;padding:0 72px;font-size:32px;font-weight:500}img{height:76px}</style>
<div><h1></h1><p></p></div><footer><span></span><img src="data:image/png;base64,${b64('header-logo.png')}"></footer>`);
 for(const l of ['en','hi'])for(const t of [null,...terms]){const x=text(l,t),n=`${l}-${t?.id||'glossary'}`;
  const fits=await p.evaluate(async([h,d,s])=>{document.querySelector('h1').textContent=h;document.querySelector('p').textContent=d;document.querySelector('span').textContent=s;await document.fonts.ready;const e=document.querySelector('div');return e.scrollHeight<=e.clientHeight&&e.scrollWidth<=e.clientWidth},x);
  if(!fits)console.log('PROBLEM: the words do not fit on',n);await p.screenshot({path:`${dir}/${n}.png`});made[n]=JSON.stringify(x)}
 fs.writeFileSync(dir+'/made.json',JSON.stringify(made,null,1));await b.close();console.log(Object.keys(made).length+' pictures')})();
