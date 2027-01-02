// Helpers shared by index.html, offenders.html, communities.html, user.html and stats.html

const USERNAMES_URL = "archive/by-username/usernames.json";
const COMMUNITIES_URL = "archive/communities/index.json";

function esc(s){
  return String(s ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

// Fetch JSON, revalidating with the server so a new collection shows at once
const fetchJson = url => fetch(url, {cache: "no-cache"}).then(r=>{if(!r.ok) throw new Error(r.status);return r.json();});

// Russian noun form for a count: forms = [one, few, many], e.g. ["запись","записи","записей"]
function pluralForm(n, forms){
  const t = n%10, h = n%100;
  if(t===1 && h!==11) return forms[0];
  if(t>=2 && t<=4 && (h<12 || h>14)) return forms[1];
  return forms[2];
}

// A count with thousands separators, "50 889"
const fmt = n => Number(n).toLocaleString("ru-RU");

// Offenders with at least one record as [name, count], most records first, then by name
function rankOffenders(usernames){
  return Object.entries(usernames || {})
    .map(([name, u])=>[name, Number(u && u.count)||0])
    .filter(([, n])=>n>0)
    .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]));
}

// The smallest offence count an author needs to be listed on offenders.html and in the search suggestions,
// from config.json; 1 (everyone) when it is not set
function minOffences(config){
  const n = Number(config && config.min_number_of_offences_to_enlist);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

// The ranked authors with at least min records; the others are still counted and shown elsewhere
const enlisted = (ranked, min) => ranked.filter(([, n])=>n >= min);

// The offender search field: one suggestion per author, "name (count)", most records first
const optionValue = (name, n) => `${name} (${n})`;
const OPTION_COUNT = /^(.*) \(\d+\)$/;
const offenderOptions = ranked => ranked.map(([name, n])=>`<option value="${esc(optionValue(name, n))}"></option>`).join("");

// The author named in a search field: the exact name, or a suggestion with its count; null when unknown
function offenderFromField(value, usernames){
  const known = name => usernames !== null && usernames !== undefined && Object.prototype.hasOwnProperty.call(usernames, name);
  const name = value.trim();
  if(known(name)) return name;
  const m = name.match(OPTION_COUNT);
  return m && known(m[1]) ? m[1] : null;
}

// Easter egg on offenders.html and communities.html: row 282, like the article, has its number drawn on the bird
// like the site's logo (style.css .medal-row)
const MEDAL_RANK = 282;

// Communities with at least one record as [name, count], most records first, then by name
const rankCommunities = rankOffenders;

// Communities are listed only with more offences than this, from config.json; 0 (every community) when it is not set
function communityThreshold(config){
  const n = Number(config && config.communities_with_more_offences_than);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

// The ranked communities with more than threshold records; the others still count in the totals
const listedCommunities = (ranked, threshold) => ranked.filter(([, n])=>n > threshold);

// The community's d3.ru page: communities live on their own subdomain, the main one is d3.ru itself
const MAIN_COMMUNITY = "d3.ru";
const communityUrl = name => name === MAIN_COMMUNITY ? "https://d3.ru/" : `https://${encodeURIComponent(name)}.d3.ru/`;

// The community's d3.ru page as a list entry, marked as an external link
const communityListLink = name =>
  `<a class="ext-link" href="${esc(communityUrl(name))}" title="Сообщество на d3.ru">`
  + `${esc(name)}<span class="ext" aria-label="внешняя ссылка">↗</span></a>`;

// The journal focused on one author
const userLink = name => `index.html#user=${encodeURIComponent(name)}`;

// The offences list, paginated: of one author or of everyone, between two dates "YYYY-MM-DD" (both included, either
// optional); what is empty, and page 1, is left out of the link
function offencesPageLink({user = null, from = null, to = null, page = 1} = {}){
  const params = new URLSearchParams();
  if(user !== null) params.set("user", user);
  if(from) params.set("from", from);
  if(to) params.set("to", to);
  if(page > 1) params.set("page", page);
  const query = params.toString();
  return query ? `user.html#${query}` : "user.html";
}

// All offences of one author, paginated
const offencesLink = name => offencesPageLink({user: name});

// Day arithmetic on "YYYY-MM-DD" in UTC, so daylight saving never shifts a day
const DAY_MS = 86400000;
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const toTime = k => { const [y,m,d] = k.split("-").map(Number); return Date.UTC(y, m-1, d); };
const keyOf = t => new Date(t).toISOString().slice(0, 10);
const addDays = (k, n) => keyOf(toTime(k) + n*DAY_MS);
const daysBetween = (a, b) => Math.round((toTime(b) - toTime(a)) / DAY_MS);
// A real calendar day written as "YYYY-MM-DD"
const isDate = k => typeof k === "string" && DATE_RE.test(k) && keyOf(toTime(k)) === k;
// The last day of a month "YYYY-MM"
const monthEnd = ym => { const [y, m] = ym.split("-").map(Number); return keyOf(Date.UTC(y, m, 0)); };

// The records live in one file per day, YYYY/MM/DD.json, with days.json next to the year folders giving the record
// count of every day, both for the full journal and for every author
const ALL_BASE = "archive/all";
const userBase = name => `archive/by-username/${encodeURIComponent(name)}`;

// The records file of a day "YYYY-MM-DD"
function dayPath(base, date){
  const [y,m,d] = date.split("-");
  return `${base}/${y}/${m}/${d}.json`;
}

// The day counts of a journal: {"months": {"YYYY-MM": [count of the 1st, of the 2nd, …]}}, months without records
// left out
const daysSummaryPath = base => `${base}/days.json`;

// Fetch JSON, treating a missing file as the given empty value
const fetchJsonOr = (url, empty) => fetch(url, {cache: "no-cache"}).then(r=>{
  if(r.status===404) return empty;
  if(!r.ok) throw new Error(r.status);
  return r.json();
});

const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY_COUNTS = new Map();  // base -> the journal's day counts, once they have arrived
const daysLoads = new Map();   // base -> Promise of them, so every days.json is fetched once per page

// The day counts of a journal, fetched once: {months, byMonth, counts} with the months "YYYY-MM" that have records,
// oldest first, each month's days with records as [{date, count}] in date order, and a Map "YYYY-MM-DD" -> count;
// all empty when there is no file
function loadDays(base){
  if(!daysLoads.has(base)) daysLoads.set(base, fetchJsonOr(daysSummaryPath(base), {months: {}}).then(d=>{
    const raw = d && d.months && typeof d.months === "object" ? d.months : {};
    const byMonth = new Map(), counts = new Map();
    for(const ym of Object.keys(raw).filter(ym=>YM_RE.test(ym) && Array.isArray(raw[ym])).sort()){
      const days = [];
      raw[ym].forEach((value, i)=>{
        const count = Number(value) || 0;
        if(count <= 0) return;
        const date = `${ym}-${String(i+1).padStart(2, "0")}`;
        days.push({date, count});
        counts.set(date, count);
      });
      if(days.length) byMonth.set(ym, days);
    }
    const summary = {months: [...byMonth.keys()], byMonth, counts};
    DAY_COUNTS.set(base, summary);
    return summary;
  }).catch(err=>{ daysLoads.delete(base); throw err; }));
  return daysLoads.get(base);
}

// The months "YYYY-MM" with records of a journal whose day counts have arrived, oldest first; none until then
const knownMonths = base => DAY_COUNTS.has(base) ? DAY_COUNTS.get(base).months : [];

// The month's days that have records, as [{date, count}] in date order
const loadMonthIndex = (base, ym) => loadDays(base).then(summary=>summary.byMonth.get(ym) || []);

// The records of one day; none when there is no file
const loadDay = (base, date) =>
  fetchJsonOr(dayPath(base, date), {records:[]}).then(d=>Array.isArray(d.records) ? d.records : []);

// The journal's day counts, as a Map "YYYY-MM-DD" -> count
const loadDailyCounts = base => loadDays(base).then(summary=>summary.counts);

// Every month "YYYY-MM" from the first to the last, both included
function monthsBetween(fromYm, toYm){
  const months = [];
  let [y, m] = fromYm.split("-").map(Number);
  const [ty, tm] = toYm.split("-").map(Number);
  while(y < ty || (y === ty && m <= tm)){
    months.push(`${y}-${String(m).padStart(2,"0")}`);
    if(++m > 12){ m = 1; y++; }
  }
  return months;
}

// The first and last record dates of the archive, as {from, to}, from the full journal's day counts; null when
// unknown
const loadPeriod = () => loadDays(ALL_BASE).then(({months, byMonth})=>{
  if(!months.length) return null;
  const first = byMonth.get(months[0]), last = byMonth.get(months[months.length-1]);
  return {from: first[0].date, to: last[last.length-1].date};
}).catch(()=>null);

const MONTHS_GEN = ["января","февраля","марта","апреля","мая","июня","июля",
  "августа","сентября","октября","ноября","декабря"];   // for a day: "9 декабря 2026"
const KIND = {post:"пост", comment:"комментарий"};

// "3 января 2026"
function longDate(key){ const [y,m,d] = key.split("-"); return `${+d} ${MONTHS_GEN[+m-1]} ${y}`; }

// The author's d3.ru profile, marked as an external link, with their karma as a superscript "(42)" right after the
// name when usernames is given and their karma is known; unknown authors stay plain text
function authorLink(name, usernames){
  if(!name || name === "[unknown]") return `<span class="acct">${esc(name || "[unknown]")}</span>`;
  const url = `https://d3.ru/user/${encodeURIComponent(name)}/`;
  return `<a class="acct" href="${esc(url)}" title="Профиль на d3.ru">`
    + `<img class="d3-icon" src="d3-ru.ico" alt="" width="16" height="16">${esc(name)}${karmaHtml(name, usernames)}`
    + `<span class="ext" aria-label="внешняя ссылка">↗</span></a>`;
}

// The community's d3.ru page, marked as an external link
function communityLink(name){
  const url = communityUrl(name);
  return `<a class="tag comm" href="${esc(url)}" title="Сообщество на d3.ru">`
    + `${esc(name)}<span class="ext" aria-label="внешняя ссылка">↗</span></a>`;
}

// A button that copies the URL to the clipboard, shown next to a link as an icon only: its label is for screen
// readers, and it turns green for a moment once the link is copied
const COPY_ICON = `<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11 3.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const copyLinkHtml = url =>
  `<button type="button" class="copy-link" data-url="${esc(url)}" title="Скопировать ссылку">${COPY_ICON}<span class="visually-hidden">скопировать ссылку</span></button>`;

// Copy a URL to the clipboard; the older way for browsers without the clipboard API or outside https
function copyText(text){
  if(navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
}

// A short message at the bottom of the screen, with an optional smaller line under it (such as the link copied),
// gone after a moment; one box for the page, also read out by screen readers
const showToast = (()=>{
  let box = null, timer = null;
  return (text, detail = "")=>{
    if(!box){
      box = Object.assign(document.body.appendChild(document.createElement("div")), {className: "toast"});
      box.setAttribute("role", "status");
    }
    box.innerHTML = esc(text) + (detail ? `<span class="toast-detail">${esc(detail)}</span>` : "");
    box.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(()=>box.classList.remove("show"), detail ? 3000 : 2000);
  };
})();

// Copy a link and say so in a toast; a promise of the copy
const copyLink = url => copyText(url)
  .then(()=>showToast("Ссылка скопирована", url))
  .catch(err=>{ showToast("Не удалось скопировать ссылку"); throw err; });

// Any copy button on the page, including cards rendered later: copy its URL and say so for a moment
document.addEventListener("click", e=>{
  const button = e.target.closest(".copy-link");
  if(!button) return;
  const label = button.querySelector("span");
  copyLink(button.dataset.url)
    .then(()=>{ label.textContent = "скопировано"; button.classList.add("done"); })
    .catch(()=>{ label.textContent = "не удалось скопировать"; })
    .finally(()=>setTimeout(()=>{ label.textContent = "скопировать ссылку"; button.classList.remove("done"); }, 1500));
});

// The loading indicator: the flapping bird, with the word for screen readers. A bird made later picks up the flight
// where it would be by now (style.css .loader-bird animations, LOADER_CYCLE seconds long), so redrawing it
// doesn't send it back to the left edge
const LOADER_CYCLE = 7;
function loaderHtml(){
  const delay = `animation-delay:-${(performance.now() / 1000 % LOADER_CYCLE).toFixed(2)}s`;
  return `<div class="loader" role="status"><span class="loader-bird" style="${delay}">`
    + `<img class="to-right" src="logo-loader.svg?v=05012e8d-12c0-49e8-aefb-2dbd783f92a9" alt="" width="57" height="49" style="${delay}">`
    + `<img class="to-left" src="logo-loader-left.svg?v=05012e8d-12c0-49e8-aefb-2dbd783f92a9" alt="" width="57" height="49" style="${delay}">`
    + `</span><span class="visually-hidden">Загрузка…</span></div>`;
}

// The error shown when data could not be loaded: when the network is down (fetch fails with a TypeError) the bird
// flaps in place with a message, any other error is named as it is
function errorHtml(err){
  if(err instanceof TypeError)
    return `<div class="offline" role="alert"><img src="logo-loader.svg?v=05012e8d-12c0-49e8-aefb-2dbd783f92a9" alt="" width="57" height="49">`
      + `<p>Твой интернет пропал username!<br />Не пора ли протереть модемчик спиртиком?</p></div>`;
  return `<div class="empty-msg">Ошибка: ${esc(String(err))}.</div>`;
}

const STATS_ICON = `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14.5h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="3" y="8" width="2.5" height="5" rx=".5" fill="currentColor"/><rect x="6.75" y="3" width="2.5" height="10" rx=".5" fill="currentColor"/><rect x="10.5" y="6" width="2.5" height="7" rx=".5" fill="currentColor"/></svg>`;

// The author's chart on stats.html, as a small icon that previews the author's offences in the record's month on
// hover; nothing for an unknown author
// date: the record's day "YYYY-MM-DD", marked in the preview, or a whole month "YYYY-MM" with no day marked
const statsLinkHtml = (name, date) => !name || name === "[unknown]" ? ""
  : `<a class="stats-link" href="stats.html#user=${esc(encodeURIComponent(name))}" data-user="${esc(name)}"`
    + ` data-date="${esc(date || "")}" aria-label="Бесполезная статистика автора">`
    + `${STATS_ICON}</a>`;

// The author's total number of offences, as on the offenders list, linked to all the author's offences; nothing when
// the authors are not given or the author has none
function offenceTotalHtml(name, usernames){
  if(!name || !usernames || !Object.prototype.hasOwnProperty.call(usernames, name)) return "";
  const total = Number(usernames[name] && usernames[name].count) || 0;
  return total ? `<a class="n rec-total" href="${esc(offencesLink(name))}" title="Все нарушения ${esc(name)}">${fmt(total)}</a>` : "";
}

// The author's karma on d3.ru, as a superscript, red when negative and green when positive; nothing when the author
// is unknown or their karma has not been fetched yet
function karmaHtml(name, usernames){
  if(!name || !usernames || !Object.prototype.hasOwnProperty.call(usernames, name)) return "";
  const karma = usernames[name].karma;
  if(karma === undefined || karma === null) return "";
  const sign = karma < 0 ? " neg" : karma > 0 ? " pos" : "";
  return `<sup class="karma${sign}">${esc(String(karma))}</sup>`;
}

const MONTHS_PREP = ["январе","феврале","марте","апреле","мае","июне","июле",
  "августе","сентябре","октябре","ноябре","декабре"];   // for "в январе 2026-го"
// The preview of an author's month: one bar per day, the record's day marked, a tick at the start of every week
const STATS_PREVIEW = {width: 240, height: 64, left: 24, top: 6};   // left: room for the values, top: for the highest one

// The author in the preview's header
const statsPreviewName = name => `<b>${esc(name)}</b>`;

// The step of the preview's value lines: the smallest of 1, 2, 5, 10, 20, 50… that needs at most three lines up to max
function statsPreviewStep(max){
  for(let scale = 1; ; scale *= 10)
    for(const base of [1, 2, 5]) if(base * scale * 3 >= max) return base * scale;
}

// date: a day "YYYY-MM-DD", marked among the bars, or a month "YYYY-MM", with no day marked
function statsPreviewHtml(name, date, days){
  const [y, m, d] = date.split("-").map(Number);
  const dim = new Date(y, m, 0).getDate();
  const counts = new Array(dim).fill(0);
  for(const day of days) if(day && day.date) counts[Number(day.date.slice(8, 10)) - 1] = Number(day.count) || 0;
  const total = counts.reduce((sum, n)=>sum + n, 0);
  const {width, height, left, top} = STATS_PREVIEW;
  // Light lines with their values on the left, like the stats page's axis; the bars reach up to the highest line
  const step = statsPreviewStep(Math.max(1, ...counts));
  const ceiling = step * Math.ceil(Math.max(1, ...counts) / step);
  const plot = height - top;
  const yOf = n => height - n / ceiling * plot;
  const grid = [];
  for(let n = 0; n <= ceiling; n += step){
    const y0 = Math.round(yOf(n)) - 0.5;
    grid.push(`<line class="${n ? "grid" : ""}" x1="${left}" y1="${y0}" x2="${width}" y2="${y0}"/>`
      + `<text x="${left - 4}" y="${y0 + 3.5}">${n}</text>`);
  }
  const slot = (width - left) / dim, bar = Math.max(1, slot - 1.5);
  const bars = counts.map((n, i)=>{
    const h = n ? Math.max(2, Math.round(n / ceiling * plot)) : 0;
    return h ? `<rect x="${(left + i * slot).toFixed(1)}" y="${height - h}" width="${bar.toFixed(1)}" height="${h}"`
      + ` class="${i + 1 === d ? "cur" : ""}"><title>${i + 1} ${MONTHS_GEN[m-1]}: ${n}</title></rect>` : "";
  }).join("");
  // A tick under the baseline where every week starts, on Mondays
  const ticks = counts.map((_, i)=>{
    if(new Date(y, m-1, i + 1).getDay() !== 1) return "";
    const x = (left + i * slot + 0.5).toFixed(1);
    return `<line class="week" x1="${x}" y1="${height}" x2="${x}" y2="${height + 4}"/>`;
  }).join("");
  return `<div class="stats-pop-head">${statsPreviewName(name)}</div>`
    + `<svg width="${width}" height="${height + 4}" viewBox="0 0 ${width} ${height + 4}" aria-hidden="true">`
    + `${grid.join("")}${ticks}${bars}</svg>`
    + `<div class="stats-pop-axis" style="padding-left:${left}px"><span>1</span><span>${dim}</span></div>`
    + `<div class="stats-pop-sum">${fmt(total)} ${pluralForm(total, ["нарушение","нарушения","нарушений"])}`
    + ` в ${MONTHS_PREP[m-1]} ${y}-го</div>`
    + `<div class="stats-pop-legend"><span><i class="day"></i>по дням</span>${d ? `<span><i class="cur"></i>день нарушения</span>` : ""}`
    + `<span><i class="week"></i>начало недели</span></div>`;
}

// One preview box for the page, placed under the hovered icon and filled once the author's day counts arrive
(()=>{
  let pop = null, current = null;
  const box = () => pop || (pop = Object.assign(document.body.appendChild(document.createElement("div")),
    {className: "stats-pop", hidden: true}));
  function place(link){
    const rect = link.getBoundingClientRect(), el = box();
    const left = Math.max(8, Math.min(rect.right - el.offsetWidth, document.documentElement.clientWidth - el.offsetWidth - 8));
    el.style.left = `${left + window.scrollX}px`;
    el.style.top = `${rect.bottom + window.scrollY + 6}px`;
  }
  function show(link){
    const name = link.dataset.user, date = link.dataset.date;
    if(!name || !(DATE_RE.test(date || "") || /^\d{4}-(0[1-9]|1[0-2])$/.test(date || ""))) return;
    current = link;
    const el = box();
    el.innerHTML = `<div class="stats-pop-head">${statsPreviewName(name)}</div><div class="stats-pop-wait">${loaderHtml()}</div>`;
    el.hidden = false;
    place(link);
    loadMonthIndex(userBase(name), date.slice(0, 7))
      .then(days=>{ if(current === link){ el.innerHTML = statsPreviewHtml(name, date, days); place(link); } })
      .catch(()=>{ if(current === link) el.innerHTML = `<div class="stats-pop-sum">не удалось загрузить</div>`; });
  }
  function hide(link){ if(current === link){ current = null; box().hidden = true; } }
  for(const [on, off] of [["mouseover", "mouseout"], ["focusin", "focusout"]]){
    document.addEventListener(on, e=>{ const link = e.target.closest && e.target.closest(".stats-link"); if(link && link !== current) show(link); });
    document.addEventListener(off, e=>{
      const link = e.target.closest && e.target.closest(".stats-link");
      if(link && !(e.relatedTarget && link.contains(e.relatedTarget))) hide(link);
    });
  }
})();

// One record as a card, dated "11 декабря 2026, 05:54", the author with the total number of
// offences when the authors are given; withTotal false leaves the total out
function recordHtml(r, usernames, withTotal = true){
  const when = [r.date ? longDate(r.date) : "", r.time || ""].filter(Boolean).join(", ");
  return `
    <article class="rec">
      <div class="rec-head">
        ${authorLink(r.account, usernames)}
        <span class="tag kind">${KIND[r.kind]||esc(r.kind)}</span>
        ${r.community?communityLink(r.community):""}
        ${withTotal ? offenceTotalHtml(r.account, usernames) : ""}
        ${statsLinkHtml(r.account, r.date)}
        ${when?`<span class="time">${esc(when)}</span>`:""}
      </div>
      ${r.quote?`<div class="quote">${esc(r.quote)}</div>`:""}
      <div class="links">
        ${r.original?`<a class="original-link" href="${esc(r.original)}"><img src="d3-ru.ico" alt="" width="16" height="16">оригинал ↗</a>${copyLinkHtml(r.original)}`:""}
        ${r.archive?`${r.original?`<span class="links-sep" aria-hidden="true">|</span>`:""}<a class="archive-link" href="${esc(r.archive)}" title="Архивная копия в Wayback Machine"><img src="archive-org.ico" alt="" width="16" height="16">архив ↗</a>${copyLinkHtml(r.archive)}`:""}
      </div>
    </article>`;
}

// A quote taller than its limit (style.css .quote, ten lines) is cut at the last word that still fits with
// "читать далее >>>" right after it, inside the quote; that opens the whole quote, ending in "<<< свернуть"
const QUOTE_TEXT = new WeakMap();   // quote element -> its full text

const quoteButton = (label, open) =>
  `<button type="button" class="quote-more" aria-expanded="${open}">${label}</button>`;

function foldQuote(quote){
  const text = QUOTE_TEXT.get(quote) ?? quote.textContent;
  QUOTE_TEXT.set(quote, text);
  quote.classList.remove("open", "folded");
  quote.textContent = text;
  if(quote.scrollHeight <= quote.clientHeight + 1) return;
  const more = quoteButton("читать далее &gt;&gt;&gt;", false);
  const fits = n => {
    quote.innerHTML = `${esc(text.slice(0, n).trimEnd())}…    ${more}`;
    return quote.scrollHeight <= quote.clientHeight + 1;
  };
  // the longest start of the text that fits, by halving, then back to the end of its last word
  let lo = 0, hi = text.length;
  while(lo < hi){
    const mid = Math.ceil((lo + hi) / 2);
    if(fits(mid)) lo = mid; else hi = mid - 1;
  }
  const space = text.slice(0, lo).search(/\s\S*$/);
  fits(space > lo / 2 ? space : lo);
  quote.classList.add("folded");
}

function unfoldQuote(quote){
  quote.classList.remove("folded");
  quote.classList.add("open");
  quote.innerHTML = `${esc(QUOTE_TEXT.get(quote).trimEnd())}    ${quoteButton("&lt;&lt;&lt; свернуть", true)}`;
}

// Fold the long quotes in root that are not open
function foldQuotes(root){
  for(const quote of root.querySelectorAll(".quote:not(.open)")) foldQuote(quote);
}

// The button at the end of a quote opens or folds it
document.addEventListener("click", e=>{
  const more = e.target.closest(".quote-more");
  if(!more) return;
  const quote = more.closest(".quote");
  if(quote.classList.contains("open")) foldQuote(quote); else unfoldQuote(quote);
});

// Another width puts the cut elsewhere: the folded quotes are cut again once the resizing stops
{
  let width = window.innerWidth, timer = null;
  window.addEventListener("resize", ()=>{
    if(window.innerWidth === width) return;
    width = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(()=>foldQuotes(document), 200);
  });
}

// On phones the intro under the site's title shows its first lines only, with a button to read the rest
// (style.css .why-more)
(()=>{
  const why = document.querySelector("header p.why");
  if(!why) return;
  const more = document.createElement("button");
  Object.assign(more, {type: "button", className: "why-more", textContent: "читать далее"});
  more.setAttribute("aria-expanded", "false");
  why.after(more);
  more.addEventListener("click", ()=>{
    const open = why.classList.toggle("open");
    more.setAttribute("aria-expanded", String(open));
    more.textContent = open ? "свернуть" : "читать далее";
  });
})();

// The admin's address from config.json in the footer note, as a mailto link; nothing when it is not set
function renderAdminContact(){
  const slot = document.getElementById("adminContact");
  if(!slot) return;
  fetchJson("config.json").then(config=>{
    const email = config && typeof config.admin_email === "string" ? config.admin_email.trim() : "";
    if(email) slot.innerHTML = ` по адресу <a href="mailto:${esc(encodeURI(email))}">${esc(email)}</a>`;
  }).catch(()=>{});
}

renderAdminContact();

window.goatcounter = {path: ()=>location.pathname + location.search + location.hash};
(()=>{
  const s = document.createElement("script");
  s.async = true;
  s.src = "//gc.zgo.at/count.js";
  s.dataset.goatcounter = "https://cleanhoney.goatcounter.com/count";
  document.head.appendChild(s);
})();
window.addEventListener("hashchange", ()=>{
  if(window.goatcounter.count) window.goatcounter.count({path: location.pathname + location.search + location.hash});
});
