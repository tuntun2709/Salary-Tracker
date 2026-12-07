/**
 * @file Editable comments grid (add/remove rows and columns).
 */

/**
 * Render the editable comments table.
 */
function renderCommentGrid() {
  if (commentSelection) selectCommentCell(commentSelection.r, commentSelection.c); // keep inside the grid
  if (!commentGrid.length) {
    $('#cg').innerHTML = '<tr><td class="empty">No comments. Press + Row to add one.</td></tr>';
    return;
  }
  $('#cg').innerHTML = commentGrid
    .map(
      (r) => '<tr>' + r.map((v) => `<td contenteditable>${escapeHtml(v)}</td>`).join('') + '</tr>',
    )
    .join('');
  highlightSelectedCommentCell();
}

/**
 * Remember a cell as the selection, clamped to the grid, for the row/column buttons.
 * @param {number} row
 * @param {number} column
 */
/** Number of columns in the grid (a first row added to an empty grid gets 2 columns). */
const commentColumnCount = () => (commentGrid.length ? commentGrid[0].length : 2);

function selectCommentCell(row, column) {
  if (!commentGrid.length) {
    commentSelection = null; // nothing left to select
    return;
  }
  commentSelection = {
    r: Math.max(0, Math.min(row, commentGrid.length - 1)),
    c: Math.max(0, Math.min(column, commentGrid[0].length - 1)),
  };
}

/** Mark the selected cell with the "selected" class (and unmark the previous one). */
function highlightSelectedCommentCell() {
  document.querySelectorAll('#cg td.selected').forEach((td) => td.classList.remove('selected'));
  if (!commentSelection) return;
  const td = $('#cg').rows[commentSelection.r]?.cells[commentSelection.c];
  if (td) td.classList.add('selected');
}

/**
 * Row the row buttons act on: the last focused cell's row, or the last row.
 * @returns {number}
 */
const selectedGridRow = () => (commentSelection ? commentSelection.r : commentGrid.length - 1);

/**
 * Column the column buttons act on: the last focused cell's column, or the last column.
 * @returns {number}
 */
const selectedGridColumn = () =>
  commentSelection ? commentSelection.c : commentColumnCount() - 1;

/**
 * Handles the "click" event of #ar.
 */
function onAddCommentRowClick() {
  const newRow = selectedGridRow() + 1;
  const column = commentGrid.length ? selectedGridColumn() : 0;
  commentGrid.splice(newRow, 0, Array(commentColumnCount()).fill(''));
  selectCommentCell(newRow, column);
  hasUnsavedChanges = true;
  renderCommentGrid();
}

/**
 * Handles the "click" event of #dr.
 */
function onDeleteCommentRowClick() {
  if (commentGrid.length > 0) {
    const row = selectedGridRow();
    const column = selectedGridColumn();
    commentGrid.splice(row, 1);
    selectCommentCell(row, column); // the row below moved up into this index (clamped to the last row)
    hasUnsavedChanges = true;
    renderCommentGrid();
  }
}

/**
 * Handles the "click" event of #ac.
 */
function onAddCommentColumnClick() {
  if (!commentGrid.length) return;
  const newColumn = selectedGridColumn() + 1;
  commentGrid.forEach((r) => r.splice(newColumn, 0, ''));
  selectCommentCell(selectedGridRow(), newColumn);
  hasUnsavedChanges = true;
  renderCommentGrid();
}

/**
 * Handles the "click" event of #dc.
 */
function onDeleteCommentColumnClick() {
  if (commentGrid.length && commentGrid[0].length > 1) {
    const row = selectedGridRow();
    const column = selectedGridColumn();
    commentGrid.forEach((r) => r.splice(column, 1));
    selectCommentCell(row, column); // the column to the right moved left into this index
    hasUnsavedChanges = true;
    renderCommentGrid();
  }
}

/**
 * Handles the "focusin" event of #cg.
 */
function onCommentCellFocus(e) {
  const td = e.target.closest('td');
  if (td) {
    commentSelection = { r: td.parentNode.rowIndex, c: td.cellIndex };
    highlightSelectedCommentCell();
  }
}

/**
 * Handles the "input" event of #cg.
 */
function onCommentCellInput(e) {
  const td = e.target.closest('td');
  if (td) {
    commentGrid[td.parentNode.rowIndex][td.cellIndex] = String(td.innerText ?? td.textContent);
    hasUnsavedChanges = true;
  }
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindCommentsEvents() {
  $('#ar').onclick = onAddCommentRowClick;
  $('#dr').onclick = onDeleteCommentRowClick;
  $('#ac').onclick = onAddCommentColumnClick;
  $('#dc').onclick = onDeleteCommentColumnClick;
  $('#cg').addEventListener('focusin', onCommentCellFocus);
  $('#cg').addEventListener('input', onCommentCellInput);
}
