/**
 * @file Browsing-history import (CSV) and the monthly calculation (RUN).
 */

/**
 * Whether a visit time falls inside the class hours of its weekday (end hour rounds up when minutes are not :00).
 * @param {string} isoDate
 * @param {string} time HH:MM:SS
 * @returns {boolean}
 */
function isWithinClassHours(d, t) {
  const iv = (profile.timeIntervals[getDayOfWeek(d)] || '').split('\n')[1];
  if (!iv) return true;
  const [a, b] = iv.replace(/[()]/g, '').split(' - '),
    e = b.split(':'),
    h = +t.split(':')[0];
  return +a.split(':')[0] <= h && h <= (e[1] == '00' ? +e[0] : +e[0] + 1);
}

/**
 * Handles the "change" event of #csv.
 */
function onHistoryFileChosen(e) {
  const f = e.target.files[0];
  if (!f) return;
  Papa.parse(f, {
    header: true,
    skipEmptyLines: true,
    complete: (r) => {
      try {
        const wide = r.meta.fields.length > 3,
          host = (u) => u.split('/')[2] || u;
        historyRows = r.data.map((x) => {
          let D, T;
          if (wide) {
            const [m, d, y] = x.date.split('/');
            D = `${y}-${padZero(m)}-${padZero(d)}`;
            T = x.time;
          } else {
            const t = new Date(x.DateTime);
            D = `${t.getFullYear()}-${padZero(t.getMonth() + 1)}-${padZero(t.getDate())}`;
            T = `${padZero(t.getHours())}:${padZero(t.getMinutes())}:${padZero(t.getSeconds())}`;
          }
          return {
            Date: D,
            Time: T,
            Content: (wide ? x.title : x.PageTitle) || 'NaN',
            Site: host((wide ? x.url : x.NavigatedToUrl) || 'NaN'),
          };
        });
        const ds = historyRows.map((r) => r.Date).sort();
        if (ds.length) {
          const [y, m] = ds[ds.length - 1].split('-');
          viewDate = new Date(+y, m - 1, 1);
        }
        $('#fn').value = `${f.name} (${historyRows.length} rows)`;
        setTimeout(() => scrollInputToStart($('#fn')));
        siteVisitDates = new Set();
        renderCalendar();
      } catch (err) {
        alert('Import failed: ' + err.message);
      }
    },
  });
}

/**
 * Handles the "click" event of #run.
 */
function onRunClick() {
  profile = readProfileForm();
  if (!historyRows.length) return alert('No history file detected / File empty');
  let sl = historyRows.filter((r) => r.Date.startsWith(getViewMonthKey()));
  if (!sl.length) return alert('Month not found');
  const cs = Object.keys(profile.sitesFilter),
    first = cs.slice(0, profile.sitesFirstCheck);
  siteVisitDates = new Set();
  if ($('#filt').checked && cs.length)
    sl = sl.filter(
      (r) =>
        [...cs, 'file'].some((s) => r.Site.startsWith(s)) && isWithinClassHours(r.Date, r.Time),
    );
  sl = sl.map((r) => ({
    ...r,
    Content: profile.sitesFilter[r.Site] || r.Content,
  }));
  filteredRows = sl;
  const g = {};
  sl.forEach((r) => (g[r.Date] ??= []).push(r));
  for (const d of Object.keys(g).sort()) {
    const k = getDayOfWeek(d),
      fr = g[d];
    if (dateHighlights[d] == 'g') continue;
    if (fr.some((r) => first.includes(r.Site))) {
      if (profile.datesFixed.includes(k)) {
        const tp = first
          .filter((s) => fr.some((r) => r.Site == s))
          .map((s) => fr.find((r) => r.Site == s).Content)
          .join(', ');
        summaryRows.push({
          date: d,
          topic: tp,
          time: profile.timeIntervals[k],
          wage: formatWage(profile.hours[k]),
          student: getRowStudent(),
        });
        dateHighlights[d] = 'g';
      } else dateHighlights[d] = 't';
    } else
      dateHighlights[d] = profile.datesFixed.includes(k)
        ? 'b'
        : profile.datesSub.includes(k)
          ? 't'
          : dateHighlights[d];
  }
  summaryRows.sort((a, b) => (a.date < b.date ? -1 : 1));
  hasUnsavedChanges = true;
  renderAll();
}

/**
 * Handles the "click" event of #imp.
 */
function onImportClick() {
  $('#csv').click();
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindHistoryEvents() {
  /* ---------- history import ---------- */
  $('#csv').onchange = onHistoryFileChosen;
  $('#run').onclick = onRunClick;
  /* ---------- calendar & summary ---------- */

  $('#imp').onclick = onImportClick;
}
