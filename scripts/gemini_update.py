"""One-off transform of app/index.html (Atelier Français):
- AI calls go to Google Gemini (gemini-3.5-flash-lite) with the user's own key from localStorage
  (falls back to Claude's helper only where Gemini can't be reached, e.g. inside claude.ai).
- Gemini key modal; Music: paste lyrics or pick MP3 (never stored), Gemini transcribes audio,
  translates every line fr/vi/en, extracts slang + grammar into Grammar, Practice, Listening,
  Write, Salon and Beaux mots.
- Removes "Xem gì" (decouvrir), "Nguồn học" (ressources) and "Album mèo nhà".
Run: python3 scripts/gemini_update.py  (idempotence is not guaranteed: run once on a fresh copy)"""
import json, pathlib, re
P = pathlib.Path(__file__).resolve().parents[1] / "app/index.html"
s = P.read_text()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

def drop_line(prefix):
    global s
    L = s.split("\n"); k = [i for i, l in enumerate(L) if l.startswith(prefix)]
    assert len(k) == 1, (prefix, len(k)); del L[k[0]]; s = "\n".join(L)

# ---------------------------------------------------------------- 1. remove tabs and the cat album
rep('["beaux","Beaux mots"],["decouvrir","Xem gì"],["ressources","Nguồn học"],["reglages","Cài đặt"]', '["beaux","Beaux mots"],["reglages","Cài đặt"]')
rep('decouvrir:vDisc,ressources:vRes,', '')
rep('})[tab]();album();try{mUI()}', '})[tab]();try{mUI()}')
drop_line('function album(){')
rep('<section id="album" aria-label="Album mèo"></section>\n', '')
L = s.split("\n"); s = "\n".join(l for l in L if not l.startswith(".album"))
rep('albm:()=>album(),', '')
rep('dsf:t=>{DS.f=t.dataset.k;vDisc()},dsgo:()=>dsGo(),', '')
a = s.index('/* ====================== NGUỒN ====================== */'); b = s.index('/* ====================== CHAT (Minou + ẻm) ====================== */')
s = s[:a] + s[b:]
drop_line('/* ===== Resources ===== */'); drop_line('const RES=[')
# album photos: keep only Minou's face (chat avatar)
m = re.search(r'^const PH=(\{.*\});?$', s, re.M); ph = json.loads(m.group(1).rstrip(';'))
s = s[:m.start()] + 'const PH=' + json.dumps({"face": ph["face"]}, ensure_ascii=False) + ';' + s[m.end():]
rep(',["ph","🐾 Mèo nhà"]', '')
m = re.search(r'const AFS=(\{.*?\});', s); afs = json.loads(m.group(1))
for k in ("bg", "nav", "ttl", "deco"):
    for t in ("decouvrir", "ressources"): afs[k].pop(t, None)
s = s[:m.start()] + 'const AFS=' + json.dumps(afs, ensure_ascii=False) + ';' + s[m.end():]

