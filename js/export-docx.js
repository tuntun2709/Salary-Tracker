/**
 * @file Word (.docx) export, generated from scratch with JSZip (no template file).
 *
 * A .docx is a zip of XML parts. The layout below reproduces the former template:
 * A4 landscape, Times New Roman 14 pt, bordered tables, light-blue header row,
 * and a page number in the footer (hidden on the first page).
 */

const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Column widths in twips (1/20 pt) for the tables of the document. */
const INTRO_COLUMN_WIDTHS = [7790, 6157];
const SUMMARY_COLUMN_WIDTHS = [896, 2563, 4932, 2392, 2392]; // STT, date, topic, time, wage
/** Same table with the HS (student) column inserted after the date. */
const SUMMARY_COLUMN_WIDTHS_WITH_STUDENT = [896, 2563, 1700, 3232, 2392, 2392];
const SUMMARY_HEADERS = ['STT', 'Ngày', 'Chủ đề', 'Thời gian học', 'Thành tiền'];
const COMMENTS_TABLE_WIDTH = 13958;
const COMMENTS_LABEL_WIDTH = 6979;

const HEADER_SHADE = 'D9E2F3';
const HEADER_ROW_HEIGHT = 369;
const TITLE_SIZE = 40; // half-points (20 pt)
const LABEL_SIZE = 30; // half-points (15 pt)

// ---------------------------------------------------------------------------
// Low-level XML builders
// ---------------------------------------------------------------------------

/**
 * Escape text for use inside an XML element and drop characters XML forbids.
 * @param {*} text
 * @returns {string}
 */
