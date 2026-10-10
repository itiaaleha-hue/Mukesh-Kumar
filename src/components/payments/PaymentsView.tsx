import React, { useState } from 'react';
import {
  IndianRupee,
  Plus,
  Search,
  Filter,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod } from '../../types';
import { formatINR, formatDate, formatDateTime } from '../../utils/formatters';

export const PaymentsView: React.FC = () => {
  const { db, addPayment } = useApp();

  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [payType, setPayType] = useState<
    'Customer Repair' | 'Customer Sale' | 'Technician Payout' | 'Supplier Payment' | 'Customer Advance'
  >('Customer Repair');
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');

  const filteredPayments = db.payments.filter((pay) => {
    if (filterType !== 'all' && pay.type !== filterType) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchParty = pay.partyName.toLowerCase().includes(q);
      const matchRef = pay.referenceId.toLowerCase().includes(q);
      const matchPhone = (pay.partyPhone || '').includes(q);
      return matchParty || matchRef || matchPhone;
    }
    return true;
  });

  const totalInflow = db.payments
    .filter(p => p.type === 'Customer Repair' || p.type === 'Customer Sale' || p.type === 'Customer Advance')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalOutflow = db.payments
    .filter(p => p.type === 'Technician Payout' || p.type === 'Supplier Payment')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalCustomerReceivables = db.repairs.reduce((sum, r) => sum + r.remainingAmount, 0) +
    db.sales.reduce((sum, s) => sum + s.balance, 0);

  const totalTechDues = db.technicians.reduce((sum, t) => sum + t.pendingDue, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !partyName.trim()) return;

    addPayment({
      type: payType,
      partyName,
      partyPhone,
      referenceId: referenceId || 'DIRECT-COUNTER',
      amount,
      method,
      status: 'Completed',
      notes,
    });

    setPartyName('');
    setPartyPhone('');
    setReferenceId('');
    setAmount(0);
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-emerald-700" />
            <span>Payments &amp; Ledger Settlements</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer collections, technician payouts, vendor settlements, and outstanding balances.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Record Payment</span>
        </button>
      </div>

      {/* KPI Balance Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-3.5 rounded-lg border border-[#E2E8F0] shadow-2xs">
        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Total Customer Inflow</div>
          <div className="text-lg font-mono font-bold text-emerald-800 mt-0.5">
            {formatINR(totalInflow)}
          </div>
          <div className="text-[10px] text-slate-400">Repairs &amp; Counter Sales</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Tech &amp; Supplier Outflow</div>
          <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
            {formatINR(totalOutflow)}
          </div>
          <div className="text-[10px] text-slate-400">Direct payouts settled</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Customer Pending Dues</div>
          <div className="text-lg font-mono font-bold text-amber-700 mt-0.5">
            {formatINR(totalCustomerReceivables)}
          </div>
          <div className="text-[10px] text-amber-600 font-medium">To be collected on delivery</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Technician Pending Dues</div>
          <div className="text-lg font-mono font-bold text-red-700 mt-0.5">
            {formatINR(totalTechDues)}
          </div>
          <div className="text-[10px] text-red-600 font-medium">Payable to outside labs</div>
        </div>
      </div>

      {/* Record Payment Form Modal */}
      {showAddModal && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-emerald-300 p-4 rounded-lg shadow-sm space-y-3.5 text-xs"
        >
          <div className="font-semibold text-xs text-slate-900">
            Record Counter or Ledger Payment Transaction
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Transaction Type *
              </label>
              <select
                value={payType}
                onChange={(e) => setPayType(e.target.value as any)}
                className="w-full p-2 border border-slate-300 rounded outline-none"
              >
                <option value="Customer Repair">Customer Repair Payment</option>
                <option value="Customer Advance">Customer Advance Deposit</option>
                <option value="Customer Sale">Customer Sale Clearance</option>
                <option value="Technician Payout">Technician Payout</option>
                <option value="Supplier Payment">Supplier / Vendor Settlement</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Party / Customer / Tech Name *
              </label>
              <input
                type="text"
                required
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="e.g. Rajesh Bishnoi or Verma Chip Level"
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={partyPhone}
                onChange={(e) => setPartyPhone(e.target.value)}
                placeholder="e.g. 98123-45678"
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Reference ID (Job ID / Inv #)
              </label>
              <input
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. ALH-1041 or INV-2026-089"
                className="w-full p-2 border border-slate-300 rounded outline-none font-mono"
              />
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
                placeholder="Enter amount"
                className="w-full p-2 border border-slate-300 rounded outline-none font-mono font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Payment Mode *
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full p-2 border border-slate-300 rounded outline-none"
              >
                <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                <option value="Cash">Cash at Counter</option>
                <option value="Card">Card Swipe</option>
                <option value="Bank Transfer">NEFT / IMPS Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
              Transaction Notes / Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Remaining balance cleared on counter pickup"
              className="w-full p-2 border border-slate-300 rounded outline-none"
            />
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
              className="px-4 py-1.5 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded shadow-xs"
            >
              Confirm Transaction
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search */}
      <div className="bg-white p-3 border border-[#E2E8F0] rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {['all', 'Customer Repair', 'Customer Sale', 'Customer Advance', 'Technician Payout'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors ${
                filterType === t
                  ? 'bg-emerald-700 text-white font-semibold shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t === 'all' ? 'All Payments' : t}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search party, job ID, phone..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-emerald-600 outline-none"
          />
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600 font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Receipt / ID</th>
                <th className="py-2.5 px-3">Date &amp; Time</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Party Name</th>
                <th className="py-2.5 px-3">Reference</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((p) => {
                const isInflow =
                  p.type === 'Customer Repair' ||
                  p.type === 'Customer Sale' ||
                  p.type === 'Customer Advance';

                return (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                      {p.id}
                    </td>

                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {formatDateTime(p.date)}
                    </td>

                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-semibold ${
                          isInflow
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-purple-50 text-purple-800 border-purple-200'
                        }`}
                      >
                        {p.type}
                      </span>
                    </td>

                    <td className="py-3 px-3 font-medium text-slate-900">
                      {p.partyName}
                      {p.partyPhone && (
                        <span className="text-slate-400 font-mono text-[11px] ml-1">
                          ({p.partyPhone})
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-mono text-blue-900 font-semibold">
                      {p.referenceId}
                    </td>

                    <td className="py-3 px-3 font-mono text-slate-700">
                      {p.method}
                    </td>

                    <td
                      className={`py-3 px-3 text-right font-mono font-bold whitespace-nowrap ${
                        isInflow ? 'text-emerald-800' : 'text-slate-900'
                      }`}
                    >
                      {isInflow ? '+' : '-'} {formatINR(p.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
