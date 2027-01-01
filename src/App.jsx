import { useEffect, useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import hero3d from "./assets/redesign/hero-3d.webp";
import icOps from "./assets/redesign/it-security-3d.webp";
import icCloud from "./assets/redesign/cloud-automation-3d.webp";
import icDev from "./assets/redesign/development-data-3d.webp";
import icAgent from "./assets/redesign/ai-agent-security-3d.webp";
import logo from "./assets/logo.svg";
import articles from "./generated/articles.json";
import { LANGS, links, ui, tracks, hardeningLog, labs, frontEnd, about, portfolioRepo, ownSecurity, ownCiExcerpt, agentRepo, agentSecurity, agentExcerpt, videos } from "./data.js";

const STORAGE_KEY = "lang";
const SR_DIFF = {
  nb: { add: "lagt til: ", del: "fjernet: " },
  uk: { add: "додано: ", del: "видалено: " },
  en: { add: "added: ", del: "removed: " },
};

function readLang() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (LANGS.some((l) => l.code === fromUrl)) return fromUrl;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (LANGS.some((l) => l.code === saved)) return saved;
  } catch {
    /* storage can be unavailable; fall back to Norwegian */
  }
  return "nb";
}

function useReveal(dep) {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("js-reveal");
    const els = document.querySelectorAll("[data-reveal]:not(.is-in)");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

function Ext({ href, children, className = "", t, tabIndex }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex}>
      {children}
      <svg className="ext" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5 11 11 5M6 5h5v5" />
      </svg>
      <span className="sr-only"> {t.newTab}</span>
    </a>
  );
}

