"""Builds the edit list for the Atelier artifact and applies it locally (index.orig.html -> index.html).
edits.json is what gets sent to the artifact's edit_version."""
import json, pathlib, re
D = pathlib.Path(__file__).resolve().parents[1]/"artifact"
s = (D/"index.orig.html").read_text()
themes = (D/"themes.js").read_text()
ac = json.loads((D/"ac-names.json").read_text())
E = []
def ed(old, new):
    assert s.count(old) == 1, ("not unique", old[:80], s.count(old)); E.append({"old_text": old, "new_text": new})

# 1) light/dark button swaps between the last-used light and dark preset
ed('function setTheme(){const r=document.documentElement,',
   'function setTheme(){if(window.afToggleTheme)return window.afToggleTheme();const r=document.documentElement,')

# 2) curated presets replace freeform colours (old custom colours are dropped)
ed('const COLS=[["--bg","Nền trang"]',
   themes + '\nSET_THEME_MIGRATE:;\nconst COLS=[["--bg","Nền trang"]')
ed(' COLS.forEach(c=>{if(SET.col[c[0]])r.setProperty(c[0],SET.col[c[0]]);else r.removeProperty(c[0])});',
   ' COLS.forEach(c=>r.removeProperty(c[0]));{const TH=window.AF_THEMES,id=afThemeId(),th=TH[id];Object.entries(th.v).forEach(([k,v])=>r.setProperty(k,v));document.documentElement.dataset.theme=th.mode;r.setProperty("color-scheme",th.mode);try{window.afDeco&&window.afDeco()}catch(e){}const mc=document.querySelector(\'meta[name="theme-color"]\');if(mc)mc.content=th.v["--bg"]}')

sCol_start = s.index('function sCol(){')
sCol_end = s.index('\n', s.index('data-k="col">Đưa màu về mặc định</button></div>`}', sCol_start))
old_scol = s[sCol_start:sCol_end]
new_scol = r'''function afThemeId(){const TH=window.AF_THEMES;if(SET.theme&&TH[SET.theme])return SET.theme;return matchMedia("(prefers-color-scheme: dark)").matches?"atelier-nuit":"atelier-rose"}
window.afToggleTheme=()=>{const TH=window.AF_THEMES,cur=afThemeId(),dark=TH[cur].mode==="dark";SET["last"+(dark?"Dark":"Light")]=cur;let nx=dark?SET.lastLight:SET.lastDark;if(!TH[nx]||TH[nx].mode===(dark?"dark":"light"))nx=dark?"atelier-rose":"atelier-nuit";SET.theme=nx;applyAll();saveSet();if(curTab()==="reglages"&&ST.t==="mau")vSet();toast(TH[nx].name)};
const afL=(vi,en,fr)=>({vi,en,fr})[window.AFLANG||"en"]||en;
Object.assign(ACT,{stheme:t=>{const id=t.dataset.id;if(!window.AF_THEMES[id])return;SET.theme=id;SET["last"+(window.AF_THEMES[id].mode==="dark"?"Dark":"Light")]=id;applyAll();saveSet();vSet();toast(afL("Đã đổi bộ màu: ","Colour set: ","Palette : ")+window.AF_THEMES[id].name)}});
function sCol(){const TH=window.AF_THEMES,cur=afThemeId(),sw=v=>["--bg","--paper","--pink","--rose","--ink"].map(k=>`<i style="background:${v[k]}"></i>`).join("");
 const grp=m=>Object.entries(TH).filter(([,t])=>t.mode===m).map(([id,t])=>`<button class="thc ${cur===id?"on":""}" role="radio" aria-checked="${cur===id}" data-act="stheme" data-id="${id}" style="background:${t.v["--paper"]};color:${t.v["--ink"]};border-color:${cur===id?t.v["--rose"]:t.v["--line"]}"><span class="thsw" aria-hidden="true">${sw(t.v)}</span><b style="color:${t.v["--rose-d"]}">${esc(t.name)}</b><small style="color:${t.v["--mu"]}">${m==="dark"?afL("Tối","Dark","Sombre"):afL("Sáng","Light","Clair")}${cur===id?" · "+afL("đang dùng","in use","active"):""}</small></button>`).join("");
 return`<div data-notr><h3>${afL("Bộ màu","Colour sets","Palettes")}</h3><p class="mu" style="font-size:13px">${afL("Chọn một trong các bộ màu đã kiểm tra: mọi cặp chữ và nền đều đạt độ tương phản WCAG AA (từ 4.5:1 trở lên), nên chữ luôn dễ đọc. Nút ☾ / ☀︎ trên đầu trang chuyển giữa bộ sáng và bộ tối bạn dùng gần nhất.","Pick one of the checked colour sets: every text and background pair meets WCAG AA contrast (4.5:1 or more), so text always stays readable. The ☾ / ☀︎ button at the top switches between the light and dark set you used last.","Choisissez une palette vérifiée : chaque paire texte / fond atteint le contraste WCAG AA (4,5:1 ou plus), le texte reste donc lisible. Le bouton ☾ / ☀︎ en haut passe de la dernière palette claire à la dernière sombre.")}</p>
 <h3 style="font-size:18px;margin-top:10px">${afL("Sáng","Light","Clair")}</h3><div class="thg" role="radiogroup" aria-label="${afL("Bộ màu sáng","Light colour sets","Palettes claires")}">${grp("light")}</div>
 <h3 style="font-size:18px;margin-top:14px">${afL("Tối","Dark","Sombre")}</h3><div class="thg" role="radiogroup" aria-label="${afL("Bộ màu tối","Dark colour sets","Palettes sombres")}">${grp("dark")}</div>
 <p class="mu" style="font-size:13px;margin-top:12px">${afL("Độ trong của giấy và thẻ ở mục « Khung & viền ».","Paper and card transparency is under « Frames & borders ».","La transparence du papier et des cartes est dans « Cadres et bordures ».")}</p>
 <div class="row"><button class="ghost" data-act="sreset" data-k="col">${afL("Theo máy","Follow device","Suivre l’appareil")} (Atelier Rose / Atelier Nuit)</button></div></div>Atelier Nuit)</button></div>`}'''
