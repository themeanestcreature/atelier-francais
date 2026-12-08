// Two-device sync QA. Start first:
//   python3 qa/upstash_mock.py 8790 &
//   UPSTASH_REDIS_REST_URL=http://127.0.0.1:8790 UPSTASH_REDIS_REST_TOKEN=testtoken python3 scripts/edge_tts_server.py --mock --port 8787 &
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let ok=true;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' '+JSON.stringify(x):''));if(!c)ok=false};
const U='http://localhost:8787/index.html#flash',errs=[];
const mk=async(vw,ua)=>{const c=await b.newContext({viewport:vw,userAgent:ua,hasTouch:!!ua});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(3300);return p};
const sync=async p=>{await p.evaluate(()=>afSync.run());await p.waitForFunction(()=>afSync.state()==='ok',null,{timeout:8000});await p.waitForTimeout(300);await p.evaluate(()=>afSync.run());await p.waitForTimeout(600)};
const A=await mk({width:1280,height:900}),B=await mk({width:390,height:844},'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1');
// --- A connects
await A.click('#sybtn');chk('sync dialog opens',await A.locator('[data-act=sy_new]').count()===1);
chk('server configured note hidden',await A.locator('#sycfg .sy-note').count()===0);
await A.click('[data-act=sy_new]');await A.waitForTimeout(500);const code=await A.evaluate(()=>afSync.code());chk('code generated xxxx-xxxx-xxxx-xxxx',/^([a-z0-9]{4}-){3}[a-z0-9]{4}$/.test(code),code);
chk('code hidden by default',/•/.test(await A.textContent('#sycode')));await A.click('[data-act=sy_show]');chk('code shown',(await A.textContent('#sycode'))===code);
await A.click('[data-act=sf_close]');
// A: custom card, status, voice
await A.click('[data-act=sf_new]');await A.fill('#sef','la gourmandise');await A.fill('#seb','tính ham ăn ngon');await A.fill('#sex','La gourmandise est un joli défaut.');await A.click('[data-act=sf_esave]');await A.waitForTimeout(400);
await A.click('[data-act=sf_deck][data-k=gram]');await A.click('[data-act=sf_mark][data-k=h]');
const gid=await A.evaluate(()=>Object.keys(AFFL.get().st)[0]);
await A.selectOption('select[data-afv]','remy');await A.waitForTimeout(500);
await sync(A);chk('A synced',await A.evaluate(()=>afSync.state())==='ok');
// --- B joins with the code
await B.click('#sybtn');await B.fill('#sycin',code);await B.click('[data-act=sy_join]');await B.waitForTimeout(600);await sync(B);await B.screenshot({path:'qa/sync-mobile-connected.png'});await B.click('[data-act=sf_close]');
const bs=await B.evaluate(()=>({cards:AFFL.get().custom.map(c=>c.f),st:AFFL.get().st,tts:JSON.parse(localStorage.getItem('af-tts'))}));
chk('B got custom card',bs.cards.includes('la gourmandise'),bs.cards);chk('B got Hard status',bs.st[gid]==='h',bs.st);chk('B got voice Rémy',bs.tts.v==='remy',bs.tts);
// --- B edits -> A
await B.evaluate(id=>{AFFL.get().st[id]='m';AFFL.get().custom=[];AFFL.persist()},gid);await sync(B);await sync(A);
const as=await A.evaluate(()=>({n:AFFL.get().custom.length,st:Object.values(AFFL.get().st)}));chk('B->A status Mastered + card deleted',as.n===0&&as.st.includes('m'),as);
// --- songs: A adds lyrics via manager
await A.click('[data-act=mm_open]');await A.fill('#mmt','Chanson Test');await A.fill('#mma','Artiste');await A.fill('#mml','[00:01.00]Je veux tenir à toi\n[00:05.00]On se retrouve ce soir');await A.click('[data-act=mm_save]');await A.waitForTimeout(900);
chk('song saved in manager list',await A.locator('.mm-row').count()===1&&/Chanson Test/.test(await A.textContent('.mm-row')));
await A.click('[data-act=sf_close]');await sync(A);await sync(B);
const bsong=await B.evaluate(()=>AFM.MS.songs.map(s=>({t:s.title,n:s.lines.length,ts:s.ts[0],blob:s.blob})));chk('B received song+lyrics (no audio file)',bsong.length===1&&bsong[0].n===2&&bsong[0].ts===1&&bsong[0].blob==null,bsong);
// --- analysis result on A (what Gemini would return) -> B Music Vocab
await A.evaluate(()=>{const s=AFM.MS.songs[0];const an={tom_tat:'',tr:[{fr:s.lines[0],vi:'Anh muốn giữ em',en:''},{fr:s.lines[1],vi:'Tối nay gặp lại',en:''}],tu_long:[],tu_vung:[{fr:'se retrouver',vi:'gặp lại nhau',vd:'Nous nous retrouvons demain.'}],cau_truc:[{mau:'tenir à',vi:'quý trọng',vd:'Je tiens à toi.'}],nghe:[],viet:[],beaux:[],salon:[],at:Date.now()};s.an=an;distribute(s,an);AFM.putSong(s)});
await sync(A);await sync(B);
const mc=await B.evaluate(()=>{const c=[];ACT.sf_deck({dataset:{k:'music'}});return[...document.querySelectorAll('.sf-it b')].map(x=>x.textContent)});chk('B Music Vocab auto-filled from A analysis',mc.includes('se retrouver')&&mc.includes('tenir à'),mc);
await B.screenshot({path:'qa/sync-mobile-music.png'});
// --- no echo: settled state pushes nothing
let pushed=0;B.on('request',r=>{if(r.url().includes('/api/sync')&&r.method()==='POST'){try{if(Object.keys(JSON.parse(r.postData()).items||{}).length)pushed++}catch(e){}}});await B.evaluate(()=>afSync.run());await B.waitForTimeout(1200);chk('no echo pushes when nothing changed',pushed===0,pushed);
// --- delete song on A -> B
await A.click('[data-act=mm_open]');A.once('dialog',d=>d.accept());await A.click('[data-act=mm_del]');await A.waitForTimeout(300);await A.click('[data-act=sf_close]');await sync(A);await sync(B);
chk('song deletion propagates',await B.evaluate(()=>AFM.MS.songs.length)===0&&await B.evaluate(()=>(S.mzc||[]).length)===0);
// --- wrong code sees nothing
const C=await mk({width:1024,height:768});await C.click('#sybtn');await C.fill('#sycin','zzzz-zzzz-zzzz-zzzz');await C.click('[data-act=sy_join]');await C.waitForTimeout(600);await sync(C);await C.click('[data-act=sf_close]');
chk('other code sees no data',await C.evaluate(()=>AFFL.get().custom.length===0&&Object.keys(AFFL.get().st).length===0));
// --- screenshots: mobile sync + manager, iPad flashcards
await B.click('#sybtn');await B.waitForTimeout(300);await B.screenshot({path:'qa/sync-mobile-dialog.png'});await B.click('[data-act=sf_close]');
await B.click('[data-act=mm_open]');await B.waitForTimeout(300);await B.screenshot({path:'qa/sync-mobile-songs.png'});await B.click('[data-act=sf_close]');
const D=await mk({width:820,height:1180},'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1');await D.screenshot({path:'qa/sync-ipad.png'});
chk('no overflow on iPhone/iPad width',!(await B.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))&&!(await D.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
chk('no page errors',errs.length===0,errs);
await b.close();process.exit(ok?0:1)})();
