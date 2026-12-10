// QA for the retention kit (A1 desk, A2 SM-2 + rescue, A3 roleplay + tooltips, A4 vault + diagnostic + backup).
// Serve app/ first:  (cd app && python3 -m http.server 8777 &)   then:  node qa/retention-qa.cjs
const {chromium}=require('playwright');const fs=require('fs');
const URL_='http://localhost:8777/index.html';
const PRESETS=['atelier-rose','atelier-nuit','vanilla-rose','mint-chocolate','sage-garden','lavender-mist','cherry-planner','buttercup-sky','espresso-night','pine-winter'];
let bad=0;const chk=(n,c,x)=>{if(!c)bad++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' '+JSON.stringify(x):''))};
const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
async function contrast(p,sel){return p.evaluate(sel=>{const el=document.querySelector(sel);if(!el)return null;const cs=getComputedStyle(el);const parse=s=>{const m=s.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0]};
 let fg=parse(cs.color),bg=[255,255,255,1];let n=el;const stack=[];while(n&&n.nodeType===1){stack.push(parse(getComputedStyle(n).backgroundColor));n=n.parentElement}
 let out=[255,255,255];for(let i=stack.length-1;i>=0;i--){const c=stack[i],a=c.length>3?c[3]:1;if(a>0)out=out.map((v,k)=>Math.round(c[k]*a+v*(1-a)))}
 return {fg:fg.slice(0,3),bg:out}},sel).then(r=>r?{r:Math.round(ratio(r.fg,r.bg)*100)/100}:null)}
