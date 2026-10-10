import React, { useState } from 'react';
import {
  X,
  Printer,
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  Cpu,
  Truck,
  IndianRupee,
  Plus,
  Send,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RepairStatus, PaymentMethod } from '../../types';
import {
  formatINR,
  formatDate,
  formatDateTime,
  getStatusStyle,
  calculateDaysDifference,
} from '../../utils/formatters';

export const RepairDetailModal: React.FC = () => {
  const {
    db,
    selectedRepairId,
    setSelectedRepairId,
    setSelectedDeviceId,
    setActiveTab,
    updateRepairStatus,
    updateRepairJob,
    addPayment,
    setDispatchJobTarget,
    setIsDispatchOpen,
    setIsMarkReturnedOpen,
  } = useApp();

  const [activeTabSub, setActiveTabSub] = useState<'details' | 'history' | 'parts' | 'payment'>('details');

  // Payment form states
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash');
  const [payNote, setPayNote] = useState<string>('');

  // Parts form state
  const [partName, setPartName] = useState<string>('');
  const [partCost, setPartCost] = useState<number>(0);

  if (!selectedRepairId) return null;

  const job = db.repairs.find(r => r.id === selectedRepairId);
  if (!job) return null;

  const statusStyle = getStatusStyle(job.status);
  const daysInShop = calculateDaysDifference(job.receivedDate, job.deliveredDate);

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (payAmount <= 0) return;

    addPayment({
      type: 'Customer Repair',
      partyName: job.customerName,
      partyPhone: job.customerPhone,
      referenceId: job.id,
      amount: payAmount,
      method: payMethod,
      status: payAmount >= job.remainingAmount ? 'Completed' : 'Partial',
      notes: payNote || `Repair settlement for ${job.id}`,
    });

    setPayAmount(0);
    setPayNote('');
  };

  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partName.trim()) return;

    const newPart = {
      name: partName.trim(),
      cost: Number(partCost) || 0,
      quantity: 1,
    };

    const updatedJob = {
      ...job,
      partsUsed: [...job.partsUsed, newPart],
    };

    updateRepairJob(updatedJob, `Added component: ${newPart.name} (Cost: ₹${newPart.cost})`);
    setPartName('');
    setPartCost(0);
  };

  const handlePrint = () => {
    try {
      if (typeof window !== 'undefined') {
        window.focus();
        window.print();
      }
    } catch (err) {
      console.warn('Job sheet print error:', err);
    }
  };

  return (
    <div className="job-card-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="job-card-modal-card bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-4xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded border border-blue-200">
              {job.id}
            </span>
            <div>
              <h2 className="text-base font-display font-bold text-slate-900">
                {job.brand} {job.model}
              </h2>
              <div className="text-[11px] font-mono text-slate-500">
                Serial No: <strong className="text-slate-800">{job.serialNumber}</strong> · Received: {formatDate(job.receivedDate)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors"
              title="Print Job Sheet / Receipt"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sheet</span>
            </button>
            <button
              onClick={() => setSelectedRepairId(null)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Transition Ribbon */}
        <div className="px-5 py-2.5 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Status:</span>
            <select
              value={job.status}
              onChange={(e) => updateRepairStatus(job.id, e.target.value as RepairStatus)}
              className={`font-mono font-bold px-2.5 py-1 rounded border uppercase ${statusStyle.bg} outline-none cursor-pointer`}
            >
              <option value="Received">Received</option>
              <option value="Diagnosis">Diagnosis</option>
              <option value="Repair In Shop">Repair In Shop</option>
              <option value="Waiting For Parts">Waiting For Parts</option>
              <option value="Sent To Outside Technician">Sent To Outside Technician</option>
              <option value="Returned">Returned</option>
              <option value="Testing">Testing</option>
              <option value="Ready For Delivery">Ready For Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">Bench Location:</span>
            <span className="font-semibold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
              {job.currentLocation}
            </span>
          </div>

          {/* Quick Outside Tech Buttons */}
          {job.status === 'Sent To Outside Technician' ? (
            <button
              onClick={() => {
                setDispatchJobTarget(job);
                setIsMarkReturnedOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-semibold text-xs shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Mark Returned</span>
            </button>
          ) : job.status !== 'Delivered' && job.status !== 'Cancelled' ? (
            <button
              onClick={() => {
                setDispatchJobTarget(job);
                setIsDispatchOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1 bg-purple-700 hover:bg-purple-800 text-white rounded font-semibold text-xs shadow-2xs"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Dispatch to Tech</span>
            </button>
          ) : null}
        </div>

        {/* Modal Tab Headers */}
        <div className="flex items-center border-b border-slate-200 px-5 bg-white text-xs">
          <button
            onClick={() => setActiveTabSub('details')}
            className={`py-2.5 px-3 font-medium border-b-2 transition-colors ${
              activeTabSub === 'details'
                ? 'border-blue-700 text-blue-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Diagnostics &amp; Hardware
          </button>
          <button
            onClick={() => setActiveTabSub('history')}
            className={`py-2.5 px-3 font-medium border-b-2 transition-colors ${
              activeTabSub === 'history'
                ? 'border-blue-700 text-blue-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Audit History Timeline ({job.history.length})
          </button>
          <button
            onClick={() => setActiveTabSub('parts')}
            className={`py-2.5 px-3 font-medium border-b-2 transition-colors ${
              activeTabSub === 'parts'
                ? 'border-blue-700 text-blue-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Components &amp; Parts ({job.partsUsed.length})
          </button>
          <button
            onClick={() => setActiveTabSub('payment')}
            className={`py-2.5 px-3 font-medium border-b-2 transition-colors ${
              activeTabSub === 'payment'
                ? 'border-blue-700 text-blue-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Payment Settlement
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          {activeTabSub === 'details' && (
            <div className="space-y-4">
              {/* Customer & Delivery Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] p-3.5 rounded border border-slate-200">
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">Customer</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{job.customerName}</div>
                  <div className="text-slate-500 font-mono mt-0.5">{job.customerPhone}</div>
                </div>

                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">Promised Delivery</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {formatDateTime(job.expectedDeliveryDate)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {daysInShop} days elapsed on bench
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">Financial Summary</div>
                  <div className="font-mono text-sm font-bold text-slate-900 mt-0.5">
                    Est: {formatINR(job.estimatedCost)}
                  </div>
                  <div className="font-mono text-[11px] text-amber-800">
                    Advance: {formatINR(job.advancePayment)} · Bal: {formatINR(job.remainingAmount)}
                  </div>
                </div>
              </div>

              {/* Complaint & Technical Diagnosis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-white border border-slate-200 rounded">
                  <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-1">
                    Customer Reported Complaint
                  </div>
                  <div className="text-slate-800 leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-100">
                    {job.customerComplaint}
                  </div>
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded">
                  <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-1">
                    Bench Technician Diagnosis
                  </div>
                  <div className="text-slate-800 leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-100">
                    {job.diagnosis}
                  </div>
                </div>
              </div>

              {/* Physical Condition & Accessories */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-white border border-slate-200 rounded">
                  <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-1">
                    Physical Intake Condition
                  </div>
                  <div className="text-slate-700">{job.physicalCondition}</div>
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded">
                  <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-1">
                    Accessories Received
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {job.accessoriesReceived.length > 0 ? (
                      job.accessoriesReceived.map((acc, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] border border-slate-200"
                        >
                          {acc}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">None (Device only)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Outside Dispatch Status if applicable */}
              {job.outsideDispatch && (
                <div className="p-3.5 bg-purple-50/50 border border-purple-200 rounded">
                  <div className="font-semibold text-purple-950 flex items-center justify-between">
                    <span>Outside Dispatch Log ({job.outsideDispatch.id})</span>
                    <span className="font-mono text-[11px] text-purple-800">
                      Status: {job.outsideDispatch.status}
                    </span>
                  </div>
                  <div className="mt-2 text-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div>Technician: <strong>{job.outsideDispatch.technicianName}</strong></div>
                    <div>Phone: {job.outsideDispatch.technicianPhone}</div>
                    <div>Sent: {formatDateTime(job.outsideDispatch.sentDate)}</div>
                  </div>
                  {job.outsideDispatch.returnDetails && (
                    <div className="mt-2 pt-2 border-t border-purple-200 text-[11px] text-purple-900">
                      <strong>Work Done:</strong> {job.outsideDispatch.returnDetails.workCompleted} |{' '}
                      <strong>Final Charge:</strong> {formatINR(job.outsideDispatch.returnDetails.finalTechnicianCharge)}
                    </div>
                  )}
                </div>
              )}

              {/* Permanent Device Profile Link */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => {
                    setSelectedDeviceId(job.serialNumber);
                    setActiveTab('device-profile');
                    setSelectedRepairId(null);
                  }}
                  className="text-xs text-blue-700 hover:underline font-semibold flex items-center gap-1"
                >
                  View Permanent Lifetime Device Profile for SN: {job.serialNumber} →
                </button>
              </div>
            </div>
          )}

          {activeTabSub === 'history' && (
            <div className="space-y-3">
              <div className="text-[11px] font-mono text-slate-500 uppercase">
                Complete Chronological Audit Log
              </div>
              <div className="relative pl-6 border-l-2 border-slate-200 space-y-4">
                {job.history.map((hist) => (
                  <div key={hist.id} className="relative">
                    <div className="absolute -left-[31px] top-1 w-3 h-3 rounded-full bg-blue-600 border-2 border-white ring-2 ring-blue-100" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{hist.action}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {formatDateTime(hist.timestamp)}
                        </span>
                      </div>
                      <div className="text-slate-600 mt-0.5">{hist.details}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Logged by: {hist.actor}
                        {hist.newStatus && ` · New Status: ${hist.newStatus}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTabSub === 'parts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-slate-800">Components &amp; Spares Installed</div>
                <div className="font-mono text-slate-600">
                  Total Parts Cost:{' '}
                  <strong>
                    {formatINR(job.partsUsed.reduce((sum, p) => sum + p.cost * p.quantity, 0))}
                  </strong>
                </div>
              </div>

              {/* Parts Table */}
              <div className="border border-slate-200 rounded overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-mono text-[11px]">
                    <tr>
                      <th className="py-2 px-3">Component / Part</th>
                      <th className="py-2 px-3 text-right">Cost (₹)</th>
                      <th className="py-2 px-3 text-right">Qty</th>
                      <th className="py-2 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {job.partsUsed.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-slate-400">
                          No extra spare parts registered on this job ticket yet.
                        </td>
                      </tr>
                    ) : (
                      job.partsUsed.map((p, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3 font-medium text-slate-800">{p.name}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatINR(p.cost)}</td>
                          <td className="py-2 px-3 text-right font-mono">{p.quantity}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {formatINR(p.cost * p.quantity)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add Part Form */}
              <form onSubmit={handleAddPart} className="p-3 bg-slate-50 rounded border border-slate-200 flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                    Component Name
                  </label>
                  <input
                    type="text"
                    required
                    value={partName}
                    onChange={(e) => setPartName(e.target.value)}
                    placeholder="e.g. 512GB Kingston NVMe SSD, BOE 15.6 Panel..."
                    className="w-full p-2 bg-white border border-slate-300 rounded outline-none"
                  />
                </div>
                <div className="w-32">
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                    Unit Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={partCost}
                    onChange={(e) => setPartCost(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-slate-300 rounded font-mono outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded"
                >
                  Add Part
                </button>
              </form>
            </div>
          )}

          {activeTabSub === 'payment' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-[10px] text-slate-500 font-mono uppercase">Estimated Total</div>
                  <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                    {formatINR(job.estimatedCost)}
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded">
                  <div className="text-[10px] text-emerald-800 font-mono uppercase">Amount Paid</div>
                  <div className="text-lg font-bold font-mono text-emerald-900 mt-0.5">
                    {formatINR(job.advancePayment)}
                  </div>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded">
                  <div className="text-[10px] text-amber-800 font-mono uppercase">Balance Due</div>
                  <div className="text-lg font-bold font-mono text-amber-900 mt-0.5">
                    {formatINR(job.remainingAmount)}
                  </div>
                </div>
              </div>

              {/* Record Payment Form */}
              {job.remainingAmount > 0 ? (
                <form
                  onSubmit={handleAddPayment}
                  className="p-4 bg-white border border-slate-200 rounded-lg space-y-3"
                >
                  <div className="font-semibold text-slate-800">Record Customer Payment</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                        Amount to Collect (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={job.remainingAmount}
                        value={payAmount || ''}
                        onChange={(e) => setPayAmount(Number(e.target.value))}
                        placeholder={`Max ${job.remainingAmount}`}
                        className="w-full p-2 border border-slate-300 rounded font-mono outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                        Payment Method *
                      </label>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                        className="w-full p-2 border border-slate-300 rounded outline-none"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI / Google Pay</option>
                        <option value="Card">Card</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                        Notes / Transaction ID
                      </label>
                      <input
                        type="text"
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                        placeholder="e.g. GPay ref 928374..."
                        className="w-full p-2 border border-slate-300 rounded outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPayAmount(job.remainingAmount)}
                      className="px-3 py-1.5 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded font-medium"
                    >
                      Fill Full Balance ({formatINR(job.remainingAmount)})
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded shadow-xs"
                    >
                      Receive Payment
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded text-center text-emerald-900 font-semibold">
                  This repair job is 100% paid in full. No customer dues outstanding.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Printable Hidden Job Card (Active only during window.print) */}
        <div id="printable-job-sheet" className="hidden print:block p-8 bg-white text-black font-sans">
          <div className="border-b-2 border-black pb-4 flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold font-mono">ARORA LAPTOP HISAR</h1>
              <p className="text-xs">Shop No. 14, Computer Market, Near Bus Stand, Hisar, Haryana - 125001</p>
              <p className="text-xs">Tel: +91 98960-12345 / 94160-54321</p>
            </div>
            <div className="text-right">
              <h2 className="text-lg font-bold font-mono">JOB SHEET / REPAIR CARD</h2>
              <p className="text-sm font-mono font-bold">Ticket: {job.id}</p>
              <p className="text-xs">Date: {formatDate(job.receivedDate)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 py-4 border-b border-gray-300 text-xs">
            <div>
              <p><strong>Customer:</strong> {job.customerName}</p>
              <p><strong>Phone:</strong> {job.customerPhone}</p>
            </div>
            <div>
              <p><strong>Device:</strong> {job.brand} {job.model}</p>
              <p><strong>Serial Number:</strong> {job.serialNumber}</p>
              <p><strong>Expected Delivery:</strong> {formatDate(job.expectedDeliveryDate)}</p>
            </div>
          </div>

          <div className="py-4 border-b border-gray-300 text-xs space-y-2">
            <p><strong>Customer Complaint:</strong> {job.customerComplaint}</p>
            <p><strong>Initial Diagnosis:</strong> {job.diagnosis}</p>
            <p><strong>Physical Condition:</strong> {job.physicalCondition}</p>
            <p><strong>Accessories Received:</strong> {job.accessoriesReceived.join(', ') || 'Unit only'}</p>
          </div>

          <div className="py-4 border-b border-gray-300 text-xs flex justify-between">
            <div>
              <p><strong>Estimated Cost:</strong> {formatINR(job.estimatedCost)}</p>
              <p><strong>Advance Received:</strong> {formatINR(job.advancePayment)}</p>
              <p><strong>Balance Remaining:</strong> {formatINR(job.remainingAmount)}</p>
            </div>
            <div className="text-right">
              <p><strong>Warranty on Work:</strong> {job.warrantyDays || 30} Days</p>
            </div>
          </div>

          <div className="pt-12 flex justify-between text-xs">
            <div className="border-t border-black pt-1 w-48 text-center">
              Customer Signature
            </div>
            <div className="border-t border-black pt-1 w-48 text-center">
              Authorized Signatory (Arora Laptop)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
