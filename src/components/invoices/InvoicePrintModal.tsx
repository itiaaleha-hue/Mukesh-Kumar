import React, { useState } from 'react';
import { X, Printer, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate } from '../../utils/formatters';

export const InvoicePrintModal: React.FC = () => {
  const { selectedInvoice, setSelectedInvoice } = useApp();
  const [printError, setPrintError] = useState<string | null>(null);
  const [printSuccessNotice, setPrintSuccessNotice] = useState<boolean>(false);

  if (!selectedInvoice) return null;

  // Hidden iframe fallback if native window.print() is restricted by iframe sandbox
  const printViaHiddenIframe = (): boolean => {
    try {
      const oldFrame = document.getElementById('tax-invoice-print-frame');
      if (oldFrame) oldFrame.remove();

      const invoiceElement = document.getElementById('printable-tax-invoice');
      if (!invoiceElement) return false;

      const printFrame = document.createElement('iframe');
      printFrame.id = 'tax-invoice-print-frame';
      printFrame.setAttribute('aria-hidden', 'true');
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      printFrame.style.visibility = 'hidden';
      document.body.appendChild(printFrame);

      const frameDoc = printFrame.contentWindow?.document;
      if (!frameDoc || !printFrame.contentWindow) return false;

      frameDoc.open();
      frameDoc.write(`<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Tax Invoice - ${selectedInvoice.invoiceNumber} - Arora Laptop Hisar</title>
    <style>
      @page { size: auto; margin: 12mm; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #000000;
        background: #ffffff;
        padding: 24px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .font-bold { font-weight: 700; }
      .font-black { font-weight: 900; }
      .text-xs { font-size: 12px; line-height: 16px; }
      .text-sm { font-size: 14px; line-height: 20px; }
      .text-2xl { font-size: 24px; line-height: 28px; }
      .text-right { text-align: right; }
      .text-center { text-align: center; }
      .uppercase { text-transform: uppercase; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; margin-bottom: 16px; }
      th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
      th { background-color: #f1f5f9; font-size: 11px; }
      td { font-size: 12px; }
      .no-print { display: none !important; }
    </style>
  </head>
  <body>
    ${invoiceElement.innerHTML}
  </body>
</html>`);
      frameDoc.close();

      printFrame.contentWindow.focus();
      printFrame.contentWindow.print();

      setTimeout(() => {
        printFrame.remove();
      }, 1500);

      return true;
    } catch (err) {
      console.warn('Iframe print fallback encountered an error:', err);
      return false;
    }
  };

  const handlePrint = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Valid user click handler - synchronous trigger
    e.preventDefault();
    setPrintError(null);
    setPrintSuccessNotice(false);

    try {
      // 1. Ensure current window has focus (critical when running inside preview iframes)
      if (typeof window !== 'undefined') {
        window.focus();

        if (document.activeElement && typeof (document.activeElement as HTMLElement).blur === 'function') {
          (document.activeElement as HTMLElement).blur();
        }

        // 2. Trigger native browser print dialog
        // This is executed directly from the user click handler without setTimeout/useEffect
        window.print();
        setPrintSuccessNotice(true);
      }
    } catch (err: any) {
      console.error('window.print() failed:', err);

      // 3. Fallback for restricted iframe environments
      const fallbackWorked = printViaHiddenIframe();
      if (fallbackWorked) {
        setPrintSuccessNotice(true);
      } else {
        // 4. Visible error message display
        const errorMessage =
          err?.message && !err.message.includes('object')
            ? `Unable to open print dialog: ${err.message}`
            : 'Could not open the browser print dialog. Your browser or preview iframe may be restricting print popups.';
        setPrintError(errorMessage);
      }
    }
  };

  return (
    <div className="invoice-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="invoice-modal-card bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-3xl overflow-hidden my-8 max-h-[95vh] flex flex-col">
        {/* Modal Top Actions - Hidden in Print */}
        <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between no-print">
          <div className="font-semibold text-xs text-slate-800 flex items-center gap-2">
            <span>Sales Tax Invoice</span>
            <span className="font-mono font-bold text-blue-900">{selectedInvoice.invoiceNumber}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="print-tax-invoice-btn"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] active:bg-[#1e3272] rounded transition-colors shadow-2xs cursor-pointer select-none"
              title="Open browser print dialog"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Tax Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedInvoice(null)}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
              title="Close invoice preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visible Error Message Banner (Requirement 10) */}
        {printError && (
          <div className="mx-6 mt-4 p-3.5 bg-red-50 border border-red-300 rounded-lg text-xs text-red-900 flex items-start justify-between gap-3 no-print">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-red-900">Printing Could Not Start</div>
                <div className="text-[11px] text-red-800 mt-0.5">{printError}</div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  You can also print using your browser's shortcut: press{' '}
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px] text-slate-800 font-bold">
                    Ctrl + P
                  </kbd>{' '}
                  or{' '}
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px] text-slate-800 font-bold">
                    Cmd + P
                  </kbd>
                  .
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrint}
                className="px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-100 hover:bg-red-200 rounded flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintError(null)}
                className="p-1 text-red-500 hover:text-red-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Success / Dispatched Confirmation Banner */}
        {printSuccessNotice && (
          <div className="mx-6 mt-4 p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-900 flex items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Native print command dispatched. Follow the browser printer dialog to print or save as PDF.</span>
            </div>
            <button
              type="button"
              onClick={() => setPrintSuccessNotice(false)}
              className="text-emerald-700 hover:text-emerald-900 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Invoice Printable Sheet */}
        <div
          id="printable-tax-invoice"
          className="flex-1 overflow-y-auto p-8 bg-white text-slate-900 space-y-6"
        >
          {/* Header & Shop Identity */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5">
            <div>
              <h1 className="text-2xl font-display font-black tracking-tight text-slate-900 uppercase">
                Arora Laptop Hisar
              </h1>
              <p className="text-xs font-medium text-slate-600 mt-1">
                Laptops, Desktops, Spare Parts, BGA Motherboard Repair &amp; Chip-Level Specialist
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Shop No. 14, Computer Market, Near Old Bus Stand, Hisar, Haryana - 125001
              </p>
              <p className="text-xs text-slate-500 font-mono">
                Phone: +91 98960-12345 / 94160-54321 · GSTIN: 06AAEPA9821M1Z4
              </p>
            </div>

            <div className="text-right">
              <div className="font-mono text-xl font-black text-slate-900 tracking-tight">
                TAX INVOICE
              </div>
              <div className="font-mono text-sm font-bold text-blue-900 mt-1">
                {selectedInvoice.invoiceNumber}
              </div>
              <div className="text-xs text-slate-500 font-mono mt-0.5">
                Date: {formatDate(selectedInvoice.date)}
              </div>
            </div>
          </div>

          {/* Billed To Customer Details */}
          <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-3.5 rounded border border-slate-200">
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-400 font-bold">
                Billed To Customer:
              </div>
              <div className="font-bold text-slate-900 text-sm mt-0.5">
                {selectedInvoice.customerName}
              </div>
              <div className="text-slate-600 font-mono mt-0.5">
                Phone: {selectedInvoice.customerPhone}
              </div>
            </div>

            <div className="text-right">
              <div className="font-mono text-[10px] uppercase text-slate-400 font-bold">
                Payment Details:
              </div>
              <div className="font-semibold text-slate-800 mt-0.5">
                Mode: {selectedInvoice.paymentMethod}
              </div>
              <div className="text-slate-500 font-mono text-[11px]">
                Status:{' '}
                {selectedInvoice.balance <= 0
                  ? 'PAID IN FULL'
                  : `PARTIAL DUE: ${formatINR(selectedInvoice.balance)}`}
              </div>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="border border-slate-300 rounded overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 border-b border-slate-300 font-mono text-[11px] text-slate-700">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Item Description &amp; Serial No</th>
                  <th className="py-2.5 px-3">Warranty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {selectedInvoice.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      {item.serialNumber && (
                        <div className="font-mono text-[11px] text-slate-500">
                          Serial: {item.serialNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-700">{item.warranty}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatINR(item.unitPrice)}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {formatINR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Calculations Summary */}
          <div className="flex justify-end text-xs">
            <div className="w-64 space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span>{formatINR(selectedInvoice.subtotal)}</span>
              </div>
              {selectedInvoice.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Special Discount:</span>
                  <span>- {formatINR(selectedInvoice.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-300 pt-1.5">
                <span>Total Amount:</span>
                <span>{formatINR(selectedInvoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-700 pt-1">
                <span>Amount Received:</span>
                <span className="font-semibold">{formatINR(selectedInvoice.amountReceived)}</span>
              </div>
              <div
                className={`flex justify-between font-bold pt-1 border-t border-slate-200 ${
                  selectedInvoice.balance > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                <span>Balance Due:</span>
                <span>{formatINR(selectedInvoice.balance)}</span>
              </div>
            </div>
          </div>

          {/* Terms & Warranty Declarations */}
          <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500 space-y-1">
            <div className="font-semibold text-slate-700 uppercase">Terms &amp; Warranty Conditions:</div>
            <div>
              1. Warranty covers manufacturing and component defects. Physical breakage, burn marks, liquid spill, or tamper seals void warranty.
            </div>
            <div>
              2. For laptop warranty support, original bill copy must be produced at Arora Laptop Hisar workshop.
            </div>
            <div>
              3. Goods once sold will not be refunded, only repaired or replaced as per warranty policy.
            </div>
          </div>

          {/* Signatures */}
          <div className="pt-10 flex justify-between items-end text-xs">
            <div className="text-center w-48 border-t border-slate-400 pt-1 text-slate-600">
              Customer Signature
            </div>

            <div className="text-center w-56 border-t border-slate-400 pt-1">
              <div className="font-bold text-slate-900">For ARORA LAPTOP HISAR</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Authorized Signatory</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