# ---------------------------------------------------------------- 2. Gemini adapter
GEM = r'''/* ---------- Gemini (Google AI Studio key, gemini-3.5-flash-lite) ----------
 Mọi chỗ gọi AI (ask, CL.sample) đi qua GEMS. Key nằm trong localStorage của trình duyệt này.
 Trên claude.ai trang bị chặn kết nối ra ngoài: khi đó, hoặc khi chưa có key, dùng trợ lý của Claude nếu có. */
const GEMK="af-gemini-key",GEM_URL="https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:";
const gemKey=()=>{try{return localStorage.getItem(GEMK)||""}catch(e){return""}};
const blob64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(",")[1]||"");r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function gemParts(text,blobs){const p=[];for(const b of blobs||[])p.push({inlineData:{mimeType:b.type||"image/png",data:await blob64(b)}});p.push({text:String(text||"")});return p}
async function gemContents(input,o){if(typeof input==="string")return[{role:"user",parts:await gemParts(input,o.images)}];
 const out=[];for(let i=0;i<input.length;i++){const m=input[i],role=m.role==="assistant"?"model":"user",last=i===input.length-1;
  const parts=last&&role==="user"?await gemParts(m.content,o.images):[{text:String(m.content||"")}];
  if(out.length&&out[out.length-1].role===role)out[out.length-1].parts.push(...parts);else out.push({role,parts})}
 while(out.length&&out[0].role!=="user")out.shift();return out}
const gemText=j=>((j&&j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[]).filter(p=>!p.thought).map(p=>p.text||"").join("");
async function gemFetch(input,o,json){o=o||{};const key=gemKey();if(!key)throw{code:"no_key"};
 const gc={temperature:o.temperature!=null?o.temperature:json?.4:.9};if(json)gc.responseMimeType="application/json";if(o.modelTier!=="complex")gc.thinkingConfig={thinkingBudget:0};
 const body={contents:await gemContents(input,o),generationConfig:gc},stream=!!o.onText&&!json;let r;
 try{r=await fetch(GEM_URL+(stream?"streamGenerateContent?alt=sse":"generateContent"),{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify(body)})}catch(e){throw{code:"network"}}
 if(!r.ok){let m="";try{const j=await r.json();m=(j.error&&j.error.message)||""}catch(e){}throw{code:r.status===429?"rate_limited":(r.status===400&&/api key/i.test(m))||r.status===401||r.status===403?"bad_key":"gem",message:m}}
 let text="";
 if(stream){const rd=r.body.getReader(),dec=new TextDecoder();let buf="";for(;;){const x=await rd.read();if(x.done)break;buf+=dec.decode(x.value,{stream:true});let i;
  while((i=buf.indexOf("\n"))>=0){const ln=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!ln.startsWith("data:"))continue;try{text+=gemText(JSON.parse(ln.slice(5)));o.onText({text})}catch(e){}}}}
 else{const j=await r.json();text=gemText(j);}
 if(!text.trim())throw{code:"empty"};return text}
function gemJSON(t){t=String(t).trim().replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/,"");try{return JSON.parse(t)}catch(e){const m=t.match(/[\[{][\s\S]*[\]}]/);if(m)try{return JSON.parse(m[0])}catch(e2){}throw{code:"bad_json"}}}
const useClaude=e=>!!CL.csample&&(e.code==="no_key"||e.code==="network");
const GEMS=async function(input,o){o=o||{};try{return{text:await gemFetch(input,o,false)}}catch(e){if(useClaude(e))return CL.csample(input,o);throw e}};
GEMS.json=async function(p,o){o=o||{};try{return gemJSON(await gemFetch(p,o,true))}catch(e){if(useClaude(e))return CL.csample.json(p,o);throw e}};
GEMS.limits=async()=>({images:true});
CL.sample=GEMS;CL.lim={images:true};
window.afGem={key:gemKey,fetch:gemFetch,json:gemJSON};
/* hộp nhập key */
const L3=(vi,en,fr)=>({vi,en,fr})[window.AFLANG||"en"]||en;
function gemModal(open){let m=document.getElementById("gemm");
 if(!m){m=document.createElement("div");m.id="gemm";m.className="gmodal";m.setAttribute("data-notr","");m.hidden=true;document.body.appendChild(m);
  m.addEventListener("click",e=>{if(e.target===m)gemModal(false)});m.addEventListener("keydown",e=>{if(e.key==="Escape")gemModal(false)})}
 if(!open){m.hidden=true;return}
 const k=gemKey(),mask=k?k.slice(0,6)+"…"+k.slice(-4):"";
 m.innerHTML=`<div class="gbox" role="dialog" aria-modal="true" aria-labelledby="gemt"><div class="row" style="margin:0"><h3 id="gemt" style="margin:0">${L3("Kết nối Gemini","Connect Gemini","Connecter Gemini")}</h3><span class="sp"></span><button class="ghost" data-act="gemx" aria-label="${L3("Đóng","Close","Fermer")}">✕</button></div>
 <p class="mu" style="font-size:14px">${L3("Minou, trợ lý nhạc và mọi phần chấm bài dùng Google Gemini (gemini-3.5-flash-lite, gói miễn phí). Lấy key miễn phí ở","Minou, the music assistant and all marking use Google Gemini (gemini-3.5-flash-lite, free tier). Get a free key at","Minou, l’assistant musique et les corrections utilisent Google Gemini (gemini-3.5-flash-lite, offre gratuite). Clé gratuite sur")} <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>${L3(", rồi dán vào đây. Key chỉ lưu trong trình duyệt này."," and paste it here. The key stays in this browser only.",", puis collez-la ici. La clé reste dans ce navigateur.")}</p>
 ${k?`<p style="margin:6px 0">${L3("Đang dùng key","Using key","Clé utilisée")} <b>${esc(mask)}</b></p>`:""}
 <label for="gemk" style="font-size:14px;font-weight:700">${L3("API key","API key","Clé API")}</label><input type="password" id="gemk" autocomplete="off" spellcheck="false" placeholder="AIza…" style="width:100%;margin:6px 0">
 <div class="row"><button class="pri" data-act="gemsave">${L3("Lưu key","Save key","Enregistrer")}</button><button class="ghost" data-act="gemtest" ${k?"":"disabled"}>${L3("Thử kết nối","Test connection","Tester")}</button>${k?`<button class="ghost" data-act="gemdel">${L3("Xoá key","Remove key","Supprimer la clé")}</button>`:""}</div>
 <p id="gemmsg" class="mu" role="status" style="font-size:14px;min-height:20px"></p>
 <p class="mu" style="font-size:12.5px">${L3("Trên claude.ai, trang bị chặn gọi ra ngoài nên Gemini không chạy được ở đó; khi ấy Atelier dùng trợ lý của Claude. Mở bản Atelier trong repo GitHub (index.html trong thư mục app) để dùng Gemini.","On claude.ai the page cannot call outside services, so Gemini can’t run there and Atelier uses Claude’s helper instead. Open the Atelier copy from the GitHub repo (app/index.html) to use Gemini.","Sur claude.ai la page ne peut pas appeler de service externe : Atelier y utilise l’assistant de Claude. Ouvrez la copie du dépôt GitHub (app/index.html) pour utiliser Gemini.")}</p></div>`;
 m.hidden=false;setTimeout(()=>{const i=document.getElementById("gemk");if(i)i.focus()},30)}
window.gemModal=gemModal;
'''
rep('/* ---------- capability helpers ---------- */\n', '/* ---------- capability helpers ---------- */\n' + GEM)
rep('async function initCaps(){\n if(!(window.claude&&claude.use))return;', 'async function initCaps(){\n CL.sample=GEMS;CL.lim={images:true};\n if(!(window.claude&&claude.use))return;')
rep('[CL.db,CL.user,CL.sample,CL.tts,CL.dict]=r;', '[CL.db,CL.user,CL.csample,CL.tts,CL.dict]=r;CL.sample=GEMS;')
rep(' try{CL.lim=CL.sample&&CL.sample.limits?await CL.sample.limits():null}catch(e){CL.lim=null}', ' CL.lim={images:true};')
rep('if(!CL.sample)throw {code:"unavailable",message:"Cần mở trang trong claude.ai để Minou (Claude) trả lời."};',
    'if(!CL.sample)throw {code:"no_key"};')
