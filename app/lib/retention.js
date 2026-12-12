/* Atelier Français — Retention kit (A1 desk, A2 SM-2 + 2-min rescue, A3 Minou micro-roleplay + grammar tooltips, A4 Mistake Vault + weekly diagnostic).
   Classic script loaded last (after every inline script). No network, no paid API. State: localStorage "af-ret-v1" (+ JSON export/import).
   Hooks (wrappers, original code untouched): mark, fcGrade, vProg, vSalon, chatDraw, renderMsgs, ACT.sf_mark, ACT.msck. */
(function(){
"use strict";
if(window.__afRet)return;window.__afRet=1;
const KEY="af-ret-v1";
const T=(vi,en,fr)=>esc(L3(vi,en,fr));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const wkOf=d=>{const x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return ymd(x)};
const DAY=864e5;
const nac=s=>String(s||"").split("").map(ch=>ch.normalize("NFD").replace(/[̀-ͯ]/g,"")).join("");

/* ---------------------------------------------------------------- state */
let R={v:1,created:Date.now(),sm:{},vault:[],hist:{},diag:{},snap:{},lastReview:0,swept:0,rp:{}};
try{const r=JSON.parse(localStorage.getItem(KEY)||"null");if(r&&typeof r==="object")R=Object.assign(R,r)}catch(e){}
["sm","hist","diag","snap","rp"].forEach(k=>{if(!R[k]||typeof R[k]!=="object"||Array.isArray(R[k]))R[k]={}});
if(!Array.isArray(R.vault))R.vault=[];
if(!R.hx||typeof R.hx!=="object"||Array.isArray(R.hx))R.hx={};
if(typeof R.dev!=="string"||!/^[a-z0-9]{6,12}$/.test(R.dev)){const a=new Uint8Array(6);try{crypto.getRandomValues(a)}catch(e){a.forEach((_,i)=>a[i]=Math.random()*256)}R.dev=[...a].map(x=>"abcdefghjkmnpqrstuvwxyz23456789"[x%31]).join("")+"0"}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(R));try{window.afSyncTouch&&afSyncTouch()}catch(x){}}catch(e){try{toast(L3("Không lưu được trên trình duyệt này","Could not save in this browser","Impossible d’enregistrer dans ce navigateur"))}catch(x){}}};

/* ---------------------------------------------------------------- SM-2 */
function hit(ok){const k=ymd(new Date()),h=R.hist[k]||(R.hist[k]={n:0,ok:0});h.n++;if(ok)h.ok++;h.t=Date.now()}
/* one day of answers, this device + the ones synced from your other devices */
function dayH(k){let n=0,ok=0;const a=R.hist[k];if(a){n+=a.n|0;ok+=a.ok|0}Object.keys(R.hx).forEach(d=>{const b=R.hx[d]&&R.hx[d][k];if(b){n+=b.n|0;ok+=b.ok|0}});return n?{n,ok}:null}
function sm2(id,q){const s=R.sm[id]||(R.sm[id]={ef:2.5,n:0,iv:0,due:0,lapses:0,seen:0}),now=Date.now();
 if(q>=3){s.iv=s.n===0?1:s.n===1?6:Math.max(1,Math.round(s.iv*s.ef));s.n++}else{s.n=0;s.iv=1;s.lapses++}
 s.ef=Math.max(1.3,Math.round((s.ef+.1-(5-q)*(.08+(5-q)*.02))*100)/100);s.seen++;s.last=now;s.due=q>=3?now+s.iv*DAY:now+6e5;
 hit(q>=3);persist();return s}
window.afSm2=sm2;
function masteredIds(){const set=new Set();
 Object.keys(R.sm).forEach(k=>{const s=R.sm[k];if(s.iv>=7&&s.n>=2)set.add(k)});
 try{const f=S.fc||{};Object.keys(f).forEach(k=>{if(f[k].b>=3)set.add(k)})}catch(e){}
 try{const st=(JSON.parse(localStorage.getItem("af-flash-v1")||"{}")).st||{};Object.keys(st).forEach(k=>{if(st[k]==="m")set.add(k)})}catch(e){}
 return set}
const lessonsDone=()=>{try{return Object.keys(S.done||{}).filter(k=>S.done[k]>0).length}catch(e){return 0}};
function snapshot(){const w=wkOf(new Date()),v=masteredIds().size;if(R.snap[w]!==v){R.snap[w]=v;(R.snapT||(R.snapT={}))[w]=Date.now()}}

/* ---------------------------------------------------------------- Mistake Vault */
const TAGS={art:["Giống / mạo từ","Gender / article","Genre / article"],conj:["Chia động từ","Conjugation","Conjugaison"],spell:["Chính tả","Spelling","Orthographe"],ff:["Từ dễ nhầm","False friend","Faux ami"],other:["Khác","Other","Autre"]};
const tagL=k=>L3.apply(null,TAGS[k]||TAGS.other);
const FAUX=/\b(actuellement|éventuellement|librairie|sensible|assister|déception|blesser|prétendre|location|sympathique|formidable|large|crayon|rester|achever|patron|collège|lecture|journée|coin|envie|baser|ancien|monnaie|travailler)\b/i;
const ART=/^(un|une|le|la|les|l['’]|des|du|de la|d['’])\s*/i;
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function classify(o){const back=String(o.back||"").split("|")[0].trim(),typed=String(o.typed||"").trim(),front=String(o.front||"");
 if(o.src==="vb")return"conj";
 if(typed&&back){const a=nac(back.toLowerCase()),b=nac(typed.toLowerCase());
  const ba=back.match(ART),ta=typed.match(ART);
  if(ba&&ta&&ba[1].toLowerCase()!==ta[1].toLowerCase()&&nac(back.replace(ART,"").toLowerCase())===nac(typed.replace(ART,"").toLowerCase()))return"art";
  if(ba&&!ta&&nac(back.replace(ART,"").toLowerCase())===b)return"art";
  if(a===b||(Math.max(a.length,b.length)>3&&lev(a,b)<=2))return"spell"}
 if(FAUX.test(back)||FAUX.test(front))return"ff";
 if(o.src==="ec")return"spell";
 if(o.topic&&/conjug|temps|passé|futur|subjonctif|imparfait|conditionnel|impératif|participe|accord du verbe/i.test(o.topic))return"conj";
 if(o.topic&&/article|genre|nom|déterminant|féminin|pluriel|partitif/i.test(o.topic))return"art";
 if(/^(un|une|le|la|les)\s/i.test(back)&&!typed)return"art";
 return"other"}
const VN=/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹý]/i;
function addMistake(o){if(!o||!o.back||!o.front)return;const id=hsh(String(o.src||"")+"|"+o.front+"|"+o.back),now=Date.now();
 let v=R.vault.find(x=>x.id===id);
 if(v){v.cnt++;v.last=now;v.streak=0;v.fixed=false;if(o.typed)v.typed=o.typed}
 else{R.vault.push(v={id,ts:now,last:now,front:String(o.front).slice(0,300),back:String(o.back).slice(0,200),hint:o.hint||"",ex:o.ex||"",typed:String(o.typed||"").slice(0,120),src:o.src||"x",
   tag:o.tag||classify(o),cnt:1,streak:0,fixed:false,cid:o.cid||"",mode:o.mode||(VN.test(o.back)?"reveal":"type")});if(R.vault.length>600)R.vault.splice(0,R.vault.length-600)}
 persist();return v}
function vaultOk(id){const v=R.vault.find(x=>x.id===id);if(!v)return;v.streak=(v.streak||0)+1;v.last=Date.now();if(v.streak>=2)v.fixed=true;persist()}

/* ---------------------------------------------------------------- hooks that feed the vault + SM-2 */
const _mark=window.mark;
window.mark=function(key,ok){if(!ok){try{captureMark(key)}catch(e){}}return _mark.apply(this,arguments)};
function captureMark(key){const p=key.split(":"),act=document.activeElement,typedEl=($("#pa")||$("#dt")||(act&&act.tagName==="INPUT"?act:null)),typed=typedEl?typedEl.value:"";
 if(p[0]==="gr"||p[0]==="vb"){const q=qFromKey(key);if(!q)return;
  addMistake({src:p[0],front:q.type==="vb"?q.inf+" → "+q.pron+" ___ ("+TN[q.t][0]+")":q.q,back:q.a.join("|"),typed,topic:q.topic?q.topic.fr:"",hint:q.n||""})}
 else if(p[0]==="ec"){const d=DICT[p.slice(1).join(":")];if(!d)return;addMistake({src:"ec",front:"🎧 "+L3("Chính tả","Dictation","Dictée")+" · "+d[0].split(/\s+/).slice(0,3).join(" ")+"…",back:d[0],typed,mode:"reveal"})}}
const _fcGrade=window.fcGrade;
window.fcGrade=function(ok){let c=null,res=null,typed="";try{c=FS.q[FS.i];res=FS.res;typed=FS.typed||""}catch(e){}
 if(c){try{sm2(c.id,ok?(res==="near"?3:4):1);if(!ok)addMistake({src:"fc",front:c.v,back:cleanFr(c.f),ex:c.x||"",typed,cid:c.id})}catch(e){}FS.typed=""}
 const r=_fcGrade.apply(this,arguments);
 try{if(FS.st==="end"){R.lastReview=Date.now();R.swept=Date.now();snapshot();persist()}}catch(e){}
 return r};

/* ---------------------------------------------------------------- A1: Atelier desk */
const DESK=[
 {id:"lamp",pts:10,n:["Đèn bàn cổ điển","Vintage lamp","Lampe vintage"]},
 {id:"cup",pts:30,n:["Tách espresso","Espresso cup","Tasse d’espresso"]},
 {id:"plant",pts:60,n:["Chậu monstera","Potted monstera","Monstera en pot"]},
 {id:"pen",pts:100,n:["Bút thư pháp","Calligraphy pen","Plume de calligraphie"]},
 {id:"books",pts:160,n:["Chồng tiểu thuyết Pháp","Stacked French novels","Pile de romans français"]},
 {id:"print",pts:240,n:["Tranh Paris đóng khung","Framed Paris print","Estampe de Paris encadrée"]}];
function deskState(){const cards=masteredIds().size,les=lessonsDone(),score=cards+les*10,ref=Math.max(R.lastReview||0,R.created||0),days=Math.floor((Date.now()-ref)/DAY);
 const un=DESK.filter(i=>score>=i.pts),next=DESK.find(i=>score<i.pts);
 return{cards,les,score,days,un:un.map(i=>i.id),next,dusty:days>3,dust:days>3?Math.min(3,1+Math.floor((days-4)/3)):0}}
