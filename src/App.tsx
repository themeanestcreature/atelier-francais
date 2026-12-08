import { useEffect, useId, useRef, useState } from "react";
import { ThemeSwitcher } from "./components/ThemeSwitcher";

const el = (name: string) => `/elements-clean/elements-${name}.png`;

/** Decorative sticker: never announced, never clickable, never under text. */
function Sticker({ name, className, w, h }: { name: string; className: string; w: number; h: number }) {
  return <img src={el(name)} alt="" aria-hidden="true" className={`sticker ${className}`} width={w} height={h} decoding="async" />;
}

function Card({ title, className = "", children }: { title: string; className?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className={`card ${className}`} aria-labelledby={id}>
      <h2 className="card__tab" id={id}>{title}</h2>
      {children}
    </section>
  );
}

const WEEK = [
  { d: "L", label: "lundi", done: true, star: "12-01" },
  { d: "M", label: "mardi", done: true, star: "12-03" },
  { d: "M", label: "mercredi", done: true, star: "12-02" },
  { d: "J", label: "jeudi", done: true, star: "12-07" },
  { d: "V", label: "vendredi", done: false, today: true },
  { d: "S", label: "samedi", done: false },
  { d: "D", label: "dimanche", done: false },
];

const DECKS = [
  { name: "Verbes irréguliers", due: 18, total: 64, frame: "21-01" },
  { name: "Au café", due: 7, total: 32, frame: "21-03" },
  { name: "Faux amis", due: 12, total: 40, frame: "21-05" },
];

const ALBUM = ["16-08", "16-11", "16-15", "16-16", "16-18", "16-17"];

function ThemeMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);
  return (
    <div className="theme-menu" ref={ref}>
      <button className="btn btn--secondary" aria-expanded={open} aria-controls="theme-panel" onClick={() => setOpen((o) => !o)}>
        Thème
      </button>
      {open && <div className="theme-menu__panel" id="theme-panel"><ThemeSwitcher /></div>}
    </div>
  );
}