(async()=>{const b=await chromium.launch();
 const newPage=async(w,h,init,preset)=>{const ctx=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::/.test(m.text()))p.errs.push(m.text())});
  await p.addInitScript(([i,pr])=>{if(!localStorage.getItem('__q')){localStorage.setItem('__q','1');localStorage.setItem('af-lang','en');if(pr)localStorage.setItem('af-set',JSON.stringify({theme:pr,ts:1}));if(i)for(const k in i)localStorage.setItem(k,JSON.stringify(i[k]))}},[init,preset]);return p};
 // ---- SM-2 maths
 let p=await newPage(1280,900);await p.goto(URL_+'#progres');await p.waitForTimeout(1500);
 const sm=await p.evaluate(()=>{const a=[];const r=q=>{const s=afSm2('t1',q);a.push([s.n,s.iv,s.ef,s.lapses])};r(4);r(4);r(4);r(1);return a});
 chk('SM-2 intervals 1,6,15 then lapse resets',JSON.stringify(sm.map(x=>x[1]))==='[1,6,15,1]'&&sm[3][3]===1&&sm[3][2]<2.5,sm);
 // ---- home: desk + rescue
 chk('rescue button on home',await p.locator('[data-act=rt_rescue]').count()===1);
 chk('desk svg + 6 chips',await p.locator('.rt-desk .rt-svg').count()===1&&await p.locator('.rt-chips button').count()===6);
 chk('fresh desk not dusty',await p.locator('.rt-desk.dusty').count()===0);
 // rescue sprint: 5 questions, answer correctly (read answer from session) and wrongly
 await p.click('[data-act=rt_rescue]');await p.waitForSelector('#rtov');
 chk('overlay is a labelled modal dialog',await p.$eval('#rtov',e=>e.getAttribute('role')==='dialog'&&e.getAttribute('aria-modal')==='true'&&!!e.getAttribute('aria-label')));
 const kinds=[];
 for(let i=0;i<5;i++){const q=await p.evaluate(()=>{const s=afRetBackup.session(),q=s.qs[s.i];return {k:q.kind,a:q.answer,t:q.tokens}});kinds.push(q.k);
  if(q.k==='scramble'){for(const w of q.a.split(/\s+/)){const idx=await p.evaluate(([w])=>{const s=afRetBackup.session(),q=s.qs[s.i];for(let j=0;j<q.tokens.length;j++){if(q.tokens[j]===w&&!s.pick.includes(j))return j}return -1},[w]);await p.click('[data-act=rt_tok][data-i="'+idx+'"]')}}
  else if(q.k==='reveal'){await p.click('[data-act=rt_rev]');await p.click('[data-act=rt_self][data-v=ok]')}
  else{await p.fill('#rt-in',i===0?'zzzz':q.a)}
  if(q.k!=='reveal')await p.click('[data-act=rt_chk]');
  await p.waitForSelector('.rt-fb');await p.click('[data-act=rt_next]')}
 await p.waitForSelector('.rt-end');chk('sprint ends with summary',/\/ 5/.test(await p.textContent('.rt-end .big')),kinds);
 const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('af-ret-v1')));
 chk('sprint stored SM-2 data + a vault entry for the wrong answer + lastReview',Object.keys(st.sm).length>=5&&st.vault.length>=1&&st.lastReview>0,{sm:Object.keys(st.sm).length,vault:st.vault.length});
 chk('mixed active-recall kinds (cloze/scramble/type)',new Set(kinds).size>=2&&kinds.includes('cloze'),kinds);
 await p.keyboard.press('Escape');chk('Esc closes overlay',await p.locator('#rtov').count()===0);
 // ---- persistence + unlocks
 await p.reload();await p.waitForTimeout(1500);const st2=await p.evaluate(()=>JSON.parse(localStorage.getItem('af-ret-v1')));chk('state persists after reload',Object.keys(st2.sm).length===Object.keys(st.sm).length);
 // ---- dust + restoration (no item wipe)
 let ids=[];for(let i=0;i<14;i++)ids.push('x'+i);
 const sm0={};ids.forEach(i=>sm0[i]={ef:2.5,n:3,iv:20,due:Date.now()+1e9,lapses:0,seen:3});
 await p.close();p=await newPage(1280,900,{'af-ret-v1':{v:1,created:Date.now()-20*864e5,sm:sm0,vault:[],hist:{},diag:{},snap:{},lastReview:Date.now()-6*864e5,swept:0,rp:{}}});
 await p.goto(URL_+'#progres');await p.waitForTimeout(1500);
 chk('dust after >3 days',await p.locator('.rt-desk.dusty').count()===1&&await p.locator('.rt-dust circle').count()>0);
 const un1=await p.locator('.rt-chips button.on').count();chk('lamp unlocked at 14 mastered cards, items kept while dusty',un1===1,un1);
 await p.screenshot({path:'qa/ret-desk-dusty-1280.png'});
 await p.click('[data-act=rt_rescue]');await p.waitForSelector('#rtov');
 for(let i=0;i<5;i++){const q=await p.evaluate(()=>{const s=afRetBackup.session(),q=s.qs[s.i];return {k:q.kind,a:q.answer}});
  if(q.k==='scramble'){for(const w of q.a.split(/\s+/)){const idx=await p.evaluate(([w])=>{const s=afRetBackup.session(),q=s.qs[s.i];for(let j=0;j<q.tokens.length;j++){if(q.tokens[j]===w&&!s.pick.includes(j))return j}return -1},[w]);await p.click('[data-act=rt_tok][data-i="'+idx+'"]')}}
  else if(q.k==='reveal'){await p.click('[data-act=rt_rev]');await p.click('[data-act=rt_self][data-v=ok]')}else await p.fill('#rt-in',q.a);
  if(q.k!=='reveal')await p.click('[data-act=rt_chk]');await p.waitForSelector('.rt-fb');await p.click('[data-act=rt_next]')}
 await p.waitForSelector('.rt-end');await p.click('[data-act=rt_close]');await p.waitForTimeout(500);
 chk('one quick session sweeps the dust, nothing unlocked is lost',await p.locator('.rt-desk.dusty').count()===0&&await p.locator('.rt-chips button.on').count()===un1);
 // ---- vault capture hooks
 const cap=await p.evaluate(()=>{const g=GR[0].id;mark('gr:'+g+':0',false);const r=JSON.parse(localStorage.getItem('af-ret-v1'));return r.vault.filter(v=>v.src==='gr').length});chk('mark(false) lands in the vault with a tag',cap===1);
 await p.evaluate(()=>{FS.q=[FC[0],FC[1]].map(c=>Object.assign({_r:0},c));FS.i=0;FS.res='no';FS.typed='zz';fcGrade(false)});
 chk('Leitner miss lands in vault + SM-2',await p.evaluate(()=>{const r=JSON.parse(localStorage.getItem('af-ret-v1'));return r.vault.some(v=>v.src==='fc'&&v.typed==='zz')&&!!r.sm[FC[0].id]}));
 // ---- vault page + diagnostic
 await p.goto(URL_+'#vault');await p.waitForTimeout(1200);
 chk('vault page lists items, filters and chart',await p.locator('.rt-list li').count()>=2&&await p.locator('.rt-chips2 button').count()>=6&&await p.locator('.rt-chart svg').count()===1);
 chk('chart has a data table fallback',await p.locator('.rt-chart details table tbody tr').count()===8);
 await p.selectOption('.rt-tagsel >> nth=0','spell');chk('manual re-tag persists',await p.evaluate(()=>JSON.parse(localStorage.getItem('af-ret-v1')).vault.some(v=>v.tag==='spell')));
 await p.click('[data-act=rt_diag]');await p.waitForSelector('#rtov');let n=0;
 while(await p.locator('.rt-end').count()===0&&n<12){n++;const q=await p.evaluate(()=>{const s=afRetBackup.session(),q=s.qs[s.i];return{k:q.kind,a:q.answer}});
  if(q.k==='reveal'){await p.click('[data-act=rt_rev]');await p.click('[data-act=rt_self][data-v=no]')}else{await p.fill('#rt-in',q.a);await p.click('[data-act=rt_chk]')}
  await p.waitForSelector('.rt-fb');await p.click('[data-act=rt_next]')}
 await p.waitForSelector('.rt-end');const dg=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('af-ret-v1')).diag));chk('weekly diagnostic saved (max 10 questions, from the vault)',dg.length===1&&dg[0].n<=10&&dg[0].n>=1,dg[0]&&dg[0].n);
 await p.keyboard.press('Escape');
 // ---- backup + restore
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=rt_export]')]);const path=await dl.path();const bk=JSON.parse(fs.readFileSync(path,'utf8'));
 chk('JSON backup has app tag, retention state',bk.app==='atelier-francais'&&bk.kind==='retention-backup'&&bk.ret.vault.length>=2,Object.keys(bk));
 const p2=await newPage(1280,900);p2.on('dialog',d=>d.accept());await p2.goto(URL_+'#vault');await p2.waitForTimeout(1200);
 await Promise.all([p2.waitForEvent('load'),p2.setInputFiles('#rt-file',path)]);await p2.waitForTimeout(1500);
 chk('restore brings the vault back',await p2.evaluate(()=>JSON.parse(localStorage.getItem('af-ret-v1')).vault.length)===bk.ret.vault.length);
 await p2.setInputFiles('#rt-file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});await p2.waitForTimeout(500);chk('invalid backup rejected',await p2.evaluate(()=>JSON.parse(localStorage.getItem('af-ret-v1')).vault.length)===bk.ret.vault.length);
 // ---- roleplay + tooltips
 await p.goto(URL_+'#salon');await p.waitForTimeout(1200);chk('Salon has the roleplay card',await p.locator('.rt-rpcard').count()===1);
 await p.click('.rt-rpcard [data-act=rt_rp]');await p.click('[data-act=rt_rps][data-id=job]');
 for(let i=0;i<3;i++){const j=await p.evaluate(()=>{const r=afRetBackup.rp();return r.s.steps[r.i].o.findIndex(o=>o.ok)});await p.click('[data-act=rt_rpc][data-j="'+j+'"]');await p.waitForSelector('.rt-fb');
  if(i===1){await p.click('.rt-b .rt-g >> nth=0');chk('1-click grammar tooltip opens',await p.locator('.rt-tip').count()===1&&/Subjonctif|relatif|connecteur|connector/i.test(await p.textContent('.rt-tip')));await p.keyboard.press('Escape');chk('Esc closes tooltip only',await p.locator('.rt-tip').count()===0&&await p.locator('#rtov').count()===1)}
  await p.click('[data-act=rt_rpn]')}
 await p.fill('#rt-fw','Il faut que je progresse ; cependant, le poste pour lequel je postule me motive.');await p.click('[data-act=rt_rpf]');await p.waitForSelector('.rt-fb ul');
 chk('free-write detects 3 structures',(await p.locator('.rt-fb ul li').allTextContents()).every(t=>t.startsWith('✓')));
 await p.keyboard.press('Escape');
 // Minou chat highlight
 const hlc=await p.evaluate(()=>{CUR='minou';CHATS.minou.msgs.push({r:'assistant',c:'Bien que tu sois fatigué, il faut que tu révises ; en effet, le projet auquel tu penses compte.'});chatDraw();return document.querySelectorAll('#msgs .rt-g').length});
 chk('Minou replies get highlighted structures',hlc>=3,hlc);
 chk('roleplay link in Minou dock',await p.locator('#dm [data-act=rt_rp]').count()===1);
 chk('no page errors (desktop)',p.errs.length===0,p.errs);
 // ---- presets: screenshots + contrast + no overflow, desktop and mobile
 for(const vp of [[1280,900,'1280'],[390,844,'390']])for(const pr of PRESETS){
  const q=await newPage(vp[0],vp[1],{'af-ret-v1':{v:1,created:Date.now()-9*864e5,sm:sm0,vault:[{id:'a',ts:1,last:1,front:'Je ___ (aller)',back:'vais',hint:'',ex:'',typed:'vas',src:'gr',tag:'conj',cnt:2,streak:0,fixed:false,cid:'',mode:'type'}],hist:{},diag:{},snap:{},lastReview:Date.now()-5*864e5,swept:0,rp:{}}},pr);
  await q.goto(URL_+'#progres');await q.waitForTimeout(1300);
  const ov=await q.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);const cs={};
  const pr2=await q.evaluate(()=>{const c=getComputedStyle(document.documentElement),g=k=>{const d=document.createElement('i');d.style.color=c.getPropertyValue(k);document.body.appendChild(d);const v=getComputedStyle(d).color.match(/[\d.]+/g).map(Number);d.remove();return v};return {on:g('--on'),rose:g('--rose'),rd:g('--rose-d')}});cs['.pri on rose']={r:Math.round(Math.min(ratio(pr2.on,pr2.rose),ratio(pr2.on,pr2.rd))*100)/100};const sc=await q.evaluate(()=>getComputedStyle(document.querySelector('.rt-rescue .rt-big small')).color===getComputedStyle(document.querySelector('.rt-rescue .rt-big')).color);if(!sc)cs['small colour']={r:0};
  for(const s of ['.rt-dustmsg','.rt-sc','.rt-chips button.on'])cs[s]=await contrast(q,s);
  await q.screenshot({path:`qa/ret-${vp[2]}-${pr}.png`});
  await q.click('[data-act=rt_rp]');await q.click('[data-act=rt_rps][data-id=opinion]');await q.click('[data-act=rt_rpc][data-j="0"]').catch(()=>{});await q.waitForSelector('.rt-opts, .rt-fb');
  for(const s of ['.rt-b.mi','.rt-opts button','.rt-g','.rt-fb'])cs[s]=await contrast(q,s);
  if(await q.locator('.rt-b.me').count())cs['.rt-b.me']=await contrast(q,'.rt-b.me');
  await q.click('.rt-g >> nth=0').catch(()=>{});if(await q.locator('.rt-tip').count())cs['.rt-tip']=await contrast(q,'.rt-tip');
  await q.screenshot({path:`qa/ret-rp-${vp[2]}-${pr}.png`});
  const low=Object.entries(cs).filter(([k,v])=>v&&v.r<4.5);
  chk(`${vp[2]} ${pr}: no horizontal overflow, text contrast >= 4.5`,ov&&low.length===0&&q.errs.length===0,{overflow:!ov,low,errs:q.errs});
  await q.context().close()}
 await b.close();process.exit(bad?1:0)})();
