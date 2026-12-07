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
 * Render the summary table (a Student column is added for multi-student profiles)
 * and the salary total, then refit the column widths.
 */
function renderSummary() {
  const columns = [
    { f: 'date', title: 'Date' },
    ...(studentColumnEnabled ? [{ f: 'student', title: 'Student' }] : []),
    { f: 'topic', title: 'Topic' },
    { f: 'time', title: 'Time' },
    { f: 'wage', title: 'Wage' },
  ];
  const cellText = (r, f) =>
    f === 'time' ? formatTimeForDisplay(r.time) : f === 'student' ? (r.student ?? '') : r[f];
  const head = columns.map((c) => `<th>${c.title}</th>`).join('');
  const cols = columns.map((c) => `<col data-f="${c.f}">`).join('');
  const body = summaryRows
    .map((r, i) => {
      const cells = columns
        .map(
          (c) =>
            `<td data-f="${c.f}"${c.f === 'date' ? '' : ' contenteditable'}>${escapeHtml(cellText(r, c.f))}</td>`,
        )
        .join('');
      return `<tr data-i=${i} class="${i == selectedRowIndex ? 'sel' : ''}">${cells}</tr>`;
    })
    .join('');
  $('#sum').innerHTML = `<colgroup>${cols}</colgroup><tr>${head}</tr>${body}`;
  $('#tot').textContent = calculateTotalSalary().toLocaleString('en-US');
  fitTableColumns();
}

/**
 * Time cell text for display and export: hours only when "show time range" is off.
 * @param {string} time Stored text, e.g. "2 tiếng\n(14:00 - 16:00)".
 * @returns {string}
 */
function formatTimeForDisplay(time) {
  return $('#tmr').checked ? time : String(time).split('\n')[0];
}

/** Re-render the summary when the "show time range" checkbox changes. */
function onShowTimeRangeChange() {
  renderSummary();
}

/**
 * Redraw the calendar and the summary table.
 */
function renderAll() {
  renderCalendar();
  renderSummary();
}

/**
 * Copy the student, topic and wage texts typed in the table back into the data (run before exporting or saving).
 */
function syncSummaryFromTable() {
  [...$('#sum').rows].slice(1).forEach((tr) => {
    const r = summaryRows[tr.dataset.i];
    if (!r) return;
    const text = (f) => {
      const td = tr.querySelector(`td[data-f="${f}"]`);
      return td ? String(td.innerText ?? td.textContent).trim() : null;
    };
    const student = text('student');
    if (student !== null) r.student = student;
    r.topic = text('topic');
    if (text('wage')) r.wage = text('wage');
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
 * Handles the "focusout" event of #sum: store an edited cell. Cells are updated in place
 * (never re-rendered) so focus stays where the user tapped.
 */
function onSummaryCellEdited(e) {
  const td = e.target.closest('td[data-f]');
  const i = td && td.parentNode.dataset.i;
  if (i == null || td.dataset.f === 'date') return;
  const r = summaryRows[i];
  const v = String(td.innerText ?? td.textContent).trim();
  switch (td.dataset.f) {
    case 'student':
      r.student = v;
      break;
    case 'topic':
      r.topic = v;
      break;
    case 'wage':
      r.wage = v;
      break;
    case 'time': {
      // keep the hidden "(hh:mm - hh:mm)" line when the range is not displayed
      const range = String(r.time).split('\n')[1];
      r.time = !$('#tmr').checked && range !== undefined ? `${v.split('\n')[0]}\n${range}` : v;
      r.wage = formatWage(parseFloat(v) || 0);
      td.parentNode.querySelector('td[data-f="wage"]').textContent = r.wage;
      break;
    }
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
    student: getRowStudent(),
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
  $('#tmr').onchange = onShowTimeRangeChange;
  $('#sum').onclick = onSummaryRowClick;
  $('#sum').onkeydown = onSummaryKeydown;
  $('#sum').addEventListener('focusout', onSummaryCellEdited);
  $('#ad').onclick = onAddDateClick;
  $('#dd').onclick = onDeleteDateClick;
  /* ---------- sessions ---------- */

  $('#sc2').onclick = renderSummary;
  $('#rate').addEventListener('input', onRateInput);
}
