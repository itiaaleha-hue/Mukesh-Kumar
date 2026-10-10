import React, { useState } from 'react';
import { X, RotateCcw, CheckCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RepairStatus } from '../../types';

export const MarkReturnedModal: React.FC = () => {
  const {
    isMarkReturnedOpen,
    setIsMarkReturnedOpen,
    dispatchJobTarget,
    setDispatchJobTarget,
    markReturnedFromTechnician,
  } = useApp();

  const [returnDate, setReturnDate] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );
  const [workCompleted, setWorkCompleted] = useState<string>(
    'Motherboard power rail restored; replaced shorted ceramic capacitors & re-soldered charging PWM IC.'
  );
  const [partsUsed, setPartsUsed] = useState<string>('Power IC BQ25700, 2x 10uF 25V Capacitors');
  const [finalTechnicianCharge, setFinalTechnicianCharge] = useState<number>(
    dispatchJobTarget?.outsideDispatch?.estimatedCharges || 1500
  );
  const [deviceCondition, setDeviceCondition] = useState<string>(
    'Tested powering on, display intact, clean condition'
  );
  const [remainingProblem, setRemainingProblem] = useState<string>('None observed');
  const [technicianNotes, setTechnicianNotes] = useState<string>(
    'Passed bench DC power draw check. Needs burn-in testing in shop.'
  );
  const [nextStatus, setNextStatus] = useState<RepairStatus>('Testing');

  if (!isMarkReturnedOpen || !dispatchJobTarget) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    markReturnedFromTechnician(
      dispatchJobTarget.id,
      {
        returnDate: new Date(returnDate).toISOString(),
        workCompleted,
        partsUsed,
        finalTechnicianCharge: Number(finalTechnicianCharge) || 0,
        deviceCondition,
        remainingProblem,
        technicianNotes,
      },
      nextStatus
    );

    setIsMarkReturnedOpen(false);
    setDispatchJobTarget(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-emerald-50 border-b border-emerald-200">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-emerald-800" />
            <h2 className="text-sm font-display font-bold text-emerald-950">
              Record Return from Outside Technician
            </h2>
          </div>
          <button
            onClick={() => {
              setIsMarkReturnedOpen(false);
              setDispatchJobTarget(null);
            }}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Job Information Header */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs flex items-center justify-between">
          <div>
            <span className="font-mono font-bold text-blue-900">{dispatchJobTarget.id}</span>{' '}
            <span className="font-medium text-slate-800">
              {dispatchJobTarget.brand} {dispatchJobTarget.model}
            </span>
          </div>
          <div className="text-slate-500 font-mono text-[11px]">
            Tech: {dispatchJobTarget.outsideDispatch?.technicianName || dispatchJobTarget.assignedTechnician}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
          {/* Return Date/Time & Final Charge */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Return Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                required
                className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Final Technician Charge (₹) *
              </label>
              <input
                type="number"
                min="0"
                value={finalTechnicianCharge}
                onChange={(e) => setFinalTechnicianCharge(Number(e.target.value))}
                required
                className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none font-mono font-bold text-slate-900"
              />
            </div>
          </div>

          {/* Work Completed */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Work Completed by Technician *
            </label>
            <textarea
              rows={2}
              required
              value={workCompleted}
              onChange={(e) => setWorkCompleted(e.target.value)}
              placeholder="Detailed description of repair done..."
              className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none"
            />
          </div>

          {/* Parts Used */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Parts / Components Replaced by Technician
            </label>
            <input
              type="text"
              value={partsUsed}
              onChange={(e) => setPartsUsed(e.target.value)}
              placeholder="e.g. Power IC, Mosfet, BIOS EEPROM chip, GPU reball flux..."
              className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none"
            />
          </div>

          {/* Device Condition & Remaining Problem */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Device Condition on Intake *
              </label>
              <input
                type="text"
                required
                value={deviceCondition}
                onChange={(e) => setDeviceCondition(e.target.value)}
                placeholder="e.g. Clean, all screws intact, no scratches..."
                className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Remaining Problem / Residual Defect
              </label>
              <input
                type="text"
                value={remainingProblem}
                onChange={(e) => setRemainingProblem(e.target.value)}
                placeholder="e.g. None, or battery not holding backup..."
                className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none"
              />
            </div>
          </div>

          {/* Next Repair Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Automatically Move Ticket To *
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as RepairStatus)}
                className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none font-semibold text-slate-800"
              >
                <option value="Testing">Testing (In-Shop Bench Testing)</option>
                <option value="Returned">Returned (Awaiting Inspection)</option>
                <option value="Ready For Delivery">Ready For Delivery (Counter Ready)</option>
                <option value="Repair In Shop">Repair In Shop (Secondary Work)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Technician / Workshop Notes
              </label>
              <input
                type="text"
                value={technicianNotes}
                onChange={(e) => setTechnicianNotes(e.target.value)}
                placeholder="Remarks from external technician"
                className="w-full p-2 border border-slate-300 rounded focus:border-emerald-600 outline-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setIsMarkReturnedOpen(false);
                setDispatchJobTarget(null);
              }}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded shadow-xs"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Record Return &amp; Move to {nextStatus}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