rep('function askErr(e){return e&&e.code==="not_granted"?',
    'function askErr(e){if(e&&e.code==="no_key")return L3("Chưa có API key Gemini. Bấm ✦ Gemini trên đầu trang để dán key miễn phí từ Google AI Studio.","No Gemini API key yet. Tap ✦ Gemini at the top to paste a free Google AI Studio key.","Pas encore de clé Gemini. Touchez ✦ Gemini en haut pour coller une clé gratuite de Google AI Studio.");'
    'if(e&&e.code==="bad_key")return L3("API key Gemini không đúng hoặc đã bị tắt. Bấm ✦ Gemini để dán lại.","The Gemini API key is wrong or disabled. Tap ✦ Gemini to paste it again.","La clé Gemini est invalide ou désactivée. Touchez ✦ Gemini pour la recoller.");'
    'if(e&&e.code==="network")return L3("Không kết nối được Gemini. Kiểm tra mạng, hoặc mở bản Atelier ngoài claude.ai.","Can’t reach Gemini. Check the connection, or open Atelier outside claude.ai.","Gemini injoignable. Vérifiez la connexion ou ouvrez Atelier hors de claude.ai.");'
    'if(e&&e.code==="rate_limited")return L3("Gói miễn phí của Gemini đang hết lượt trong phút này, đợi một chút rồi thử lại nhé.","Gemini’s free tier is out of requests for this minute, wait a moment and retry.","Quota gratuit de Gemini atteint pour cette minute, réessayez dans un instant.");'
    'if(e&&e.code==="empty")return L3("Gemini không trả lời câu này, thử lại hoặc hỏi cách khác nhé.","Gemini returned nothing, try again or rephrase.","Gemini n’a rien répondu, réessayez autrement.");'
    'if(e&&e.code==="bad_json")return L3("Gemini trả về dữ liệu chưa đúng, bấm thử lại nhé.","Gemini returned malformed data, try again.","Réponse de Gemini mal formée, réessayez.");'
    'if(e&&e.code==="gem")return "Gemini: "+(e.message||"lỗi");'
    'return e&&e.code==="not_granted"?')
rep('"Không gọi được Claude lúc này."}', '"Không gọi được trợ lý lúc này."}')
rep('"gia sư tiếng Pháp (Claude)"', '"gia sư tiếng Pháp (Gemini)"', 2)
rep('gia sư tiếng Pháp (Claude)</div>', 'gia sư tiếng Pháp (Gemini)</div>')
rep('throw {message:em?"em cần mở trong claude.ai mới nhắn lại được á":"Minou cần mở trong claude.ai để trả lời."}', 'throw {code:"no_key"}')
rep('if(CL.lim&&CL.lim.images===false)throw {message:"Chỗ này chưa cho gửi ảnh cho Claude (cần mở trong claude.ai và cấp quyền ảnh)."};', '')
# header button + modal actions + CSS
rep('<div class="hdr-r"><span class="pill-s" id="streak"></span>',
    '<div class="hdr-r"><span class="pill-s" id="streak"></span><button class="ghost gembtn" data-act="gem" title="Gemini API key" aria-label="Gemini API key" style="padding:4px 12px">✦ Gemini</button>')
rep('.range-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
    '.range-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n'
    '.gmodal{position:fixed;inset:0;z-index:500;display:grid;place-items:center;padding:16px;background:rgba(20,10,16,.45)}.gmodal[hidden]{display:none}\n'
    '.gbox{width:min(480px,100%);max-height:90vh;overflow:auto;background:var(--paper);color:var(--ink);border:1.5px solid var(--line);border-radius:22px;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,.3)}\n'
    '.gbox input{font-size:16px}.gembtn{font-weight:700;color:var(--rose-d)}\n'
    '.mushelf{margin-top:22px}.mushelf summary{font-size:16px}.mushelf .mi{padding:10px 0;border-bottom:1px dotted var(--line)}.mushelf .mi:last-child{border:0}.mushelf .src{font-size:12.5px;color:var(--mu)}\n'
    '#mlyr p .tfr{display:block;font-size:.74em;font-weight:400;opacity:.9;line-height:1.35;font-family:Nunito,sans-serif;color:#fff}')

# ---------------------------------------------------------------- 3. Music: no stored MP3, folder picker, Gemini listens
rep('const putSong=s=>{try{window.afSongUp&&afSongUp(s)}catch(e){}return tx("songs","readwrite",o=>o.put(s)).catch(()=>{})};',
    '/* file nhạc KHÔNG được lưu: chỉ giữ trong bộ nhớ lúc trang đang mở; lưu lời, bản dịch và kiến thức */\n'
    'const noBlob=s=>{const o=Object.assign({},s);delete o.blob;return o};\n'
    'const putSong=s=>{try{window.afSongUp&&afSongUp(s)}catch(e){}return tx("songs","readwrite",o=>o.put(noBlob(s))).catch(()=>{})};')
rep('putLocal:s=>tx("songs","readwrite",o=>o.put(s)).catch(()=>{})', 'putLocal:s=>tx("songs","readwrite",o=>o.put(noBlob(s))).catch(()=>{})')
rep('window.AFM={putOrder,', 'setTimeout(()=>MS.songs.filter(s=>s.blob).forEach(putSong),2500);/* xoá file nhạc cũ đã lỡ lưu trong trình duyệt */\nwindow.AFM={putOrder,')
rep('<input type="file" id="mfile" accept="audio/*" multiple hidden>',
    '<input type="file" id="mfile" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" multiple hidden><input type="file" id="mdir" webkitdirectory directory multiple hidden>')
