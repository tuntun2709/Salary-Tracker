/**
 * @file Data helpers shared by the Word and Excel exports.
 */

/**
 * Student details for the export header.
 * @returns {string[][]} [[name, grade], [school, start date]]
 */
/* ---------- exports ---------- */
const getIntroEntries = () => [
  [$('#nm').value, $('#gr').value],
  [$('#sc').value, summaryRows.length ? formatDMY(summaryRows[0].date) : ''],
];

/**
 * Months present in the summary, e.g. "11+12".
 * @returns {string}
 */
const getMonthsLabel = () => [...new Set(summaryRows.map((r) => r.date.split('-')[1]))].join('+');
