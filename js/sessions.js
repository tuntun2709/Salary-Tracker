/**
 * @file Saving, listing and restoring sessions.
 */

/**
 * Fill the sessions dialog (profile filter and session table).
 */
function renderSessionList() {
  const ps = ['All sessions', ...Object.keys(store.profiles)];
  $('#sprof').innerHTML = ps.map((p) => `<option>${escapeHtml(p)}</option>`).join('');
  $('#sprof').value = ps.includes(sessionProfileFilter) ? sessionProfileFilter : 'All sessions';
  sessionProfileFilter = $('#sprof').value;
  selectedSessionId = null;
  $('#stab').innerHTML =
    '<tr><th>Session<th>Date<th>Name</tr>' +
    store.sessions
      .filter((s) => sessionProfileFilter == 'All sessions' || s.profile == sessionProfileFilter)
      .reverse()
      .map((s) => `<tr data-id=${s.id}><td>${s.id}<td>${s.date}<td>${escapeHtml(s.name)}`)
      .join('');
}

/**
 * Save the current summary, highlights and comments as a new session.
 * @param {string} [name] Optional session name.
 */
function saveSession(nm) {
  syncSummaryFromTable();
  const d = formatNow();
  store.sessions.push({
    id: Math.max(0, ...store.sessions.map((s) => +s.id)) + 1,
    name: nm || sessionName || profileName + '_' + d,
    date: d,
    profile: profileName,
    rows: structuredClone(summaryRows),
    hl: {
      ...dateHighlights,
    },
    grid: structuredClone(commentGrid),
    cur: viewDate.toISOString(),
  });
  saveStore();
  hasUnsavedChanges = false;
  renderSessionList();
}

/**
 * Restore a saved session (also switches to its profile).
 * @param {number|string} id Session id.
 */
function restoreSession(id) {
  const s = store.sessions.find((x) => x.id == id);
  if (!s) return;
  if (store.profiles[s.profile]) loadProfile(s.profile);
  summaryRows = structuredClone(s.rows);
  dateHighlights = {
    ...s.hl,
  };
  viewDate = new Date(s.cur);
  if (s.grid) commentGrid = structuredClone(s.grid);
  else {
    commentGrid = createDefaultCommentGrid();
    (s.cm || []).forEach((v, i) => {
      if (commentGrid[i]) commentGrid[i][1] = v;
    });
  }
  renderCommentGrid();
  sessionName = s.name;
  selectedDate = null;
  hasUnsavedChanges = false;
  renderAll();
}

/**
 * Handles the "click" event of #ss.
 */
function onSaveSessionClick() {
  saveSession();
  alert('Session saved successfully');
}

/**
 * Handles the "click" event of #rr.
 */
function onOpenSessionsClick() {
  renderSessionList();
  $('#dlg').showModal();
}

/**
 * Handles the "click" event of #sx.
 */
function onCloseSessionsClick() {
  $('#dlg').close();
}

/**
 * Handles the "change" event of #sprof.
 */
function onSessionProfileChange(e) {
  sessionProfileFilter = e.target.value;
  renderSessionList();
}

/**
 * Handles the "click" event of #stab.
 */
function onSessionRowClick(e) {
  const tr = e.target.closest('tr');
  if (tr && tr.dataset.id) {
    selectedSessionId = tr.dataset.id;
    [...$('#stab').rows].forEach((r) => r.classList.toggle('sel', r == tr));
  }
}

/**
 * Handles the "dblclick" event of #stab.
 */
function onSessionRowDoubleClick(e) {
  const tr = e.target.closest('tr');
  if (tr && tr.dataset.id) {
    restoreSession(tr.dataset.id);
    $('#dlg').close();
  }
}

/**
 * Handles the "click" event of #sdel.
 */
function onDeleteSessionClick() {
  if (selectedSessionId && confirm('Delete this session?')) {
    store.sessions = store.sessions.filter((x) => x.id != selectedSessionId);
    saveStore();
    renderSessionList();
  }
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindSessionsEvents() {
  $('#ss').onclick = onSaveSessionClick;
  $('#rr').onclick = onOpenSessionsClick;
  $('#sx').onclick = onCloseSessionsClick;
  $('#sprof').onchange = onSessionProfileChange;
  $('#stab').onclick = onSessionRowClick;
  $('#stab').ondblclick = onSessionRowDoubleClick;
  $('#sdel').onclick = onDeleteSessionClick;
}
