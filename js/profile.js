/**
 * @file Profile form: student info, weekly schedule and sites filter.
 */

/**
 * Fill the profile drop-down and select the current profile.
 */
/* ---------- profile ---------- */
function renderProfileList() {
  $('#prof').innerHTML =
    '<option value="">(new profile)</option>' +
    Object.keys(store.profiles)
      .map((n) => `<option>${escapeHtml(n)}</option>`)
      .join('');
  $('#prof').value = profileName;
}

/**
 * Load a profile into the form and reset the working data (summary, highlights, comments).
 * @param {string} name Profile name, or '' for a new profile.
 */
function loadProfile(n) {
  profile = n ? structuredClone(store.profiles[n]) : createDefaultProfile();
  profileName = n;
  $('#nm').value = n;
  $('#gr').value = profile.studentGrade;
  $('#sc').value = profile.studentSchool;
  $('#rate').value = profile.rate;
  $('#fc').value = profile.sitesFirstCheck;
  renderSchedule();
  renderSites();
  summaryRows = [];
  dateHighlights = {};
  selectedDate = null;
  selectedRowIndex = -1;
  hasUnsavedChanges = false;
  sessionName = '';
  commentGrid = profile.commentGrid
    ? structuredClone(profile.commentGrid)
    : createDefaultCommentGrid();
  renderCommentGrid();
  $('#sdt').checked = profile.showStartDate !== false;
  $('#tmr').checked = profile.showTimeRange !== false;
  renderStudentOptions(profile.students || []);
  studentColumnEnabled = (profile.students || []).length > 0;
  renderAll();
  renderProfileList();
  scrollAllInputsToStart();
}

/**
 * Render the weekly schedule table (fixed/substitute checkboxes and start/end times).
 */
