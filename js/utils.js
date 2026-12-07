/**
 * @file Small DOM, date, formatting and download helpers.
 */

/**
 * Shorthand for document.querySelector.
 * @param {string} selector CSS selector.
 * @returns {Element|null}
 */
const $ = (s) => document.querySelector(s);

/**
 * Left-pad a value with zeros to two characters (5 -> "05").
 * @param {number|string} n
 * @returns {string}
 */
const padZero = (n) => String(n).padStart(2, '0');

/**
 * Escape text so it is safe to inject into innerHTML.
 * @param {*} s Any value; null/undefined become an empty string.
 * @returns {string}
 */
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');

/**
 * Day of week for an ISO date, Monday = 1 ... Sunday = 7.
 * @param {string} isoDate Date as YYYY-MM-DD.
 * @returns {number}
 */
const getDayOfWeek = (d) => ((new Date(d + 'T00:00').getDay() + 6) % 7) + 1;

/**
 * Convert an ISO date (YYYY-MM-DD) to DD/MM/YYYY.
 * @param {string} isoDate
 * @returns {string}
 */
const formatDMY = (d) => d.split('-').reverse().join('/');

/**
 * Current local date and time as DD-MM-YYYY HH:MM:SS (used for session timestamps).
 * @returns {string}
 */
const formatNow = () => {
  const t = new Date();
  return `${padZero(t.getDate())}-${padZero(t.getMonth() + 1)}-${t.getFullYear()} ${padZero(t.getHours())}:${padZero(t.getMinutes())}:${padZero(t.getSeconds())}`;
};

/**
 * Trigger a browser download for a Blob.
 * @param {Blob} blob File contents.
 * @param {string} filename Suggested file name.
 */
const downloadBlob = (b, n) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
};

/**
 * Remove control characters that are illegal in XML (they would corrupt .docx/.xlsx files).
 * @param {*} s
 * @returns {string}
 */
const stripInvalidXmlChars = (s) =>
  String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
