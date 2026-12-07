# Salary Tracker

A browser app that turns a browsing-history export into a monthly class summary
(date / topic / time / wage) and exports it to **Word** and **Excel**.
Everything runs in the browser: your history files never leave your device.

## Features
- **Profiles** per student: info, hourly rate, weekly schedule (fixed / substitute days, class hours) and a
  sites filter (site prefix -> topic). Stored in the browser's `localStorage`.
- **History import** (CSV), two formats are recognised:
  - `date,time,title,url` (date as `MM/DD/YYYY`)
  - `DateTime,NavigatedToUrl,PageTitle` (UTC timestamps, converted to local time)
- **RUN** builds the month: visits to the first-N filtered sites inside class hours on fixed days become rows;
  the calendar colours counted (green), fixed (blue) and substitute (teal) days.
- **Editable summary** (topic, time, wage), manual add/delete of dates, live recalculation when the rate changes.
- **Editable comments grid**: add/remove rows and columns; labels are saved with the profile.
- **Exports**: Word (`.docx`, generated from scratch) and Excel (`.xlsx`).
- **Sessions**: save and restore a month's work; **Backup / Load** copies all data to a JSON file.

## Project structure
```
index.html            page markup and script/style includes
css/
  base.css            design tokens (light/dark), reset, form controls
  layout.css          3-column grid, cards, narrow-screen fallback
  components.css      tables, calendar, comments grid, dialog
js/                   plain scripts sharing globals; load order matters (see index.html)
  config.js           constants, default profile / comment grid
  utils.js            DOM, date, formatting and download helpers
  state.js            shared in-memory state
  storage.js          localStorage persistence, backup / restore
  profile.js          profile form, schedule, sites filter
  history.js          CSV import, class-hours check, RUN
  calendar.js         month grid
  summary.js          summary table, wages, total
  comments.js         comments grid
  sessions.js         sessions dialog
  layout.js           column fitting, text-box behaviour
  export-common.js    data shared by both exports
  export-docx.js      Word export (JSZip, hand-built OOXML)
  export-xlsx.js      Excel export (ExcelJS)
  main.js             startup: binds every module's events
```
Each module exposes a `bind<Name>Events()` function that `main.js` calls once.

## Run locally
Double-click `index.html`, or serve the folder (`python -m http.server`) and open http://localhost:8000.
Libraries (PapaParse, JSZip, ExcelJS) are loaded from the jsDelivr CDN, so an internet connection is needed.

## Deploy to GitHub Pages
1. Create a **public** repository and upload the contents of this folder to its root.
2. Settings -> Pages -> Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
3. Open `https://<user>.github.io/<repo>/` after a minute or two.

## Notes
- Data lives in the browser for that exact address. Use **Backup** before clearing browser data or moving the site.
- The rate is in thousand VND per hour; wages are shown as e.g. `150,000 VND`.
