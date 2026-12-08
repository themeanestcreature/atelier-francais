// QA for the neural TTS engine. Start first:  python3 scripts/edge_tts_server.py --mock --port 8787
// and (for the fallback test) a plain static server:  cd app && python3 -m http.server 8777
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let ok=true;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' '+JSON.stringify(x):''));if(!c)ok=false};
// 1) proxy reachable
let ctx=await b.newContext({viewport:{width:1280,height:900}}),p=await ctx.newPage();const errs=[],reqs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(r.url().includes('/tts?'))reqs.push(new URL(r.url()).searchParams)});
await p.goto('http://localhost:8787/index.html#flash');await p.waitForTimeout(1800);
chk('voice select on flashcards',await p.locator('select[data-afv]').count()===1);
chk('3 voices, Henri default',await p.$$eval('select[data-afv] option',o=>o.length===3&&o[0].selected&&/Henri/.test(o[0].textContent)));
await p.click('[data-act=sf_say][data-w=f]');await p.waitForTimeout(700);
chk('request params Henri',reqs[0]&&reqs[0].get('voice')==='fr-FR-HenriNeural'&&reqs[0].get('pitch')==='-14Hz'&&reqs[0].get('rate')==='+10%',reqs[0]&&Object.fromEntries(reqs[0]));
chk('status Edge',/Edge/.test(await p.textContent('.af-eng')));
await p.click('[data-act=sf_say][data-w=f]');await p.waitForTimeout(500);chk('replay served from cache (no 2nd request)',reqs.length===1,reqs.length);
await p.click('[data-act=af_spd]');await p.click('[data-act=sf_say][data-w=f]');await p.waitForTimeout(700);
chk('0.85x rate = -6% (1.10*0.85-1 = -6.5%)',reqs[1]&&reqs[1].get('rate')==='-6%',reqs[1]&&reqs[1].get('rate'));
await p.selectOption('select[data-afv]','remy');await p.waitForTimeout(700);
chk('Remy params',reqs.at(-1).get('voice')==='fr-FR-RemyMultilingualNeural'&&reqs.at(-1).get('pitch')==='-10Hz'&&reqs.at(-1).get('rate')==='-8%',Object.fromEntries(reqs.at(-1)));
await p.selectOption('select[data-afv]','antoine');await p.waitForTimeout(700);
chk('Antoine params',reqs.at(-1).get('voice')==='fr-CA-AntoineNeural'&&reqs.at(-1).get('pitch')==='-12Hz',Object.fromEntries(reqs.at(-1)));
await p.reload();await p.waitForTimeout(1500);chk('voice+speed persisted',await p.$eval('select[data-afv]',s=>s.value)==='antoine'&&/0\.85/.test(await p.textContent('[data-act=af_spd]')));
// verb page 🔊 uses engine + toggle + voice bar
const n0=reqs.length;await p.goto('http://localhost:8787/index.html#verbes');await p.waitForTimeout(1200);await p.evaluate(()=>openVerb('parler'));await p.waitForTimeout(600);
chk('verb page has speed toggle + voice bar',await p.locator('[data-act=say] + .af-spd').count()>=1&&await p.locator('[data-afv]').count()===1);
await p.click('[data-act=say]');await p.waitForTimeout(700);chk('verb 🔊 hits proxy',reqs.length>n0);
chk('no page errors (proxy)',errs.length===0,errs);
// 2) no proxy -> local fallback voice, pitch .82 rate 1.08
ctx=await b.newContext({viewport:{width:390,height:844}});p=await ctx.newPage();const e2=[];p.on('pageerror',e=>e2.push(e.message));
await p.addInitScript(()=>{window.__u=[];const v=[{name:'Microsoft Julie',lang:'fr-FR',localService:true},{name:'Microsoft Paul',lang:'fr-FR',localService:true},{name:'Google français',lang:'fr-FR',localService:false}];
 window.SpeechSynthesisUtterance=class{constructor(x){this.text=x}};const S=window.speechSynthesis;S.getVoices=()=>v;S.speak=u=>window.__u.push({lang:u.lang,pitch:u.pitch,rate:u.rate,voice:u.voice&&u.voice.name,text:u.text});S.cancel=()=>{}});
await p.goto('http://localhost:8777/index.html#flash');await p.waitForTimeout(1800);
await p.click('[data-act=sf_say][data-w=f]');await p.waitForTimeout(600);
const u=await p.evaluate(()=>window.__u[0]);chk('fallback: male fr-FR local voice, pitch .82, rate 1.08',u&&u.voice==='Microsoft Paul'&&u.pitch===.82&&Math.abs(u.rate-1.08)<1e-6&&u.lang==='fr-FR',u);
chk('fallback status shown',/Device|thiết bị|appareil/i.test(await p.textContent('.af-eng')));
await p.click('[data-act=af_spd]');await p.click('[data-act=sf_say][data-w=f]');await p.waitForTimeout(400);
const u2=await p.evaluate(()=>window.__u[1]);chk('fallback 0.85x rate',u2&&Math.abs(u2.rate-1.08*.85)<1e-6,u2);
await p.screenshot({path:'qa/tts-mobile.png'});chk('no page errors (fallback)',e2.length===0,e2);
await b.close();process.exit(ok?0:1)})();