function deskSVG(st){const U=new Set(st.un),g=(id,inner)=>`<g class="rt-obj ${U.has(id)?"on":"off"}" data-o="${id}"><title>${esc(L3.apply(null,DESK.find(i=>i.id===id).n))}${U.has(id)?"":" 🔒"}</title>${inner}</g>`;
 const motes=[[40,40,2.2],[120,120,1.8],[210,70,2],[300,125,1.6],[395,60,2.4],[470,110,1.8],[545,48,2],[600,128,2.2],[170,150,1.6],[505,150,1.8],[70,95,1.5],[430,30,1.8],[250,22,1.5],[580,85,1.6]].slice(0,st.dust?[6,10,14][st.dust-1]:0);
 const web=st.dust>=2?`<g class="rt-web" fill="none" stroke="var(--mu)" stroke-width="1.2" opacity=".55"><path d="M0 0L96 0M0 0L0 84M0 0L74 62M30 0Q28 28 0 30M58 0Q52 46 0 58M84 0Q74 70 0 80"/><path d="M640 0L544 0M640 0L640 84M640 0L566 62M610 0Q612 28 640 30M582 0Q588 46 640 58"/></g>`:"";
 return`<svg class="rt-svg" viewBox="0 0 640 230" role="img" aria-label="${esc(L3("Bàn làm việc của xưởng: "+st.un.length+" trên 6 món đã mở"+(st.dusty?", đang phủ bụi nhẹ":""),"Atelier desk: "+st.un.length+" of 6 items unlocked"+(st.dusty?", with a light layer of dust":""),"Bureau d’atelier : "+st.un.length+" objets sur 6 débloqués"+(st.dusty?", avec un peu de poussière":"")))}">
<defs><clipPath id="rtcl"><rect width="640" height="230" rx="18"/></clipPath><radialGradient id="rtglow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><pattern id="rthq" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#fff7f2"/><path d="M22 0L44 22L22 44L0 22z" fill="#ffd9e8"/><path d="M0 0L44 44M44 0L0 44" stroke="#ffb3d1" stroke-width="1" stroke-dasharray="2 4"/></pattern></defs>
<g clip-path="url(#rtcl)" stroke-linecap="round" stroke-linejoin="round"><rect width="640" height="230" fill="url(#rthq)"/><rect width="640" height="14" fill="#ff9ec4"/><g fill="#ff9ec4" stroke="#6B4A5A" stroke-width="1.5"><path d="M0 14a11 11 0 0 0 22 0"/><path d="M22 14a11 11 0 0 0 22 0"/><path d="M44 14a11 11 0 0 0 22 0"/><path d="M66 14a11 11 0 0 0 22 0"/><path d="M88 14a11 11 0 0 0 22 0"/><path d="M110 14a11 11 0 0 0 22 0"/><path d="M132 14a11 11 0 0 0 22 0"/><path d="M154 14a11 11 0 0 0 22 0"/><path d="M176 14a11 11 0 0 0 22 0"/><path d="M198 14a11 11 0 0 0 22 0"/><path d="M220 14a11 11 0 0 0 22 0"/><path d="M242 14a11 11 0 0 0 22 0"/><path d="M264 14a11 11 0 0 0 22 0"/><path d="M286 14a11 11 0 0 0 22 0"/><path d="M308 14a11 11 0 0 0 22 0"/><path d="M330 14a11 11 0 0 0 22 0"/><path d="M352 14a11 11 0 0 0 22 0"/><path d="M374 14a11 11 0 0 0 22 0"/><path d="M396 14a11 11 0 0 0 22 0"/><path d="M418 14a11 11 0 0 0 22 0"/><path d="M440 14a11 11 0 0 0 22 0"/><path d="M462 14a11 11 0 0 0 22 0"/><path d="M484 14a11 11 0 0 0 22 0"/><path d="M506 14a11 11 0 0 0 22 0"/><path d="M528 14a11 11 0 0 0 22 0"/><path d="M550 14a11 11 0 0 0 22 0"/><path d="M572 14a11 11 0 0 0 22 0"/><path d="M594 14a11 11 0 0 0 22 0"/><path d="M616 14a11 11 0 0 0 22 0"/><path d="M638 14a11 11 0 0 0 22 0"/></g><path d="M0 14H640" stroke="#6B4A5A" stroke-width="1.5"/><g class="rt-curt" fill="#ffd9e8" stroke="#6B4A5A" stroke-width="2.5"><path d="M0 14H38Q30 80 42 118Q22 150 0 158z"/><path d="M640 14H602Q610 80 598 118Q618 150 640 158z"/></g><g fill="#ff5fa2" stroke="#6B4A5A" stroke-width="1.5"><path d="M30 112l-10-7v14zM30 112l10-7v14z"/><circle cx="30" cy="112" r="3.5"/><path d="M610 112l-10-7v14zM610 112l10-7v14z"/><circle cx="610" cy="112" r="3.5"/></g><rect y="160" width="640" height="16" fill="#ffd9e8" stroke="#6B4A5A" stroke-width="2.5"/><g fill="#fff" stroke="#6B4A5A" stroke-width="1.2"><circle cx="5" cy="175" r="5"/><circle cx="17" cy="175" r="5"/><circle cx="29" cy="175" r="5"/><circle cx="41" cy="175" r="5"/><circle cx="53" cy="175" r="5"/><circle cx="65" cy="175" r="5"/><circle cx="77" cy="175" r="5"/><circle cx="89" cy="175" r="5"/><circle cx="101" cy="175" r="5"/><circle cx="113" cy="175" r="5"/><circle cx="125" cy="175" r="5"/><circle cx="137" cy="175" r="5"/><circle cx="149" cy="175" r="5"/><circle cx="161" cy="175" r="5"/><circle cx="173" cy="175" r="5"/><circle cx="185" cy="175" r="5"/><circle cx="197" cy="175" r="5"/><circle cx="209" cy="175" r="5"/><circle cx="221" cy="175" r="5"/><circle cx="233" cy="175" r="5"/><circle cx="245" cy="175" r="5"/><circle cx="257" cy="175" r="5"/><circle cx="269" cy="175" r="5"/><circle cx="281" cy="175" r="5"/><circle cx="293" cy="175" r="5"/><circle cx="305" cy="175" r="5"/><circle cx="317" cy="175" r="5"/><circle cx="329" cy="175" r="5"/><circle cx="341" cy="175" r="5"/><circle cx="353" cy="175" r="5"/><circle cx="365" cy="175" r="5"/><circle cx="377" cy="175" r="5"/><circle cx="389" cy="175" r="5"/><circle cx="401" cy="175" r="5"/><circle cx="413" cy="175" r="5"/><circle cx="425" cy="175" r="5"/><circle cx="437" cy="175" r="5"/><circle cx="449" cy="175" r="5"/><circle cx="461" cy="175" r="5"/><circle cx="473" cy="175" r="5"/><circle cx="485" cy="175" r="5"/><circle cx="497" cy="175" r="5"/><circle cx="509" cy="175" r="5"/><circle cx="521" cy="175" r="5"/><circle cx="533" cy="175" r="5"/><circle cx="545" cy="175" r="5"/><circle cx="557" cy="175" r="5"/><circle cx="569" cy="175" r="5"/><circle cx="581" cy="175" r="5"/><circle cx="593" cy="175" r="5"/><circle cx="605" cy="175" r="5"/><circle cx="617" cy="175" r="5"/><circle cx="629" cy="175" r="5"/></g><rect y="180" width="640" height="50" fill="#d9c2ff"/><path d="M0 180H640" stroke="#6B4A5A" stroke-width="2.5"/><rect x="250" y="192" width="140" height="26" rx="8" fill="#e8dbff" stroke="#6B4A5A" stroke-width="2.5"/><g fill="#ff9ec4" stroke="#6B4A5A" stroke-width="1.5"><path d="M320 205l-9-6v12zM320 205l9-6v12z"/><circle cx="320" cy="205" r="3"/></g>
<g class="rt-base"><path d="M208 160l8-13h72l8 13z" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2"/><path d="M252 147v13" stroke="#6B4A5A" stroke-width="1.5"/><path d="M224 152h18M224 156h14M260 152h20M260 156h16" stroke="#ff9ec4" stroke-width="1.5"/><path d="M276 147v16l4-3 4 3v-16" fill="#ff5fa2" stroke="#6B4A5A" stroke-width="1.2"/></g>
<g class="rt-minou" aria-hidden="true"><ellipse cx="350" cy="161" rx="46" ry="4" fill="#ff9ec4" opacity=".35"/><path d="M386 154q22-2 18-18" fill="none" stroke="#6B4A5A" stroke-width="2.5"/><path d="M312 160c-4-22 12-34 38-34s44 12 40 34z" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2.5"/><path d="M300 128l4-17 12 10M336 128l-2-17-12 10" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2.5"/><path d="M306 123l1-6 5 4M330 123l-1-6-5 4" fill="#ff9ec4" stroke="none"/><ellipse cx="318" cy="143" rx="22" ry="18" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2.5"/><path d="M305 145q4 3 8 0M323 145q4 3 8 0" fill="none" stroke="#6B4A5A" stroke-width="2"/><path d="M315 151q3 2 6 0" fill="none" stroke="#6B4A5A" stroke-width="1.5"/><ellipse cx="303" cy="151" rx="4" ry="2.5" fill="#ff9ec4" opacity=".5"/><ellipse cx="333" cy="151" rx="4" ry="2.5" fill="#ff9ec4" opacity=".5"/><rect x="300" y="155" width="14" height="7" rx="3.5" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2"/><g fill="#ff5fa2" stroke="#6B4A5A" stroke-width="1.5"><path d="M324 123l-9-6v12zM324 123l9-6v12z"/><circle cx="324" cy="123" r="3"/></g><g class="rt-zz" fill="none" stroke="#6B4A5A" stroke-width="1.5"><path d="M344 112h7l-7 8h7"/><path d="M356 100h5l-5 6h5"/></g></g>
${g("print",`<ellipse cx="327" cy="62" rx="38" ry="44" fill="#fff7f2" stroke="#e6c27a" stroke-width="7"/><ellipse cx="327" cy="62" rx="38" ry="44" fill="none" stroke="#6B4A5A" stroke-width="1.5"/><circle cx="345" cy="42" r="8" fill="#ffd9e8"/><path d="M311 96Q319 80 320 68h-3l8-6 2-22 2 22 8 6h-3Q335 80 343 96h-9q-7-14-14 0z" fill="#d9c2ff" stroke="#6B4A5A" stroke-width="1.5"/><path d="M310 96h34" stroke="#6B4A5A" stroke-width="2"/><g fill="#ff5fa2" stroke="#6B4A5A" stroke-width="1.5"><path d="M327 18l-11-7v14zM327 18l11-7v14z"/><circle cx="327" cy="18" r="3.5"/><path d="M325 21l-5 10M329 21l5 10"/></g>`)}
${g("lamp",`<circle cx="104" cy="92" r="62" fill="url(#rtglow)" class="rt-glow"/><ellipse cx="80" cy="158" rx="26" ry="5" fill="#ff9ec4" stroke="#6B4A5A" stroke-width="2"/><path d="M80 156V104" stroke="#e6c27a" stroke-width="6"/><path d="M80 156V104" stroke="#6B4A5A" stroke-width="1.2" stroke-dasharray="3 5"/><path d="M58 104h44l-10-38H68z" fill="#ffd9e8" stroke="#6B4A5A" stroke-width="2.5"/><path d="M58 104q5 6 11 0q5 6 11 0q5 6 11 0q5 6 11 0" fill="#fff" stroke="#6B4A5A" stroke-width="1.5"/><path d="M72 66v38M80 66v38M88 66v38" stroke="#ff9ec4" stroke-width="1.5"/><g fill="#ff5fa2" stroke="#6B4A5A" stroke-width="1.5"><path d="M80 70l-8-5v10zM80 70l8-5v10z"/></g>`)}
${g("cup",`<ellipse cx="192" cy="158" rx="25" ry="5" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2"/><path d="M174 134h36v8a18 15 0 0 1-36 0z" fill="#ffd9e8" stroke="#6B4A5A" stroke-width="2.5"/><path d="M210 139a8 7 0 1 1 0 12" fill="none" stroke="#6B4A5A" stroke-width="2.5"/><ellipse cx="192" cy="134" rx="18" ry="3.2" fill="#b07a5a" stroke="#6B4A5A" stroke-width="1.2"/><path d="M192 148l-3-3a2 2 0 0 1 3-3a2 2 0 0 1 3 3z" fill="#ff5fa2"/><g class="rt-steam" fill="none" stroke="#ff9ec4" stroke-width="2"><path d="M186 126q-6-8 0-14t0-12"/><path d="M198 126q-6-8 0-14t0-12"/></g>`)}
${g("pen",`<path d="M402 160l2-16h20l2 16z" fill="#d9c2ff" stroke="#6B4A5A" stroke-width="2.5"/><rect x="406" y="138" width="16" height="7" rx="2" fill="#e6c27a" stroke="#6B4A5A" stroke-width="1.5"/><path d="M414 140C420 120 434 100 452 86C446 104 436 122 418 140z" fill="#fff7f2" stroke="#6B4A5A" stroke-width="2.5"/><path d="M416 138L446 94" stroke="#ff9ec4" stroke-width="1.5"/>`)}
${g("books",`<rect x="458" y="148" width="76" height="12" rx="4" fill="#ff9ec4" stroke="#6B4A5A" stroke-width="2"/><rect x="464" y="136" width="64" height="12" rx="4" fill="#bff0dc" stroke="#6B4A5A" stroke-width="2"/><rect x="460" y="124" width="70" height="12" rx="4" fill="#d9c2ff" stroke="#6B4A5A" stroke-width="2"/><rect x="468" y="112" width="56" height="12" rx="4" fill="#ffe9a8" stroke="#6B4A5A" stroke-width="2"/><path d="M500 112v48" stroke="#ff5fa2" stroke-width="3"/><g fill="#ff5fa2" stroke="#6B4A5A" stroke-width="1.5"><path d="M500 110l-9-6v12zM500 110l9-6v12z"/><circle cx="500" cy="110" r="3"/></g>`)}
${g("plant",`<path d="M563 160l6-26h42l6 26z" fill="#ffd9e8" stroke="#6B4A5A" stroke-width="2.5"/><path d="M566 140h48" stroke="#6B4A5A" stroke-width="1.5"/><g fill="#ff9ec4"><circle cx="578" cy="150" r="3"/><circle cx="590" cy="150" r="3"/><circle cx="602" cy="150" r="3"/></g><path d="M590 134c-4-24-14-40-26-52M590 134c4-26 14-44 30-54M590 134v-60" fill="none" stroke="#3f8a5a" stroke-width="2.5"/><g fill="#bff0dc" stroke="#6B4A5A" stroke-width="2"><ellipse transform="rotate(-38 560 88)" cx="560" cy="84" rx="16" ry="26"/><ellipse transform="rotate(34 620 86)" cx="620" cy="84" rx="16" ry="26"/><ellipse cx="590" cy="64" rx="16" ry="26"/></g><g fill="#fff" stroke="#6B4A5A" stroke-width="1.2"><circle cx="575" cy="104" r="5"/><circle cx="606" cy="100" r="5"/></g><g fill="#ffe9a8"><circle cx="575" cy="104" r="2"/><circle cx="606" cy="100" r="2"/></g>`)}
<rect class="rt-film" y="160" width="640" height="16" fill="var(--mu)" opacity="${st.dust?.1+st.dust*.03:0}"/>
<g class="rt-dust" fill="var(--mu)" opacity=".6">${motes.map((m,i)=>`<circle class="rt-m" style="animation-delay:${i*.5}s" cx="${m[0]}" cy="${m[1]}" r="${m[2]}"/>`).join("")}</g>${web}
<g class="rt-broom" aria-hidden="true"><path d="M0 188l34-20 6 10-34 20z" fill="#ff9ec4" stroke="#6B4A5A" stroke-width="1.5"/><path d="M34 168l40-26 12 18-36 24z" fill="#ffe9a8" stroke="#6B4A5A" stroke-width="1.5"/></g></g></svg>`}
function deskHTML(){const st=deskState();snapshot();persist();
 const left=st.next?st.next.pts-st.score:0,pct=st.next?Math.round(100*(st.score-(DESK[DESK.indexOf(st.next)-1]||{pts:0}).pts)/(st.next.pts-(DESK[DESK.indexOf(st.next)-1]||{pts:0}).pts)):100;
 const msg=st.dusty?`<p class="rt-dustmsg" role="status">🧹 ${T("Bàn hơi bụi sau "+st.days+" ngày vắng. Đồ của bạn vẫn còn nguyên. Một lượt ôn nhanh là bàn sạch lại.","A little dust after "+st.days+" days away. Everything you unlocked is still here. One quick review sweeps it clean.","Un peu de poussière après "+st.days+" jours d’absence. Tout ce que tu as débloqué est toujours là. Une révision rapide et c’est propre.")}</p>`
  :`<p class="rt-dustmsg" role="status">✨ ${T("Bàn sạch bóng. Cứ giữ nhịp nhé.","The desk is spotless. Keep the rhythm going.","Le bureau est impeccable. Garde le rythme.")}</p>`;
 return`<section class="rt-desk ${st.dusty?"dusty":""} ${Date.now()-R.swept<9000&&!st.dusty?"swept":""}" data-notr aria-labelledby="rtdt"><h3 id="rtdt">${T("Bureau d’atelier","Atelier desk","Bureau d’atelier")}</h3>${deskSVG(st)}${msg}
 <div class="rt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(L3("Tiến độ tới món kế tiếp","Progress to next item","Progression vers le prochain objet"))}"><i style="width:${pct}%"></i></div>
 <p class="mu rt-sc">${T(st.cards+" thẻ vững + "+st.les+" bài học × 10 = "+st.score+" điểm","${C} mastered cards + ${L} lessons × 10 = ${S} points","${C} cartes maîtrisées + ${L} leçons × 10 = ${S} points").replace("${C}",st.cards).replace("${L}",st.les).replace("${S}",st.score)} ${st.next?"· "+T("Món kế: ","Next: ","Prochain : ")+esc(L3.apply(null,st.next.n))+" ("+T("còn "+left+" điểm",""+left+" points to go","encore "+left+" points")+")":"· "+T("Đã mở hết mọi món 🎉","Everything unlocked 🎉","Tout est débloqué 🎉")}</p>
 <ul class="rt-chips">${DESK.map(i=>{const on=st.un.includes(i.id);return`<li><button data-act="rt_obj" data-o="${i.id}" aria-label="${esc(L3.apply(null,i.n))}: ${on?esc(L3("đã mở","unlocked","débloqué")):esc(L3("cần "+i.pts+" điểm","needs "+i.pts+" points","demande "+i.pts+" points"))}" class="ghost ${on?"on":""}">${on?"✓":"🔒"} ${esc(L3.apply(null,i.n))}</button></li>`}).join("")}</ul></section>`}

/* ---------------------------------------------------------------- A2: 2-minute rescue + sessions */
const cleanFr=f=>String(f||"").split(/\s+\/\s+/)[0].replace(/\s*\(\+[^)]*\)/g,"").replace(/…/g,"").trim();
function cardsPool(){const out=[];try{FC.forEach(c=>out.push({cid:c.id,fr:cleanFr(c.f),vi:c.v||"",ex:c.x||""}))}catch(e){}return out}
function priority(c){const s=R.sm[c.cid],v=R.vault.find(x=>!x.fixed&&(x.cid===c.cid||("vt:"+x.id)===c.cid));let p=0;
 if(s){p+=s.lapses*2+(2.5-s.ef)*3+Math.max(0,(Date.now()-s.due)/DAY)}if(v)p+=3+v.cnt*2;return p}
function pickSprint(n){const now=Date.now(),pool=cardsPool(),byId={};pool.forEach(c=>byId[c.cid]=c);const out=[],used=new Set();
 const add=c=>{if(c&&!used.has(c.cid)&&out.length<n){used.add(c.cid);out.push(c)}};
 pool.filter(c=>R.sm[c.cid]&&R.sm[c.cid].due<=now).sort((a,b)=>priority(b)-priority(a)).forEach(add);
 R.vault.filter(v=>!v.fixed).sort((a,b)=>b.cnt-a.cnt||b.last-a.last).forEach(v=>{if(byId[v.cid])add(byId[v.cid]);else add({cid:"vt:"+v.id,vid:v.id,fr:v.back.split("|")[0],vi:v.hint||"",ex:v.ex||"",front:v.front,mode:v.mode})});
 try{const f=S.fc||{};pool.filter(c=>f[c.cid]&&f[c.cid].b<0).forEach(add)}catch(e){}
 const fresh=shuf(pool.filter(c=>!R.sm[c.cid])),usable=fresh.filter(c=>blankOf(c)||tokensOf(c));
 while(out.length<n&&(fresh.length||usable.length)){const src=out.length%2===0&&usable.length?usable:fresh.length?fresh:usable;add(src.shift())}
 shuf(pool).forEach(add);return out}
function blankOf(c){const ex=c.ex;if(!ex)return null;const lo=nac(ex.toLowerCase());
 const cand=[c.fr,c.fr.replace(ART,"")].filter(x=>x&&x.length>2);
 for(const t of cand){const i=lo.indexOf(nac(t.toLowerCase()));if(i>=0)return{pre:ex.slice(0,i),ans:ex.slice(i,i+t.length),post:ex.slice(i+t.length)}}return null}
function tokensOf(c){const t=(c.ex||"").trim().split(/\s+/);return t.length>=4&&t.length<=12&&c.ex.length<95?t:null}
function buildQ(c,i){
 if(c.vid){const answers=c.fr?String(R.vault.find(x=>x.id===c.vid).back).split("|"):[c.fr];
  return c.mode==="reveal"?{kind:"reveal",c,prompt:c.front,answer:answers[0],answers}:{kind:"type",c,prompt:c.front,hint:c.vi,answer:answers[0],answers}}
 const bl=blankOf(c),tk=tokensOf(c),wantScr=i%2===1;
 if(wantScr&&tk)return{kind:"scramble",c,tokens:tk,answer:c.ex,answers:[c.ex],hint:c.vi};
 if(bl)return{kind:"cloze",c,bl,answer:bl.ans,answers:[bl.ans],hint:c.vi};
 if(tk)return{kind:"scramble",c,tokens:tk,answer:c.ex,answers:[c.ex],hint:c.vi};
 return{kind:"type",c,prompt:c.vi||c.fr,hint:"",answer:c.fr,answers:c.fr.split(/\s*\/\s*/).concat([c.fr]),vi2fr:true}}

let SS=null,LASTF=null;
function ov(label){closeOv(true);LASTF=document.activeElement;const d=document.createElement("div");d.className="rt-ov";d.id="rtov";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label",label);
 d.innerHTML='<div class="rt-box" data-notr tabindex="-1"></div>';document.body.appendChild(d);document.body.classList.add("rt-lock");return d.firstChild}
function closeOv(silent){const d=$("#rtov");if(d)d.remove();document.body.classList.remove("rt-lock");if(!silent&&LASTF&&LASTF.focus&&document.contains(LASTF))try{LASTF.focus()}catch(e){}}
function boxFocus(sel){const b=$("#rtov .rt-box");if(!b)return;const t=sel&&b.querySelector(sel)||b;try{t.focus({preventScroll:true})}catch(e){}}
function head(title,extra){return`<div class="rt-h"><h2 id="rth">${title}</h2><button class="ghost rt-x" data-act="rt_close" aria-label="${esc(L3("Đóng","Close","Fermer"))}">✕</button></div>${extra||""}`}

function startSession(mode,qs,title){if(!qs.length){toast(L3("Chưa có câu nào để ôn","Nothing to review yet","Rien à réviser pour l’instant"));return}
 SS={mode,qs,i:0,ok:0,res:null,t0:Date.now(),tags:{},pick:[],title};ov(title);drawQ()}
function qHTML(q){const c=q.c;let body="";
 if(q.kind==="cloze")body=`<p class="rt-q" lang="fr">${esc(q.bl.pre)}<span class="rt-gap">${SS.res?esc(q.answer):"_____"}</span>${esc(q.bl.post)}</p>${q.hint?`<p class="mu">${T("Nghĩa","Meaning","Sens")}: ${esc(q.hint)}</p>`:""}<label class="mu" for="rt-in">${T("Gõ từ còn thiếu","Type the missing word","Tape le mot manquant")}</label>`;
 else if(q.kind==="scramble"){const bank=q.tokens.map((t,i)=>({t,i})),sh=SS.shuf||(SS.shuf=shuf(bank.map(x=>x.i)));
  body=`<p class="mu">${T("Sắp xếp các từ thành câu đúng","Put the words in the right order","Remets les mots dans le bon ordre")}${q.hint?` · ${esc(q.hint)}`:""}</p><div class="rt-pick" lang="fr" aria-live="polite" aria-label="${esc(L3("Câu của bạn","Your sentence","Ta phrase"))}">${SS.pick.length?SS.pick.map(i=>`<span>${esc(q.tokens[i])}</span>`).join(" "):`<em class="mu">…</em>`}</div><div class="rt-bank" lang="fr">${sh.map(i=>`<button data-act="rt_tok" data-i="${i}" ${SS.pick.includes(i)||SS.res?"disabled":""}>${esc(q.tokens[i])}</button>`).join("")}</div>`}
 else if(q.kind==="reveal")body=`<p class="rt-q">${esc(q.prompt)}</p>${SS.res?"":`<p class="mu">${T("Nhớ lại đáp án trong đầu rồi bấm Hiện.","Recall the answer first, then reveal it.","Rappelle-toi la réponse puis révèle-la.")}</p>`}`;
 else body=`<p class="rt-q" ${q.vi2fr?"":'lang="fr"'}>${esc(q.prompt)}</p>${q.hint?`<p class="mu">${esc(q.hint)}</p>`:""}<label class="mu" for="rt-in">${q.vi2fr?T("Viết bằng tiếng Pháp","Write it in French","Écris-le en français"):T("Gõ đáp án","Type the answer","Tape la réponse")}</label>`;
 return body}
function drawQ(){const b=$("#rtov .rt-box");if(!b||!SS)return;const q=SS.qs[SS.i];if(!q)return endSession();
 const n=SS.qs.length,typed=q.kind==="cloze"||q.kind==="type",res=SS.res;
 let fb="";if(res){const good=res==="ok";fb=`<div class="rt-fb ${good?"ok":res==="near"?"near":"no"}" role="status">${good?"✓ "+T("Chính xác!","Correct!","Exact !"):res==="near"?T("Gần đúng, chú ý dấu:","Almost, mind the accents:","Presque, attention aux accents :"):T("Chưa đúng. Đáp án:","Not yet. Answer:","Pas encore. Réponse :")} <b lang="fr">${esc(q.answer)}</b>${q.c.ex&&q.kind!=="scramble"?`<br><span lang="fr" class="mu">${esc(q.c.ex)}</span>`:""}</div>`}
 const ctl=res?`<div class="row"><button class="pri" data-act="rt_next" id="rt-nx">${SS.i+1>=n?T("Xong","Finish","Terminer"):T("Tiếp","Next","Suivant")} →</button></div>`
  :q.kind==="reveal"?`<div class="row"><button class="pri" data-act="rt_rev">${T("Hiện đáp án","Reveal","Révéler")}</button></div>`
  :`<div class="row">${typed?`<input id="rt-in" type="text" lang="fr" autocomplete="off" autocapitalize="none" spellcheck="false" data-enter="rt_chk" aria-label="${esc(L3("Câu trả lời","Answer","Réponse"))}">`:`<button class="ghost" data-act="rt_undo">↩ ${T("Xoá từ cuối","Undo","Annuler")}</button>`}<button class="pri" data-act="rt_chk">${T("Kiểm tra","Check","Vérifier")}</button><button class="ghost" data-act="rt_skip">${T("Không biết","I don’t know","Je ne sais pas")}</button></div>`;
 const grade=res&&q.kind==="reveal"&&res==="pending"?"":"";
 const revBtns=q.kind==="reveal"&&SS.res==="shown"?`<div class="rt-fb" role="status"><b lang="fr">${esc(q.answer)}</b></div><div class="row"><button class="pri" data-act="rt_self" data-v="ok">${T("Mình nhớ","I knew it","Je le savais")}</button><button data-act="rt_self" data-v="no">${T("Chưa nhớ","Not yet","Pas encore")}</button></div>`:"";
 b.innerHTML=head(esc(SS.title))+`<div class="rt-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${SS.i}" aria-label="${esc(L3("Tiến độ","Progress","Progression"))}"><i style="width:${Math.round(100*SS.i/n)}%"></i></div><p class="mu rt-step">${SS.i+1} / ${n}</p>`+qHTML(q)+(SS.res==="shown"?revBtns:fb+ctl);
 if(SS.res==="shown"){}
 boxFocus(res&&res!=="shown"?"#rt-nx":q.kind==="reveal"?"[data-act=rt_rev]":"#rt-in")}
function finalize(j){const q=SS.qs[SS.i];if(!q||(SS.res&&SS.res!=="shown"))return;SS.res=j;const good=j==="ok"||j==="near",c=q.c,dur=Date.now()-(SS.qt||SS.t0);
 const quality=j==="ok"?(dur<8000?5:4):j==="near"?3:j==="skip"?0:1;
 if(c.cid&&!c.vid)sm2(c.cid,quality);else if(c.vid){sm2("vt:"+c.vid,quality)}
 let ent=null;
 if(good&&j==="ok"){SS.ok++;if(c.vid)vaultOk(c.vid)}
 else{if(j==="near")SS.ok+=.5;const fr=c.vid?R.vault.find(x=>x.id===c.vid):null;
  ent=addMistake(fr?{src:fr.src,front:fr.front,back:fr.back,typed:SS.typed||"",tag:fr.tag,cid:fr.cid,hint:fr.hint,ex:fr.ex,mode:fr.mode}
   :{src:SS.mode==="diag"?"diag":"rescue",front:q.kind==="cloze"?q.bl.pre+"_____"+q.bl.post:q.kind==="scramble"?(q.hint||c.vi||"")+" ⇄ "+q.tokens.slice().sort().join(" · "):q.prompt||c.vi,back:q.answer,typed:SS.typed||"",hint:c.vi,ex:c.ex,cid:c.cid})}
 const vt=c.vid?R.vault.find(x=>x.id===c.vid):null,tg0=vt&&vt.tag||ent&&ent.tag||classify({src:SS.mode,front:q.prompt||c.vi||"",back:q.answer,typed:"",topic:c.topic&&(c.topic.fr||c.topic)}),tg=TAGS[tg0]?tg0:"other";const t=SS.tags[tg]||(SS.tags[tg]={ok:0,n:0});t.n++;if(j==="ok")t.ok++;
 persist();drawQ()}
Object.assign(ACT,{
 rt_chk:()=>{if(!SS||SS.res)return;const q=SS.qs[SS.i];let j;
  if(q.kind==="scramble"){if(!SS.pick.length)return toast(L3("Chọn từ trước đã","Pick some words first","Choisis d’abord des mots"));const u=SS.pick.map(i=>q.tokens[i]).join(" ");SS.typed=u;j=nrm(u)===nrm(q.answer)?"ok":"no"}
  else{const el=$("#rt-in"),v=el?el.value.trim():"";if(!v)return toast(L3("Viết đáp án trước đã","Type an answer first","Écris d’abord une réponse"));SS.typed=v;j=judge(v,q.answers)||"no"}
  finalize(j)},
 rt_skip:()=>{if(SS&&!SS.res){SS.typed="";finalize("skip")}},
 rt_rev:()=>{if(SS&&!SS.res){SS.res="shown";drawQ();boxFocus("[data-act=rt_self]")}},
 rt_self:t=>{if(!SS)return;SS.res=null;finalize(t.dataset.v==="ok"?"ok":"no")},
 rt_tok:t=>{if(SS&&!SS.res){SS.pick.push(+t.dataset.i);drawQ();boxFocus("[data-act=rt_chk]")}},
 rt_undo:()=>{if(SS&&!SS.res){SS.pick.pop();drawQ()}},
 rt_next:()=>{if(!SS)return;SS.i++;SS.res=null;SS.pick=[];SS.shuf=null;SS.typed="";SS.qt=Date.now();drawQ()},
 rt_close:()=>{closeOv();SS=null;refreshView()},
 rt_rescue:()=>{startSession("rescue",pickSprint(5).map((c,i)=>buildQ(c,i)),L3("2 phút nhẹ nhàng","2-minute rescue","Sauvetage 2 minutes"))},
 rt_more:()=>{startSession("rescue",pickSprint(5).map((c,i)=>buildQ(c,i)),L3("2 phút nhẹ nhàng","2-minute rescue","Sauvetage 2 minutes"))}});
function endSession(){const b=$("#rtov .rt-box");if(!b||!SS)return;const n=SS.qs.length,ok=Math.round(SS.ok),mode=SS.mode;
 R.lastReview=Date.now();R.swept=Date.now();snapshot();
 if(mode==="diag"){const wk=wkOf(new Date());R.diag[wk]={ok,n,ts:Date.now(),tags:SS.tags}}
 persist();try{bumpDay()}catch(e){}
 const tags=Object.keys(SS.tags);
 b.innerHTML=head(esc(SS.title))+`<div class="rt-end"><p class="big" role="status">${ok} / ${n}</p><p>${mode==="diag"?T("Bài chẩn đoán tuần này đã lưu.","This week’s diagnostic is saved.","Le diagnostic de la semaine est enregistré."):T("Bàn làm việc đã được quét sạch ✨ Cảm ơn bạn đã ghé.","Your desk is swept clean ✨ Thanks for dropping by.","Ton bureau est tout propre ✨ Merci d’être passé(e).")}</p>
 ${tags.length?`<ul class="rt-tg">${tags.map(k=>`<li>${esc(tagL(k))}: ${SS.tags[k].ok}/${SS.tags[k].n}</li>`).join("")}</ul>`:""}
 <div class="row">${mode==="rescue"?`<button class="pri" data-act="rt_more">${T("+5 thẻ nữa","5 more cards","5 cartes de plus")}</button>`:""}<button data-act="rt_close">${T("Về trang","Back","Retour")}</button></div></div>`;boxFocus("button.pri,button")}
function refreshView(){try{const t=curTab();if(t==="progres"||t==="vault"||t==="salon")show()}catch(e){}}

/* ---------------------------------------------------------------- A4: vault page, diagnostic, chart, backup */
let VT={tag:"all",done:false};
function pickDiag(){const open=R.vault.filter(v=>!v.fixed).sort((a,b)=>b.cnt-a.cnt||b.last-a.last),rest=R.vault.filter(v=>v.fixed).sort((a,b)=>a.last-b.last);
 return open.concat(rest).slice(0,10).map(v=>{const answers=v.back.split("|"),c={cid:v.cid||"vt:"+v.id,vid:v.id,fr:answers[0],vi:v.hint||"",ex:v.ex||"",front:v.front,mode:v.mode};
  return v.mode==="reveal"?{kind:"reveal",c,prompt:v.front,answer:answers[0],answers}:{kind:"type",c,prompt:v.front,hint:v.hint,answer:answers[0],answers}})}
Object.assign(ACT,{
 rt_diag:()=>{const qs=pickDiag();if(!qs.length)return toast(L3("Hộp lỗi đang trống. Làm bài vài lần rồi quay lại nhé.","The vault is empty. Practise a bit and come back.","La boîte est vide. Entraîne-toi un peu puis reviens."));startSession("diag",qs,L3("Chẩn đoán tuần · 10 câu","Weekly diagnostic · 10 questions","Diagnostic hebdo · 10 questions"))},
 rt_vtag:t=>{VT.tag=t.dataset.k;vVault()},
 rt_vshow:()=>{VT.done=!VT.done;vVault()},
 rt_del:t=>{R.vault=R.vault.filter(v=>v.id!==t.dataset.id);persist();vVault()},
 rt_export:()=>exportJSON(),
 rt_import:()=>{const f=$("#rt-file");if(f)f.click()}});
document.addEventListener("change",e=>{const t=e.target;
 if(t&&t.classList&&t.classList.contains("rt-tagsel")){const v=R.vault.find(x=>x.id===t.dataset.id);if(v){v.tag=t.value;v.mt=Date.now();persist();vVault()}}
 if(t&&t.id==="rt-file"&&t.files&&t.files[0])importJSON(t.files[0],t)});
function weekRows(){const rows=[];const base=new Date();base.setHours(12,0,0,0);const cur=wkOf(base);let lastSnap=null;
 const keys=[];for(let i=7;i>=0;i--){const d=new Date(base);d.setDate(d.getDate()-7*i);keys.push(wkOf(d))}
 Object.keys(R.snap).sort().forEach(k=>{if(k<keys[0])lastSnap=R.snap[k]});
 keys.forEach(k=>{let n=0,ok=0;for(let j=0;j<7;j++){const d=new Date(k+"T12:00:00");d.setDate(d.getDate()+j);const h=dayH(ymd(d));if(h){n+=h.n;ok+=h.ok}}
  if(R.snap[k]!=null)lastSnap=R.snap[k];rows.push({wk:k,cur:k===cur,n,ok,ret:n?Math.round(100*ok/n):null,mas:lastSnap,dg:R.diag[k]?Math.round(100*R.diag[k].ok/Math.max(1,R.diag[k].n)):null})});return rows}
function chartHTML(){const rows=weekRows(),W=640,H=240,l=44,r=44,t=18,bt=40,iw=W-l-r,ih=H-t-bt,mx=Math.max(5,...rows.map(x=>x.mas||0)),bw=iw/rows.length;
 const x=i=>l+bw*i+bw/2,yR=v=>t+ih*(1-v/100),yM=v=>t+ih*(1-v/mx);
 const bars=rows.map((q,i)=>q.ret==null?"":`<rect x="${x(i)-bw*.26}" y="${yR(q.ret)}" width="${bw*.52}" height="${t+ih-yR(q.ret)}" rx="3" fill="var(--rose)"/><text x="${x(i)}" y="${yR(q.ret)-4}" text-anchor="middle" font-size="11" fill="var(--ink)">${q.ret}%</text>`).join("");
 const pts=rows.map((q,i)=>q.mas==null?null:[x(i),yM(q.mas)]).filter(Boolean),line=pts.length?`<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linejoin="round"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--paper)" stroke="var(--ok)" stroke-width="2.5"/>`).join("")}`:"";
 const dg=rows.map((q,i)=>q.dg==null?"":`<path d="M${x(i)} ${yR(q.dg)-9}l6 9-6 9-6-9z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>`).join("");
 const grid=[0,50,100].map(v=>`<line x1="${l}" x2="${W-r}" y1="${yR(v)}" y2="${yR(v)}" stroke="var(--line)" stroke-width="1"/><text x="${l-6}" y="${yR(v)+4}" text-anchor="end" font-size="11" fill="var(--mu)">${v}%</text>`).join("");
 const lab=rows.map((q,i)=>`<text x="${x(i)}" y="${H-bt+16}" text-anchor="middle" font-size="11" fill="${q.cur?"var(--ink)":"var(--mu)"}" ${q.cur?'font-weight="700"':""}>${q.wk.slice(5).replace("-","/")}</text>`).join("");
 const aria=L3("Biểu đồ 8 tuần: cột là tỉ lệ nhớ, đường là số thẻ vững","8-week chart: bars are retention, the line is mastered cards","Graphique sur 8 semaines : barres = rétention, ligne = cartes maîtrisées");
 return`<figure class="rt-chart" data-notr><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${grid}${bars}${line}${dg}${lab}<text x="${W-r+6}" y="${t+10}" font-size="11" fill="var(--ok)">${mx}</text><text x="${W-r+6}" y="${t+ih}" font-size="11" fill="var(--ok)">0</text></svg>
 <figcaption class="mu rt-leg"><span class="k1"></span>${T("Tỉ lệ nhớ (%)","Retention (%)","Rétention (%)")} <span class="k2"></span>${T("Thẻ vững (trục phải)","Mastered cards (right axis)","Cartes maîtrisées (axe droit)")} <span class="k3"></span>${T("Điểm chẩn đoán","Diagnostic score","Score du diagnostic")}</figcaption>
 <details><summary>${T("Xem bảng số liệu","View data table","Voir le tableau")}</summary><table class="rt-tb"><thead><tr><th scope="col">${T("Tuần","Week","Semaine")}</th><th scope="col">${T("Lượt ôn","Reviews","Révisions")}</th><th scope="col">${T("Nhớ","Retention","Rétention")}</th><th scope="col">${T("Thẻ vững","Mastered","Maîtrisées")}</th><th scope="col">${T("Chẩn đoán","Diagnostic","Diagnostic")}</th></tr></thead><tbody>${rows.map(q=>`<tr><th scope="row">${q.wk}</th><td>${q.n}</td><td>${q.ret==null?"–":q.ret+"%"}</td><td>${q.mas==null?"–":q.mas}</td><td>${q.dg==null?"–":q.dg+"%"}</td></tr>`).join("")}</tbody></table></details></figure>`}