function xmlText(text) {
  return stripInvalidXmlChars(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * A text run. Line breaks in the text become Word line breaks.
 * @param {string} text
 * @param {{bold?: boolean, size?: number}} [format] Size in half-points.
 * @returns {string}
 */
function runXml(text, { bold = false, size = null } = {}) {
  const props = (bold ? '<w:b/>' : '') + (size ? `<w:sz w:val="${size}"/>` : '');
  const lines = String(text)
    .split('\n')
    .map((line) => `<w:t xml:space="preserve">${xmlText(line)}</w:t>`);
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${lines.join('<w:br/>')}</w:r>`;
}

/**
 * A paragraph.
 * @param {string} runs Concatenated run XML.
 * @param {string|null} [align] left | center | right | both
 * @returns {string}
 */
function paragraphXml(runs, align = null) {
  const props = align ? `<w:pPr><w:jc w:val="${align}"/></w:pPr>` : '';
  return `<w:p>${props}${runs}</w:p>`;
}

/**
 * A table cell holding one paragraph.
 * @param {object} o
 * @param {number} o.width Width in twips.
 * @param {number} [o.span] Number of grid columns to span.
 * @param {string|null} [o.shade] Background colour (hex, no #).
 * @param {string|null} [o.vAlign] top | center | bottom
 * @param {string|null} [o.align] Paragraph alignment.
 * @param {string} [o.runs] Run XML.
 * @returns {string}
 */
function cellXml({ width, span = 1, shade = null, vAlign = null, align = null, runs = '' }) {
  const props =
    `<w:tcW w:w="${width}" w:type="dxa"/>` +
    (span > 1 ? `<w:gridSpan w:val="${span}"/>` : '') +
    (shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : '') +
    (vAlign ? `<w:vAlign w:val="${vAlign}"/>` : '');
  return `<w:tc><w:tcPr>${props}</w:tcPr>${paragraphXml(runs, align)}</w:tc>`;
}

/**
 * A table row.
 * @param {string[]} cells Cell XML strings.
 * @param {number|null} [exactHeight] Fixed row height in twips.
 * @returns {string}
 */
function rowXml(cells, exactHeight = null) {
  const props = exactHeight ? `<w:trPr><w:trHeight w:val="${exactHeight}" w:hRule="exact"/></w:trPr>` : '';
  return `<w:tr>${props}${cells.join('')}</w:tr>`;
}

/**
 * A table.
 * @param {number[]} widths Grid column widths in twips.
 * @param {string[]} rows Row XML strings.
 * @param {{bordered?: boolean, centered?: boolean}} [options]
 * @returns {string}
 */
function tableXml(widths, rows, { bordered = true, centered = false } = {}) {
  const props =
    (bordered ? '<w:tblStyle w:val="TableGrid"/>' : '') +
    '<w:tblW w:w="0" w:type="auto"/>' +
    (centered ? '<w:jc w:val="center"/>' : '') +
    '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/>';
  const grid = widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
  return `<w:tbl><w:tblPr>${props}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows.join('')}</w:tbl>`;
}

// ---------------------------------------------------------------------------
// Document sections
// ---------------------------------------------------------------------------

/**
 * Centered title with the month, e.g. "TỔNG KẾT SỐ BUỔI HỌC THÁNG 12/2026".
 * @returns {string}
 */
function buildTitle() {
  const month = `${padZero(viewDate.getMonth() + 1)}/${viewDate.getFullYear()}`;
  const format = { bold: true, size: TITLE_SIZE };
  return paragraphXml(runXml('TỔNG KẾT SỐ BUỔI HỌC THÁNG ', format) + runXml(`${month}\n`, format), 'center');
}

/**
 * Student details table (name, grade, school, optional start date). Borderless.
 * @returns {string}
 */
function buildIntroTable() {
  const [[name, grade], [school, startDate]] = getIntroEntries();
  const field = (label, value) =>
    runXml(`${label}:   `, { bold: true, size: LABEL_SIZE }) + runXml(value, { size: LABEL_SIZE });
  const startField = $('#sdt').checked ? field('Ngày bắt đầu học', startDate) : '';
  const [wLeft, wRight] = INTRO_COLUMN_WIDTHS;
  const rows = [
    [field('Họ và tên học sinh', name), field('Lớp', grade)],
    [field('Trường', school), startField],
  ].map(([left, right]) =>
    rowXml([cellXml({ width: wLeft, runs: left }), cellXml({ width: wRight, runs: right })]),
  );
  return tableXml(INTRO_COLUMN_WIDTHS, rows, { bordered: false, centered: true });
}

/**
 * Summary table: shaded header, one row per class, and the monthly total row.
 * Multi-student profiles get an extra "HS" column after the date.
 * @returns {string}
 */
function buildSummaryTable() {
  const withStudent = studentColumnEnabled;
  const widths = withStudent ? SUMMARY_COLUMN_WIDTHS_WITH_STUDENT : SUMMARY_COLUMN_WIDTHS;
  const headers = withStudent
    ? [...SUMMARY_HEADERS.slice(0, 2), 'HS', ...SUMMARY_HEADERS.slice(2)]
    : SUMMARY_HEADERS;
  const last = widths.length - 1; // the wage column
  const header = rowXml(
    headers.map((title, i) =>
      cellXml({
        width: widths[i],
        shade: HEADER_SHADE,
        vAlign: 'center',
        align: 'center',
        runs: runXml(title, { bold: true }),
      }),
    ),
    HEADER_ROW_HEIGHT,
  );
  const body = summaryRows.map((row, index) => {
    const values = [
      String(index + 1),
      formatDMY(row.date),
      ...(withStudent ? [row.student || ''] : []),
      row.topic,
      formatTimeForDisplay(row.time),
      row.wage,
    ];
    return rowXml(
      values.map((value, i) =>
        cellXml({
          width: widths[i],
          vAlign: 'center',
          align: 'center',
          runs: runXml(value, { bold: i === last }),
        }),
      ),
    );
  });
  const labelWidth = widths.slice(0, last).reduce((a, b) => a + b, 0);
  const total = rowXml([
    cellXml({
      width: labelWidth,
      span: last,
      vAlign: 'center',
      align: 'center',
      runs: runXml(`TỔNG HỌC PHÍ THÁNG ${viewDate.getMonth() + 1}`, { bold: true }),
    }),
    cellXml({
      width: widths[last],
      vAlign: 'center',
      align: 'center',
      runs: runXml(`${calculateTotalSalary().toLocaleString('en-US')} VND`, { bold: true }),
    }),
  ]);
  return tableXml(widths, [header, ...body, total]);
}

/**
 * Comments table built from the editable grid: first column = label, the rest = comments.
 * @returns {string}
 */
function buildCommentsTable() {
  const columns = commentGrid[0].length;
  const rest = columns > 1 ? Math.round((COMMENTS_TABLE_WIDTH - COMMENTS_LABEL_WIDTH) / (columns - 1)) : 0;
  const widths = columns > 1 ? [COMMENTS_LABEL_WIDTH, ...Array(columns - 1).fill(rest)] : [COMMENTS_TABLE_WIDTH];
  const rows = commentGrid.map((row) =>
    rowXml(
      row.map((text, i) =>
        i === 0
          ? cellXml({ width: widths[0], vAlign: 'center', align: 'center', runs: runXml(text, { bold: true }) })
          : cellXml({ width: widths[i], align: 'left', runs: runXml(text) }),
      ),
    ),
  );
  return tableXml(widths, rows);
}

/**
 * The complete word/document.xml.
 * @returns {string}
 */
function buildDocumentXml() {
  const rate = $('#rate').value || '0';
  const body = [
    buildTitle(),
    buildIntroTable(),
    '<w:p><w:r><w:br/></w:r></w:p>',
    buildSummaryTable(),
    paragraphXml(runXml('*Rate: ') + runXml(rate) + runXml('k/tiếng\n'), 'right'),
    ...(commentGrid.length // comments section only when the grid has rows
      ? [paragraphXml(runXml('NHẬN XÉT:', { bold: true, size: LABEL_SIZE })), buildCommentsTable()]
      : []),
  ].join('');
  // A4 landscape, 1" margins, page numbers start at 0 so page 2 shows "1"; no footer on page 1.
  const section =
    '<w:sectPr><w:footerReference w:type="default" r:id="rId2"/>' +
    '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' +
    '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>' +
    '<w:pgNumType w:start="0"/><w:titlePg/></w:sectPr>';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${WORD_NS}" xmlns:r="${REL_NS}"><w:body>${body}${section}</w:body></w:document>`;
}

// ---------------------------------------------------------------------------
// Static package parts
// ---------------------------------------------------------------------------

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

const CONTENT_TYPES_XML =
  `${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
  '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
  '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
  '</Types>';

const ROOT_RELS_XML =
  `${XML_HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="word/document.xml"/></Relationships>`;

const DOCUMENT_RELS_XML =
  `${XML_HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="${REL_NS}/styles" Target="styles.xml"/>` +
  `<Relationship Id="rId2" Type="${REL_NS}/footer" Target="footer1.xml"/></Relationships>`;

const TABLE_BORDER = (side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`;

/** Styles: Times New Roman 14 pt justified body text, "Table Grid" borders, footer paragraph. */
const STYLES_XML =
  `${XML_HEADER}<w:styles xmlns:w="${WORD_NS}">` +
  '<w:docDefaults><w:rPrDefault><w:rPr><w:lang w:val="vi-VN" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>' +
  '<w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
  '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>' +
  '<w:pPr><w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr>' +
  '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="28"/></w:rPr></w:style>' +
  '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/>' +
  '<w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
  '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="39"/>' +
  '<w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>' +
  `<w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(TABLE_BORDER).join('')}</w:tblBorders></w:tblPr></w:style>` +
  '<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/>' +
  '<w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:style></w:styles>';

/** Footer: right-aligned PAGE field. */
const FOOTER_XML =
  `${XML_HEADER}<w:ftr xmlns:w="${WORD_NS}"><w:p><w:pPr><w:pStyle w:val="Footer"/><w:jc w:val="right"/></w:pPr>` +
  '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>' +
  '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>';

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * Build the Word document from the current summary and comments, download it,
 * and save the export as a session.
 */
async function exportDocx() {
  try {
    syncSummaryFromTable();
    if (!summaryRows.length) return alert('Nothing to export');
    profile = readProfileForm();

    const zip = new JSZip();
    zip.file('[Content_Types].xml', CONTENT_TYPES_XML);
    zip.file('_rels/.rels', ROOT_RELS_XML);
    zip.file('word/_rels/document.xml.rels', DOCUMENT_RELS_XML);
    zip.file('word/document.xml', buildDocumentXml());
    zip.file('word/styles.xml', STYLES_XML);
    zip.file('word/footer1.xml', FOOTER_XML);
    const blob = await zip.generateAsync({ type: 'blob', mimeType: DOCX_MIME });

    const fileName = `${$('#nm').value || 'summary'}_${padZero(viewDate.getMonth() + 1)}-${viewDate.getFullYear()}.docx`;
    downloadBlob(blob, fileName);
    saveSession(fileName);
  } catch (err) {
    alert('File export failed:\n' + err.message);
  }
}
