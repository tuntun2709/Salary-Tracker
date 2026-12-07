/**
 * @file Application entry point. Loaded last: wires every module's events and starts the app.
 */

/** Warn before closing the tab while there are unsaved changes. */
function onBeforeUnload(e) {
  if (hasUnsavedChanges && summaryRows.length) {
    e.preventDefault();
    return (e.returnValue = '');
  }
}

/** Attach all event listeners, then render the initial (empty) state. */
function init() {
  bindProfileEvents();
  bindStorageEvents();
  bindHistoryEvents();
  bindCalendarEvents();
  bindSummaryEvents();
  bindCommentsEvents();
  bindSessionsEvents();
  bindLayoutEvents();

  $('#xd').onclick = exportDocx;
  $('#xx').onclick = exportXlsx;
  window.onbeforeunload = onBeforeUnload;

  renderSessionList();
  loadProfile('');
  fitTableColumns();
}

init();