rep('document.getElementById("mfile").addEventListener("change",e=>{mAdd(e.target.files);e.target.value=""});',
    'document.getElementById("mfile").addEventListener("change",e=>{mAdd(e.target.files);e.target.value=""});\n'
    'document.getElementById("mdir").addEventListener("change",e=>{mAdd(e.target.files);e.target.value=""});')
rep(' madd:()=>q("#mfile").click(),', ' madd:()=>q("#mfile").click(),mdir:()=>q("#mdir").click(),')
rep('<button class="pri" data-act="madd">＋ Thêm bài từ máy</button></div>',
    '<button class="pri" data-act="madd" data-notr>${L3("＋ Chọn file nhạc","＋ Choose music files","＋ Choisir des fichiers")}</button><button data-act="mdir" data-notr>${L3("📁 Chọn thư mục nhạc","📁 Choose music folder","📁 Choisir un dossier")}</button></div><p class="mu" data-notr style="font-size:13px;margin:0 0 8px">${L3("File nhạc không được lưu vào Atelier: nhạc phát thẳng từ máy bạn. Lần sau mở lại, chọn lại file hoặc thư mục, Atelier tự ghép với lời và bản dịch đã lưu.","Music files are never saved in Atelier: they play straight from your computer. Next time, pick the file or folder again and Atelier matches it with the saved lyrics and translations.","Les fichiers audio ne sont jamais enregistrés dans Atelier : ils sont lus depuis ton ordinateur. La prochaine fois, choisis à nouveau le fichier ou le dossier et Atelier retrouve paroles et traductions.")}</p>')
rep('async function upAudio(){if(UPB||!ASSETS)return;', 'async function upAudio(){return;/* không tải file nhạc lên đâu cả */if(UPB||!ASSETS)return;')

# music agent text + new-song form + Gemini listening
rep('Kéo thả file nhạc vào trang này, hoặc bấm <b>＋ Thêm bài từ máy</b>. Trợ lý tự đọc tên bài và ca sĩ, rồi khi có lời sẽ dịch sang tiếng Việt và tiếng Anh, tìm từ lóng, từ vựng, cấu trúc nên học và đưa vào thẻ ôn, ngữ pháp, Salon.',
    '<span data-notr>${L3("Dán lời một bài hát, hoặc chọn file MP3 từ máy (Gemini tự nghe và chép lời). Trợ lý dịch từng câu qua lại giữa tiếng Pháp, tiếng Việt và tiếng Anh, tìm từ lóng và cấu trúc ngữ pháp, rồi lưu vào Ngữ pháp, Luyện tập, Nghe, Viết, Salon và Beaux mots.","Paste a song\'s lyrics, or pick an MP3 from your computer (Gemini listens and transcribes it). The assistant translates every line between French, Vietnamese and English, finds slang and grammar structures, and saves them to Grammar, Practice, Listening, Write, Salon and Beaux mots.","Colle les paroles d\'une chanson, ou choisis un MP3 sur ton ordinateur (Gemini l\'écoute et le transcrit). L\'assistant traduit chaque ligne entre français, vietnamien et anglais, repère l\'argot et les structures, puis les range dans Grammaire, Exercices, Écoute, Écriture, Salon et Beaux mots.")}</span></p>${newSongForm(true)}<p style="display:none">')