function backupHTML(){return`<section class="rt-bk" data-notr><h3>${T("Sao lưu & khôi phục (JSON)","Backup & restore (JSON)","Sauvegarde & restauration (JSON)")}</h3><p class="mu">${T("Mọi dữ liệu (lịch ôn SM-2, Hộp lỗi, thẻ, tiến độ) nằm trong trình duyệt này. Khi bật đồng bộ ☁, lịch ôn và Hộp lỗi cũng tự đồng bộ giữa các thiết bị. Tải file JSON để giữ an toàn hoặc chuyển sang máy khác.","Everything (SM-2 schedule, Mistake Vault, cards, progress) lives in this browser. With ☁ sync on, the review schedule and Mistake Vault also sync across your devices. Download a JSON file to keep it safe or move it to another device.","Tout (calendrier SM-2, Boîte à erreurs, cartes, progression) est stocké dans ce navigateur. Avec la synchro ☁, le planning de révision et la Boîte à erreurs se synchronisent aussi entre tes appareils. Télécharge un fichier JSON pour le garder ou le transférer.")}</p><div class="row"><button data-act="rt_export">⬇ ${T("Tải bản sao lưu","Download backup","Télécharger la sauvegarde")}</button><button data-act="rt_import">⬆ ${T("Khôi phục từ file","Restore from file","Restaurer depuis un fichier")}</button><input id="rt-file" type="file" accept="application/json,.json" hidden aria-label="${esc(L3("Chọn file sao lưu","Choose a backup file","Choisir un fichier de sauvegarde"))}"></div></section>`}
function exportJSON(){snapshot();persist();const o={app:"atelier-francais",kind:"retention-backup",v:1,ts:new Date().toISOString(),ret:R,flash:null,af2:null};
 try{o.flash=JSON.parse(localStorage.getItem("af-flash-v1")||"null")}catch(e){}try{o.af2=JSON.parse(localStorage.getItem("af2")||"null")}catch(e){}
 const blob=new Blob([JSON.stringify(o,null,1)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="atelier-francais-backup-"+ymd(new Date())+".json";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
 toast(L3("Đã tải bản sao lưu","Backup downloaded","Sauvegarde téléchargée"))}
function importJSON(file,input){const fr=new FileReader();fr.onload=()=>{let o;try{o=JSON.parse(fr.result)}catch(e){o=null}
  if(!o||o.app!=="atelier-francais"||o.kind!=="retention-backup"||!o.ret||typeof o.ret!=="object"||!Array.isArray(o.ret.vault)){toast(L3("File không đúng định dạng sao lưu","This is not a valid backup file","Ce fichier n’est pas une sauvegarde valide"));input.value="";return}
  if(!confirm(L3("Khôi phục sẽ ghi đè dữ liệu hiện tại trên trình duyệt này. Tiếp tục?","Restoring will overwrite the current data in this browser. Continue?","La restauration remplace les données actuelles de ce navigateur. Continuer ?"))){input.value="";return}
  try{localStorage.setItem(KEY,JSON.stringify(o.ret));if(o.flash)localStorage.setItem("af-flash-v1",JSON.stringify(o.flash));if(o.af2)localStorage.setItem("af2",JSON.stringify(o.af2))}catch(e){toast(L3("Không ghi được dữ liệu","Could not write the data","Écriture impossible"));return}
  location.reload()};fr.readAsText(file)}
window.afRetBackup={export:exportJSON,state:()=>R,session:()=>SS,rp:()=>RS};
/* ---------------------------------------------------------------- cloud sync adapter (used by the "Cloud sync" block in index.html)
   One sync item per review card ("r:<card id>") and per Mistake Vault entry ("v:<entry id>"). Each item carries "mt", the time it was last
   changed on a device; the sync block sends that as the item's timestamp, so the most recent review or edit wins even if an older one arrives
   later from a device that was offline. Deleting a vault entry sends a tombstone. Desk (last review), the 8-week chart (per-device daily counts, summed), weekly checks and roleplay bests sync as "r:_x.*" items. */
const SYNC_ID=/^[A-Za-z0-9_.:-]{1,78}$/,skey=(p,id)=>p+":"+(SYNC_ID.test(id)?id:"x."+hsh(id));
const rPay=(id,s)=>({id,ef:+s.ef||2.5,n:s.n|0,iv:s.iv|0,due:+s.due||0,lapses:s.lapses|0,seen:s.seen|0,last:+s.last||0,mt:+s.last||+s.due||0});
const VF=["ts","last","front","back","hint","ex","typed","src","tag","cnt","streak","fixed","cid","mode"];
const vMt=v=>Math.max(+v.mt||0,+v.last||0,+v.ts||0);
const vPay=v=>{const o={id:v.id};VF.forEach(k=>{o[k]=v[k]===undefined?null:v[k]});o.mt=vMt(v);return o};
/* desk, chart, weekly check and roleplays: keys "r:_x.*" (the sync block routes every "r:" key here) */
const XP="r:_x.",xk=s=>XP+s,xid=id=>SYNC_ID.test(id)&&id.length<=60?id:"x"+hsh(id);
function xItems(o){
 const wk={};Object.keys(R.hist).forEach(d=>{if(!/^\d{4}-\d\d-\d\d$/.test(d))return;const w=wkOf(new Date(d+"T12:00:00"));(wk[w]||(wk[w]={}))[d]=R.hist[d]});
 Object.keys(wk).forEach(w=>{const days={};let mt=0;Object.keys(wk[w]).forEach(d=>{const x=wk[w][d];days[d]={n:x.n|0,ok:x.ok|0};mt=Math.max(mt,+x.t||0)});o[xk("h."+R.dev+"."+w)]={dev:R.dev,days,mt}});
 Object.keys(R.diag).forEach(w=>{const g=R.diag[w];if(g&&/^\d{4}-\d\d-\d\d$/.test(w))o[xk("d."+w)]={wk:w,ok:g.ok|0,n:g.n|0,ts:+g.ts||0,tags:g.tags||{},mt:+g.ts||0}});
 Object.keys(R.snap).forEach(w=>{if(/^\d{4}-\d\d-\d\d$/.test(w))o[xk("s."+w)]={wk:w,v:R.snap[w]|0,mt:+(R.snapT&&R.snapT[w])||0}});
 Object.keys(R.rp).forEach(id=>{const r=R.rp[id];if(r)o[xk("p."+xid(id))]={id,best:+r.best||0,ts:+r.ts||0,mt:+r.ts||0}});
 o[xk("k")]={lastReview:+R.lastReview||0,swept:+R.swept||0,created:+R.created||0,mt:Math.max(+R.lastReview||0,+R.swept||0)};}
/* returns false when this device holds something newer or better; that item is then pushed instead */
function xApply(k,d,ts){if(!d||typeof d!=="object")return true;const s=k.slice(XP.length),t=s[0];
 if(t==="h"){const dev=String(d.dev||"");if(!/^[a-z0-9]{6,12}$/.test(dev)||dev===R.dev||!d.days)return true;const m=R.hx[dev]||(R.hx[dev]={});
  Object.keys(d.days).forEach(day=>{const x=d.days[day];if(/^\d{4}-\d\d-\d\d$/.test(day)&&x)m[day]={n:x.n|0,ok:x.ok|0}});return true}
 if(t==="d"){const w=String(d.wk||""),cur=R.diag[w];if(!/^\d{4}-\d\d-\d\d$/.test(w))return true;if(cur&&(+cur.ts||0)>(+d.ts||0))return false;
  R.diag[w]={ok:d.ok|0,n:d.n|0,ts:+d.ts||ts,tags:d.tags&&typeof d.tags==="object"?d.tags:{}};return true}
 if(t==="s"){const w=String(d.wk||"");if(!/^\d{4}-\d\d-\d\d$/.test(w))return true;const cur=R.snap[w];
  if(cur!=null&&cur>(d.v|0)){(R.snapT||(R.snapT={}))[w]=Math.max(Date.now(),ts+1);return false}R.snap[w]=d.v|0;return true}
 if(t==="p"){const id=String(d.id||"");if(!id)return true;const cur=R.rp[id];
  if(cur&&(+cur.best||0)>(+d.best||0)){cur.ts=Math.max(Date.now(),ts+1);return false}
  R.rp[id]={best:+d.best||0,ts:Math.max(+d.ts||0,cur?+cur.ts||0:0)};return true}
 if(t==="k"){const a=+R.lastReview||0,b=+R.swept||0;R.lastReview=Math.max(a,+d.lastReview||0);R.swept=Math.max(b,+d.swept||0);if(+d.created>0)R.created=Math.min(+R.created||Date.now(),+d.created);
  return !(a>(+d.lastReview||0)||b>(+d.swept||0))}
 return true}
function syncItems(){const o={};try{xItems(o)}catch(e){}
 Object.keys(R.sm).forEach(id=>{const s=R.sm[id];if(s&&typeof s==="object")o[skey("r",id)]=rPay(id,s)});
 R.vault.forEach(v=>{if(v&&v.id)o[skey("v",String(v.id))]=vPay(v)});return o}
/* apply one remote item; returns true if applied, false if this device holds a newer version (it is then pushed instead) */
function syncApply(k,d,ts){const t=k[0];
 if(k.indexOf(XP)===0)return xApply(k,d,ts);
 if(t==="r"){const id=d&&d.id!=null?String(d.id):Object.keys(R.sm).find(x=>skey("r",x)===k);if(id==null)return true;const cur=R.sm[id];
  if(cur&&(+cur.last||+cur.due||0)>ts)return false;
  if(!d){delete R.sm[id];return true}
  R.sm[id]={ef:+d.ef||2.5,n:d.n|0,iv:d.iv|0,due:+d.due||0,lapses:d.lapses|0,seen:d.seen|0,last:+d.last||0};return true}
 if(t==="v"){const id=d&&d.id!=null?String(d.id):(R.vault.find(x=>skey("v",String(x.id))===k)||{}).id;if(id==null)return true;
  const i=R.vault.findIndex(x=>String(x.id)===id),cur=i>=0?R.vault[i]:null;
  if(cur&&vMt(cur)>ts)return false;
  if(!d){if(i>=0)R.vault.splice(i,1);return true}
  const v={id};VF.forEach(f=>{if(d[f]!==null&&d[f]!==undefined)v[f]=d[f]});v.mt=+d.mt||ts;v.cnt=v.cnt|0;v.streak=v.streak|0;v.fixed=!!v.fixed;if(!TAGS[v.tag])v.tag="other";
  if(i>=0)R.vault[i]=v;else R.vault.push(v);return true}
 return true}
window.afRetSync={items:syncItems,apply:syncApply,done:()=>{persist();refreshView()}};
function vVault(){setCtx("Đang ở Hộp lỗi (Boîte à erreurs).");const wk=wkOf(new Date()),dg=R.diag[wk],open=R.vault.filter(v=>!v.fixed).length;
 const cnt={all:0};Object.keys(TAGS).forEach(k=>cnt[k]=0);R.vault.forEach(v=>{if(VT.done||!v.fixed){cnt.all++;cnt[v.tag]=(cnt[v.tag]||0)+1}});
 const list=R.vault.filter(v=>(VT.done||!v.fixed)&&(VT.tag==="all"||v.tag===VT.tag)).sort((a,b)=>(a.fixed-b.fixed)||b.cnt-a.cnt||b.last-a.last);
 $("#v").innerHTML=`<div class="ttl">${typeof DZ!=="undefined"?DZ:""}<h2 data-notr>${T("Boîte à erreurs","Mistake Vault","Boîte à erreurs")}</h2></div><div class="rt-wrap" data-notr>
 <p class="mu">${T("Mọi thẻ sai, lỗi gõ và câu nghe chép sai đều tự rơi vào đây, kèm nhãn lỗi. Đúng 2 lần liên tiếp thì lỗi được xếp vào “đã sửa”.","Every missed card, typo and dictation slip lands here automatically with an error tag. Two correct answers in a row mark it as fixed.","Chaque carte ratée, faute de frappe ou dictée manquée atterrit ici avec une étiquette. Deux bonnes réponses d’affilée la marquent comme corrigée.")}</p>
 <div class="rt-cta"><button class="pri" data-act="rt_diag">📝 ${T("Chẩn đoán tuần · 10 câu","Weekly diagnostic · 10 questions","Diagnostic hebdo · 10 questions")}</button><button data-act="rt_rescue">🌙 ${T("Ôn nhanh 2 phút","2-min review","Révision 2 min")}</button></div>
 <p class="mu" role="status">${dg?"✓ "+T("Tuần này: "+dg.ok+"/"+dg.n+" câu đúng.","This week: "+dg.ok+"/"+dg.n+" correct.","Cette semaine : "+dg.ok+"/"+dg.n+" justes."):T("Tuần này bạn chưa làm bài chẩn đoán.","You haven’t done this week’s diagnostic yet.","Tu n’as pas encore fait le diagnostic de cette semaine.")} · ${open} ${T("lỗi đang mở","open","ouvertes")}</p>
 <div class="rt-chips2" role="group" aria-label="${esc(L3("Lọc theo nhãn","Filter by tag","Filtrer par étiquette"))}">${["all"].concat(Object.keys(TAGS)).map(k=>`<button data-act="rt_vtag" data-k="${k}" aria-pressed="${VT.tag===k}" class="${VT.tag===k?"on":""}">${k==="all"?T("Tất cả","All","Tout"):esc(tagL(k))} <span class="n">${cnt[k]||0}</span></button>`).join("")}<button class="ghost" data-act="rt_vshow" aria-pressed="${VT.done}">${T("Hiện cả lỗi đã sửa","Show fixed too","Afficher les corrigées")}</button></div>
 ${list.length?`<ul class="rt-list">${list.map(v=>`<li class="${v.fixed?"fx":""}"><div class="rt-it-h"><b lang="fr">${esc(v.front)}</b></div><div>→ <b lang="fr">${esc(v.back.split("|")[0])}</b>${v.typed?` <span class="mu">(${T("bạn gõ","you typed","tu as tapé")}: <span lang="fr">${esc(v.typed)}</span>)</span>`:""}</div><div class="rt-meta mu">×${v.cnt}${v.fixed?" · ✓ "+T("đã sửa","fixed","corrigée"):""} · <label>${T("Nhãn","Tag","Étiquette")} <select class="rt-tagsel" data-id="${v.id}">${Object.keys(TAGS).map(k=>`<option value="${k}" ${v.tag===k?"selected":""}>${esc(tagL(k))}</option>`).join("")}</select></label> <button class="ghost" data-act="rt_del" data-id="${v.id}" aria-label="${esc(L3("Xoá lỗi này","Delete this entry","Supprimer cette entrée"))}">🗑</button></div></li>`).join("")}</ul>`
  :`<div class="card"><p>${T("Chưa có lỗi nào. Cứ luyện tập, lỗi sẽ tự xuất hiện ở đây.","No mistakes yet. Keep practising; they will show up here by themselves.","Aucune erreur pour l’instant. Continue de t’entraîner, elles apparaîtront ici toutes seules.")}</p></div>`}
 <h3>${T("Biểu đồ tuần: mức nhớ & thẻ vững","Weekly mastery & retention","Maîtrise & rétention hebdomadaires")}</h3>${chartHTML()}${backupHTML()}</div>`}
window.vVault=vVault;
try{const i=TABS.findIndex(x=>x[0]==="reglages");if(!TABS.some(x=>x[0]==="vault"))TABS.splice(i<0?TABS.length:i,0,["vault","Hộp lỗi"])}catch(e){}

/* sf flashcards: "Khó" => vault; lyric quiz misses => vault */
try{const _sf=ACT.sf_mark;ACT.sf_mark=function(t){try{if(t&&t.dataset&&t.dataset.k==="h"){const f=$(".sf-card .sf-term"),d=$(".sf-card .sf-def"),x=$(".sf-card .sf-ex");if(f&&d&&!$(".sf-ctl [data-k=h][aria-pressed=true]"))addMistake({src:"sf",front:f.textContent,back:d.textContent,ex:x?x.textContent:"",mode:"reveal",tag:"other"})}}catch(e){}return _sf.apply(this,arguments)}}catch(e){}
try{const _ms=ACT.msck;ACT.msck=function(t){let pre=null;try{const k=t.dataset.k,i=+t.dataset.i,x=(S.mus[k]||[])[i],inp=document.getElementById((k==="g"?"msg":"msl")+i);if(x&&inp)pre={x,k,v:inp.value,ans:k==="g"?String(x.da).split("|").map(a=>a.trim()).filter(Boolean):[x.fr]}}catch(e){}
 const r=_ms.apply(this,arguments);try{if(pre&&pre.v.trim()&&judge(pre.v,pre.ans)!=="ok"&&judge(pre.v,pre.ans)!==null)addMistake({src:"mus",front:"♪ "+(pre.k==="l"?(pre.x.vi||pre.x.fr):(pre.x.fr||"")),back:pre.ans.join("|"),typed:pre.v,hint:pre.x.vi||""})}catch(e){}return r}}catch(e){}

/* ---------------------------------------------------------------- A3: grammar highlighter + Minou micro-roleplay */
const W="[a-zàâçéèêëîïôûùüœ’']+",PRE="(?:^|[^a-zàâçéèêëîïôûùüœ’'])",POST="(?![a-zàâçéèêëîïôûùüœ’'])";
const SUBJ=["il faut que","il faudrait que","il est (?:important|nécessaire|essentiel|indispensable|possible|dommage|préférable|souhaitable|normal|temps) que","il serait (?:souhaitable|préférable|important|nécessaire|dommage|utile) que","je veux que","je voudrais que","je souhaite que","je souhaiterais que","j[’']aimerais que","je préfère que","je doute que","je ne pense pas que","je ne crois pas que","je regrette que","bien que","quoique","pour que","afin que","avant que","jusqu[’']à ce que","à condition que","à moins que","pourvu que","sans que"];
const RX={subj:new RegExp("("+SUBJ.join("|")+")(?:\\s+"+W+"){1,3}"+POST,"gi"),
 relc:new RegExp("((?:(?:à|dans|pour|avec|sans|sur|sous|chez|parmi|entre|grâce à|près de|autour de)\\s+)?(?:lequel|laquelle|lesquels|lesquelles)|auquel|auxquels|auxquelles|duquel|desquels|desquelles|ce à quoi|ce dont)"+POST,"gi")};
const CONN=[["cependant","opp"],["pourtant","opp"],["néanmoins","opp"],["toutefois","opp"],["en revanche","opp"],["par contre","opp"],["alors que","opp"],["tandis que","opp"],["au contraire","opp"],["certes","con"],["malgré","con"],["même si","con"],["en effet","cau"],["car","cau"],["puisque","cau"],["parce que","cau"],["grâce à","cau"],["à cause de","cau"],["c[’']est pourquoi","cse"],["par conséquent","cse"],["donc","cse"],["ainsi","cse"],["de ce fait","cse"],["si bien que","cse"],["d[’']où","cse"],["afin de","but"],["de manière à","but"],["de plus","add"],["en outre","add"],["par ailleurs","add"],["d[’']ailleurs","add"],["d[’']une part","add"],["d[’']autre part","add"],["de surcroît","add"]];
const CT={opp:["Đối lập","Contrast","Opposition"],con:["Nhượng bộ","Concession","Concession"],cau:["Nguyên nhân","Cause","Cause"],cse:["Kết quả","Consequence","Conséquence"],but:["Mục đích","Purpose","But"],add:["Bổ sung ý","Addition","Addition"]};
const CEX={opp:"Il est jeune ; cependant, il est très mûr.",con:"Malgré la pluie, nous sommes sortis.",cau:"Je reste, car j’ai du travail.",cse:"Il pleut, c’est pourquoi je reste.",but:"Il travaille afin de réussir.",add:"De plus, le loyer est raisonnable."};
const RXC=new RegExp(PRE+"("+CONN.map(c=>c[0]).join("|")+")"+POST,"gi");
const INFO={
 subj:{t:["Subjonctif présent","Subjonctif présent","Subjonctif présent"],
  r:["Dùng sau từ chỉ mong muốn, bắt buộc, nghi ngờ, cảm xúc hoặc sau các liên từ như bien que, pour que, avant que, à moins que.","Used after wishes, obligation, doubt, emotion, or conjunctions such as bien que, pour que, avant que, à moins que.","Après un souhait, une obligation, un doute, une émotion ou des conjonctions comme bien que, pour que, avant que, à moins que."],
  f:"que + radical de « ils » au présent + e, es, e, ions, iez, ent. Irréguliers : être → soit · avoir → ait · aller → aille · faire → fasse · pouvoir → puisse · savoir → sache.",ex:"Il faut que tu finisses avant midi."},
 relc:{t:["Pronom relatif composé","Pronom relatif composé","Pronom relatif composé"],
  r:["Đứng sau giới từ để thay cho một danh từ chỉ vật. Hợp với giống/số của danh từ. À + lequel → auquel; de + lequel → duquel.","Follows a preposition and replaces a thing. Agrees with the noun. à + lequel → auquel; de + lequel → duquel.","Après une préposition, remplace un nom de chose. S’accorde avec le nom. à + lequel → auquel ; de + lequel → duquel."],
  f:"préposition + lequel / laquelle / lesquels / lesquelles (auquel, auxquelles, duquel, desquels…). Pour une personne : préposition + qui.",ex:"Le projet pour lequel je travaille est passionnant."}};
function findMatches(text){const m=[];let x;
 RX.subj.lastIndex=0;while((x=RX.subj.exec(text))){m.push({s:x.index,e:x.index+x[0].length,k:"subj"});if(x[0].length===0)RX.subj.lastIndex++}
 RX.relc.lastIndex=0;while((x=RX.relc.exec(text))){m.push({s:x.index,e:x.index+x[0].length,k:"relc"})}
 RXC.lastIndex=0;while((x=RXC.exec(text))){const w=x[1],st=x.index+x[0].length-w.length;const c=CONN.find(c=>new RegExp("^"+c[0]+"$","i").test(w));m.push({s:st,e:st+w.length,k:"conn",ct:c?c[1]:"add"})}
 m.sort((a,b)=>a.s-b.s||(b.e-b.s)-(a.e-a.s));const out=[];let end=-1;m.forEach(q=>{if(q.s>=end){out.push(q);end=q.e}else if(q.k==="subj"&&out.length&&out[out.length-1].k==="conn"&&q.s<=out[out.length-1].s){out[out.length-1]=q;end=q.e}});return out}
function hl(text){const ms=findMatches(text);let o="",p=0;ms.forEach(q=>{o+=esc(text.slice(p,q.s))+`<button type="button" class="rt-g rt-g-${q.k}" data-act="rt_g" data-k="${q.k}" ${q.ct?`data-ct="${q.ct}"`:""} aria-expanded="false" aria-haspopup="dialog" lang="fr">${esc(text.slice(q.s,q.e))}</button>`;p=q.e});return o+esc(text.slice(p))}
function used(text){const s=new Set();findMatches(text).forEach(q=>s.add(q.k));return s}
let TIP=null;
function tipClose(){if(TIP){TIP.btn.setAttribute("aria-expanded","false");TIP.el.remove();const b=TIP.btn;TIP=null;try{b.focus({preventScroll:true})}catch(e){}}}
function tipOpen(btn){if(TIP&&TIP.btn===btn)return tipClose();if(TIP)tipClose();const k=btn.dataset.k,ct=btn.dataset.ct;let title,rule,form,ex;
 if(k==="conn"){title=L3("Connecteur logique · ","Logical connector · ","Connecteur logique · ")+L3.apply(null,CT[ct]);rule=L3("Nối hai ý và cho biết quan hệ giữa chúng. Rất hay dùng ở trình độ B1/B2 để lập luận.","Links two ideas and signals the relation between them. Key for B1/B2 argumentation.","Relie deux idées et indique leur rapport. Essentiel pour argumenter en B1/B2.");form=btn.textContent;ex=CEX[ct]}
 else{const i=INFO[k];title=L3.apply(null,i.t);rule=L3.apply(null,i.r);form=i.f;ex=i.ex}
 const el=document.createElement("div");el.className="rt-tip";el.setAttribute("role","dialog");el.setAttribute("aria-label",title);el.setAttribute("data-notr","");
 el.innerHTML=`<b>${esc(title)}</b><p>${esc(rule)}</p>${k==="conn"?"":`<p class="rt-form" lang="fr">${esc(form)}</p>`}<p class="rt-ex" lang="fr">« ${esc(ex)} »</p><button class="ghost" data-act="rt_gx">${T("Đóng","Close","Fermer")}</button>`;
 document.body.appendChild(el);btn.setAttribute("aria-expanded","true");TIP={el,btn};
 const r=btn.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,vw=document.documentElement.clientWidth,vh=window.innerHeight;
 let left=Math.max(8,Math.min(vw-w-8,r.left+r.width/2-w/2)),top=r.bottom+8;if(top+h>vh-8)top=Math.max(8,r.top-h-8);el.style.left=left+"px";el.style.top=top+"px";}
Object.assign(ACT,{rt_g:t=>tipOpen(t),rt_gx:()=>tipClose()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(TIP)tipClose();else if($("#rtov")){closeOv();SS=null;refreshView()}}
 if(e.key==="Tab"&&$("#rtov")){const f=$$("#rtov button:not([disabled]),#rtov input,#rtov select,#rtov textarea,#rtov [tabindex='-1']").filter(x=>x.offsetParent!==null||x===document.activeElement);if(f.length){const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}}},true);
document.addEventListener("click",e=>{if(TIP&&!e.target.closest(".rt-tip")&&!e.target.closest(".rt-g")){TIP.btn.setAttribute("aria-expanded","false");TIP.el.remove();TIP=null}},true);
/* highlight structures in Minou's replies (text nodes only, never inside buttons/code) */
function hlNode(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest("button,code,pre,script,style,.rt-g")&&n.nodeValue.trim().length>6?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}),list=[];while(w.nextNode())list.push(w.currentNode);
 list.forEach(n=>{const ms=findMatches(n.nodeValue);if(!ms.length)return;const sp=document.createElement("span");sp.innerHTML=hl(n.nodeValue);n.replaceWith(...sp.childNodes)})}
