/**
 * @file Excel export (ExcelJS).
 */

/**
 * Export the summary and comments as an Excel workbook (and save the export as a session).
 */
async function exportXlsx() {
  try {
    syncSummaryFromTable();
    if (!summaryRows.length) return alert('Nothing to export');
    profile = readProfileForm();
    const wb = new ExcelJS.Workbook(),
      ws = wb.addWorksheet('Sheet1'),
      bd = {
        style: 'thin',
      },
      BA = {
        left: bd,
        right: bd,
        top: bd,
        bottom: bd,
      },
      FMT = '#,##0 ₫;-#,##0 ₫',
      cols = 'ABCDE';
    [10.22, 15, 30.89, 15, 11.89].forEach((w, i) => (ws.getColumn(i + 1).width = w + 0.78));
    const F = (a, o = {}) => {
      const c = ws.getCell(a);
      c.font = {
        name: 'Times New Roman',
        size: o.s || 11,
        bold: !!o.b,
      };
      c.alignment = {
        horizontal: o.h || 'left',
        vertical: 'middle',
        wrapText: !!o.w,
      };
      if (o.bd) c.border = BA;
    };
    const H = (r, c) => {
      const v = String(ws.getCell(r, c).value ?? '');
      ws.getRow(r).height = Math.max((v.length / ws.getColumn(c).width) * 0.86, 1) * 16;
    };
    ['A1:E1', 'A2:B2', 'D2:E2'].forEach((m) => ws.mergeCells(m));
    const I = getIntroEntries(),
      IH = [
        ['Họ và tên học sinh', 'Trường'],
        ['Lớp', 'Ngày bắt đầu'],
      ];
    ['A2', 'D2'].forEach((a, i) => {
      ws.getCell(a).value = [0, 1]
        .filter((j) => !(i == 1 && j == 1 && !$('#sdt').checked))
        .map((j) => `${IH[i][j]}: ${I[j][i]}`)
        .join('\n');
      F(a, {
        b: 1,
        w: 1,
      });
      H(2, i ? 4 : 1);
    });
    ['STT', 'Ngày', 'Chủ đề', 'Thời gian học(h)', 'Thành tiền'].forEach((t, i) => {
      const a = cols[i] + 3;
      ws.getCell(a).value = t;
      F(a, {
        b: 1,
        h: 'center',
        w: 1,
        bd: 1,
      });
    });
    const rate = (+$('#rate').value || 0) * 1000;
    summaryRows.forEach((r, i) => {
      const n = 4 + i;
      [
        i + 1,
        formatDMY(r.date),
        stripInvalidXmlChars(r.topic),
        parseFloat(r.time) || 0,
        {
          formula: `D${n} * ${rate}`,
        },
      ].forEach((v, j) => {
        const a = cols[j] + n,
          c = ws.getCell(a);
        c.value = v;
        if (j == 4) c.numFmt = FMT;
        F(a, {
          w: 1,
          bd: 1,
        });
      });
    });
    const L = 4 + summaryRows.length,
      ms = getMonthsLabel();
    ws.getCell('A1').value = 'TỔNG KẾT SỐ BUỔI HỌC THÁNG ' + ms;
    F('A1', {
      s: 13,
      b: 1,
      h: 'center',
      w: 1,
    });
    ws.getCell('A' + L).value = 'TỔNG HỌC PHÍ THÁNG ' + ms;
    ws.mergeCells(`A${L}:D${L}`);
    F('A' + L, {
      b: 1,
      h: 'center',
      w: 1,
      bd: 1,
    });
    const E5 = ws.getCell('E' + L);
    E5.value = {
      formula: `SUM(E4:E${L - 1})`,
    };
    E5.numFmt = FMT;
    F('E' + L, {
      h: 'center',
      w: 1,
      bd: 1,
    });
    if (commentGrid.length) {
      const cr = L + 2;
      ws.getCell('A' + cr).value = 'NHẬN XÉT:';
      F('A' + cr, {
        b: 1,
      });
      const nx = commentGrid[0].length - 1,
        sp =
          nx <= 3
            ? Array.from(
                {
                  length: nx,
                },
                (_, k) => Math.floor(3 / nx) + (k < 3 % nx ? 1 : 0),
              )
            : Array(nx).fill(1);
      let cc = 3;
      const pos = [[1, 2]];
      sp.forEach((z) => {
        pos.push([cc, cc + z - 1]);
        cc += z;
      });
      for (let k = 6; k < cc; k++) ws.getColumn(k).width = 15;
      commentGrid.forEach((row, i) =>
        row.forEach((v, j) => {
          const r = cr + 1 + i,
            [a, b] = pos[j],
            cell = ws.getCell(r, a);
          cell.value = stripInvalidXmlChars(v);
          F(cell.address, {
            b: j == 0,
            h: j == 0 ? 'center' : 'left',
            w: 1,
            bd: 1,
          });
          if (b > a) {
            for (let k = a + 1; k <= b; k++) ws.getCell(r, k).border = BA;
            ws.mergeCells(r, a, r, b);
          }
          H(r, a);
        }),
      );
    }
    const fn = `${$('#nm').value || 'summary'}_${padZero(viewDate.getMonth() + 1)}-${viewDate.getFullYear()}.xlsx`;
    downloadBlob(
      new Blob([await wb.xlsx.writeBuffer()], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      fn,
    );
    saveSession(fn);
  } catch (err) {
    alert('File export failed:\n' + err.message);
  }
}
