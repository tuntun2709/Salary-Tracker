/**
 * @file Summary table (date / topic / time / wage), wage calculation and salary total.
 */

/**
 * Wage text for a number of hours at the current hourly rate (rate is in thousand VND).
 * @param {number} hours
 * @returns {string} e.g. "150,000 VND"
 */
const formatWage = (hours) => `${Math.floor((+$('#rate').value || 0) * hours)},000 VND`;

/**
 * Sum of the wage column.
 * @returns {number} Total in VND.
 */
const calculateTotalSalary = () =>
  summaryRows.reduce(
    (a, r) => a + (parseInt(String(r.wage).split(' ')[0].replace(/,/g, '')) || 0),
    0,
  );

/**
 * Render the summary table and the salary total, then refit the column widths.
 */
function renderSummary() {
  $('#sum').innerHTML =
    '<colgroup><col><col><col><col></colgroup><tr><th>Date<th>Topic<th>Time<th>Wage</tr>' +
    summaryRows
      .map(
        (r, i) =>
          `<tr data-i=${i} class="${i == selectedRowIndex ? 'sel' : ''}"><td>${r.date}<td contenteditable>${escapeHtml(r.topic)}<td contenteditable>${escapeHtml(r.time)}<td contenteditable>${escapeHtml(r.wage)}`,
      )
      .join('');
  $('#tot').textContent = calculateTotalSalary().toLocaleString('en-US');
  fitTableColumns();
}

/**
 * Redraw the calendar and the summary table.
 */
function renderAll() {
  renderCalendar();
  renderSummary();
}

/**
 * Copy the topic and wage texts typed in the table back into the data (run before exporting or saving).
 */
function syncSummaryFromTable() {
  [...$('#sum').rows].slice(1).forEach((tr) => {
    const r = summaryRows[tr.dataset.i];
    if (!r) return;
    const cellText = (c) => String(tr.cells[c].innerText ?? tr.cells[c].textContent).trim();
    r.topic = cellText(1);
    if (cellText(3)) r.wage = cellText(3);
  });
}

/**
 * Handles the "click" event of #sum.
 */
function onSummaryRowClick(e) {
  const tr = e.target.closest('tr');
  if (!tr || tr.dataset.i == null) return;
  selectedRowIndex = +tr.dataset.i;
  $('#sum')
    .querySelectorAll('tr')
    .forEach((r) => r.classList.toggle('sel', r == tr));
}

/**
 * Handles the "keydown" event of #sum.
 */
function onSummaryKeydown(e) {
  if (e.key == 'Enter') {
    e.preventDefault();
    e.target.blur();
  }
}

/**
 * Handles the "focusout" event of #sum.
 */
function onSummaryCellEdited(e) {
  const td = e.target.closest('td'),
    i = td && td.parentNode.dataset.i;
  if (i == null || td.cellIndex < 1) return;
  const r = summaryRows[i],
    c = td.cellIndex,
    v = String(td.innerText ?? td.textContent).trim();
  if (c == 1) r.topic = v;
  if (c == 3) r.wage = v;
  if (c == 2) {
    r.time = v;
    r.wage = formatWage(parseFloat(v) || 0);
    td.parentNode.cells[3].textContent = r.wage;
  }
  hasUnsavedChanges = true;
  $('#tot').textContent = calculateTotalSalary().toLocaleString('en-US');
}

/**
 * Handles the "click" event of #ad.
 */
function onAddDateClick() {
  if (!selectedDate) return alert('Select a date on the calendar first');
  profile = readProfileForm();
  const k = getDayOfWeek(selectedDate);
  summaryRows.push({
    date: selectedDate,
    topic: '',
    time: profile.timeIntervals[k],
    wage: formatWage(profile.hours[k]),
  });
  summaryRows.sort((a, b) => (a.date < b.date ? -1 : 1));
  dateHighlights[selectedDate] = 'g';
  hasUnsavedChanges = true;
  renderAll();
}

/**
 * Handles the "click" event of #dd.
 */
function onDeleteDateClick() {
  if (selectedRowIndex < 0 || !summaryRows[selectedRowIndex]) return;
  profile = readProfileForm();
  const d = summaryRows[selectedRowIndex].date,
    k = getDayOfWeek(d);
  summaryRows.splice(selectedRowIndex, 1);
  selectedRowIndex = -1;
  if (!summaryRows.some((r) => r.date == d))
    dateHighlights[d] = profile.datesSub.includes(k)
      ? 't'
      : profile.datesFixed.includes(k)
        ? 'b'
        : '';
  hasUnsavedChanges = true;
  renderAll();
}

/**
 * Handles the "input" event of #rate.
 */
function onRateInput() {
  summaryRows.forEach((r) => (r.wage = formatWage(parseFloat(r.time) || 0)));
  if (summaryRows.length) hasUnsavedChanges = true;
  renderSummary();
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindSummaryEvents() {
  $('#sum').onclick = onSummaryRowClick;
  $('#sum').onkeydown = onSummaryKeydown;
  $('#sum').addEventListener('focusout', onSummaryCellEdited);
  $('#ad').onclick = onAddDateClick;
  $('#dd').onclick = onDeleteDateClick;
  /* ---------- sessions ---------- */

  $('#sc2').onclick = renderSummary;
  $('#rate').addEventListener('input', onRateInput);
}