const _rm=window.renderMsgs;window.renderMsgs=function(){const r=_rm.apply(this,arguments);try{if(CUR!=="em")$$("#msgs .m.a").forEach(hlNode)}catch(e){}return r};

const RP=[
 {id:"job",ic:"💼",t:["Phỏng vấn xin việc","Job interview pitch","Entretien d’embauche"],g:["Giới thiệu bản thân, giải thích động lực, nói điểm yếu.","Introduce yourself, explain your motivation, name a weakness.","Te présenter, expliquer ta motivation, citer un point faible."],
  steps:[
  {m:"Bonjour et merci d’être venu(e). Pouvez-vous vous présenter en quelques phrases ?",o:[
   {t:"Bonjour, je m’appelle Linh. Je suis ingénieure et j’ai cinq ans d’expérience dans un secteur où la rigueur est essentielle.",ok:1,w:["Rõ ràng, lịch sự, có chi tiết cụ thể.","Clear, polite, with concrete detail.","Clair, poli, avec un détail concret."]},
   {t:"Moi c’est Linh, je fais ingénieure depuis cinq ans, voilà.",w:["Quá thân mật và “faire ingénieure” sai; nên nói “je suis ingénieure”.","Too casual, and “faire ingénieure” is wrong; say “je suis ingénieure”.","Trop familier, et « faire ingénieure » est incorrect ; dis « je suis ingénieure »."]},
   {t:"Je suis Linh, j’ai travaillé et j’aime bien beaucoup le travail.",w:["Mơ hồ, không có thông tin; “bien beaucoup” không tự nhiên.","Vague and unnatural (“bien beaucoup”).","Vague et peu naturel (« bien beaucoup »)."]}]},
  {m:"Pourquoi souhaitez-vous rejoindre notre entreprise ?",o:[
   {t:"Parce que vos valeurs correspondent aux miennes et que je souhaite que mes compétences servent un projet dans lequel je crois.",ok:1,w:["Có “je souhaite que + subjonctif” (servent) và “dans lequel”: đúng B2.","Uses “je souhaite que + subjunctive” (servent) and “dans lequel”: B2.","Utilise « je souhaite que + subjonctif » (servent) et « dans lequel » : B2."]},
   {t:"Parce que je veux que vous me donnez un travail.",w:["Sau “je veux que” phải dùng subjonctif: “vous me donniez”.","After “je veux que” you need the subjunctive: “vous me donniez”.","Après « je veux que », il faut le subjonctif : « vous me donniez »."]},
   {t:"Parce que j’ai besoin de argent.",w:["Sai: “d’argent” (de + nguyên âm → d’). Và động cơ nghe thiếu chuyên nghiệp.","Wrong: “d’argent”, and the motive sounds unprofessional.","Faux : « d’argent », et le motif paraît peu professionnel."]}]},
  {m:"Et quel est votre principal point faible ?",o:[
   {t:"Je suis perfectionniste ; cependant, j’apprends à déléguer afin que toute l’équipe progresse.",ok:1,w:["Có connecteur (cependant) và “afin que + subjonctif”.","Has a connector (cependant) and “afin que + subjunctive”.","Contient un connecteur (cependant) et « afin que + subjonctif »."]},
   {t:"Je n’ai aucun point faible.",w:["Ngắn và thiếu tự nhiên trong phỏng vấn; hãy nêu điểm yếu kèm cách khắc phục.","Too short and unconvincing; name one and how you handle it.","Trop court et peu crédible ; cite-en un et dis comment tu le gères."]},
   {t:"Je suis souvent en retard, mais bon, ça va.",w:["Thiếu chuyên nghiệp; “mais bon” là khẩu ngữ.","Unprofessional; “mais bon” is colloquial.","Peu professionnel ; « mais bon » est familier."]}]}],
  free:"Pour terminer : convainquez-moi en deux phrases que vous êtes la bonne personne pour ce poste."},
 {id:"cafe",ic:"☕",t:["Gọi món ở quán cà phê","Ordering at a café","Commander au café"],g:["Gọi món lịch sự, xử lý khi hết món.","Order politely, handle an unavailable item.","Commander poliment, réagir à une rupture de stock."],
  steps:[
  {m:"Bonjour ! Qu’est-ce que je vous sers ?",o:[
   {t:"Bonjour, je voudrais un café crème et un croissant, s’il vous plaît.",ok:1,w:["Điều kiện cách “je voudrais” + s’il vous plaît: lịch sự đúng chuẩn.","The conditional “je voudrais” + s’il vous plaît: perfectly polite.","Le conditionnel « je voudrais » + s’il vous plaît : parfaitement poli."]},
   {t:"Donne-moi un café et un croissant.",w:["Dùng “tu” và mệnh lệnh với người lạ là bất lịch sự; dùng “vous”.","“Tu” + imperative with a stranger is rude; use “vous”.","« Tu » + impératif avec un inconnu est impoli ; utilise « vous »."]},
   {t:"Je veux café et croissant.",w:["Thiếu mạo từ (un café) và quá cộc.","Missing articles (un café) and too blunt.","Articles manquants (un café) et trop sec."]}]},
  {m:"Désolée, il n’y a plus de croissants. Je peux vous proposer un pain au chocolat.",o:[
   {t:"Ce n’est pas grave. Je prendrai un pain au chocolat, à moins que vous n’ayez des viennoiseries aux amandes.",ok:1,w:["“à moins que” + subjonctif (ayez), tương lai “je prendrai”.","“à moins que” + subjunctive (ayez), future “je prendrai”.","« à moins que » + subjonctif (ayez), futur « je prendrai »."]},
   {t:"Non, je veux un croissant, c’est nul ici.",w:["Thô lỗ; hãy chấp nhận hoặc hỏi lựa chọn khác.","Rude; accept or ask for another option.","Impoli ; accepte ou demande une autre option."]},
   {t:"Oui, je prends lui.",w:["Sai đại từ: “je le prends” hoặc “je prends ça”.","Wrong pronoun: “je le prends” or “je prends ça”.","Pronom incorrect : « je le prends » ou « je prends ça »."]}]},
  {m:"Voulez-vous boire quelque chose en plus ?",o:[
   {t:"Volontiers. Auriez-vous une carafe d’eau ? J’en ai besoin car j’ai très soif.",ok:1,w:["“auriez-vous” rất lịch sự; “en” thay cho “d’eau”; có “car”.","“Auriez-vous” is very polite; “en” replaces “d’eau”; uses “car”.","« Auriez-vous » est très poli ; « en » remplace « d’eau » ; utilise « car »."]},
   {t:"Oui, un eau.",w:["“eau” là giống cái: “une eau” hoặc tốt hơn “un verre d’eau”.","“eau” is feminine: “une eau”, or better “un verre d’eau”.","« eau » est féminin : « une eau », ou mieux « un verre d’eau »."]},
   {t:"Non merci, c’est tout, bye.",w:["Hợp lệ nhưng “bye” quá thân mật; dùng “au revoir”.","Fine, but “bye” is too casual; use “au revoir”.","Correct mais « bye » est trop familier ; dis « au revoir »."]}]}],
  free:"Voilà votre commande. Autre chose ? Répondez avec deux phrases : payez et faites un compliment sur le café."},
 {id:"mail",ic:"✉️",t:["Email trang trọng","Formal email phrasing","Rédiger un email formel"],g:["Chào hỏi, đề nghị, giải thích lý do, kết thư.","Greeting, request, justification, closing.","Formule d’appel, demande, justification, conclusion."],
  steps:[
  {m:"Vous écrivez à une directrice pour demander un rendez-vous. Comment commencer l’email ?",o:[
   {t:"Madame la Directrice,",ok:1,w:["Mở đầu chuẩn cho thư trang trọng.","The standard formal opening.","L’ouverture formelle standard."]},
   {t:"Salut Madame,",w:["“Salut” quá thân mật cho thư trang trọng.","“Salut” is too casual for a formal email.","« Salut » est trop familier pour un email formel."]},
   {t:"Cher Madame,",w:["Sai giống: “Chère Madame”, và vẫn kém trang trọng.","Wrong gender: “Chère Madame”, and still less formal.","Mauvais genre : « Chère Madame », et moins formel."]}]},
  {m:"Comment formuler la demande de rendez-vous ?",o:[
   {t:"Je me permets de vous écrire afin de solliciter un entretien. Il serait souhaitable que nous puissions en discuter la semaine prochaine.",ok:1,w:["“Il serait souhaitable que” + subjonctif (puissions): rất B2.","“Il serait souhaitable que” + subjunctive (puissions): very B2.","« Il serait souhaitable que » + subjonctif (puissions) : très B2."]},
   {t:"Je veux vous voir la semaine prochaine.",w:["Quá thẳng, thiếu lịch sự.","Too direct, not polite enough.","Trop direct, pas assez poli."]},
   {t:"Je voulais vous voir pour que vous m’aidez.",w:["Sau “pour que” cần subjonctif: “vous m’aidiez”.","After “pour que” use the subjunctive: “vous m’aidiez”.","Après « pour que », subjonctif : « vous m’aidiez »."]}]},
  {m:"Comment justifier l’urgence de la demande ?",o:[
   {t:"Le projet pour lequel je vous écris nécessite votre accord ; c’est pourquoi un échange rapide me semble indispensable.",ok:1,w:["“pour lequel” + “c’est pourquoi”: cấu trúc B2 điển hình.","“pour lequel” + “c’est pourquoi”: a typical B2 pattern.","« pour lequel » + « c’est pourquoi » : un schéma B2 typique."]},
   {t:"Parce que le projet, il est urgent, voilà.",w:["Khẩu ngữ, lặp chủ ngữ (le projet, il…).","Colloquial, with a repeated subject (le projet, il…).","Familier, avec un sujet répété (le projet, il…)."]},
   {t:"Le projet que pour lequel je vous écris est important.",w:["Thừa “que”; chỉ cần “pour lequel”.","Extra “que”; just “pour lequel”.","« que » en trop ; seulement « pour lequel »."]}]}],
  free:"Rédigez à votre façon la phrase de conclusion de l’email (formule de politesse comprise)."},
 {id:"opinion",ic:"💬",t:["Nêu ý kiến & tranh luận","Giving an opinion","Donner son opinion"],g:["Bày tỏ quan điểm, lập luận, phản biện.","State a view, build an argument, answer an objection.","Exprimer un avis, argumenter, répondre à une objection."],
  steps:[
  {m:"Pensez-vous que les réseaux sociaux nuisent à la concentration ?",o:[
   {t:"À mon avis, ils y nuisent, bien que certains usages soient très utiles.",ok:1,w:["“bien que + subjonctif (soient)” cho thấy sự nhượng bộ.","“bien que + subjunctive (soient)” shows concession.","« bien que + subjonctif (soient) » marque la concession."]},
   {t:"Moi je pense que oui parce que c’est comme ça.",w:["Không có lập luận (“c’est comme ça”).","No actual argument (“c’est comme ça”).","Aucun argument réel (« c’est comme ça »)."]},
   {t:"Je ne suis pas d’accord que c’est vrai.",w:["Sai cấu trúc; nói “Je ne suis pas d’accord avec cette idée”.","Wrong structure; say “Je ne suis pas d’accord avec cette idée”.","Structure fautive ; dis « Je ne suis pas d’accord avec cette idée »."]}]},
  {m:"Faut-il limiter leur usage à l’école ?",o:[
   {t:"Je trouve qu’il faut que les élèves apprennent à s’en servir plutôt que de l’interdire ; d’une part c’est réaliste, d’autre part c’est éducatif.",ok:1,w:["“il faut que + apprennent” (subjonctif) + “d’une part… d’autre part”.","“il faut que + apprennent” (subjunctive) + “d’une part… d’autre part”.","« il faut que + apprennent » (subjonctif) + « d’une part… d’autre part »."]},
   {t:"Oui, interdire tout, point.",w:["Cộc và thiếu lập luận.","Blunt and unargued.","Sec et sans argument."]},
   {t:"Il faut que les élèves apprennent beaucoup.",w:["Đúng ngữ pháp nhưng chưa trả lời câu hỏi (limiter?).","Grammatical but doesn’t answer the question (limit?).","Grammaticalement correct mais ne répond pas à la question (limiter ?)."]}]},
  {m:"Un dernier argument contre votre position ?",o:[
   {t:"Certes, mais les études auxquelles on se réfère montrent des résultats nuancés ; en effet, tout dépend de l’encadrement.",ok:1,w:["“auxquelles” + “en effet” + “certes, mais”: rất B2.","“auxquelles” + “en effet” + “certes, mais”: very B2.","« auxquelles » + « en effet » + « certes, mais » : très B2."]},
   {t:"Les études que je me réfère disent le contraire.",w:["“se référer à” → “auxquelles je me réfère”.","“se référer à” → “auxquelles je me réfère”.","« se référer à » → « auxquelles je me réfère »."]},
   {t:"Je sais pas, c’est juste mon avis.",w:["Thiếu “ne” và không lập luận.","Missing “ne”, and no argument.","« ne » manquant et pas d’argument."]}]}],
  free:"Concluez votre opinion en deux phrases, avec au moins un connecteur logique."}];