rep('return`<div class="agc" id="agc"><h3>Trợ lý nhạc ✦</h3>', 'return`<div class="agc" id="agc"><h3>Trợ lý nhạc ✦</h3>${newSongForm(false)}')
rep('<b>Lời bài hát</b>${hasL?', '<b>Lời bài hát</b>${!hasL&&s.blob?`<div class="row"><button class="pri" data-act="agears" data-notr ${AGB?"disabled":""}>${L3("🎧 Gemini nghe file và chép lời","🎧 Let Gemini transcribe the file","🎧 Gemini transcrit le fichier")}</button></div>`:""}${hasL?')
rep('Trợ lý không nghe được file nhạc, nên bạn dán lời vào giúp. Mở <a', '${s.blob?"Hoặc tự dán lời:":"Chọn lại file nhạc để Gemini nghe, hoặc dán lời:"} mở <a')
rep('function agRes(s){', r'''function newSongForm(open){return`<details class="card" style="margin:8px 0"${open?" open":""}><summary data-notr><b>${L3("＋ Dán lời một bài mới","＋ Paste lyrics for a new song","＋ Coller les paroles d\\'une chanson")}</b> ${L3("(không cần file nhạc)","(no audio file needed)","(sans fichier audio)")}</summary>
 <div class="row"><input type="text" id="agnt" placeholder="${L3("Tên bài","Song title","Titre")}" aria-label="${L3("Tên bài","Song title","Titre")}" autocomplete="off"><input type="text" id="agna" placeholder="${L3("Ca sĩ (không bắt buộc)","Artist (optional)","Artiste (facultatif)")}" aria-label="Ca sĩ" autocomplete="off"></div>
 <textarea id="agnl" placeholder="${L3("Dán lời vào đây, mỗi câu một dòng. Tiếng Pháp, tiếng Anh hay tiếng Việt đều được; file .lrc có mốc thời gian cũng được.","Paste the lyrics here, one line per row. French, English or Vietnamese all work; timed .lrc text works too.","Colle les paroles ici, une ligne par vers. Français, anglais ou vietnamien ; le format .lrc minuté marche aussi.")}" aria-label="Lời bài hát mới"></textarea>
 <div class="row"><button class="pri" data-act="agnew" data-notr ${AGB?"disabled":""}>${L3("Lưu và phân tích","Save and analyse","Enregistrer et analyser")}</button></div></details>`}
async function hear(s,prog){if(!s.blob)throw{message:"Chọn lại file nhạc của bài này trước (nút « Chọn file nhạc »)."};
 if(s.blob.size>19*1048576)throw{message:"File lớn hơn 19 MB nên chưa gửi thẳng cho Gemini được. Dán lời vào giúp nhé."};
 if(!window.afGem.key())throw{code:"no_key"};
 prog&&prog("Gemini đang nghe bài hát…");
 const mt=/\.mp3$/i.test(s.blob.name||"")||/mpeg|mp3/i.test(s.blob.type)?"audio/mp3":(s.blob.type||"audio/mp3");
 const j=window.afGem.json(await window.afGem.fetch(`Listen to this song${s.title?` ("${s.title}"${s.artist?" by "+s.artist:""})`:""}. Transcribe the sung lyrics exactly as sung, in the original language, one sung line per item, in order, including every repeated chorus. Do not translate, do not add section labels like [Chorus]. If a part is instrumental, skip it.
Return only JSON: {"lang":"two-letter code of the main language","lines":[{"t":start time in seconds as a number,"text":"lyric line"}]}`,{images:[new Blob([s.blob],{type:mt})],modelTier:"complex",temperature:.2},true));
 const L=(j&&Array.isArray(j.lines)?j.lines:[]).filter(x=>x&&String(x.text||"").trim());if(!L.length)throw{message:"Gemini chưa nghe ra lời bài này. Dán lời vào giúp nhé."};
 s.lines=L.map(x=>String(x.text).trim());const ts=L.map(x=>typeof x.t==="number"&&isFinite(x.t)?x.t:null);s.ts=ts.every(x=>x!=null)?ts:s.lines.map(()=>null);
 if(/^[a-z]{2}$/.test(j.lang||""))s.lang=j.lang;M().putSong(s)}
async function hearOne(s){AGB=true;AGP="Gemini đang nghe bài hát…";delete s.anErr;M().vMus();const pg=t=>{AGP=t;const m=document.getElementById("agmsg");if(m)m.textContent=t};
 try{await hear(s,pg);AGB=false;await runOne(s);return}catch(e){s.anErr=askErr(e);M().putSong(s);toast(s.anErr)}AGB=false;AGP="";if(curTab()==="musique")M().vMus()}
function agRes(s){''')
rep('agrun:()=>{const s=M().byId(M().MS.cur);if(s&&!AGB)runOne(s)},',
    'agrun:()=>{const s=M().byId(M().MS.cur);if(s&&!AGB)runOne(s)},\n'
    ' agears:()=>{const s=M().byId(M().MS.cur);if(s&&!AGB)hearOne(s)},\n'
    ' agnew:()=>{if(AGB)return;const t=($("#agnt")||{}).value||"",a=($("#agna")||{}).value||"",l=($("#agnl")||{}).value||"";if(!l.trim())return toast("Dán lời vào trước nhé");'
    'const MS=M().MS,r=M().parseLyr(l),s={id:"m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:t.trim()||String(r.lines[0]||"Bài mới").slice(0,60),artist:a.trim(),lines:r.lines,ts:r.ts,blob:null};'
    'MS.songs.push(s);MS.order.push(s.id);MS.cur=s.id;M().putSong(s);M().putOrder&&M().putOrder();runOne(s)},\n'
    ' gem:()=>gemModal(true),gemx:()=>gemModal(false),\n'
    ' gemsave:()=>{const v=(($("#gemk")||{}).value||"").trim();if(!v)return toast(L3("Dán key vào ô trước nhé","Paste the key first","Collez d’abord la clé"));try{localStorage.setItem(GEMK,v)}catch(e){return toast("Trình duyệt không cho lưu key")}gemModal(true);ACT.gemtest()},\n'
    ' gemdel:()=>{try{localStorage.removeItem(GEMK)}catch(e){}gemModal(true);toast(L3("Đã xoá key","Key removed","Clé supprimée"))},\n'
    ' gemtest:async()=>{const o=$("#gemmsg");if(o)o.textContent=L3("Đang thử…","Testing…","Test…");try{const t=await gemFetch("Reply with the single word: oui",{},false);if(o)o.textContent=L3("Kết nối được ✓ Gemini trả lời: ","Connected ✓ Gemini replied: ","Connecté ✓ Gemini a répondu : ")+t.trim().slice(0,40)}catch(e){if(o)o.textContent=askErr(e)}},')

# trilingual translation + broader extraction
rep('''  const p=`Translate these French song lyric lines for a Vietnamese learner of French (B1→B2). ${hd}''',
    '''  const p=`Translate these song lyric lines for a Vietnamese learner of French (B1→B2). The song may be in French, English, Vietnamese or another language. ${hd}''')
rep('''Return exactly one JSON object and nothing else: {"dich":[{"n":${a+1},"vi":"natural Vietnamese translation","en":"natural English translation"}]}
One item per line, numbers ${a+1} to ${b}. If a line is only vocalising or empty, use "♪" for vi and en. Translate non-French lines too. Keep slang meaning, not word for word.`;''',
    '''Return exactly one JSON object and nothing else: {"dich":[{"n":${a+1},"fr":"natural French","vi":"natural Vietnamese","en":"natural English"}]}
One item per line, numbers ${a+1} to ${b}. Give every line in all three languages; for the language the line is already in, copy the line unchanged. If a line is only vocalising or empty, use "♪". Keep the slang meaning, not word for word.`;''')
rep('for(let i=a;i<b;i++){const d=L.find(x=>+x.n===i+1)||L[i-a]||{};tr[i]={vi:d.vi||"",en:d.en||""}}',
    'for(let i=a;i<b;i++){const d=L.find(x=>+x.n===i+1)||L[i-a]||{};tr[i]={fr:d.fr||"",vi:d.vi||"",en:d.en||""}}')