function LangSwitch({ lang, setLang, t }) {
  return (
    <div className="lang" role="group" aria-label={t.langLabel}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          aria-label={l.name}
          onClick={() => setLang(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

const TRACK_ICONS = { ops: icOps, cloud: icCloud, dev: icDev };

const GitHubMark = () => (
  <svg className="gh-mark" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
  </svg>
);

/* GitHub contribution calendar from /api/contributions (token stays on the server).
   While loading it shows an empty grid; if the API fails it falls back to the latest PRs. */
const PanelHead = ({ id, title }) => (
  <div className="panel-head">
    <GitHubMark />
    <h2 id={id}>{title}</h2>
  </div>
);

const LOCALES = { nb: "nb-NO", uk: "uk-UA", en: "en-GB" };
const CELL = 11;

function Activity({ lang, t, latest }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const calRef = useRef(null);
  // On narrow screens the calendar scrolls sideways; start at the newest weeks, as GitHub does
  useEffect(() => {
    if (data && calRef.current) calRef.current.scrollLeft = calRef.current.scrollWidth;
  }, [data]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/contributions", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setData)
      .catch((e) => { if (e.name !== "AbortError") setFailed(true); });
    return () => ctrl.abort();
  }, []);

  if (failed) {
    return (
      <aside className="panel gh" aria-labelledby="latest-title">
        <PanelHead id="latest-title" title={t.latest} />
        <ol>
          {latest.map((c) => (
            <li key={c.pr}>
              <span className="pr">#{c.pr}</span>
              <code>{c.title}</code>
            </li>
          ))}
        </ol>
        <a href="#work" className="hero__log-more">{t.allPrs(hardeningLog.length)}</a>
      </aside>
    );
  }

  const weeks = data?.weeks ?? Array.from({ length: 53 }, () => Array.from({ length: 7 }, () => ["", 0, 0]));
  const loc = LOCALES[lang];
  const fmt = new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "numeric" });
  const monthFmt = new Intl.DateTimeFormat(loc, { month: "short" });
  const dayFmt = new Intl.DateTimeFormat(loc, { weekday: "short" });
  // Month label above the first week that starts in a new month (as on GitHub)
  const months = [];
  weeks.forEach((w, x) => {
    const first = w.find(([d]) => d)?.[0];
    if (!first) return;
    const m = new Date(first).getMonth();
    if (!months.length || months[months.length - 1].m !== m) months.push({ x, m, label: monthFmt.format(new Date(first)) });
  });
  if (months.length > 1 && months[1].x - months[0].x < 3) months.shift();
  // Rows: Sunday first; label Mon, Wed, Fri (1 Jan 2024 was a Monday)
  const dayLabels = [1, 3, 5].map((y) => ({ y, label: dayFmt.format(new Date(2024, 0, y)) }));
  const LEFT = 30;
  const TOP = 16;
  const width = LEFT + weeks.length * CELL - 2;
  const height = TOP + 7 * CELL - 2;
  const total = data ? data.total.toLocaleString(loc) : "–";

  return (
    <aside className="panel gh activity" aria-labelledby="activity-title" aria-busy={!data}>
      <div className="gh__top">
        <h2 id="activity-title" className="gh__title">
          <GitHubMark />
          <span><strong>{total}</strong> {t.activityHeading}</span>
        </h2>
        <Ext href={links.github} className="hero__log-more" t={t}>{t.activityProfile}</Ext>
      </div>
      <div className="gh__cal" ref={calRef}>
        <svg
          className="activity__grid"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={data ? `${total} ${t.activityHeading}` : t.activity}
        >
          {months.map((mo) => (
            <text key={mo.x} x={LEFT + mo.x * CELL} y={10} className="cal__label">{mo.label}</text>
          ))}
          {dayLabels.map((d) => (
            <text key={d.y} x={0} y={TOP + d.y * CELL + 8} className="cal__label">{d.label}</text>
          ))}
          {weeks.map((w, x) =>
            w.map(([date, count, level], y) => (
              <rect key={`${x}-${y}`} x={LEFT + x * CELL} y={TOP + y * CELL} width={CELL - 2} height={CELL - 2} rx="2" className={`lv${level}`}>
                {date && <title>{t.activityDay(count, fmt.format(new Date(date)))}</title>}
              </rect>
            ))
          )}
        </svg>
      </div>
      <div className="activity__foot">
        <span className="activity__legend" aria-hidden="true">
          {t.activityLess}
          {[0, 1, 2, 3, 4].map((l) => <i key={l} className={`lv${l}`} />)}
          {t.activityMore}
        </span>
      </div>
    </aside>
  );
}

/* Security labs: filter by area, count-up numbers, cursor spotlight.
   Cards stay mounted and are hidden with the hidden attribute, so the reveal observer keeps working. */
const AREAS = ["all", "net", "soc", "devsecops", "appsec"];
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function Metric({ value, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const m = /^(\d+)(.*)$/.exec(value);
    if (!el || !m || reducedMotion() || !("IntersectionObserver" in window)) return;
    const target = Number(m[1]);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / 900);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + m[2];
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return (
    <p className="metric">
      <strong ref={ref} aria-hidden="true">{value}</strong>
      <span className="sr-only">{value} </span>
      <span>{label}</span>
    </p>
  );
}

const spotlight = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

const PAGE = 4;

function Labs({ lang, t }) {
  const [area, setArea] = useState("all");
  const [page, setPage] = useState(0);
  const sectionRef = useRef(null);
  const match = (a) => area === "all" || a === area;
  const count = (a) => (a === "all" ? labs.length : labs.filter((l) => l.area === a).length);
  const shown = labs.filter((l) => match(l.area)).length;

  // Cards in the current filter; 4 per page.
  const order = labs.filter((l) => match(l.area)).map((l) => l.repo);
  const pages = Math.max(1, Math.ceil(order.length / PAGE));
  const onPage = (key) => {
    const i = order.indexOf(key);
    return i >= page * PAGE && i < (page + 1) * PAGE;
  };
  const pickArea = (a) => { setArea(a); setPage(0); };
  const goTo = (p) => {
    setPage(p);
    const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) sectionRef.current.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
  };

  return (
    <section className="labs-sec" id="labs" aria-labelledby="labs-title" ref={sectionRef}>
      <div className="wrap">
        <div className="labs-head">
          <h2 id="labs-title" className="title">{t.labsTitle}</h2>
          <p className="intro">{t.labsIntro}</p>
        </div>

        <div className="lab-filter" role="group" aria-label={t.filterLabel}>
          {AREAS.map((a) => (
            <button key={a} type="button" aria-pressed={area === a} onClick={() => pickArea(a)}>
              {t.areas[a]} <span className="lab-filter__n">{count(a)}</span>
            </button>
          ))}
          <span className="sr-only" aria-live="polite">{t.showing(shown, labs.length)}</span>
        </div>

        <ul className="lab-grid">
          {labs.map((l) => (
            <li key={l.repo} className="lab-card" data-reveal hidden={!onPage(l.repo)} onPointerMove={spotlight}>
              <span className={`origin origin--${l.origin}`}>{t.origin[l.origin]}</span>
              <Metric value={l.metric.value} label={l.metric[lang]} />
              <h3>{l[lang].title}</h3>
              <p className="lab-card__text">{l[lang].text}</p>
              <ul className="chips" aria-label="Tools">
                {l.tools.map((tool) => <li key={tool}>{tool}</li>)}
              </ul>
              <div className="lab-card__foot">
                <Ext href={l.repo} className="link" t={t}>{t.repo}</Ext>
                {l.evidence && (
                  <details className="evidence">
                    <summary>{t.evidence}</summary>
                    <img src={l.evidence.src} alt={l.evidence.alt[lang]} width={l.evidence.w} height={l.evidence.h} loading="lazy" decoding="async" />
                  </details>
                )}
              </div>
            </li>
          ))}
        </ul>

        {pages > 1 && (
          <nav className="lab-pager" aria-label={t.labsTitle}>
            <button type="button" className="lab-pager__arrow" onClick={() => goTo(page - 1)} disabled={page === 0} aria-label={t.pagePrev}>←</button>
            {Array.from({ length: pages }, (_, p) => (
              <button key={p} type="button" className="lab-pager__dot" onClick={() => goTo(p)} aria-current={p === page ? "page" : undefined} aria-label={t.pageN(p + 1)}>
                {p + 1}
              </button>
            ))}
            <button type="button" className="lab-pager__arrow" onClick={() => goTo(page + 1)} disabled={page === pages - 1} aria-label={t.pageNext}>→</button>
          </nav>
        )}
      </div>
    </section>
  );
}