let RS=null;
function rpMenu(){const b=ov(L3("Minou · kịch bản B1/B2","Minou · B1/B2 scenarios","Minou · scénarios B1/B2"));
 b.innerHTML=head(T("Minou · kịch bản B1/B2","Minou · B1/B2 scenarios","Minou · scénarios B1/B2"))+`<p class="mu">${T("Chọn một tình huống ngắn. Mỗi lượt có 3 cách đáp; câu có cấu trúc B1/B2 sẽ được tô sáng, bấm vào để xem giải thích.","Pick a short situation. Each turn has 3 replies; B1/B2 structures are highlighted: tap one for a breakdown.","Choisis une courte situation. Chaque tour propose 3 réponses ; les structures B1/B2 sont surlignées : touche-en une pour l’explication.")}</p><div class="rt-sc">${RP.map(s=>`<button data-act="rt_rps" data-id="${s.id}" class="rt-scb"><span aria-hidden="true">${s.ic}</span><b>${esc(L3.apply(null,s.t))}</b><span class="mu">${esc(L3.apply(null,s.g))}</span>${R.rp[s.id]?`<span class="tag">✓ ${R.rp[s.id].best}/3</span>`:""}</button>`).join("")}</div>`;boxFocus(".rt-scb")}
function rpDraw(){const b=$("#rtov .rt-box");if(!b||!RS)return;const s=RS.s,i=RS.i,st=s.steps[i],title=esc(L3.apply(null,s.t));
 let h=head(title)+`<div class="rt-prog" role="progressbar" aria-valuemin="0" aria-valuemax="4" aria-valuenow="${i}" aria-label="${esc(L3("Tiến độ","Progress","Progression"))}"><i style="width:${i*25}%"></i></div><div class="rt-chat" aria-live="polite">`;
 for(let k=0;k<=Math.min(i,2);k++){const q=s.steps[k];h+=`<div class="rt-b mi"><span class="rt-av" aria-hidden="true">🐾</span><p lang="fr">${hl(q.m)}</p></div>`;
  if(RS.ch[k]!=null){const o=q.o[RS.ch[k]];h+=`<div class="rt-b me"><p lang="fr">${hl(o.t)}</p></div><div class="rt-fb ${o.ok?"ok":"no"}" role="status">${o.ok?"✓ ":"✗ "}${esc(L3.apply(null,o.w))}${o.ok?"":`<br>${T("Gợi ý","Better","Mieux")}: <span lang="fr">${hl(q.o.find(x=>x.ok).t)}</span>`}</div>`}}
 if(i<3&&RS.ch[i]==null){const sh=RS.ord[i];h+=`</div><div class="rt-opts" role="group" aria-label="${esc(L3("Chọn câu trả lời","Choose a reply","Choisis une réponse"))}">${sh.map(j=>`<button data-act="rt_rpc" data-j="${j}" lang="fr">${esc(st.o[j].t)}</button>`).join("")}</div>`}
 else if(i<3){h+=`</div><div class="row"><button class="pri" data-act="rt_rpn">${T("Tiếp","Next","Suivant")} →</button></div>`}
 else{const fs=RS.free;h+=`<div class="rt-b mi"><span class="rt-av" aria-hidden="true">🐾</span><p lang="fr">${hl(s.free)}</p></div></div>`;
  if(!fs)h+=`<label class="mu" for="rt-fw">${T("Tự viết câu trả lời (bằng tiếng Pháp)","Write your own answer (in French)","Écris ta propre réponse (en français)")}</label><textarea id="rt-fw" rows="3" lang="fr" autocapitalize="none" spellcheck="false"></textarea><div class="row"><button class="pri" data-act="rt_rpf">${T("Nhận phản hồi","Get feedback","Obtenir un retour")}</button></div>`;
  else{const u=used(fs),all=["subj","relc","conn"];h+=`<div class="rt-b me"><p lang="fr">${hl(fs)}</p></div><div class="rt-fb ok" role="status"><b>${RS.score}/3</b> ${T("lựa chọn tốt.","good choices.","bons choix.")}<ul>${all.map(k=>`<li>${u.has(k)?"✓":"○"} ${esc(k==="conn"?L3("Connecteur logique","Logical connector","Connecteur logique"):L3.apply(null,INFO[k].t))}</li>`).join("")}</ul><p class="mu">${u.size>=2?T("Rất tốt! Hãy xem các cụm được tô sáng.","Great! Tap the highlighted phrases to review them.","Très bien ! Touche les expressions surlignées pour les revoir."):T("Thử thêm một connecteur (cependant, c’est pourquoi…) hoặc một subjonctif (il faut que…) lần sau nhé.","Next time try adding a connector (cependant, c’est pourquoi…) or a subjunctive (il faut que…).","La prochaine fois, ajoute un connecteur (cependant, c’est pourquoi…) ou un subjonctif (il faut que…).")}</p></div><div class="row"><button data-act="rt_rpm">${T("Chọn tình huống khác","Another scenario","Autre scénario")}</button><button data-act="rt_close">${T("Xong","Done","Terminer")}</button></div>`}}
 b.innerHTML=h;boxFocus(RS.free?"button":i<3&&RS.ch[i]==null?".rt-opts button":i<3?"[data-act=rt_rpn]":"#rt-fw");const c=b.querySelector(".rt-chat");if(c)c.scrollTop=c.scrollHeight}
