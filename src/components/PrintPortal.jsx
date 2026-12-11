const PRINT_IFRAME_ID = 'smart-attendance-print-iframe';

export function getSavedPrintSize() {
  try {
    const val = localStorage.getItem('smart_attendance_print_size');
    return val === '80mm' ? '80mm' : 'a4';
  } catch {
    return 'a4';
  }
}

export function savePrintSize(size) {
  try {
    localStorage.setItem('smart_attendance_print_size', size);
  } catch {}
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getIframeCss(paperSize) {
  if (paperSize === '80mm') {
    return `
      @page {
        size: 80mm 297mm;
        margin: 0mm;
      }
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      html, body {
        width: 70mm;
        max-width: 100%;
        height: auto;
        margin: 0;
        padding: 2mm 1.5mm 4mm 1.5mm;
        background: #ffffff;
        color: #000000;
        font-family: 'Pyidaungsu', 'Myanmar Text', 'Padauk', 'Segoe UI', Arial, sans-serif;
        font-size: 11px;
        line-height: 1.35;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .center { text-align: center; }
      .bold { font-weight: 700; }
      .extrabold { font-weight: 800; }
      .title { font-size: 12.5px; font-weight: 800; letter-spacing: 0.3px; }
      .subtitle { font-size: 9.5px; margin-top: 1px; }
      .row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 4px;
        margin-bottom: 2px;
      }
      .row-label { flex: 1; min-width: 0; }
      .row-val { flex-shrink: 0; text-align: right; }
      .truncate {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .divider {
        border-top: 1px dashed #000000;
        margin: 4px 0;
      }
      .divider-thick {
        border-top: 2px dashed #000000;
        margin: 5px 0;
      }
      .stats-bar {
        display: flex;
        justify-content: space-between;
        font-size: 9.5px;
        border-top: 1px dashed #000000;
        border-bottom: 1px dashed #000000;
        padding: 3px 0;
        margin: 4px 0;
      }
      .net-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12.5px;
        font-weight: 800;
        padding: 2px 0;
      }
      .sign-row {
        display: flex;
        justify-content: space-between;
        font-size: 9px;
        margin-top: 8px;
        padding-top: 4px;
        border-top: 1px dashed #000000;
      }
      .note {
        font-size: 9.5px;
        margin-top: 3px;
        word-break: break-word;
      }
      .footer-time {
        text-align: center;
        font-size: 8.5px;
        margin-top: 4px;
      }
      .avoid-break {
        break-inside: avoid;
        page-break-inside: avoid;
      }
    `;
  }

  return `
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      width: 100%;
      background: #ffffff;
      color: #0f172a;
      font-family: 'Pyidaungsu', 'Myanmar Text', 'Padauk', 'Segoe UI', Arial, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-card {
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 20px;
    }
    .a4-header {
      text-align: center;
      border-bottom: 2px solid #5B3EB5;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .a4-brand {
      font-size: 18px;
      font-weight: 800;
      color: #5B3EB5;
    }
    .a4-sub {
      font-size: 12px;
      color: #475569;
      margin-top: 2px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
    }
    .stats-bar {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #475569;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
      padding: 8px 0;
      margin: 10px 0;
    }
    .net-row {
      display: flex;
      justify-content: space-between;
      font-size: 16px;
      font-weight: 800;
      color: #5B3EB5;
      border-top: 2px solid #cbd5e1;
      padding-top: 10px;
      margin-top: 10px;
    }
    .sign-row {
      display: flex;
      justify-content: space-between;
      margin-top: 40px;
      font-size: 12px;
      color: #475569;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 12.5px;
    }
    th, td {
      border-bottom: 1px solid #e2e8f0;
      padding: 8px 10px;
      text-align: left;
    }
    th {
      background: #f8fafc;
      font-weight: 700;
      border-top: 1px solid #cbd5e1;
      border-bottom: 1px solid #cbd5e1;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .text-red { color: #dc2626; font-weight: 700; }
    .text-orange { color: #ea580c; font-weight: 600; }
    .text-green { color: #059669; font-weight: 600; }
    .text-amber { color: #d97706; font-weight: 600; }
    .text-rose { color: #e11d48; font-weight: 600; }
    .summary-footer {
      display: flex;
      justify-content: space-between;
      margin-top: 14px;
      padding-top: 10px;
      border-top: 2px solid #cbd5e1;
      font-weight: 700;
      font-size: 12px;
    }
  `;
}

export function printHtmlDocument({ title = 'Smart Attendance', paperSize = 'a4', bodyHtml = '' }) {
  const fullHtml = `<!doctype html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    ${getIframeCss(paperSize)}
    .print-toolbar {
      display: flex;
      gap: 8px;
      justify-content: center;
      padding: 8px;
      margin-bottom: 8px;
      background: #f1f5f9;
      border-bottom: 1px solid #cbd5e1;
      font-family: system-ui, sans-serif;
    }
    .print-toolbar button {
      padding: 6px 14px;
      border-radius: 8px;
      border: none;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-primary { background: #5B3EB5; color: #fff; }
    .btn-close { background: #e2e8f0; color: #334155; }
    @media print {
      .print-toolbar { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="print-toolbar">
    <button class="btn-primary" onclick="window.print()">Print ထုတ်မည်</button>
    <button class="btn-close" onclick="window.close()">ပိတ်မည်</button>
  </div>
  ${bodyHtml}
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 200);
    };
  </script>
</body>
</html>`;

  const winWidth = paperSize === '80mm' ? 360 : 860;
  const winHeight = paperSize === '80mm' ? 560 : 800;
  const printWin = window.open('', '_blank', `width=${winWidth},height=${winHeight},scrollbars=yes`);

  if (printWin) {
    printWin.document.open();
    printWin.document.write(fullHtml);
    printWin.document.close();
    return;
  }

  // Fallback to iframe if popup blocker blocks window.open (never use opacity: 0)
  let iframe = document.getElementById(PRINT_IFRAME_ID);
  if (iframe) iframe.remove();

  iframe = document.createElement('iframe');
  iframe.id = PRINT_IFRAME_ID;
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = paperSize === '80mm' ? '80mm' : '210mm';
  iframe.style.height = '297mm';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(fullHtml);
  doc.close();
}

export function printThermalReceiptCanvas({
  title = 'SMART ATTENDANCE',
  subtitle = '',
  headerLeft = '',
  headerRight = '',
  statsText = '',
  items = [],
  totalLabel = '',
  totalValue = '',
  note = '',
  showSign = false,
  footerText = '',
  fileName = 'receipt_80mm.png'
}) {
  const W = 576; // Exact 72mm @ 203 DPI for RONGTA 80mm thermal printhead
  const PAD = 16;
  const FONT = "'Pyidaungsu', 'Myanmar Text', 'Padauk', 'Segoe UI', Arial, sans-serif";

  // Pre-calculate exact height
  let y = 26;
  if (title) y += 34;
  if (subtitle) y += 26;
  y += 16; // divider
  if (headerLeft || headerRight) y += 32;
  if (statsText) y += 38; // top+bottom divider + stats
  y += items.length * 32;
  if (totalLabel || totalValue) y += 54;
  if (note) y += 32;
  if (showSign) y += 52;
  if (footerText) y += 30;
  const H = Math.max(200, y + 20);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Solid pure white background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  const drawDashedLine = (lineY, lineWidth = 2) => {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = lineWidth;
    ctx.moveTo(PAD, lineY);
    ctx.lineTo(W - PAD, lineY);
    ctx.stroke();
    ctx.restore();
  };

  let curY = 34;

  // Title
  if (title) {
    ctx.font = `800 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, curY);
    curY += 28;
  }

  // Subtitle
  if (subtitle) {
    ctx.font = `600 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(subtitle, W / 2, curY);
    curY += 20;
  }

  drawDashedLine(curY, 2);
  curY += 28;

  // Header row (Name + Position)
  if (headerLeft || headerRight) {
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(headerLeft, PAD, curY);
    ctx.font = `500 19px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(headerRight, W - PAD, curY);
    curY += 18;
  }

  // Stats bar
  if (statsText) {
    drawDashedLine(curY, 1.5);
    curY += 24;
    ctx.font = `600 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(statsText, W / 2, curY);
    curY += 14;
    drawDashedLine(curY, 1.5);
    curY += 26;
  } else {
    curY += 12;
  }

  // Line items
  items.forEach((item) => {
    ctx.font = `${item.bold ? '700' : '500'} 21px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(item.label || ''), PAD, curY);
    ctx.font = `${item.bold ? '700' : '600'} 21px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(item.value || ''), W - PAD, curY);
    curY += 32;
  });

  // Total row
  if (totalLabel || totalValue) {
    curY -= 8;
    drawDashedLine(curY, 3);
    curY += 34;
    ctx.font = `800 25px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(totalLabel, PAD, curY);
    ctx.textAlign = 'right';
    ctx.fillText(totalValue, W - PAD, curY);
    curY += 22;
  }

  // Note
  if (note) {
    drawDashedLine(curY, 1.5);
    curY += 24;
    ctx.font = `500 18px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`မှတ်ချက်: ${note}`, PAD, curY);
    curY += 14;
  }

  // Signatures
  if (showSign) {
    drawDashedLine(curY, 1.5);
    curY += 36;
    ctx.font = `600 18px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('ပေးသူ: ___________', PAD, curY);
    ctx.textAlign = 'right';
    ctx.fillText('လက်ခံသူ: ___________', W - PAD, curY);
    curY += 18;
  }

  // Footer
  if (footerText) {
    curY += 6;
    ctx.font = `500 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(footerText, W / 2, curY);
  }

  const dataUrl = canvas.toDataURL('image/png');
  const safeFile = escapeHtml(fileName);

  const html = `<!doctype html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      margin: 0mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
    }
    .toolbar {
      display: flex;
      gap: 8px;
      justify-content: center;
      padding: 10px;
      background: #f1f5f9;
      border-bottom: 1px solid #cbd5e1;
      font-family: system-ui, sans-serif;
    }
    .toolbar button, .toolbar a {
      padding: 7px 14px;
      border-radius: 8px;
      border: none;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
    }
    .btn-print { background: #5B3EB5; color: #fff; }
    .btn-dl { background: #059669; color: #fff; }
    .btn-close { background: #e2e8f0; color: #334155; }
    .receipt-img {
      display: block;
      width: 72mm;
      max-width: 100%;
      height: auto;
      margin: 0;
      padding: 0;
    }
    @media print {
      .toolbar { display: none !important; }
      html, body { width: 72mm; margin: 0; padding: 0; }
      .receipt-img { width: 72mm; margin: 0; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn-print" onclick="window.print()">Print ထုတ်မည်</button>
    <a class="btn-dl" href="${dataUrl}" download="${safeFile}">PNG သိမ်းမည်</a>
    <button class="btn-close" onclick="window.close()">ပိတ်မည်</button>
  </div>
  <img class="receipt-img" src="${dataUrl}" alt="Receipt" />
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 250);
    };
  </script>
</body>
</html>`;

  const printWin = window.open('', '_blank', 'width=360,height=600,scrollbars=yes');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  } else {
    // Direct download fallback if popup is blocked
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    a.click();
  }
}
