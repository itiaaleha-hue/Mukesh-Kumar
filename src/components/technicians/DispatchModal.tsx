import React, { useState } from 'react';
import { X, Send, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RepairJob } from '../../types';

export const DispatchModal: React.FC = () => {
  const {
    db,
    isDispatchOpen,
    setIsDispatchOpen,
    dispatchJobTarget,
    setDispatchJobTarget,
    dispatchToTechnician,
  } = useApp();

  // Eligible jobs: jobs that are not already Delivered, Cancelled, or with Outside Tech
  const eligibleJobs = db.repairs.filter(
    r => r.status !== 'Delivered' && r.status !== 'Cancelled' && r.status !== 'Sent To Outside Technician'
  );

  const [selectedJobId, setSelectedJobId] = useState<string>(
    dispatchJobTarget?.id || eligibleJobs[0]?.id || ''
  );

  const [selectedTechName, setSelectedTechName] = useState<string>(
    db.technicians[0]?.name || 'Verma Chip Level Care'
  );
  const [techPhone, setTechPhone] = useState<string>(
    db.technicians[0]?.phone || '98120-77665'
  );

  const targetJob = db.repairs.find(r => r.id === (dispatchJobTarget?.id || selectedJobId));

  const [faultDescription, setFaultDescription] = useState<string>(
    targetJob?.customerComplaint || 'Chip level motherboard / BGA inspection'
  );
  const [sentDate, setSentDate] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );
  const [expectedReturnDate, setExpectedReturnDate] = useState<string>(
    new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16)
  );
  const [partsSent, setPartsSent] = useState<string>('Motherboard with RAM & Power Brick');
  const [estimatedCharges, setEstimatedCharges] = useState<number>(1500);
  const [notes, setNotes] = useState<string>('');

  if (!isDispatchOpen) return null;

  const handleTechChange = (name: string) => {
    setSelectedTechName(name);
    const tech = db.technicians.find(t => t.name === name);
    if (tech) {
      setTechPhone(tech.phone);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const jobId = dispatchJobTarget?.id || selectedJobId;
    if (!jobId) return;

    dispatchToTechnician(jobId, {
      technicianName: selectedTechName,
      technicianPhone: techPhone,
      faultDescription,
      sentDate: new Date(sentDate).toISOString(),
      expectedReturnDate: new Date(expectedReturnDate).toISOString(),
      partsSent,
      estimatedCharges: Number(estimatedCharges) || 0,
      notes,
    });

    setIsDispatchOpen(false);
    setDispatchJobTarget(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#F8FAFC] border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-purple-700" />
            <h2 className="text-sm font-display font-bold text-slate-900">
              Dispatch Device to Outside Technician
            </h2>
          </div>
          <button
            onClick={() => {
              setIsDispatchOpen(false);
              setDispatchJobTarget(null);
            }}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
          {/* Target Job Selection */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Select Repair Job Ticket *
            </label>
            {dispatchJobTarget ? (
              <div className="p-2.5 bg-blue-50 border border-blue-200 rounded flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-blue-900">{dispatchJobTarget.id}</span>{' '}
                  <span className="font-medium text-slate-800">
                    {dispatchJobTarget.brand} {dispatchJobTarget.model}
                  </span>
                  <div className="text-[11px] text-slate-500">
                    SN: {dispatchJobTarget.serialNumber} · Customer: {dispatchJobTarget.customerName}
                  </div>
                </div>
              </div>
            ) : (
              <select
                value={selectedJobId}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  const found = db.repairs.find(r => r.id === e.target.value);
                  if (found) {
                    setFaultDescription(found.customerComplaint);
                  }
                }}
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              >
                {eligibleJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.id} - {j.brand} {j.model} ({j.customerName}) [{j.status}]
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Technician Selection & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Technician / Lab *
              </label>
              <select
                value={selectedTechName}
                onChange={(e) => handleTechChange(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              >
                {db.technicians.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Technician Phone *
              </label>
              <input
                type="text"
                value={techPhone}
                onChange={(e) => setTechPhone(e.target.value)}
                required
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>
          </div>

          {/* Fault Description Sent For */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Fault Description for Technician *
            </label>
            <textarea
              rows={2}
              required
              value={faultDescription}
              onChange={(e) => setFaultDescription(e.target.value)}
              placeholder="e.g. 19V short to ground, BGA GPU reballing, broken hinge screw sockets..."
              className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
            />
          </div>

          {/* Parts / Accessories Sent */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Parts / Accessories Sent Along *
            </label>
            <input
              type="text"
              required
              value={partsSent}
              onChange={(e) => setPartsSent(e.target.value)}
              placeholder="e.g. Bare Motherboard, Charger, Touch Panel, LVDS Cable..."
              className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
            />
          </div>

          {/* Dates & Cost */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Date / Time Sent
              </label>
              <input
                type="datetime-local"
                value={sentDate}
                onChange={(e) => setSentDate(e.target.value)}
                required
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Expected Return Date *
              </label>
              <input
                type="datetime-local"
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
                required
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Estimated Charges (₹)
              </label>
              <input
                type="number"
                min="0"
                value={estimatedCharges}
                onChange={(e) => setEstimatedCharges(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none font-mono"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Workshop Internal Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Customer requested urgent update by tomorrow evening"
              className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setIsDispatchOpen(false);
                setDispatchJobTarget(null);
              }}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Confirm Dispatch</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