Object.assign(ACT,{
 rt_rp:()=>rpMenu(),rt_rpm:()=>rpMenu(),
 rt_rps:t=>{const s=RP.find(x=>x.id===t.dataset.id);if(!s)return;RS={s,i:0,ch:[],ord:s.steps.map(st=>shuf(st.o.map((_,j)=>j))),score:0,free:null};ov(L3.apply(null,s.t));rpDraw()},
 rt_rpc:t=>{if(!RS||RS.ch[RS.i]!=null)return;const j=+t.dataset.j,st=RS.s.steps[RS.i],o=st.o[j];RS.ch[RS.i]=j;if(o.ok)RS.score++;
  else{const good=st.o.find(x=>x.ok);addMistake({src:"rp",front:"💬 "+st.m,back:good.t,typed:o.t,hint:L3.apply(null,o.w),tag:"other",mode:"reveal"})}
  hit(!!o.ok);persist();rpDraw()},
 rt_rpn:()=>{if(RS){RS.i++;rpDraw()}},
 rt_rpf:()=>{const el=$("#rt-fw"),v=el?el.value.trim():"";if(v.length<8)return toast(L3("Viết ít nhất một câu nhé","Write at least one sentence","Écris au moins une phrase"));RS.free=v;const r=R.rp[RS.s.id]||(R.rp[RS.s.id]={best:0});r.best=Math.max(r.best,RS.score);r.ts=Date.now();R.lastReview=Date.now();R.swept=Date.now();snapshot();persist();try{bumpDay()}catch(e){}rpDraw()}});

