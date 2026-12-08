import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

const STYLE_ELEMENT_ID = 'smart-attendance-dynamic-print-style';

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

function buildPrintCss(paperSize) {
  if (paperSize === '80mm') {
    return `
      @page {
        size: 80mm 80mm;
        margin: 2mm;
      }
      @media print {
        html, body {
          width: 100% !important;
          max-width: 80mm !important;
          height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        #root {
          display: none !important;
        }
        #smart-print-portal, #smart-print-portal * {
          visibility: visible !important;
        }
        #smart-print-portal {
          display: block !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          box-sizing: border-box !important;
          color: #000000 !important;
          background: #ffffff !important;
          font-size: 10px !important;
          line-height: 1.25 !important;
        }
        #smart-print-portal * {
          color: #000000 !important;
          box-shadow: none !important;
          box-sizing: border-box !important;
        }
      }
    `;
  }

  return `
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    @media print {
      html, body {
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      #root {
        display: none !important;
      }
      #smart-print-portal, #smart-print-portal * {
        visibility: visible !important;
      }
      #smart-print-portal {
        display: block !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
    }
  `;
}

export function triggerPrint(paperSize = 'a4') {
  let styleEl = document.getElementById(STYLE_ELEMENT_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ELEMENT_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildPrintCss(paperSize);

  requestAnimationFrame(() => {
    setTimeout(() => {
      window.print();
    }, 50);
  });
}

export default function PrintPortal({ paperSize = 'a4', children }) {
  useEffect(() => {
    let styleEl = document.getElementById(STYLE_ELEMENT_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ELEMENT_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildPrintCss(paperSize);

    return () => {
      const existing = document.getElementById(STYLE_ELEMENT_ID);
      if (existing) existing.remove();
    };
  }, [paperSize]);

  return createPortal(
    <div id="smart-print-portal" className="hidden print:block">
      {children}
    </div>,
    document.body
  );
}
