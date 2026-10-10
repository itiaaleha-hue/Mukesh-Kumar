import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Wrench, User, Boxes, Receipt, Truck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR, formatDate } from '../utils/formatters';

export const GlobalSearchModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const {
    db,
    setSelectedRepairId,
    setSelectedDeviceId,
    setSelectedInvoice,
    setActiveTab,
  } = useApp();

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          // Open handled by parent or toggle
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const matchedRepairs = q
    ? db.repairs.filter(
        r =>
          r.id.toLowerCase().includes(q) ||
          r.serialNumber.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.customerPhone.includes(q) ||
          r.brand.toLowerCase().includes(q) ||
          r.model.toLowerCase().includes(q) ||
          (r.assignedTechnician && r.assignedTechnician.toLowerCase().includes(q))
      )
    : [];

  const matchedCustomers = q
    ? db.customers.filter(
        c =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.email && c.email.toLowerCase().includes(q))
      )
    : [];

  const matchedInventory = q
    ? db.inventory.filter(
        i =>
          i.brand.toLowerCase().includes(q) ||
          i.model.toLowerCase().includes(q) ||
          (i.serialNumber && i.serialNumber.toLowerCase().includes(q)) ||
          i.category.toLowerCase().includes(q)
      )
    : [];

  const matchedSales = q
    ? db.sales.filter(
        s =>
          s.invoiceNumber.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.customerPhone.includes(q)
      )
    : [];

  const totalResults =
    matchedRepairs.length + matchedCustomers.length + matchedInventory.length + matchedSales.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-slate-200 gap-3">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Job ID (#ALH-...), Serial No, Customer Name/Phone, Model, Tech..."
            className="w-full text-sm outline-none text-slate-900 placeholder:text-slate-400"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-xs font-mono bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-slate-600"
          >
            ESC
          </button>
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!q && (
            <div className="py-8 text-center text-xs text-slate-400">
              Type at least one character to search jobs, devices, customers, inventory and invoices.
            </div>
          )}

          {q && totalResults === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              No matching records found for "{query}". Check spelling or try searching by phone number.
            </div>
          )}

          {/* Repair Jobs Results */}
          {matchedRepairs.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-blue-600" />
                <span>Repair Tickets ({matchedRepairs.length})</span>
              </div>
              <div className="space-y-1.5">
                {matchedRepairs.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      setSelectedRepairId(r.id);
                      setActiveTab('repairs');
                      onClose();
                    }}
                    className="p-2.5 rounded border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-800">{r.id}</span>
                        <span className="font-semibold text-slate-900">
                          {r.brand} {r.model}
                        </span>
                        <span className="font-mono text-slate-500">SN: {r.serialNumber}</span>
                      </div>
                      <div className="text-slate-600 text-[11px] mt-0.5">
                        Customer: <span className="font-medium text-slate-800">{r.customerName}</span> ({r.customerPhone}) · Status: <span className="font-semibold">{r.status}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-semibold text-slate-900">
                        {formatINR(r.estimatedCost)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Bal: {formatINR(r.remainingAmount)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Customers Results */}
          {matchedCustomers.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-600" />
                <span>Customers ({matchedCustomers.length})</span>
              </div>
              <div className="space-y-1.5">
                {matchedCustomers.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveTab('customers');
                      onClose();
                    }}
                    className="p-2.5 rounded border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-slate-500 text-[11px]">
                        Phone: {c.phone} {c.address && `· ${c.address}`}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inventory Results */}
          {matchedInventory.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5 text-purple-600" />
                <span>Inventory Items ({matchedInventory.length})</span>
              </div>
              <div className="space-y-1.5">
                {matchedInventory.map((i) => (
                  <div
                    key={i.id}
                    onClick={() => {
                      setActiveTab('inventory');
                      onClose();
                    }}
                    className="p-2.5 rounded border border-slate-200 hover:border-purple-400 hover:bg-purple-50/50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {i.brand} {i.model}
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Category: {i.category} {i.serialNumber && `· Serial: ${i.serialNumber}`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-semibold text-slate-900">
                        {formatINR(i.salePrice)}
                      </div>
                      <div className="text-[10px] text-slate-500">Qty: {i.quantity}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sales Invoices Results */}
          {matchedSales.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-amber-600" />
                <span>Sales Invoices ({matchedSales.length})</span>
              </div>
              <div className="space-y-1.5">
                {matchedSales.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedInvoice(s);
                      setActiveTab('invoices');
                      onClose();
                    }}
                    className="p-2.5 rounded border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <div className="font-mono font-semibold text-amber-900">{s.invoiceNumber}</div>
                      <div className="text-slate-600 text-[11px]">
                        Customer: {s.customerName} ({s.customerPhone}) · Date: {formatDate(s.date)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-semibold text-slate-900">
                        {formatINR(s.totalAmount)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {s.balance > 0 ? `Bal: ${formatINR(s.balance)}` : 'Fully Paid'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