/* ---------------------------------------------------------------- page wrappers */
function rescueBar(){const now=Date.now(),due=cardsPool().filter(c=>R.sm[c.cid]&&R.sm[c.cid].due<=now).length+R.vault.filter(v=>!v.fixed).length;const wk=wkOf(new Date());
 return`<section class="rt-rescue" data-notr aria-label="${esc(L3("Ôn nhanh","Quick review","Révision rapide"))}"><button class="pri rt-big" data-act="rt_rescue"><span aria-hidden="true">🌙</span> ${T("Je suis fatigué(e) — Ôn nhanh 2 phút","Je suis fatigué(e) — 2-Min Rescue","Je suis fatigué(e) — Sauvetage 2 min")}<small>${T("5 thẻ, tự gõ hoặc xếp câu, "+due+" thẻ đang đợi","5 cards, type or reorder, "+due+" waiting","5 cartes, à taper ou à remettre en ordre, "+due+" en attente")}</small></button>
 <div class="rt-side"><button data-act="tab" data-t="vault">📓 ${T("Hộp lỗi","Mistake Vault","Boîte à erreurs")} <span class="n">${R.vault.filter(v=>!v.fixed).length}</span></button><button data-act="rt_rp">🎭 ${T("Kịch bản Minou","Minou roleplay","Jeu de rôle Minou")}</button>${R.diag[wk]?"":`<button data-act="rt_diag">📝 ${T("Chẩn đoán tuần","Weekly diagnostic","Diagnostic hebdo")}</button>`}</div></section>`}