/* Pick a pull request, see the actual diff. Tabs follow the WAI-ARIA pattern. */
function DiffViewer({ lang, t }) {
  const [active, setActive] = useState(2);
  const tabs = useRef([]);
  const c = hardeningLog[active];
  const sr = SR_DIFF[lang];

  const onKey = (e) => {
    const last = hardeningLog.length - 1;
    let next = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = active === last ? 0 : active + 1;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = last;
    if (next !== null) {
      e.preventDefault();
      setActive(next);
      tabs.current[next]?.focus();
    }
  };

  return (
    <div className="viewer">
      <div className="viewer__tabs" role="tablist" aria-label={t.changes} onKeyDown={onKey}>
        {hardeningLog.map((h, i) => (
          <button
            key={h.pr}
            ref={(el) => (tabs.current[i] = el)}
            role="tab"
            id={`tab-${h.pr}`}
            aria-selected={i === active}
            aria-controls="diff-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className="viewer__tab"
          >
            <span className="pr">#{h.pr}</span>
            <span className="viewer__tabtitle">{h.title.replace(/^[a-z]+(\([^)]*\))?:\s*/, "")}</span>
          </button>
        ))}
      </div>

      <div className="viewer__panel" role="tabpanel" id="diff-panel" aria-labelledby={`tab-${c.pr}`} tabIndex={0}>
        <div className="viewer__bar">
          <span className="dots" aria-hidden="true"><i /><i /><i /></span>
          <code className="viewer__file">{c.file}</code>
        </div>
        <p className="viewer__commit"><code>{c.title}</code></p>
        <pre className="diff" key={c.pr}>
          {c.diff.map(([kind, text], i) => (
            <span key={i} className={`diff__line diff__line--${kind === "+" ? "add" : kind === "-" ? "del" : "ctx"}`}>
              <span className="diff__sign" aria-hidden="true">{kind}</span>
              {kind === "+" && <span className="sr-only">{sr.add}</span>}
              {kind === "-" && <span className="sr-only">{sr.del}</span>}
              {text}
            </span>
          ))}
        </pre>
        <div className="viewer__why">
          <div className="viewer__notes">
            <p><strong>{t.why}:</strong> {c.why[lang]}</p>
            {c.tested && <p><strong>{t.tested}:</strong> {c.tested[lang]}</p>}
          </div>
          <span className="tag">{c.tag}</span>
        </div>
      </div>
    </div>
  );
}

/* Code excerpt in the diff style; every line is shown as-is, "…" marks skipped lines. */
function CodeExcerpt({ file, lines, label }) {
  return (
    <figure className="excerpt">
      <div className="viewer__bar">
        <span className="dots" aria-hidden="true"><i /><i /><i /></span>
        <code className="viewer__file">{file}</code>
      </div>
      <pre className="diff" tabIndex={0} role="region" aria-label={label}>
        {lines.map((text, i) => (
          <span key={i} className={`diff__line${text === "…" ? " diff__line--ctx" : ""}`}>{text}</span>
        ))}
      </pre>
    </figure>
  );
}

