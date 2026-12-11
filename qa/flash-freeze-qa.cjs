// Regression: opening the Smart Flashcards tab must not freeze with many analysed songs/music cards.
// Serve app/ first: (cd app && python3 -m http.server 8777 &)  then: node qa/flash-freeze-qa.cjs
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8777/index.html');await p.waitForTimeout(1500);
const N=400,NS=40,words=['maison','voiture','amour','toujours','jamais','cœur','nuit','lumière','ciel','rêve','danser','partir','rester','larmes','soleil'];
const w=i=>words[i%15]+(i>14?'x'+i:'');
await p.evaluate(({N,NS,w2})=>{const words=w2,w=i=>words[i%15]+(i>14?'x'+i:'');
 AFM.MS.songs=Array.from({length:NS},(_,s)=>({id:'s'+s,title:'Song '+s,artist:'A',lines:Array.from({length:70},(_,i)=>'Je veux '+w(i+s)+' et puis encore une ligne de paroles numéro '+i),an:{tr:[]}}));
 S.mus={s:Array.from({length:N},(_,i)=>({fr:'phrase '+w(i)+' unique'+i,vi:'x',vd:'ex',src:'Song',sid:'s'+(i%NS)})),b:Array.from({length:N},(_,i)=>({fr:'mot'+i+'zz',vi:'x',sid:'s0'})),g:[]};
 S.mzc=Array.from({length:N},(_,i)=>({f:'terme '+w(i*3)+i,v:'x',x:'',src:'',d:'mz',g:'Từ'}))},{N,NS,w2:words});
const ms=await p.evaluate(()=>{const t=performance.now();window.vFlash();return performance.now()-t});
const ok=ms<1200&&!errs.length&&await p.locator('.sf-it').count()>0;
console.log((ok?'PASS':'FAIL')+' open flash tab with 800 music cards x 40 songs: '+Math.round(ms)+' ms',errs);
await b.close();process.exit(ok?0:1)})()
