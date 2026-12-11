// Two-device QA for syncing the review schedule (r:) and Mistake Vault (v:). No browser needed: runs the real "Cloud sync"
// block from app/index.html and app/lib/retention.js in Node vm contexts with small stubs, against the real /api/sync.
// Start first (same stack as qa/sync-qa.cjs):
//   python3 qa/upstash_mock.py 8790 &
//   UPSTASH_REDIS_REST_URL=http://127.0.0.1:8790 UPSTASH_REDIS_REST_TOKEN=testtoken python3 scripts/edge_tts_server.py --mock --port 8787 &
//   node qa/ret-sync-qa.cjs
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..'),SRV=process.env.AF_SRV||'http://localhost:8787';
const html=fs.readFileSync(path.join(ROOT,'app/index.html'),'utf8');
const a=html.indexOf('/* Cloud sync (Upstash'),b=html.indexOf('window.afSync=',a),c=html.indexOf('})();',b)+5;
const SYNC_SRC=html.slice(a,c);
const RET_SRC=fs.readFileSync(path.join(ROOT,'app/lib/retention.js'),'utf8');
let bad=0;const chk=(n,ok,x)=>{if(!ok)bad++;console.log((ok?'PASS':'FAIL')+' '+n+(x!==undefined?' '+JSON.stringify(x):''))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CODE='qa'+Math.random().toString(36).slice(2,12)+'synctest';
function stub(){const f=function(){return p};const p=new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='then'?undefined:p,set:()=>true,apply:()=>p});return p}
function device(name,store,{retention=true}={}){
 const ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
 const pushes=[];
 const doc=stub();
 const ctx={console,setTimeout,clearTimeout,setInterval:()=>0,clearInterval:()=>{},performance:{now:()=>1e7},crypto:require('crypto').webcrypto,
  localStorage:ls,document:Object.assign(Object.create(null),{addEventListener(){},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],
   createElement:()=>stub(),head:stub(),body:stub(),hidden:false}),
  location:{hash:''},addEventListener(){},navigator:{},confirm:()=>true,
  fetch:(u,o)=>{if(o&&o.body){try{const it=JSON.parse(o.body).items||{};if(Object.keys(it).length)pushes.push(it)}catch(e){}}return fetch(SRV+u,o)},
  esc:s=>String(s),L3:(vi,en)=>en,toast(){},hsh:s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)},
  ACT:{},S:{},FC:[],TN:{},curTab:()=>'home',show(){},navRedraw(){},mark(){},fcGrade(){},vProg(){},vSalon(){},chatDraw(){},renderMsgs(){},$:()=>null,
  save(){},afDlg(){}};
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(SYNC_SRC,ctx,{filename:'index.html#cloud-sync'});
 if(retention)vm.runInContext(RET_SRC,ctx,{filename:'retention.js'});
 const run=async()=>{await vm.runInContext('afSync.run()',ctx);for(let i=0;i<40&&ctx.afSync.state()==='sync';i++)await sleep(50);return ctx.afSync.state()};
 return {name,ctx,store,pushes,run,R:()=>ctx.afRetBackup&&ctx.afRetBackup.state()};
}
const H=3600e3,now=Date.now();
const vEntry=(id,o)=>Object.assign({id,ts:now-5*H,last:now-5*H,front:'Quel ___ !',back:'beau|bel',hint:'',ex:'',typed:'beau',src:'gr',tag:'art',cnt:1,streak:0,fixed:false,cid:'',mode:'type'},o);
(async()=>{
 const join=JSON.stringify({code:CODE,since:0,last:0});
 // Device A (MacBook): has a review history and two vault entries
 const sA={'af-sync':join,'af-ret-v1':JSON.stringify({v:1,sm:{'lx:aa1':{ef:2.6,n:2,iv:6,due:now+6*864e5,lapses:0,seen:2,last:now-2*H},'i3:b':{ef:2.5,n:1,iv:1,due:now,lapses:0,seen:1,last:now-9*H}},
  vault:[vEntry('va1'),vEntry('va2',{front:'Ils ___ (venir)',back:'viennent',tag:'conj',src:'vb'})],hist:{},diag:{},snap:{},rp:{}})};
 // Device B (iPad): older review of lx:aa1 (made before A's), one entry of its own, a newer review of i3:b
 const sB={'af-sync':join,'af-ret-v1':JSON.stringify({v:1,sm:{'lx:aa1':{ef:2.5,n:1,iv:1,due:now,lapses:0,seen:1,last:now-6*H},'i3:b':{ef:2.36,n:0,iv:1,due:now+6e5,lapses:1,seen:2,last:now-1*H}},
  vault:[vEntry('vb1',{front:'la ___ (librairie / bibliothèque)',back:'bibliothèque',tag:'ff'})],hist:{},diag:{},snap:{},rp:{}})};
 const A=device('A',sA);chk('A connects and syncs',await A.run()==='ok');
 chk('A pushed review + vault items',A.pushes.length>0&&Object.keys(A.pushes[0]).some(k=>k.startsWith('r:'))&&Object.keys(A.pushes[0]).some(k=>k.startsWith('v:')),A.pushes.map(p=>Object.keys(p)));
 const B=device('B',sB);chk('B joins and syncs',await B.run()==='ok');await B.run();
 let r=B.R();
 chk('B got A\'s newer review of lx:aa1',r.sm['lx:aa1'].last===now-2*H&&r.sm['lx:aa1'].iv===6,r.sm['lx:aa1']);
 chk('B kept its own newer review of i3:b',r.sm['i3:b'].last===now-1*H&&r.sm['i3:b'].lapses===1,r.sm['i3:b']);
 chk('B has all three vault entries',['va1','va2','vb1'].every(id=>r.vault.some(v=>v.id===id)),r.vault.map(v=>v.id));
 await A.run();r=A.R();
 chk('A got B\'s vault entry',r.vault.some(v=>v.id==='vb1'&&v.tag==='ff'),r.vault.map(v=>v.id));
 chk('A got B\'s newer review of i3:b',r.sm['i3:b'].last===now-1*H,r.sm['i3:b']);
 chk('saved to localStorage on A',JSON.parse(sA['af-ret-v1']).vault.some(v=>v.id==='vb1'));
 // Settled: nothing pushes again
 A.pushes.length=0;B.pushes.length=0;await A.run();await B.run();
 chk('no echo pushes when nothing changed',A.pushes.length===0&&B.pushes.length===0,[A.pushes,B.pushes]);
 // Review on A -> B
 vm.runInContext("afSm2('lx:aa1',5)",A.ctx);await A.run();await B.run();
 chk('new review on A reaches B',B.R().sm['lx:aa1'].n===3&&B.R().sm['lx:aa1'].iv===A.R().sm['lx:aa1'].iv,B.R().sm['lx:aa1']);
 // Tag edit on B -> A (tag change bumps mt)
 vm.runInContext("(()=>{const v=afRetBackup.state().vault.find(x=>x.id==='va1');v.tag='spell';v.mt=Date.now();afRetSync.done()})()",B.ctx);await sleep(5);await B.run();await A.run();
 chk('tag change on B reaches A',A.R().vault.find(v=>v.id==='va1').tag==='spell');
 // Offline conflict: B makes an OLDER change to va2 that arrives after A's newer one -> A's wins on both
 vm.runInContext("(()=>{const v=afRetBackup.state().vault.find(x=>x.id==='va2');v.cnt=5;v.last=Date.now();afRetSync.done()})()",A.ctx);await A.run();
 vm.runInContext(`(()=>{const v=afRetBackup.state().vault.find(x=>x.id==='va2');v.cnt=2;v.last=${now-3*H};v.mt=${now-3*H};afRetSync.done()})()`,B.ctx);await B.run();await B.run();await A.run();
 chk('older offline edit loses to newer one (B takes A\'s)',B.R().vault.find(v=>v.id==='va2').cnt===5,B.R().vault.find(v=>v.id==='va2'));
 chk('older offline edit did not overwrite A',A.R().vault.find(v=>v.id==='va2').cnt===5);
 // Delete on A -> gone on B
 vm.runInContext("(()=>{const R=afRetBackup.state();R.vault=R.vault.filter(v=>v.id!=='vb1');afRetSync.done()})()",A.ctx);
 await A.run();await B.run();
 chk('deleting a vault entry on A removes it on B',!B.R().vault.some(v=>v.id==='vb1'),B.R().vault.map(v=>v.id));
 // A page where the retention kit did not load must not send deletes for review/vault items
 const sC=JSON.parse(JSON.stringify(sB));const C=device('C',sC,{retention:false});C.pushes.length=0;await C.run();
 const dels=C.pushes.flatMap(p=>Object.keys(p).filter(k=>/^[rv]:/.test(k)));
 chk('no review/vault deletes when the retention kit is missing',dels.length===0,dels);
 await B.run();chk('B still has its data after C ran',B.R().vault.length===2&&!!B.R().sm['lx:aa1'],B.R().vault.map(v=>v.id));
 // Unusual card ids are hashed into a safe key and still round-trip
 vm.runInContext("afSm2('g:c:é ü/odd id',4)",A.ctx);await A.run();await B.run();
 chk('odd card id syncs through a hashed key',!!B.R().sm['g:c:é ü/odd id']);
 A.pushes.length=0;B.pushes.length=0;await A.run();await B.run();
 chk('still no echo after all of the above',A.pushes.length===0&&B.pushes.length===0,[A.pushes.map(Object.keys),B.pushes.map(Object.keys)]);
 console.log(bad?`\n${bad} FAILED`:'\nall passed');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