rep('const tr=(s.an&&s.an.tr&&s.an.tr.length===N)?s.an.tr:s.lines.map(()=>({vi:"",en:""}));',
    'const tr=(s.an&&s.an.tr&&s.an.tr.length===N&&s.an.tr.every(x=>"fr" in x))?s.an.tr:s.lines.map(()=>({fr:"",vi:"",en:""}));')
rep(''' const lyr=s.lines.map((l,i)=>(i+1)+". "+l).join("\\n").slice(0,9000);''',
    ''' const same=tr.filter((x,i)=>nk(x.fr)&&nk(x.fr)===nk(s.lines[i])).length,isFr=same>=N*.5;
 const lyr=(isFr?s.lines:tr.map((x,i)=>x.fr||s.lines[i])).map((l,i)=>(i+1)+". "+l).join("\\n").slice(0,9000);''')
rep('''Lời:
${lyr}''', '''${isFr?"Lời":"Lời (bản dịch tiếng Pháp của lời gốc; hãy rút kiến thức tiếng Pháp từ bản dịch này)"}:
${lyr}''')
rep('''"cau_truc":[{"mau":"mẫu câu hoặc cấu trúc ngữ pháp","vi":"giải thích ngắn","vd":"câu ví dụ MỚI tự đặt","gr":"id chủ đề gần nhất trong danh sách, hoặc chuỗi rỗng","bt":{"cau":"câu bài tập MỚI có ___ chỗ cần điền","dap_an":"đáp án; nhiều đáp án thì cách nhau bằng |"}}]}
"tu_long" chỉ gồm từ thật sự có trong lời (có thể rỗng). "tu_vung" 8-12 mục. "cau_truc" 3-5 mục. Ví dụ và bài tập tự đặt, không chép lời bài hát.`''',
    '''"cau_truc":[{"mau":"mẫu câu hoặc cấu trúc ngữ pháp","vi":"giải thích ngắn","vd":"câu ví dụ MỚI tự đặt","gr":"id chủ đề gần nhất trong danh sách, hoặc chuỗi rỗng","bt":{"cau":"câu bài tập MỚI có ___ chỗ cần điền","dap_an":"đáp án; nhiều đáp án thì cách nhau bằng |"}}],
"nghe":[số thứ tự các dòng hợp để chép chính tả (rõ nghĩa, 5-14 từ)],
"viet":[{"de":"đề viết ngắn bằng tiếng Pháp lấy cảm hứng từ chủ đề bài hát (B1-B2, 80-150 từ)","vi":"gợi ý tiếng Việt","tu":["3-5 từ hoặc cấu trúc trong bài nên dùng"]}],
"beaux":[{"fr":"từ hoặc cụm từ đẹp, giàu hình ảnh hay khó dịch","vi":"nghĩa và sắc thái","vd":"câu ví dụ MỚI tự đặt"}],
"salon":[{"fr":"một câu ngắn bằng tiếng Pháp chia sẻ điều thú vị học được từ bài (giọng thân mật, có thể dùng từ lóng trong bài)","vi":"dịch tiếng Việt"}]}
"tu_long" chỉ gồm từ thật sự có trong lời (có thể rỗng). "tu_vung" 8-12 mục. "cau_truc" 3-5 mục. "nghe" 4-6 số. "viet" 1-2 mục. "beaux" 2-5 mục. "salon" 1-2 mục. Ví dụ và bài tập tự đặt, không chép lời bài hát.`''')
rep('cau_truc:Array.isArray(j.cau_truc)?j.cau_truc:[],at:Date.now()};',
    'cau_truc:Array.isArray(j.cau_truc)?j.cau_truc:[],nghe:Array.isArray(j.nghe)?j.nghe:[],viet:Array.isArray(j.viet)?j.viet:[],beaux:Array.isArray(j.beaux)?j.beaux:[],salon:Array.isArray(j.salon)?j.salon:[],at:Date.now()};')