function renderSchedule() {
  $('#sch').innerHTML =
    '<tr><th><th>Fixed<th>Sub<th>Time</tr>' +
    ['Mon', 'Tu', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      .map((n, i) => {
        const d = i + 1,
          iv = (profile.timeIntervals[d] || '').split('\n')[1] || '(00:00 - 00:00)',
          [a, b] = iv.replace(/[()]/g, '').split(' - ');
        return `<tr><th>${n}<td><input type=checkbox ${profile.datesFixed.includes(d) ? 'checked' : ''}><td><input type=checkbox ${profile.datesSub.includes(d) ? 'checked' : ''}><td><input type=time value=${a}> - <input type=time value=${b}>`;
      })
      .join('');
}

/**
 * HTML for one row of the sites-filter table.
 * @param {string} site Site prefix, e.g. youtube.com.
 * @param {string} topic Topic written to the summary for that site.
 * @returns {string}
 */
const siteRowHtml = (s, t) =>
  `<tr><td><input value="${escapeHtml(s)}"><td><input value="${escapeHtml(t)}">`;

/**
 * Render the sites-filter table from the current profile.
 */
function renderSites() {
  $('#sites').innerHTML =
    '<tr><th>Sites<th>Topic</tr>' +
    Object.entries(profile.sitesFilter)
      .map(([s, t]) => siteRowHtml(s, t))
      .join('');
}

/**
 * Read the profile form (info, schedule, sites, comment layout) into a profile object.
 * @returns {object} The profile described by the form.
 */
function readProfileForm() {
  const fx = [],
    sb = [],
    h = Array(8).fill(0),
    ti = Array(8).fill(''),
    m = (x) => x.split(':')[0] * 60 + +x.split(':')[1];
  [...$('#sch').rows].slice(1).forEach((r, i) => {
    const d = i + 1,
      [f, s, a, b] = r.querySelectorAll('input'),
      hr = (m(b.value) - m(a.value)) / 60 || 0;
    h[d] = hr;
    ti[d] = (hr % 1 ? +hr.toFixed(2) : hr) + ` tiếng\n(${a.value} - ${b.value})`;
    f.checked && fx.push(d);
    s.checked && sb.push(d);
  });
  for (let d = 1; d < 8; d++)
    if (!fx.includes(d) && !sb.includes(d) && fx.length) {
      h[d] = h[fx[0]];
      ti[d] = ti[fx[0]];
    }
  const sf = {};
  [...$('#sites').rows].slice(1).forEach((r) => {
    const [i, j] = r.querySelectorAll('input');
    if (i.value.trim()) sf[i.value.trim()] = j.value;
  });
  return {
    studentGrade: $('#gr').value,
    studentSchool: $('#sc').value,
    rate: $('#rate').value || '0',
    sitesFirstCheck: +$('#fc').value || 0,
    sitesFilter: sf,
    datesFixed: fx,
    datesSub: sb,
    hours: h,
    timeIntervals: ti,
    commentGrid: commentGrid.map((r, i) =>
      r.map((v, j) => (j == 0 || (i == 0 && commentGrid[0][0] === '') ? v : '')),
    ),
    showStartDate: $('#sdt').checked,
    students: readStudentOptions(),
    showTimeRange: $('#tmr').checked,
  };
}

/**
 * Handles the "change" event of #prof.
 */
function onProfileChange(e) {
  if (hasUnsavedChanges && summaryRows.length && confirm('Save current session first?'))
    saveSession();
  loadProfile(e.target.value);
}

/**
 * Handles the "click" event of #as.
 */
function onAddSiteClick() {
  $('#sites').insertAdjacentHTML('beforeend', siteRowHtml('', ''));
}

/**
 * Handles the "click" event of #sites.
 */
function onSiteRowClick(e) {
  const tr = e.target.closest('tr');
  if (tr && tr.rowIndex > 0)
    [...$('#sites').rows].forEach((r) => r.classList.toggle('sel', r == tr));
}

/**
 * Handles the "focusin" event of #sites.
 */
function onSiteFocus(e) {
  const c = e.target.closest('td'),
    v = e.target.value.trim();
  if (c && c.cellIndex == 0 && v) {
    siteVisitDates = new Set(historyRows.filter((r) => r.Site == v).map((r) => r.Date));
    renderCalendar();
  }
}

/**
 * Handles the "click" event of #sp.
 */
function onSaveProfileClick() {
  const n = $('#nm').value.trim();
  if (!n) return alert('Default Empty Profile cannot be edited');
  store.profiles[n] = readProfileForm();
  profile = structuredClone(store.profiles[n]);
  profileName = n;
  studentColumnEnabled = profile.students.length > 0; // the Student column follows the saved profile
  renderSummary();
  saveStore();
  renderProfileList();
  alert('Profile saved successfully');
}

/**
 * Handles the "click" event of #dp.
 */
function onDeleteProfileClick() {
  if (!profileName) return alert('Default Empty Profile cannot be deleted');
  if (!confirm('Delete this student?')) return;
  delete store.profiles[profileName];
  store.sessions = store.sessions.filter((s) => s.profile != profileName);
  saveStore();
  loadProfile('');
  renderSessionList();
}

/**
 * Handles the "click" event of #sd.
 */
function onDeleteSiteClick() {
  const t = $('#sites tr.sel');
  t && t.remove();
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindProfileEvents() {
  $('#sta').onclick = onAddStudentClick;
  $('#std').onclick = onDeleteStudentClick;
  $('#prof').onchange = onProfileChange;
  $('#as').onclick = onAddSiteClick;
  $('#sites').onclick = onSiteRowClick;
  $('#sites').addEventListener('focusin', onSiteFocus);
  $('#sp').onclick = onSaveProfileClick;
  $('#dp').onclick = onDeleteProfileClick;
  $('#sd').onclick = onDeleteSiteClick;
}

/**
 * HTML for one student row: a radio button (selection) and a text box (the name).
 * @param {string} [name]
 * @param {boolean} [checked] Whether the radio starts selected.
 * @returns {string}
 */
function studentRowHtml(name = '', checked = false) {
  return (
    '<div class="student-row">' +
    `<input type="radio" name="student"${checked ? ' checked' : ''}>` +
    `<input class="student-name" value="${escapeHtml(name)}" placeholder="Name">` +
    '</div>'
  );
}

/**
 * Render the student rows; the first one is selected.
 * @param {string[]} names
 */
function renderStudentOptions(names) {
  $('#stl').innerHTML = names.map((n, i) => studentRowHtml(n, i === 0)).join('');
}

/**
 * Student names currently typed in the rows (blank rows are ignored).
 * @returns {string[]}
 */
function readStudentOptions() {
  return [...document.querySelectorAll('#stl .student-name')].map((i) => i.value.trim()).filter(Boolean);
}

/**
 * Name in the selected student row ('' when there are no rows or the name is blank).
 * @returns {string}
 */
function getSelectedStudent() {
  const checked = $('#stl input[type=radio]:checked');
  return checked ? checked.closest('.student-row').querySelector('.student-name').value.trim() : '';
}

/**
 * Student to store on a new summary row ('' when the Student column is off).
 * @returns {string}
 */
function getRowStudent() {
  return studentColumnEnabled ? getSelectedStudent() : '';
}

/** Add a student row (radio + empty name box) and focus the name box. */
function onAddStudentClick() {
  const first = !$('#stl input[type=radio]:checked'); // the first row becomes the selection
  $('#stl').insertAdjacentHTML('beforeend', studentRowHtml('', first));
  $('#stl .student-row:last-child .student-name').focus();
}

/** Delete the selected student row; the first remaining row becomes the selection. */
function onDeleteStudentClick() {
  const checked = $('#stl input[type=radio]:checked');
  if (!checked) return;
  checked.closest('.student-row').remove();
  const first = $('#stl input[type=radio]');
  if (first) first.checked = true;
}