ed(old_scol, new_scol)

# reset -> follow system again
ed('if(k==="col"){SET.col={}}', 'if(k==="col"){SET.col={};delete SET.theme}')

# 3) theme card CSS
ed('.range-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
   '.range-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n'
   '.thg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:10px}\n'
   '.thc{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;border-radius:16px;border-width:2px;padding:10px 12px}\n'
   '.thc.on{box-shadow:0 0 0 3px var(--hl)}.thc b{font:600 19px/1.2 "Cormorant Garamond",Georgia,serif}.thc small{font-size:12.5px}\n'
   '.thsw{display:flex;width:100%;height:26px;border-radius:10px;overflow:hidden;border:1px solid rgba(0,0,0,.08)}.thsw i{flex:1}')

# 4) clean stickers join the sticker library; binder clips become the default card clips
m = re.search(r'window\.AF_LIB=(\{.*?\});?</script>', s, re.S)
lib_json = m.group(1)
st_start = lib_json.index('"st": [')
st_end = lib_json.index(']', st_start)
old_st = lib_json[st_start:st_end+1]
# make old_st unique by anchoring on the tail of the list
tail = old_st[-60:]
ed(tail, tail[:-1] + ', ' + ', '.join(json.dumps(n) for n in ac) + ']')
ed('"clips": ["051-9", "051-14", "051-16", "051-7", "051-12", "051-15"]',
   '"clips": ["lib:ac-07-01", "lib:ac-07-03", "lib:ac-07-05", "lib:ac-07-02", "lib:ac-07-04", "lib:ac-07-06"]')

# 5) the session's seamless patterns join the background picker (tiled by default)
pt = json.loads((D/"pt-names.json").read_text())
ed('<p class="mu" style="margin:6px 0">Thư viện (${LIB.bg.length} ảnh từ bảng Pinterest)</p>',
   '<p class="mu" style="margin:6px 0">Họa tiết lặp (' + str(len(pt)) + ' pattern, tự đặt chế độ « Lặp họa tiết »)</p><div class="pgrid">${'
   + json.dumps(pt) + '.map(n=>`<button class="bgth" data-act="sset" data-v="lib/pt/${n}.jpg" aria-label="Họa tiết ${n}" style="background:url(\'lib/pt/${n}.jpg\') center/80px auto repeat"></button>`).join("")}</div>'
   '<p class="mu" style="margin:6px 0">Thư viện (${LIB.bg.length} ảnh từ bảng Pinterest)</p>')
ed('SET.bg[p.t][p.i]=[v,(SET.bg[p.t][p.i]||old||[])[1]||"c"];}',
   'SET.bg[p.t][p.i]=[v,String(v).startsWith("lib/pt/")?"t":(SET.bg[p.t][p.i]||old||[])[1]||"c"];}')

ed('function afBg(){const t=curTab(),i=BGP[t]?1:0,',
   'function afBg(){const t=curTab(),i=(t in BGP)?(BGP[t]?1:0):(document.documentElement.dataset.theme==="dark"?1:0),')

# 6) all clean stickers: the ones without their own file are inlined in lib/ac-st.js (artifact file cap is 512)
ed('<div id="toast" role="status"></div>', '<div id="toast" role="status"></div>\n<script>window.acU=n=>(window.AC_ST&&window.AC_ST[n])||"lib/st/"+n+".png"</script><script src="lib/ac-st.js"></script>')
L = 'v.startsWith("lib:")?`lib/st/${v.slice(4)}.png`'
ed('(window.AFU[v.slice(2)]||""):' + L, '(window.AFU[v.slice(2)]||""):v.startsWith("lib:")?acU(v.slice(4))')
ed('?(AFU[v.slice(2)]||""):' + L, '?(AFU[v.slice(2)]||""):v.startsWith("lib:")?acU(v.slice(4))')
ed('return s.el?`lib/st/${s.el}.png`:""', 'return s.el?acU(s.el):""')
ed('<img src="lib/st/${n}.png"', '<img src="${acU(n)}"')

s2 = s
for e in E: s2 = s2.replace(e["old_text"], e["new_text"], 1)
s2 = s2.replace("\nSET_THEME_MIGRATE:;", "")
for e in E: e["new_text"] = e["new_text"].replace("\nSET_THEME_MIGRATE:;", "")
(D/"index.html").write_text(s2)
(D/"edits.json").write_text(json.dumps(E, ensure_ascii=False))
print(len(E), "edits;", sum(len(e["old_text"]) for e in E), "bytes old_text")
