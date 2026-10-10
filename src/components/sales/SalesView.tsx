import React, { useState } from 'react';
import {
  ShoppingCart,
  Plus,
  Search,
  Receipt,
  Printer,
  Eye,
  CheckCircle,
  AlertCircle,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate } from '../../utils/formatters';

export const SalesView: React.FC = () => {
  const {
    db,
    setSelectedInvoice,
    setIsNewSaleOpen,
    setActiveTab,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');

  const filteredSales = db.sales.filter((sale) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchInv = sale.invoiceNumber.toLowerCase().includes(q);
    const matchCust = sale.customerName.toLowerCase().includes(q);
    const matchPhone = sale.customerPhone.includes(q);
    const matchItem = sale.items.some(
      i =>
        i.name.toLowerCase().includes(q) ||
        (i.serialNumber && i.serialNumber.toLowerCase().includes(q))
    );
    return matchInv || matchCust || matchPhone || matchItem;
  });

  const totalSalesRevenue = db.sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalReceived = db.sales.reduce((sum, s) => sum + s.amountReceived, 0);
  const totalPendingDues = db.sales.reduce((sum, s) => sum + s.balance, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-amber-600" />
            <span>Retail Sales &amp; POS Ledger</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Machine sales, spare components billing, warranty certificates, and receivables.
          </p>
        </div>

        <button
          onClick={() => setIsNewSaleOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-amber-400 hover:bg-amber-500 rounded transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Sale / Billing</span>
        </button>
      </div>

      {/* KPI ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3.5 rounded-lg border border-[#E2E8F0] shadow-2xs">
        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Gross Sales Revenue</div>
          <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
            {formatINR(totalSalesRevenue)}
          </div>
          <div className="text-[10px] text-slate-400">{db.sales.length} invoices generated</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Collected Cash &amp; Bank</div>
          <div className="text-lg font-mono font-bold text-emerald-800 mt-0.5">
            {formatINR(totalReceived)}
          </div>
          <div className="text-[10px] text-emerald-600 font-medium">100% realized on counter</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Pending Customer Balances</div>
          <div className="text-lg font-mono font-bold text-red-700 mt-0.5">
            {formatINR(totalPendingDues)}
          </div>
          <div className="text-[10px] text-amber-700">Credit recovery in follow-up</div>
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
            placeholder="Search by invoice number (#INV-...), customer name, serial number..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-amber-600 outline-none"
          />
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600 font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Invoice #</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Products &amp; Serial Numbers</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-3 text-right">Received</th>
                <th className="py-2.5 px-3 text-right">Balance</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No sales invoices found.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => setSelectedInvoice(sale)}
                  >
                    <td className="py-3 px-3 font-mono font-bold text-amber-900 whitespace-nowrap">
                      {sale.invoiceNumber}
                    </td>

                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {formatDate(sale.date)}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{sale.customerName}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {sale.customerPhone}
                      </div>
                    </td>

                    <td className="py-3 px-3 max-w-sm">
                      {sale.items.map((item, idx) => (
                        <div key={idx} className="truncate">
                          <span className="font-medium text-slate-800">
                            {item.quantity}x {item.name}
                          </span>
                          {item.serialNumber && (
                            <span className="font-mono text-[10px] text-slate-500 ml-1">
                              [{item.serialNumber}]
                            </span>
                          )}
                        </div>
                      ))}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {formatINR(sale.totalAmount)}
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-emerald-800 whitespace-nowrap">
                      {formatINR(sale.amountReceived)}
                    </td>

                    <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                      {sale.balance > 0 ? (
                        <span className="font-bold text-red-600">
                          {formatINR(sale.balance)}
                        </span>
                      ) : (
                        <span className="text-emerald-700 text-[11px]">Paid</span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {sale.paymentMethod}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedInvoice(sale)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
                        title="Print Invoice"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Print</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
