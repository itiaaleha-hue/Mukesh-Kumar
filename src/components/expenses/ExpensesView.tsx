import React, { useState } from 'react';
import {
  ReceiptText,
  Plus,
  Search,
  IndianRupee,
  Calendar,
  Building,
  Zap,
  Truck,
  Wrench,
  Coffee,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ExpenseRecord, PaymentMethod } from '../../types';
import { formatINR, formatDate, formatDateTime } from '../../utils/formatters';

const EXPENSE_CATEGORIES = [
  'Rent',
  'Electricity',
  'Parts Purchase',
  'Technician Charges',
  'Transport',
  'Tools & Consumables',
  'Tea & Refreshment',
  'Miscellaneous',
];

export const ExpensesView: React.FC = () => {
  const { db, addExpense } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [category, setCategory] = useState<ExpenseRecord['category']>('Tools & Consumables');
  const [amount, setAmount] = useState<number>(0);
  const [recipient, setRecipient] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState('');

  const filteredExpenses = db.expenses.filter((e) => {
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        e.recipient.toLowerCase().includes(q) ||
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        e.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalExpenses = db.expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !recipient.trim()) return;

    addExpense({
      category,
      amount,
      recipient,
      paymentMethod: method,
      notes,
    });

    setAmount(0);
    setRecipient('');
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <ReceiptText className="w-5 h-5 text-red-700" />
            <span>Workshop Operating Expenses</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Rent, commercial electricity, courier transport, tools, soldering consumables, and refreshments.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Shop Expense</span>
        </button>
      </div>

      {/* Expense KPI banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3.5 rounded-lg border border-[#E2E8F0] shadow-2xs">
        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Total Recorded Expenses</div>
          <div className="text-lg font-mono font-bold text-red-700 mt-0.5">
            {formatINR(totalExpenses)}
          </div>
          <div className="text-[10px] text-slate-400">{db.expenses.length} operating vouchers</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Rent &amp; Utilities</div>
          <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
            {formatINR(
              db.expenses
                .filter(e => e.category === 'Rent' || e.category === 'Electricity')
                .reduce((sum, e) => sum + e.amount, 0)
            )}
          </div>
          <div className="text-[10px] text-slate-400">Fixed shop overheads</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Workshop Consumables &amp; Tech</div>
          <div className="text-lg font-mono font-bold text-purple-900 mt-0.5">
            {formatINR(
              db.expenses
                .filter(e => e.category === 'Tools & Consumables' || e.category === 'Technician Charges')
                .reduce((sum, e) => sum + e.amount, 0)
            )}
          </div>
          <div className="text-[10px] text-slate-400">Bench operations</div>
        </div>
      </div>

      {/* Add Expense Form */}
      {showAddModal && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-300 p-4 rounded-lg shadow-sm space-y-3.5 text-xs"
        >
          <div className="font-semibold text-xs text-slate-900">
            Log New Operational Expense Voucher
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Expense Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full p-2 border border-slate-300 rounded outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Amount (₹) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                placeholder="Amount in Rupees"
                className="w-full p-2 border border-slate-300 rounded outline-none font-mono font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Recipient / Payee *
              </label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. Landlord, Electricity Board, Courier..."
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Payment Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full p-2 border border-slate-300 rounded outline-none"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Notes &amp; Particulars
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. October shop rent or 5 rolls copper wick"
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded shadow-xs"
            >
              Save Expense Voucher
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search */}
      <div className="bg-white p-3 border border-[#E2E8F0] rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {['all', ...EXPENSE_CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors ${
                categoryFilter === c
                  ? 'bg-slate-900 text-white font-semibold shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c === 'all' ? 'All Expenses' : c}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search payee, remarks..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-slate-800 outline-none"
          />
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600 font-mono text-[11px] uppercase tracking-wider">
            <tr>
              <th className="py-2.5 px-3">Voucher #</th>
              <th className="py-2.5 px-3">Date</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Payee / Recipient</th>
              <th className="py-2.5 px-3">Particulars / Notes</th>
              <th className="py-2.5 px-3">Mode</th>
              <th className="py-2.5 px-3 text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredExpenses.map((exp) => (
              <tr key={exp.id} className="hover:bg-slate-50 transition-colors">
                <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                  {exp.id}
                </td>
                <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                  {formatDate(exp.date)}
                </td>
                <td className="py-3 px-3">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-slate-200 bg-slate-100 text-slate-800 uppercase font-semibold">
                    {exp.category}
                  </span>
                </td>
                <td className="py-3 px-3 font-medium text-slate-900">{exp.recipient}</td>
                <td className="py-3 px-3 text-slate-600 max-w-xs truncate">{exp.notes || '-'}</td>
                <td className="py-3 px-3 font-mono text-slate-700">{exp.paymentMethod}</td>
                <td className="py-3 px-3 text-right font-mono font-bold text-red-700 whitespace-nowrap">
                  - {formatINR(exp.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
