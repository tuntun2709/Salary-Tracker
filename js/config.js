/**
 * @file Constants and default values.
 */

/**
 * localStorage key under which all profiles and sessions are stored.
 */
const STORAGE_KEY = 'salary-tracker-v1';

/**
 * Weekday labels, Monday first. Day numbers 1-7 (Mon-Sun) are used throughout the app.
 */
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Create a blank profile. Used for new profiles and as the fallback for missing fields.
 * @returns {object} A fresh default profile.
 */
const createDefaultProfile = () => ({
  studentGrade: '',
  studentSchool: '',
  rate: '100',
  sitesFirstCheck: 1,
  sitesFilter: {},
  datesFixed: [],
  datesSub: [],
  hours: Array(8).fill(0),
  timeIntervals: Array(8).fill(''),
  commentGrid: null,
  showStartDate: true,
  students: [], // names shown as radio options; non-empty enables the Student column
  showTimeRange: true, // show (hh:mm - hh:mm) under the hours in the Time column
});

/**
 * Create the default comments grid: one labelled row per comment type, one editable column.
 * @returns {string[][]} Rows of cell texts.
 */
const createDefaultCommentGrid = () => [
  ['Thái độ trên lớp', ''],
  ['Từ vựng', ''],
  ['Ngữ pháp', ''],
  ['BTVN', ''],
];
