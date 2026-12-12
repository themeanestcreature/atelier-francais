// QA: Vietnamese diacritics guard for decorative fonts.
// Serve app/ first:  (cd app && python3 -m http.server 8777 &)   then:  node qa/vi-font-qa.cjs [outprefix]
const {chromium}=require('playwright');
const URL_='http://localhost:8777/index.html';const OUT=process.argv[2]||'qa/vi-font';
let bad=0;const chk=(n,c,x)=>{if(!c)bad++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' '+JSON.stringify(x):''))};
const TABS=['progres','verbes','grammaire','exercices','flash','ecoute','ecriture','thi','salon','musique','beaux','reglages'];
(async()=>{const b=await chromium.launch();
 for(const [w,h] of [[1280,900],[390,844]]){
  const ctx=await b.newContext({viewport:{width:w,height:h}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{if(!localStorage.getItem('__q')){localStorage.setItem('__q','1');localStorage.setItem('af-lang','vi')}});
  await p.goto(URL_+'#progres');await p.waitForTimeout(2500);
  let swapped=0,leaks=[];
  for(const t of TABS){
   await p.evaluate(t=>{try{show(t)}catch(e){location.hash=t}},t);await p.waitForTimeout(700);
   const r=await p.evaluate(()=>{const out={sw:0,bad:[]};
    document.querySelectorAll('[data-afvi]').forEach(el=>{out.sw++;const ff=getComputedStyle(el).fontFamily;if(!/Fraunces|Dancing Script|Great Vibes|Cormorant Garamond/.test(ff))out.bad.push('notswapped:'+ff.slice(0,40))});
    return out});
   swapped+=r.sw;leaks.push(...r.bad.map(x=>t+':'+x));
   if(w===1280&&['progres','grammaire','reglages'].includes(t))await p.screenshot({path:`${OUT}-${t}-${w}.png`});
  }
  // leak check: any guarded element whose own font lacks a char it shows
  const leak=await p.evaluate(()=>{const L=[];document.querySelectorAll('.logo,.sub,.fx,.af-disp,.af-num,#nav button,#v button,.hdr-r button').forEach(el=>{if(el.dataset.afvi)return;const ff=getComputedStyle(el).fontFamily;if(/Kuigaf|Maisty|Marline|Centralwell|Milven|Gasdrifo|Grenouille/.test(ff)&&/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữự]/i.test(el.textContent))L.push(el.tagName+':'+el.textContent.trim().slice(0,30))});return L});
  await p.evaluate(()=>show('progres'));await p.waitForTimeout(800);await p.screenshot({path:`${OUT}-home-${w}.png`});
  chk(`${w}: some elements swapped`,swapped>0,swapped);
  chk(`${w}: swapped elements use a Vietnamese-capable font`,leaks.length===0,leaks.slice(0,5));
  chk(`${w}: no decorative-font element left showing missing Vietnamese letters`,leak.length===0,leak.slice(0,8));
  chk(`${w}: no page errors`,errs.length===0,errs.slice(0,3));
  // French-only text must keep its decorative font
  const fr=await p.evaluate(()=>{const el=document.querySelector('.logo');return el?{t:el.textContent.trim(),ff:getComputedStyle(el).fontFamily,afvi:el.dataset.afvi||''}:null});
  chk(`${w}: logo "Atelier Français" keeps its own font`,fr&&!fr.afvi,fr);
  await ctx.close()}
 await b.close();console.log(bad?`${bad} FAIL`:'ALL PASS');process.exit(bad?1:0)})();
