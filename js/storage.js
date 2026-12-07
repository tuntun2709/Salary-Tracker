/**
 * @file Persistence in localStorage plus backup / restore of all data.
 */

/**
 * Persisted application data: {profiles: {name: profile}, sessions: [...]}.
 */
let store = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || {
  profiles: {},
  sessions: [],
};

/**
 * Write the store to localStorage.
 */
const saveStore = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(store));

/**
 * Handles the "click" event of #bk.
 */
function onBackupClick() {
  downloadBlob(
    new Blob([JSON.stringify(store)], {
      type: 'application/json',
    }),
    'salary-tracker-backup.json',
  );
}

/**
 * Handles the "click" event of #rb.
 */
function onLoadBackupClick() {
  $('#rs').click();
}

/**
 * Handles the "change" event of #rs.
 */
async function onBackupFileChosen(e) {
  try {
    const o = JSON.parse(await e.target.files[0].text());
    Object.assign(store.profiles, o.profiles || {});
    (o.sessions || []).forEach(
      (x) => store.sessions.some((y) => y.id == x.id && y.date == x.date) || store.sessions.push(x),
    );
    saveStore();
    renderProfileList();
    renderSessionList();
    alert('Backup restored');
  } catch (err) {
    alert('Invalid backup: ' + err.message);
  }
}

/**
 * Attach the DOM event listeners owned by this module. Called once from main.js.
 */
function bindStorageEvents() {
  $('#bk').onclick = onBackupClick;
  $('#rb').onclick = onLoadBackupClick;
  $('#rs').onchange = onBackupFileChosen;
  /* ---------- history import ---------- */
}
