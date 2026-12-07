/**
 * @file Month calendar rendering and navigation.
 */

/**
 * Month shown in the calendar as YYYY-MM.
 * @returns {string}
 */
const getViewMonthKey = () => viewDate.getFullYear() + '-' + padZero(viewDate.getMonth() + 1);

/**
 * Draw the month grid with its colours and the selected day.
 */
/* ---------- calendar & summary ---------- */
function renderCalendar() {
  const y = viewDate.getFullYear(),
    m = viewDate.getMonth(),
    n = new Date(y, m + 1, 0).getDate(),
    o = (new Date(y, m, 1).getDay() + 6) % 7;
  $('#mt').textContent = viewDate.toLocaleString('en', {
    month: 'long',
    year: 'numeric',
  });
  let h =
    WEEKDAY_LABELS.map((d) => `<div class=h>${d}</div>`).join('') + '<div class=h></div>'.repeat(o);
  for (let i = 1; i <= n; i++) {
    const d = `${y}-${padZero(m + 1)}-${padZero(i)}`;
    h += `<div data-d=${d} class="${siteVisitDates.has(d) ? 't' : dateHighlights[d] || ''} ${d == selectedDate ? 'sel' : ''} ${(o + i - 1) % 7 > 4 ? 'we' : ''}">${i}</div>`;
  }
  $('#cal').innerHTML = h;
}

/**
 * Handles the "click" event of #cal.
 */
function onCalendarDayClick(e) {
  const d = e.target.dataset.d;
  if (!d) return;
  selectedDate = d;
  const L = ($('#filt').checked && filteredRows.length ? filteredRows : historyRows)
    .filter((r) => r.Date == d)
    .reverse();
  $('#hist').innerHTML =
    '<colgroup><col><col><col style="width:30%"></colgroup><tr><th>Time<th>Content<th>Site</tr>' +
    (L.length
      ? L.map(
          (r) =>
            `<tr><td>${escapeHtml(r.Time)}<td>${escapeHtml(r.Content)}<td>${escapeHtml(r.Site)}`,
        ).join('')
      : '<tr><td colspan=3>No history for this date');
  renderCalendar();
  fitTableColumns();
}

/**
 * Handles the "click" event of #pv.
 */
function onPreviousMonthClick() {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderCalendar();
}

/**
 * Handles the "click" event of #nx.
 */
function onNextMonthClick() {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderCalendar();
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindCalendarEvents() {
  $('#cal').onclick = onCalendarDayClick;
  $('#pv').onclick = onPreviousMonthClick;
  $('#nx').onclick = onNextMonthClick;
}
