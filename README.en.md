# Evidence of Article 282 Violations (Russian Criminal Code) on d3.ru

[Русская версия](README.md)

A public archive of posts showing signs of incitement to hatred (Article 282 of the Russian Criminal Code).
Each record is saved together with an archived copy and a date, so it stays available
after the original is deleted.

Website: **https://cleanhoney.github.io/282/**

## How it works

- `index.html` — a static page with a calendar; shows the records for the selected date.
- `offenders.html` — a list of all offenders with their number of violations, in the same order as the
  «Аллея „славы“» ("Hall of 'Fame'") list; opened from the number in the «Всего нарушителей» ("Total offenders")
  line. The name links to that author's log, the number of violations links to the page with all
  of the author's violations.
- `user.html#user={name}&from={YYYY-MM-DD}&to={YYYY-MM-DD}&page={N}` — all violations of one author, newest first,
  paginated; every parameter is optional: without `user`, the violations of all authors; `from`/`to` (the «с» and «по»
  fields) limit the records to those dates, inclusive. A click on a bar of the chart on `stats.html` leads here, with
  the bar's dates and the author picked there;
  opened from the number of violations next to an author (in «Аллея „славы“» and on `offenders.html`).
- `stats.html#user={name}&from={YYYY-MM-DD}&to={YYYY-MM-DD}&by={day|week|month}` — a chart of the number of violations
  over time (per day, week or month) with a zoom slider; all parameters are optional. By default it shows the whole
  archive period, as in the «Выявлено с … по …» line on `index.html` (which links here), with a step picked from the
  period's length; with `user`, the violations of one author. The data comes from the months' `index.json`, the chart
  is drawn by Apache ECharts (from jsDelivr).
- `about.html` — about the site: why it exists, what each page holds and how to use them (in the voice of a Vogon).
- `style.css`, `common.js` — shared styles (in d3.ru colors and fonts) and functions used by all pages.
- `logo.png` — the logo; the number "282" is overlaid on it in the page markup.
- `favicon.svg` — the tab icon: the bird from `logo.png` with the number "282"; browsers without SVG icons show `logo.png`.
- `archive/all/{YEAR}/{MONTH}/{DAY}.json` — the data, one file per day (for example
  `archive/all/2026/12/10.json`), `{"records": [...]}`. Each record contains the date, account, community, quote,
  a link to the original and a link to the archived copy. A record is stored in the file of the day it was made:
  a post from December 10 goes to `10.json`, a comment on it from December 11 goes to `11.json`.
- `archive/all/{YEAR}/{MONTH}/index.json` — the list of days in the month that have records, with their counts:
  `{"days": [{"file": "10.json", "date": "2026-12-10", "count": 3}]}`. Rebuilt from the day files
  on every collection run that touches the month.
- `archive/by-username/{user}/{YEAR}/{MONTH}/{DAY}.json` and `.../{MONTH}/index.json` — the same records,
  split by author, in the same structure.
- `archive/by-username/usernames.json` — the list of authors: number of records and the months that have records,
  `{"usernames": {"name": {"count": 5, "months": ["2026-12"], "tag": "Смотрящий"}}}`.
  The `tag` field is present only for the top 13 authors, the «Чёртова дюжина» (by number of records; ties are
  broken by name), in order: Смотрящий, Бродяга, Торпеда, Шестёрка, Бугор, Барыга, Работяга, Завхоз, Шерстяной,
  Фуфлыжник, Крыса, Чёрт, Шнырь (Russian prison-hierarchy ranks); the rest have no rank. The rank is shown next
  to the author's name on all pages.
  Recalculated after every collection run from the files in `archive/by-username/`: records deleted from there
  manually stop counting in the totals and in the «Аллея „славы“» list.
- `archive/communities/index.json` — communities and the number of records in each, largest first:
  `{"communities": {"science": {"count": 12}}}`; a record without a community counts as `d3.ru`.
  Recalculated from the files in `archive/all/` on every collection run. Read by `communities.html` and by the
  «Сообщества» ("Communities") sidebar list in `index.html`.
- `config.json` — page settings: `top_offenders` — how many authors to show in the «Аллея „славы“» list
  (default 10); `records_per_page` — how many records per page on `user.html` (default 20);
  `min_number_of_offences_to_enlist` — how many violations an author needs to appear on `offenders.html`
  and in search suggestions (default 1, i.e. everyone); other authors are still counted in the totals,
  and their records are still shown in the log and on `user.html`;
  `communities_with_more_offences_than` — only communities with more violations than this number are listed
  on `communities.html` and in the `index.html` sidebar (default 0, i.e. all); the others are still counted in the totals;
  `max_users_on_chart` — how many authors can be compared on the `stats.html` chart (default 5, at most the number of colors in `chart_colors`);
  `chart_colors` — the line colors on the `stats.html` chart, in the order the authors are added, any CSS colors;
  the first one is also the bar color when one author or everyone is shown; invalid colors are skipped,
  and with no valid one the 10 default colors are used.

A name in the «Аллея „славы“» list leads to the same page with the address `#user={name}`: the calendar and records
are shown for that author only. The «← все записи» ("← all records") link or the browser's back button returns
to the full log.

The selected day is kept in the page address: `#date=2026-12-10`, for an author — `#user={name}&date=2026-12-10`.
After a page reload, or from a shared link, the same day and the same author open.

The page opens on the current month (for an author — on the latest month that has their records).
The calendar loads a month's `index.json` only when you navigate to it (if the file is missing, the month is shown
empty), and a day file only when that day is selected.
To add a record manually, edit the file for that day (or create it), add or update the day in the month's
`index.json`, and commit the changes — GitHub Pages updates automatically.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening `index.html` directly as a file won't work — the browser won't read JSON without a web server.)

## Publishing

GitHub Pages: Settings → Pages → Source: branch, folder `/` (the root of this repository).
Live site: https://cleanhoney.github.io/282/
