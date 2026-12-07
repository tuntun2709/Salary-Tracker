/**
 * @file Responsive table-column sizing and text-box behaviour.
 */

/**
 * Pixel width of a text in the current font (used to size table columns to their content).
 * @param {string} text
 * @returns {number}
 */
function measureTextWidth(t) {
  const e = document.createElement('span');
  e.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
  e.textContent = t;
  document.querySelector('.tbl').appendChild(e);
  const w = e.getBoundingClientRect().width;
  e.remove();
  return Math.ceil(w);
}

/**
 * Size the summary columns (date, student, time, wage) and the history Time column to their content.
 */
function fitTableColumns() {
  const pd = Math.ceil(parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.1) + 2;
  const samples = {
    date: '2026-10-10',
    time: $('#tmr').checked ? '(14:00 - 15:30)' : '10.5 tiếng',
    wage: '300,000 VND',
    student: ['Student', ...summaryRows.map((r) => r.student || '')].reduce((a, b) =>
      b.length > a.length ? b : a,
    ),
  };
  $('#sum')
    .querySelectorAll('col[data-f]')
    .forEach((col) => {
      const text = samples[col.dataset.f];
      if (text) col.style.width = measureTextWidth(text) + pd + 'px';
    });
  const h = $('#hist').querySelectorAll('col');
  if (h.length == 3) h[0].style.width = measureTextWidth('00:00:00') + pd + 'px';
}

/**
 * Reset a text box so it shows the start of its text.
 * @param {Element} el
 */
function scrollInputToStart(t) {
  if (
    t.matches &&
    t.matches('input:not([type=checkbox]):not([type=file]):not([type=time]),textarea')
  ) {
    t.scrollLeft = 0;
    t.scrollTop = 0;
  }
}

/**
 * Apply scrollInputToStart to every text box and text area.
 */
const scrollAllInputsToStart = () =>
  document.querySelectorAll('input,textarea').forEach(scrollInputToStart);

/**
 * Handles the "focusout" event of the window.
 */
function onWindowFocusOut(e) {
  scrollInputToStart(e.target);
}

/**
 * Handles the "keydown" event of the window.
 */
function onWindowKeydown(e) {
  if (e.key == 'Enter' && e.target.tagName == 'INPUT' && e.target.type != 'checkbox')
    e.target.blur();
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindLayoutEvents() {
  addEventListener('focusout', onWindowFocusOut);
  addEventListener('resize', fitTableColumns);
  addEventListener('keydown', onWindowKeydown);
}
