/**
 * @file Shared in-memory application state (plain globals shared across the scripts).
 */

/**
 * Profile currently in use (schedule, sites filter, rate, comment-grid layout...).
 */
let profile = createDefaultProfile();

/**
 * Name of the selected profile; empty string for an unsaved/new profile.
 */
let profileName = '';

/**
 * All rows of the imported browsing history: {Date, Time, Content, Site}.
 */
let historyRows = [];

/**
 * History rows of the current month after the site/time filter (last RUN).
 */
let filteredRows = [];

/**
 * Rows of the summary table: {date, topic, time, wage}.
 */
let summaryRows = [];

/**
 * Calendar colours by ISO date: g = counted, b = fixed day, t = substitute day.
 */
let dateHighlights = {};

/**
 * Month currently shown in the calendar (any date inside that month).
 */
let viewDate = new Date();

/**
 * ISO date clicked in the calendar, or null.
 */
let selectedDate = null;

/**
 * Index of the selected summary row, or -1.
 */
let selectedRowIndex = -1;

/**
 * True when the summary or comments changed since the last session save.
 */
let hasUnsavedChanges = false;

/**
 * Dates on which the site selected in the sites filter was visited (temporary highlight).
 */
let siteVisitDates = new Set();

/**
 * Name given to the next saved session (set after an export or a restore).
 */
let sessionName = '';

/**
 * Profile selected in the sessions dialog ("All sessions" shows everything).
 */
let sessionProfileFilter = 'All sessions';

/**
 * Id of the session row selected in the sessions dialog.
 */
let selectedSessionId = null;

/**
 * Editable comments table as rows of cell texts; row 0 / column 0 act as headers/labels.
 */
let commentGrid = createDefaultCommentGrid();

/**
 * Last focused comments cell {r, c}; row/column buttons act relative to it.
 */
let commentSelection = null;

/**
 * True when the profile has students: the summary table then has a Student column
 * (updated on load and when Save Configs is pressed).
 */
let studentColumnEnabled = false;