/* Security in this site's own repository: real PRs, one CI excerpt, and the limits of green CI. */
function OwnSecurity({ lang, t }) {
  return (
    <section className="night own-sec" id="own-security" aria-labelledby="own-title">
      <div className="wrap">
        <div className="night__head">
          <h2 id="own-title">{t.ownTitle}</h2>
          <div>
            <p>{t.ownIntro}</p>
            <dl className="facts">
              <div><dt>{t.ownFactPrs}</dt><dd>{ownSecurity.length}</dd></div>
              <div><dt>{t.ownFactJobs}</dt><dd>3</dd></div>
              <div><dt>{t.ownFactAuto}</dt><dd>0</dd></div>
            </dl>
          </div>
        </div>

        <ul className="lab-grid own-grid">
          {ownSecurity.map((c) => (
            <li key={c.pr} className="lab-card" data-reveal>
              <span className="origin origin--own">#{c.pr}</span>
              <h3>{c[lang].title}</h3>
              <p className="lab-card__text">{c[lang].text}</p>
              <ul className="chips" aria-label="Tools">
                {c.tools.map((tool) => <li key={tool}>{tool}</li>)}
              </ul>
              <div className="lab-card__foot">
                <Ext href={`${portfolioRepo}/pull/${c.pr}`} className="link" t={t}>{t.ownPr(c.pr)}</Ext>
              </div>
            </li>
          ))}
        </ul>

        <div className="own-split">
          <CodeExcerpt file={ownCiExcerpt.file} lines={ownCiExcerpt.lines} label={t.ownCode} />
          <div className="callout">
            <h3>{t.ownWhyTitle}</h3>
            <ul>
              {t.ownWhy.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </div>
        </div>

        <p className="night__foot">
          <Ext href={portfolioRepo} className="link" t={t}>{t.ownFoot}</Ext>
        </p>
      </div>
    </section>
  );
}

/* secure-youtube-agent as a hands-on AI security project: documented controls and tests. */
function AgentSecurity({ lang, t }) {
  return (
    <section className="night ai-sec" id="ai-security" aria-labelledby="ai-title">
      <div className="wrap">
        <div className="night__head">
          <div className="ai-head">
            <img src={icAgent} alt="" width="160" height="160" loading="lazy" decoding="async" />
            <h2 id="ai-title">{t.aiTitle}</h2>
          </div>
          <div>
            <p>{t.aiIntro}</p>
            <dl className="facts">
              <div><dt>{t.aiFactTests}</dt><dd>30</dd></div>
              <div><dt>{t.aiFactSkills}</dt><dd>8</dd></div>
              <div><dt>{t.aiFactRisks}</dt><dd>7</dd></div>
            </dl>
          </div>
        </div>

        <ul className="lab-grid ai-grid">
          {agentSecurity.map((c) => (
            <li key={c.key} className="lab-card" data-reveal>
              <span className="origin origin--own">{c.theme}</span>
              <h3>{c[lang].title}</h3>
              <p className="lab-card__text">{c[lang].text}</p>
              <ul className="chips" aria-label={t.aiTest}>
                {c.tests.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </li>
          ))}
        </ul>

        <div className="ai-code">
          <CodeExcerpt file={agentExcerpt.file} lines={agentExcerpt.lines} label={t.aiCode} />
        </div>

        <p className="night__foot">
          {t.aiFoot} <Ext href={agentRepo} className="link" t={t}>{t.aiRepo}</Ext>
        </p>
      </div>
    </section>
  );
}

const DATE_LOCALES = { nb: "nb-NO", uk: "uk-UA", en: "en-GB" };
const formatDate = (iso, lang) =>
  new Intl.DateTimeFormat(DATE_LOCALES[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/* Articles (internal pages) and published videos (plain links) with local thumbnails: no embedded players, no third-party requests. */
function Media({ lang, t }) {
  return (
    <section className="labs-sec media-sec" id="articles" aria-labelledby="media-title">
      <div className="wrap">
        <div className="labs-head">
          <h2 id="media-title" className="title">{t.mediaTitle}</h2>
          <p className="intro">{t.mediaIntro}</p>
        </div>
        <ul className="media-grid">
          {articles.map((a) => (
            <li key={a.id} className="lab-card media-card media-card--article" data-reveal>
              <img src={a.cover} alt="" width="1200" height="675" loading="lazy" decoding="async" />
              <p className="media-card__kind"><span className="origin origin--own">{t.kinds.article}</span> {a.category[lang]} · <time dateTime={a.published}>{formatDate(a.published, lang)}</time></p>
              <h3>{a.title[lang]}</h3>
              <p className="lab-card__text">{a.description[lang]}</p>
              <div className="lab-card__foot">
                <a href={a.paths[lang]} className="link">{t.read}</a>
              </div>
            </li>
          ))}
          {videos.map((v) => (
            <li key={v.id} className="lab-card media-card media-card--video" data-reveal>
              <img src={v.img} alt="" width="640" height="360" loading="lazy" decoding="async" />
              <p className="media-card__kind"><span className="origin origin--own">{t.kinds.video}</span> {t.mediaCats[v.cat]}</p>
              <h3 lang="en">{v.title}</h3>
              <p className="lab-card__text">{v[lang]}</p>
              <div className="lab-card__foot">
                <Ext href={`https://www.youtube.com/watch?v=${v.id}`} className="link" t={t}>{t.watch}</Ext>
              </div>
            </li>
          ))}
        </ul>
        <p className="night__foot">
          <Ext href={links.youtube} className="link" t={t}>{t.mediaChannel}</Ext>
        </p>
      </div>
    </section>
  );
}

/* Auto-scrolling filmstrip. Pauses on hover and focus, and has a visible pause button. */
function Filmstrip({ lang, t }) {
  const [paused, setPaused] = useState(false);
  const item = (p, hidden) => (
    <figure key={p.title + (hidden ? "-copy" : "")} className="frame" aria-hidden={hidden || undefined}>
      <img src={p.img} alt={hidden ? "" : t.screenshot(p.title)} loading="lazy" width="680" height="415" />
      <figcaption>
        <h3>{p.title}</h3>
        <p>{p[lang]}</p>
        <p className="frame__links">
          <Ext href={p.repo} className="link" t={t} tabIndex={hidden ? -1 : undefined}>{t.code}</Ext>
          {p.demo && <Ext href={p.demo} className="link" t={t} tabIndex={hidden ? -1 : undefined}>{t.demo}</Ext>}
        </p>
      </figcaption>
    </figure>
  );
  return (
    <div className={`marquee${paused ? " is-paused" : ""}`}>
      <div className="wrap marquee__controls">
        <button type="button" className="marquee__toggle" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>
          {paused ? (
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" /></svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9M10.5 3.5v9" /></svg>
          )}
          {paused ? t.play : t.pause}
        </button>
      </div>
      <div className="marquee__viewport">
        <div className="marquee__track">
          {frontEnd.map((p) => item(p, false))}
          {frontEnd.map((p) => item(p, true))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLangState] = useState(readLang);
  const t = ui[lang];
  useReveal(lang);

  // Links from article pages (/?lang=uk#articles) arrive before React has drawn the sections,
  // so the browser cannot jump to the anchor by itself. Scroll there once after the first render.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id && /^[a-z0-9-]+$/.test(id)) document.getElementById(id)?.scrollIntoView();
  }, []);

  const setLang = (code) => {
    setLangState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.description);
  }, [lang, t]);

  const latest = hardeningLog.slice(-3).reverse();

  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>

      <header className="top">
        <a href="#top" className="mark" aria-label="Yevheniia Tobolovska"><img src={logo} alt="" width="120" height="60" /></a>
        {/* On narrow screens the menu scrolls sideways; keep the focused link fully visible */}
        <nav aria-label={t.navLabel} onFocus={(e) => e.target.scrollIntoView?.({ block: "nearest", inline: "nearest" })}>
          <a href="#work">{t.nav.work}</a>
          <a href="#ai-security">{t.nav.ai}</a>
          <a href="#articles">{t.nav.articles}</a>
          <a href="#labs">{t.nav.labs}</a>
          <a href="#projects">{t.nav.builds}</a>
          <a href="#about">{t.nav.about}</a>
          <a href="#contact">{t.nav.contact}</a>
        </nav>
        <LangSwitch lang={lang} setLang={setLang} t={t} />
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="wrap">
            <div className="hero__panel">
              <div className="hero__text">
                <h1>
                  {t.heroA} <span>{t.heroB}</span>
                </h1>
                <p className="hero__lede">{t.heroLede}</p>
                <p className="hero__qual">{t.heroQual}</p>
                <div className="hero__cta">
                  <a href="#work" className="btn btn--primary">{t.seeWork}</a>
                  <a href="#contact" className="btn btn--line">{t.contactBtn}</a>
                </div>
                <p className="hero__links">
                  <Ext href={links.github} className="link" t={t}>GitHub</Ext>
                  <Ext href={links.linkedin} className="link" t={t}>LinkedIn</Ext>
                  <Ext href={links.youtube} className="link" t={t}>YouTube</Ext>
                  <Ext href={links.x} className="link" t={t}>X</Ext>
                </p>
              </div>
              <div className="hero__visual">
                <img src={hero3d} alt={t.heroAlt} width="820" height="560" fetchpriority="high" decoding="async" />
              </div>
            </div>
          </div>
        </section>

        <section className="areas" aria-labelledby="areas-title">
          <div className="wrap">
            <h2 id="areas-title" className="sr-only">{t.tracksTitle}</h2>
            <ul className="tracks">
              {tracks[lang].map((tr) => (
                <li key={tr.key} className="track">
                  <img src={TRACK_ICONS[tr.key]} alt="" width="240" height="240" loading="lazy" decoding="async" />
                  <div>
                    <h3>{tr.title}</h3>
                    <p>{tr.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Activity lang={lang} t={t} latest={latest} />
          </div>
        </section>

        <section className="night" id="work" aria-labelledby="work-title">
          <div className="wrap">
            <div className="night__head">
              <h2 id="work-title">{t.caseTitle}</h2>
              <div>
                <p>{t.caseIntro}</p>
                <dl className="facts">
                  <div><dt>{t.factFindings}</dt><dd>33<span aria-hidden="true">→</span>0</dd></div>
                  <div><dt>{t.factPrs}</dt><dd>{hardeningLog.length}</dd></div>
                  <div><dt>{t.factScript}</dt><dd>−172</dd></div>
                </dl>
              </div>
            </div>

            <DiffViewer lang={lang} t={t} />

            <p className="night__foot">
              {t.caseFoot} <Ext href={links.platform} className="link" t={t}>{t.caseLink}</Ext>
            </p>
          </div>
        </section>

        <OwnSecurity lang={lang} t={t} />

        <AgentSecurity lang={lang} t={t} />

        <Media lang={lang} t={t} />

        <Labs lang={lang} t={t} />

        <section className="strip-sec" id="projects" aria-labelledby="fe-title">
          <div className="wrap strip-head">
            <h2 id="fe-title" className="title">{t.feTitle}</h2>
            <p className="intro">{t.feIntro}</p>
          </div>
          <Filmstrip lang={lang} t={t} />
        </section>

        <section className="tools-sec" id="about" aria-labelledby="about-title">
          <div className="wrap">
            <div className="labs-head">
              <h2 id="about-title" className="title">{t.toolsTitle}</h2>
              <div>
                <p className="intro">{t.aboutText}</p>
                <p className="intro about-edu">{t.aboutEdu}</p>
              </div>
            </div>
            <div className="about-grid">
              {about.map((g) => (
                <div key={g.group} className={`about-col about-col--${g.group}`}>
                  <h3>{t.aboutGroups[g.group]}</h3>
                  <ul>
                    {g.items.map((it) => (
                      <li key={it.area.en}>
                        <strong>{it.area[lang]}</strong>
                        <ul className="chips" aria-label={it.area[lang]}>
                          {it.tools.map((tool) => <li key={tool}>{tool}</li>)}
                          {it.extra && <li>{it.extra[lang]}</li>}
                        </ul>
                      </li>
                    ))}
                  </ul>
                  {g.group === "learning" && <p className="about-note">{t.aboutNote}</p>}
                </div>
              ))}
            </div>
            <div className="about-langs">
              <h3>{t.languages}</h3>
              <ul>
                {t.languageList.map((l) => (
                  <li key={l.name}><strong>{l.name}</strong> – {l.level}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="heather" id="contact" aria-labelledby="contact-title">
          <div className="wrap contact">
            <h2 id="contact-title">{t.contactTitle}</h2>
            <p>{t.contactText}</p>
            <div className="hero__cta">
              <Ext href={links.linkedin} className="btn btn--primary" t={t}>LinkedIn</Ext>
              <Ext href={links.github} className="btn btn--line" t={t}>GitHub</Ext>
              <Ext href={links.youtube} className="btn btn--line" t={t}>YouTube</Ext>
              <Ext href={links.x} className="btn btn--line" t={t}>X</Ext>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot__row">
          <span>© {new Date().getFullYear()} Yevheniia Tobolovska</span>
          <span>{t.foot}</span>
        </div>
      </footer>
      <Analytics />
    </>
  );
}