export function App() {
  const [music, setMusic] = useState(false);
  const [tasks, setTasks] = useState([
    { id: 1, text: "Écouter un podcast en français (15 min)", done: true },
    { id: 2, text: "Réviser 18 cartes — verbes irréguliers", done: false },
    { id: 3, text: "Écrire 5 phrases au passé composé", done: false },
    { id: 4, text: "Dictée : « Le petit déjeuner »", done: false },
  ]);
  const doneCount = tasks.filter((t) => t.done).length;
  const goal = { done: 25, target: 40 };
  const pct = goal.done / goal.target;
  const R = 52, C = 2 * Math.PI * R;

  return (
    <>
      <a className="skip-link" href="#main">Aller au contenu</a>
      <header className="topbar">
        <div className="topbar__inner">
          <a className="brand" href="/">Atelier <em>Français</em></a>
          <nav aria-label="Navigation principale" className="nav">
            <a href="/" aria-current="page">Tableau de bord</a>
            <a href="#">Leçons</a>
            <a href="#">Cartes</a>
            <a href="#">Carnet</a>
          </nav>
          <div className="topbar__actions">
            <button className="icon-btn" aria-pressed={music} aria-label="Musique de concentration" onClick={() => setMusic((m) => !m)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>
            </button>
            <ThemeMenu />
          </div>
        </div>
      </header>

      <main id="main" className="page">
        <div className="greeting">
          <div className="greeting__text">
            <p className="eyebrow">Vendredi 11 décembre</p>
            <h1>Bonjour&nbsp;! <span className="greeting__sub">On fait 15 minutes de français&nbsp;?</span></h1>
          </div>
          <Sticker name="10" className="greeting__mascot" w={613} h={682} />
        </div>

        <div className="grid">
          <Card title="Leçon du jour" className="lesson">
            <Sticker name="07-01" className="clip" w={185} h={168} />
            <Sticker name="05-01" className="tape tape--tr" w={348} h={95} />
            <p className="meta">Unité 4 · Grammaire · 12 min</p>
            <h3 className="lesson__title">Le passé composé avec <em>être</em></h3>
            <p className="lesson__desc">
              Les 16 verbes de la « maison d’être » : <em>aller, venir, naître, mourir…</em> et l’accord du participe passé.
            </p>
            <div className="progress" role="progressbar" aria-valuenow={60} aria-valuemin={0} aria-valuemax={100} aria-label="Progression de la leçon">
              <span style={{ width: "60%" }} />
            </div>
            <p className="meta">3 étapes sur 5 terminées</p>
            <div className="actions">
              <a className="btn btn--primary" href="#">Continuer la leçon</a>
              <a className="btn btn--quiet" href="#">Voir le plan de l’unité</a>
            </div>
          </Card>

          <Card title="Objectif du jour" className="goal">
            <div className="goal__ring">
              <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
                <circle cx="60" cy="60" r={R} className="ring-track" />
                <circle cx="60" cy="60" r={R} className="ring-fill" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
              </svg>
              <p className="goal__value"><strong>{goal.done}</strong><span>/ {goal.target} min</span></p>
            </div>
            <p className="goal__note">Encore <strong>{goal.target - goal.done} minutes</strong> pour garder ta série.</p>
            <h3 className="subhead">Série : 4 jours</h3>
            <ol className="week">
              {WEEK.map((w) => (
                <li key={w.label} className={`week__day${w.today ? " is-today" : ""}`}>
                  <span className="week__slot">
                    {w.done ? <img src={el(w.star!)} alt="" aria-hidden="true" width={34} height={34} /> : null}
                  </span>
                  <span className="week__label" aria-hidden="true">{w.d}</span>
                  <span className="sr-only">{w.label} : {w.done ? "objectif atteint" : w.today ? "aujourd’hui, en cours" : "à venir"}</span>
                </li>
              ))}
            </ol>
          </Card>

          <div className="divider" aria-hidden="true"><img src={el("22-04")} alt="" width={702} height={69} /></div>

          <Card title="Cartes à réviser" className="decks">
            <Sticker name="07-15" className="pin" w={104} h={132} />
            <p className="decks__summary"><strong>37 cartes</strong> à revoir aujourd’hui · environ 9 min</p>
            <ul className="deck-list">
              {DECKS.map((d) => (
                <li key={d.name}>
                  <a className="deck" href="#">
                    <span className="deck__cover"><img src={el(d.frame)} alt="" aria-hidden="true" width={176} height={271} /></span>
                    <span className="deck__name">{d.name}</span>
                    <span className="deck__count"><span className="due">{d.due}</span> à revoir · {d.total} cartes</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="actions"><a className="btn btn--secondary" href="#">Réviser toutes les cartes</a></div>
          </Card>

          <Card title="Mes tâches" className="tasks">
            <Sticker name="07-17" className="paperclip" w={70} h={130} />
            <p className="meta">{doneCount} sur {tasks.length} terminées</p>
            <ul className="task-list">
              {tasks.map((t) => (
                <li key={t.id} className={t.done ? "is-done" : ""}>
                  <label>
                    <input type="checkbox" checked={t.done}
                      onChange={() => setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))} />
                    <span className="task__text">{t.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Mon album" className="album">
            <Sticker name="05-04" className="tape tape--tl" w={279} h={88} />
            <p className="meta">6 autocollants sur 12 · un nouveau à chaque objectif atteint</p>
            <ul className="album__grid" aria-label="Autocollants gagnés">
              {ALBUM.map((s) => (
                <li key={s} className="album__slot"><img src={el(s)} alt="" aria-hidden="true" /></li>
              ))}
              {Array.from({ length: 6 }).map((_, i) => (
                <li key={`l${i}`} className="album__slot is-locked"><span aria-hidden="true">?</span></li>
              ))}
            </ul>
          </Card>
        </div>
      </main>

      <footer className="footer">
        <img src={el("08-05")} alt="" aria-hidden="true" className="footer__lace" width={736} height={153} />
        <p>Atelier Français · un peu chaque jour</p>
      </footer>
    </>
  );
}
