// Opens every link in terms.cjs and records which IPN resources ask people to log in. Run: node check-links.cjs
const fs=require('fs'),{execFile}=require('child_process');const {terms}=require('./terms.cjs');
const urls=[...new Set(terms.flatMap(t=>['en','hi'].flatMap(l=>t[l].next.map(n=>n[2]))))],login=[];
Promise.all(urls.map(u=>new Promise(ok=>execFile('curl',['-sL','-w','\n%{http_code}',u],{maxBuffer:5e7},(e,o)=>{const c=o.trim().split('\n').pop();if(c!='200')console.log('PROBLEM',c,u);if(/please login or signup/i.test(o))login.push(u);ok()})))).then(()=>{fs.writeFileSync('login.json',JSON.stringify(login.sort(),null,1));console.log(urls.length+' links, '+login.length+' ask for a login')});