rep(''' save();return[nV&&nV+" từ vựng vào thẻ ôn « Từ trong nhạc »",nS&&nS+" cấu trúc vào cùng bộ thẻ",nA&&nA+" từ lóng vào thẻ « Argot R&B » và Salon",nG&&nG+" bài tập vào tab Ngữ pháp"].filter(Boolean).join(", ")||"không có gì mới (đã có sẵn)"}''',
    ''' /* Nghe, Viết, Salon, Beaux mots, Ngữ pháp: mỗi bài một bộ, phân tích lại thì thay bộ cũ */
 const MU=S.mus=S.mus||{};["g","l","w","s","b"].forEach(k=>{MU[k]=(MU[k]||[]).filter(x=>x.sid!==s.id)});const T=an.tr||[];
 an.cau_truc.forEach(x=>{if(x.mau)MU.g.push({sid:s.id,src,mau:x.mau,vi:x.vi||"",vd:x.vd||"",cau:(x.bt&&x.bt.cau)||"",da:(x.bt&&x.bt.dap_an)||""})});
 let nL=0;(an.nghe||[]).forEach(n=>{n=+n;const fr=(T[n-1]&&T[n-1].fr)||s.lines[n-1];if(fr&&fr!=="♪"&&nL<8){MU.l.push({sid:s.id,src,fr,vi:(T[n-1]&&T[n-1].vi)||""});nL++}});
 (an.viet||[]).forEach(x=>{if(x.de)MU.w.push({sid:s.id,src,de:x.de,vi:x.vi||"",tu:Array.isArray(x.tu)?x.tu:[]})});
 (an.salon||[]).forEach(x=>{if(x.fr)MU.s.push({sid:s.id,src,fr:x.fr,vi:x.vi||""})});an.tu_long.forEach(x=>{if(x.fr)MU.s.push({sid:s.id,src,fr:x.fr,vi:x.vi||"",lo:1,vd:x.vd||""})});
 (an.beaux||[]).forEach(x=>{if(x.fr)MU.b.push({sid:s.id,src,fr:x.fr,vi:x.vi||"",vd:x.vd||""})});
 try{window.afBmSync&&afBmSync()}catch(e){}
 save();return[nV&&nV+" từ vựng vào Luyện tập (thẻ « Từ trong nhạc »)",nS&&nS+" cấu trúc vào cùng bộ thẻ",nA&&nA+" từ lóng vào thẻ « Argot R&B »",(nG||MU.g.some(x=>x.sid===s.id))&&"cấu trúc và bài tập vào Ngữ pháp",nL&&nL+" câu chép chính tả vào Nghe",an.viet&&an.viet.length&&an.viet.length+" đề vào Viết",MU.s.some(x=>x.sid===s.id)&&"ghi chú và từ lóng vào Salon",an.beaux&&an.beaux.length&&an.beaux.length+" từ vào Beaux mots"].filter(Boolean).join(", ")||"không có gì mới (đã có sẵn)"}''')
# show French line under non-French lyrics
rep('window.afTrLine=(s,i)=>{const a=s&&s.an&&s.an.tr&&s.an.tr[i];if(!a||TRM==="off")return"";return(',
    'window.afTrLine=(s,i)=>{const a=s&&s.an&&s.an.tr&&s.an.tr[i];if(!a||TRM==="off")return"";const ln=String((s.lines||[])[i]||"");return(a.fr&&nk(a.fr)!==nk(ln)?`<span class="tfr" lang="fr">${esc(a.fr)}</span>`:"")+(')

# Beaux mots: words from songs join the list under « Trong nhạc »
rep('window.vBeaux=vBeaux;', '''window.afBmSync=function(){for(let i=BML.length-1;i>=0;i--)if(BML[i].mus)BML.splice(i,1);((S.mus&&S.mus.b)||[]).forEach(x=>BML.push({g:"Trong nhạc",fr:x.fr,vi:x.vi+" · "+x.src,ex:x.vd,mus:1}));const has=BML.some(c=>c.mus);const k=BMG.indexOf("Trong nhạc");if(has&&k<0)BMG.push("Trong nhạc");if(!has&&k>=0)BMG.splice(k,1)};
try{afBmSync()}catch(e){}
window.vBeaux=vBeaux;''')

