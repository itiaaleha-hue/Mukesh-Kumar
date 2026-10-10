import React, { useState } from 'react';
import { Receipt, Search, Printer, FileText, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate } from '../../utils/formatters';

export const InvoicesView: React.FC = () => {
  const { db, setSelectedInvoice } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredInvoices = db.sales.filter((sale) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      sale.invoiceNumber.toLowerCase().includes(q) ||
      sale.customerName.toLowerCase().includes(q) ||
      sale.customerPhone.includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-800" />
            <span>Invoices &amp; Billing Records</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Archived tax invoices, customer billing slips, and printable duplicates for Arora Laptop Hisar.
          </p>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-3 border border-[#E2E8F0] rounded-lg">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice number (#INV-...), customer name or phone..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-blue-600 outline-none"
          />
        </div>
      </div>

      {/* Invoices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredInvoices.map((inv) => (
          <div
            key={inv.id}
            className="bg-white border border-[#E2E8F0] p-4 rounded-lg shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {inv.invoiceNumber}
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {formatDate(inv.date)}
                </span>
              </div>

              <div className="mt-3">
                <div className="font-semibold text-slate-900 text-sm">{inv.customerName}</div>
                <div className="text-[11px] font-mono text-slate-500">{inv.customerPhone}</div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 text-xs text-slate-700 space-y-1">
                {inv.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between truncate">
                    <span className="truncate">{it.name}</span>
                    <span className="font-mono text-slate-500 ml-2">x{it.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <div className="font-mono text-base font-bold text-slate-900">
                  {formatINR(inv.totalAmount)}
                </div>
                <div className="text-[10px] font-mono text-slate-400">
                  Mode: {inv.paymentMethod}
                </div>
              </div>

              <button
                onClick={() => setSelectedInvoice(inv)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded transition-colors shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>View &amp; Print</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