const _vProg=window.vProg;
window.vProg=function(){const r=_vProg.apply(this,arguments);try{const v=$("#v"),ttl=v.querySelector(".ttl");if(ttl){ttl.insertAdjacentHTML("afterend",rescueBar()+deskHTML());v.insertAdjacentHTML("beforeend",backupHTML())}}catch(e){console.error("retention",e)}return r};
const _vSalon=window.vSalon;
window.vSalon=function(){const r=_vSalon.apply(this,arguments);try{const p=$("#v p.mu");if(p)p.insertAdjacentHTML("afterend",`<div class="card bowed rt-rpcard" data-notr><span class="tag">B1 / B2</span><p class="big" style="padding:6px 0">${T("Minou · kịch bản mini","Minou · micro-roleplay","Minou · mini jeu de rôle")}</p><p class="mu">${T("Phỏng vấn, gọi món, email trang trọng, nêu ý kiến.","Job interview, café order, formal email, giving opinions.","Entretien, café, email formel, donner son avis.")}</p><button class="pri" data-act="rt_rp">🎭 ${T("Bắt đầu","Start","Commencer")}</button></div>`)}catch(e){}return r};
const _chatDraw=window.chatDraw;
window.chatDraw=function(){const r=_chatDraw.apply(this,arguments);try{if(CUR!=="em"){const dm=$("#dm");if(dm&&!dm.querySelector("[data-act=rt_rp]"))dm.insertAdjacentHTML("beforeend",`<button data-act="rt_rp" data-notr>🎭 ${T("Kịch bản","Roleplay","Jeu de rôle")}</button>`)}}catch(e){}return r};

/* ---------------------------------------------------------------- styles */
const css=`
.rt-rescue{display:flex;flex-wrap:wrap;gap:12px;align-items:stretch;margin:14px 0}
.rt-rescue .rt-big{flex:1 1 320px;min-height:64px;font-size:calc(19px*var(--fs,1));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:12px 20px}
.rt-rescue .rt-big::before{display:none!important}.rt-rescue .rt-big,.rt-rescue .rt-big small{color:var(--on)!important}.rt-rescue .rt-big small{font-size:calc(13px*var(--fs,1));opacity:1;font-weight:400}
.rt-side{display:flex;flex-direction:column;gap:8px;flex:0 1 220px}.rt-side button{flex:1}
.rt-side .n,.rt-chips2 .n{background:var(--hl);color:var(--ink);border-radius:999px;padding:0 8px;margin-left:4px;font-size:.85em}
.rt-desk{margin:16px 0;background:var(--paper);border:calc(1.5px*var(--bw,1)) solid var(--line);border-radius:calc(18px*var(--rd,1));padding:14px 16px}
.rt-desk h3{margin:0 0 8px}.rt-svg{display:block;width:100%;height:auto;max-height:260px}
.rt-obj.off{opacity:.2;filter:grayscale(1)}.rt-obj.on.pulse{animation:rtpulse 1.1s ease 2}
.rt-glow{animation:rtglow 4s ease-in-out infinite}.rt-steam{animation:rtsteam 3s ease-in-out infinite}
.rt-m{animation:rtfloat 6s ease-in-out infinite}
.rt-broom{opacity:0}.rt-desk.swept .rt-broom{animation:rtsweep 1.6s ease-in-out 1}
@keyframes rtglow{50%{opacity:.7}}@keyframes rtsteam{0%,100%{opacity:.35;transform:translateY(0)}50%{opacity:.8;transform:translateY(-3px)}}
@keyframes rtfloat{50%{transform:translate(4px,-6px)}}@keyframes rtpulse{50%{transform:translateY(-6px)}}
@keyframes rtsweep{0%{opacity:1;transform:translateX(-80px)}90%{opacity:1}100%{opacity:0;transform:translateX(700px)}}
.rt-bar,.rt-prog{height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin:8px 0}.rt-bar i,.rt-prog i{display:block;height:100%;background:var(--rose);border-radius:99px;transition:width .4s}
.rt-chips{list-style:none;display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:8px 0 0}.rt-chips button.on{border-color:var(--ok);color:var(--ink)}
.rt-dustmsg{margin:6px 0 0}.rt-sc{margin:4px 0}
.rt-wrap .rt-cta{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}
.rt-chips2{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.rt-chips2 button.on{background:var(--rose);color:var(--on);border-color:var(--rose)}.rt-chips2 button.on .n{color:var(--ink)}
.rt-list{list-style:none;padding:0;margin:10px 0;display:grid;gap:10px}.rt-list li{background:var(--paper);border:calc(1.5px*var(--bw,1)) solid var(--line);border-radius:calc(14px*var(--rd,1));padding:10px 14px}.rt-list li.fx{opacity:.8}
.rt-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:4px}.rt-meta select{font-size:16px;padding:4px 8px;background:var(--paper);border:1px solid var(--line);border-radius:8px}
.rt-chart{margin:8px 0;padding:10px;background:var(--paper);border:calc(1.5px*var(--bw,1)) solid var(--line);border-radius:calc(14px*var(--rd,1))}.rt-chart svg{width:100%;height:auto}
.rt-leg span[class^=k]{display:inline-block;width:12px;height:12px;border-radius:3px;margin:0 4px 0 12px;vertical-align:-1px}.rt-leg .k1{background:var(--rose)}.rt-leg .k2{background:var(--ok)}.rt-leg .k3{background:transparent;border:2px solid var(--ink);transform:rotate(45deg) scale(.8)}
.rt-tb{border-collapse:collapse;width:100%;margin-top:6px}.rt-tb th,.rt-tb td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:left}
.rt-bk{margin:20px 0}
.rt-ov{position:fixed;inset:0;z-index:9000;background:rgba(40,20,30,.55);display:flex;align-items:center;justify-content:center;padding:12px}
.rt-box{background:var(--paper);color:var(--ink);border:calc(2px*var(--bw,1)) solid var(--line);border-radius:calc(20px*var(--rd,1));padding:16px 18px;width:min(560px,100%);max-height:calc(100vh - 24px);overflow:auto;outline:none;box-shadow:0 12px 40px var(--shadow)}
.rt-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.rt-h h2{margin:0;font-size:calc(22px*var(--fs,1))}
.rt-q{font-size:calc(22px*var(--fs,1));margin:10px 0}.rt-gap{display:inline-block;min-width:4.5em;border-bottom:3px solid var(--rose);text-align:center}
.rt-box input[type=text],.rt-box textarea{flex:1 1 200px;min-width:0;font-size:16px;padding:10px 12px;border:2px solid var(--line);border-radius:12px;background:var(--cat);color:var(--ink)}
.rt-box textarea{width:100%;box-sizing:border-box}
.rt-fb{margin:10px 0;padding:10px 12px;border-radius:12px;background:var(--hl);color:var(--ink);border-left:5px solid var(--rose)}.rt-fb.ok{border-left-color:var(--ok)}.rt-fb.no{border-left-color:var(--bad)}
.rt-pick{min-height:48px;padding:8px 10px;border:2px dashed var(--line);border-radius:12px;margin:8px 0;font-size:calc(19px*var(--fs,1))}.rt-pick span{display:inline-block;background:var(--hl);color:var(--ink);padding:2px 8px;border-radius:8px;margin:2px}
.rt-bank{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.rt-bank button[disabled]{opacity:.45}
.rt-end .big{font-size:calc(40px*var(--fs,1));text-align:center;margin:8px 0}.rt-tg{padding-left:18px}
.rt-sc{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.rt-scb{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;border-radius:calc(16px*var(--rd,1));padding:12px 14px}
.rt-chat{max-height:46vh;overflow:auto;margin:8px 0;display:grid;gap:8px}.rt-b{max-width:92%;padding:8px 12px;border-radius:16px;line-height:1.5}.rt-b p{margin:0}.rt-b.mi{background:var(--hl);color:var(--ink);justify-self:start}.rt-b.me{background:var(--rose);color:var(--on);justify-self:end}
.rt-b.me .rt-g{color:var(--on);border-bottom-color:var(--on);background:transparent}
.rt-av{margin-right:6px}.rt-opts{display:grid;gap:8px;margin:8px 0}.rt-opts button{text-align:left;border-radius:calc(14px*var(--rd,1));line-height:1.4;padding:10px 14px}
.rt-g{font:inherit;color:inherit;background:var(--hl);border:0;border-bottom:2px dotted var(--rose);border-radius:4px;padding:0 2px;margin:0;cursor:help;line-height:inherit;zoom:1}
.rt-g-relc{border-bottom-style:dashed}.rt-g-conn{border-bottom-style:solid}
.rt-tip{position:fixed;z-index:9500;width:min(340px,calc(100vw - 16px));background:var(--paper);color:var(--ink);border:2px solid var(--rose);border-radius:14px;padding:12px 14px;box-shadow:0 8px 28px var(--shadow);font-size:calc(15px*var(--fs,1))}
.rt-tip p{margin:6px 0}.rt-tip .rt-form{font-size:.95em}.rt-tip .rt-ex{font-style:italic}
body.rt-lock{overflow:hidden}
.rt-ov :focus-visible,.rt-tip :focus-visible,.rt-g:focus-visible,.rt-desk :focus-visible,.rt-rescue :focus-visible,.rt-wrap :focus-visible{outline:3px solid var(--rose);outline-offset:2px}
@media (pointer:coarse){.rt-box button,.rt-rescue button,.rt-chips button,.rt-chips2 button,.rt-wrap button,.rt-tip button,.rt-bk button{min-height:44px}.rt-g{padding:6px 2px}}
@media (max-width:640px){.rt-side{flex-direction:row;flex-wrap:wrap;flex:1 1 100%}.rt-rescue .rt-big{flex-basis:100%}.rt-ov{align-items:flex-end;padding:0}.rt-box{border-radius:20px 20px 0 0}}
@media (prefers-reduced-motion:reduce){.rt-glow,.rt-steam,.rt-m,.rt-obj.on.pulse,.rt-desk.swept .rt-broom{animation:none!important}.rt-bar i,.rt-prog i{transition:none}}
`;
const st=document.createElement("style");st.id="rt-css";st.textContent=css;document.head.appendChild(st);
Object.assign(ACT,{rt_obj:t=>{const o=document.querySelector('.rt-obj[data-o="'+t.dataset.o+'"]'),it=DESK.find(i=>i.id===t.dataset.o),on=o&&o.classList.contains("on");
 if(o){o.classList.remove("pulse");void o.getBoundingClientRect();o.classList.add("pulse");setTimeout(()=>o.classList.remove("pulse"),2400)}
 toast(on?L3("✓ Đã mở: ","✓ Unlocked: ","✓ Débloqué : ")+L3.apply(null,it.n):"🔒 "+L3.apply(null,it.n)+" — "+L3("cần "+it.pts+" điểm","needs "+it.pts+" points","demande "+it.pts+" points"))}});
/* lets other tabs (song dictation in Musique) feed the vault */
window.afAddMistake=addMistake;
/* re-render the page we are on (scripts above already ran once) */
try{if(location.hash==="#vault")tab="vault"}catch(e){}
try{const t=curTab();if(t==="progres"||t==="salon"||t==="vault")show();else navRedraw()}catch(e){}
})();