# shelf «Từ nhạc của bạn» in Grammar, Practice, Listening, Write, Salon
SHELF = r'''
/* ---------- « Từ nhạc của bạn »: kiến thức rút từ bài hát, hiện ở Ngữ pháp, Luyện tập, Nghe, Viết, Salon ---------- */
{
const MSV={};
function shelf(t){const M=S.mus||{},src=x=>`<div class="src">${esc(x.src)}</div>`;let n=0,b="";
 if(t==="grammaire"){const L=M.g||[];n=L.length;b=L.map((x,i)=>`<div class="mi"><b lang="fr">${esc(x.mau)}</b>: ${esc(x.vi)}${x.vd?`<div class="mu" lang="fr"><i>${esc(x.vd)}</i></div>`:""}${x.cau?`<div class="row" style="margin:6px 0 0"><span lang="fr" style="flex:1 1 100%">${esc(x.cau)}</span><input type="text" id="msg${i}" lang="fr" aria-label="${L3("Đáp án","Answer","Réponse")}" autocomplete="off" style="flex:1 1 160px"><button data-act="msck" data-k="g" data-i="${i}">${L3("Kiểm tra","Check","Vérifier")}</button></div><div class="fb" id="msgf${i}"></div>`:""}${src(x)}</div>`).join("")}
 else if(t==="exercices"){const L=(S.mzc||[]);n=L.length;b=`<p class="mu" style="margin:6px 0">${L.length} ${L3("thẻ từ vựng, cấu trúc và từ lóng lấy từ bài hát đã vào bộ thẻ « Từ trong nhạc » và « Argot R&B ».","vocabulary, structure and slang cards from your songs are in the « Từ trong nhạc » and « Argot R&B » decks.","cartes de vocabulaire, structures et argot tirées des chansons sont dans les paquets « Từ trong nhạc » et « Argot R&B ».")}</p><div class="row"><button class="pri" data-act="agfc">${L3("Ôn thẻ từ trong nhạc","Review song cards","Réviser les cartes des chansons")}</button></div>`+L.slice(-12).reverse().map(c=>`<div class="mi"><b lang="fr">${esc(c.f)}</b>: ${esc(c.v)}${c.src?`<div class="src">${esc(c.src)}</div>`:""}</div>`).join("")}
 else if(t==="ecoute"){const L=M.l||[];n=L.length;b=L.map((x,i)=>`<div class="mi"><div class="row" style="margin:0"><button data-act="msay" data-i="${i}" aria-label="${L3("Nghe câu","Play line","Écouter la phrase")} ${i+1}">🔊 ${L3("Nghe","Play","Écouter")}</button><input type="text" id="msl${i}" lang="fr" placeholder="${L3("Chép lại câu vừa nghe…","Type what you hear…","Écris ce que tu entends…")}" aria-label="${L3("Chép câu","Dictation","Dictée")} ${i+1}" autocomplete="off" style="flex:1 1 200px"><button data-act="msck" data-k="l" data-i="${i}">${L3("Kiểm tra","Check","Vérifier")}</button></div><div class="fb" id="mslf${i}"></div>${src(x)}</div>`).join("")}
 else if(t==="ecriture"){const L=M.w||[];n=L.length;b=L.map((x,i)=>`<div class="mi"><b lang="fr">${esc(x.de)}</b>${x.vi?`<div class="mu">${esc(x.vi)}</div>`:""}${x.tu&&x.tu.length?`<div class="mu" lang="fr">${L3("Nên dùng","Try to use","À utiliser")}: ${x.tu.map(esc).join(" · ")}</div>`:""}<div class="row" style="margin:6px 0 0"><button class="pri" data-act="mswr" data-i="${i}">${L3("Viết đề này","Write this prompt","Écrire ce sujet")}</button></div>${src(x)}</div>`).join("")}
 else if(t==="salon"){const L=M.s||[];n=L.length;b=L.map((x,i)=>`<div class="mi">${x.lo?`<span class="tag">${L3("Từ lóng","Slang","Argot")}</span> `:""}<b lang="fr">${esc(x.fr)}</b>${x.vi?`<div class="mu">${esc(x.vi)}</div>`:""}${x.vd?`<div class="mu" lang="fr"><i>${esc(x.vd)}</i></div>`:""}<div class="row" style="margin:6px 0 0"><button class="ghost" data-act="msst" data-i="${i}">${L3("Đưa vào ô đăng bài","Put in the post box","Mettre dans la publication")}</button></div>${src(x)}</div>`).join("")}
 else return"";
 if(!n)return"";
 return`<details class="card mushelf" id="mushelf" data-notr ${MSV[t]?"open":""}><summary><b>♪ ${L3("Từ nhạc của bạn","From your music","De ta musique")} (${n})</b></summary>${b}</details>`}
const SHT=["grammaire","exercices","ecoute","ecriture","salon"];
function put(){const v=document.getElementById("v");if(!v||!SHT.includes(curTab())||document.getElementById("mushelf"))return;const h=shelf(curTab());if(!h)return;v.insertAdjacentHTML("beforeend",h);
 const d=document.getElementById("mushelf");d.addEventListener("toggle",()=>{MSV[curTab()]=d.open})}
const mo=new MutationObserver(()=>put());const vv=document.getElementById("v");if(vv)mo.observe(vv,{childList:true});
Object.assign(ACT,{
 msay:t=>{const x=(S.mus.l||[])[+t.dataset.i];if(x)speak(x.fr,.9)},
 msck:t=>{const k=t.dataset.k,i=+t.dataset.i,x=(S.mus[k]||[])[i];if(!x)return;const inp=document.getElementById((k==="g"?"msg":"msl")+i),fb=document.getElementById((k==="g"?"msgf":"mslf")+i);if(!inp||!fb)return;
  const ans=k==="g"?String(x.da).split("|").map(a=>a.trim()).filter(Boolean):[x.fr],r=judge(inp.value,ans);
  fb.className="fb "+(r==="ok"?"ok":r==="near"?"":"no");fb.innerHTML=r==null?"":r==="ok"?L3("Đúng rồi ✓","Correct ✓","Exact ✓"):r==="near"?L3("Gần đúng, xem lại dấu: ","Almost, check the accents: ","Presque, vérifie les accents : ")+"<b lang=\"fr\">"+esc(ans[0])+"</b>":L3("Đáp án: ","Answer: ","Réponse : ")+"<b lang=\"fr\">"+esc(ans[0])+"</b>"+(x.vi&&k==="l"?" · "+esc(x.vi):"");try{bumpDay()}catch(e){}},
 mswr:t=>{const x=(S.mus.w||[])[+t.dataset.i];if(!x)return;WS.i=-1;WS.custom=x.de;WS.fb=null;vWrite();window.scrollTo({top:0})},
 msst:t=>{const x=(S.mus.s||[])[+t.dataset.i];if(!x)return;const f=document.getElementById("st");if(f){f.value=x.fr;f.focus();toast("Đã đưa vào ô đăng bài")}else{try{navigator.clipboard.writeText(x.fr).then(()=>toast("Salon chưa mở được ô đăng bài, đã chép câu này"),()=>toast(x.fr))}catch(e){toast(x.fr)}}}
});
}
'''
rep('window.afDeco=function(){afBg();afDecoDraw()};', SHELF + 'window.afDeco=function(){afBg();afDecoDraw()};')
# stale "saved to your account" notes -> files are never stored
rep('${o.some(x=>x.blob&&!x.aid)?`<p class="mu" style="font-size:13px;margin:10px 0 0">☁︎ = file nhạc đã lưu vào tài khoản, mở ở đâu cũng nghe được. File mp3 chỉ lưu trên máy này (lời và phân tích thì vẫn theo tài khoản); muốn nghe ở mọi nơi thì dùng file m4a.</p>`:""}', '')
rep('⚠︎ = lời đã lưu nhưng file nhạc ở máy khác. Thêm lại file, Atelier tự ghép.</p>', '<span data-notr>⚠︎ = ${L3("chưa chọn file nhạc trong lần mở này. Chọn lại file hoặc thư mục, Atelier tự ghép với lời đã lưu.","no audio picked this visit. Pick the file or folder again and Atelier matches it with the saved lyrics.","aucun fichier audio choisi cette fois. Choisis à nouveau le fichier ou le dossier, Atelier retrouve les paroles.")}</span></p>')
P.write_text(s)
print("ok", len(s))
