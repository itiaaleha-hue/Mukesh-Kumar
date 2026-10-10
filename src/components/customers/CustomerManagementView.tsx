import React, { useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Phone,
  Mail,
  MapPin,
  Wrench,
  Receipt,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { formatINR, formatDate } from '../../utils/formatters';

export const CustomerManagementView: React.FC = () => {
  const {
    db,
    setSelectedRepairId,
    setSelectedInvoice,
    setActiveTab,
    setIsAddCustomerOpen,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(db.customers[0] || null);

  const filteredCustomers = db.customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.address && c.address.toLowerCase().includes(q))
    );
  });

  // Calculate customer metrics
  const getCustomerMetrics = (c: Customer) => {
    const repairs = db.repairs.filter(r => r.customerId === c.id || r.customerPhone === c.phone);
    const sales = db.sales.filter(s => s.customerId === c.id || s.customerPhone === c.phone);

    const repairTotal = repairs.reduce((sum, r) => sum + r.estimatedCost, 0);
    const salesTotal = sales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalSpent = repairTotal + salesTotal;

    const repairDues = repairs.reduce((sum, r) => sum + r.remainingAmount, 0);
    const saleDues = sales.reduce((sum, s) => sum + s.balance, 0);
    const pendingDue = repairDues + saleDues;

    return {
      repairs,
      sales,
      totalSpent,
      pendingDue,
    };
  };

  const activeCustomerMetrics = selectedCustomer ? getCustomerMetrics(selectedCustomer) : null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            <span>Customer Directory &amp; Ledger</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer lifetime records, device ownership, purchases, and outstanding dues.
          </p>
        </div>

        <button
          onClick={() => setIsAddCustomerOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Customer</span>
        </button>
      </div>

      {/* Split layout: Customer list (left) & Selected Customer Ledger (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Customer Directory List (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs flex flex-col h-[750px]">
          {/* Search Bar */}
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, address..."
                className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-emerald-600 outline-none"
              />
            </div>
          </div>

          {/* Customer Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No customers match your search.
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const metrics = getCustomerMetrics(cust);
                const isSelected = selectedCustomer?.id === cust.id;

                return (
                  <div
                    key={cust.id}
                    onClick={() => setSelectedCustomer(cust)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 border-l-4 border-emerald-600'
                        : 'hover:bg-slate-50 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-900">{cust.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">{cust.id}</span>
                    </div>

                    <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{cust.phone}</span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">
                        {metrics.repairs.length} Repairs · {metrics.sales.length} Purchases
                      </span>
                      {metrics.pendingDue > 0 ? (
                        <span className="font-mono font-bold text-red-600">
                          Due: {formatINR(metrics.pendingDue)}
                        </span>
                      ) : (
                        <span className="font-mono text-emerald-700 text-[10px]">No Dues</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Customer Detailed Ledger (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-2xs space-y-6">
          {selectedCustomer && activeCustomerMetrics ? (
            <>
              {/* Header profile banner */}
              <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded">
                      {selectedCustomer.id}
                    </span>
                    <h2 className="text-lg font-display font-bold text-slate-900">
                      {selectedCustomer.name}
                    </h2>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {selectedCustomer.phone}
                    </span>
                    {selectedCustomer.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {selectedCustomer.email}
                      </span>
                    )}
                  </div>
                  {selectedCustomer.address && (
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{selectedCustomer.address}</span>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Lifetime Spent</div>
                  <div className="text-xl font-mono font-bold text-slate-900">
                    {formatINR(activeCustomerMetrics.totalSpent)}
                  </div>
                  {activeCustomerMetrics.pendingDue > 0 && (
                    <div className="text-xs font-mono font-bold text-red-600 mt-0.5">
                      Pending Dues: {formatINR(activeCustomerMetrics.pendingDue)}
                    </div>
                  )}
                </div>
              </div>

              {/* Complete Repair History */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-blue-700" />
                  <span>Repair History ({activeCustomerMetrics.repairs.length})</span>
                </div>
                <div className="space-y-2">
                  {activeCustomerMetrics.repairs.length === 0 ? (
                    <div className="p-3 bg-slate-50 rounded text-xs text-slate-400">
                      No repair jobs registered for this customer.
                    </div>
                  ) : (
                    activeCustomerMetrics.repairs.map((r) => (
                      <div
                        key={r.id}
                        onClick={() => {
                          setSelectedRepairId(r.id);
                          setActiveTab('repairs');
                        }}
                        className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded border border-slate-200 cursor-pointer text-xs transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-900">{r.id}</span>
                            <span className="font-semibold text-slate-900">
                              {r.brand} {r.model}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">
                              SN: {r.serialNumber}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">
                            {r.customerComplaint}
                          </div>
                        </div>

                        <div className="text-right shrink-0 ml-3">
                          <div className="font-mono font-bold text-slate-900">
                            {formatINR(r.estimatedCost)}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {r.status}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Complete Sales & Purchase Invoices */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-amber-700" />
                  <span>Purchase &amp; Invoices ({activeCustomerMetrics.sales.length})</span>
                </div>
                <div className="space-y-2">
                  {activeCustomerMetrics.sales.length === 0 ? (
                    <div className="p-3 bg-slate-50 rounded text-xs text-slate-400">
                      No retail machine or part sales recorded.
                    </div>
                  ) : (
                    activeCustomerMetrics.sales.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          setSelectedInvoice(s);
                          setActiveTab('invoices');
                        }}
                        className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded border border-slate-200 cursor-pointer text-xs transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-amber-900">{s.invoiceNumber}</span>
                            <span className="font-mono text-[10px] text-slate-500">
                              {formatDate(s.date)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            {s.items.map(i => i.name).join(', ')}
                          </div>
                        </div>

                        <div className="text-right shrink-0 ml-3">
                          <div className="font-mono font-bold text-slate-900">
                            {formatINR(s.totalAmount)}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {s.balance > 0 ? `Bal: ${formatINR(s.balance)}` : 'Paid'}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              Select a customer from the left list to view their ledger.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
