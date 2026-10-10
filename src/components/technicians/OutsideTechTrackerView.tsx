import React, { useState } from 'react';
import {
  Truck,
  AlertTriangle,
  Clock,
  CheckCircle,
  Phone,
  Send,
  RotateCcw,
  Plus,
  Search,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate, formatDateTime, calculateDaysDifference } from '../../utils/formatters';
import { RepairJob } from '../../types';

export const OutsideTechTrackerView: React.FC = () => {
  const {
    db,
    setSelectedRepairId,
    setIsDispatchOpen,
    setIsMarkReturnedOpen,
    setDispatchJobTarget,
    addTechnician,
  } = useApp();

  const [filterState, setFilterState] = useState<'all' | 'active' | 'overdue' | 'returned'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddTech, setShowAddTech] = useState(false);

  // New technician form
  const [techName, setTechName] = useState('');
  const [techPhone, setTechPhone] = useState('');
  const [techSpecialty, setTechSpecialty] = useState('');
  const [techAddress, setTechAddress] = useState('');

  // Collect outside dispatch repair records
  const outsideRepairs = db.repairs.filter(
    r => r.outsideDispatch !== undefined || r.status === 'Sent To Outside Technician'
  );

  const nowMs = Date.now();

  const filteredRepairs = outsideRepairs.filter((repair) => {
    const dispatch = repair.outsideDispatch;
    const isCurrentlyOut = repair.status === 'Sent To Outside Technician';
    const isOverdue =
      isCurrentlyOut &&
      dispatch &&
      new Date(dispatch.expectedReturnDate).getTime() < nowMs;

    if (filterState === 'active' && !isCurrentlyOut) return false;
    if (filterState === 'overdue' && !isOverdue) return false;
    if (filterState === 'returned' && isCurrentlyOut) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchJob = repair.id.toLowerCase().includes(q);
      const matchDevice = `${repair.brand} ${repair.model}`.toLowerCase().includes(q);
      const matchSerial = repair.serialNumber.toLowerCase().includes(q);
      const matchTech = (repair.assignedTechnician || '').toLowerCase().includes(q);
      const matchCustomer = repair.customerName.toLowerCase().includes(q);
      return matchJob || matchDevice || matchSerial || matchTech || matchCustomer;
    }

    return true;
  });

  const handleAddTechSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!techName.trim() || !techPhone.trim()) return;
    addTechnician({
      name: techName,
      phone: techPhone,
      specialty: techSpecialty || 'Motherboard & Hardware Repair',
      address: techAddress || 'Hisar, Haryana',
    });
    setTechName('');
    setTechPhone('');
    setTechSpecialty('');
    setTechAddress('');
    setShowAddTech(false);
  };

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-purple-700" />
            <span>Outside Technician Tracker</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time tracking of jobs dispatched to chip-level, BGA, and specialized external workshops.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddTech(!showAddTech)}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors"
          >
            + Add Outside Tech Contact
          </button>
          <button
            onClick={() => setIsDispatchOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded transition-colors shadow-2xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Dispatch New Device</span>
          </button>
        </div>
      </div>

      {/* Add Tech Modal / Drawer form if open */}
      {showAddTech && (
        <form
          onSubmit={handleAddTechSubmit}
          className="bg-white border border-purple-200 p-4 rounded-lg shadow-sm space-y-3"
        >
          <div className="font-semibold text-xs text-slate-800">
            Register External Workshop / Specialist Contact
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Technician / Workshop Name *
              </label>
              <input
                type="text"
                required
                value={techName}
                onChange={(e) => setTechName(e.target.value)}
                placeholder="e.g. Verma Chip Level Care"
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={techPhone}
                onChange={(e) => setTechPhone(e.target.value)}
                placeholder="e.g. 98120-77665"
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Specialty
              </label>
              <input
                type="text"
                value={techSpecialty}
                onChange={(e) => setTechSpecialty(e.target.value)}
                placeholder="e.g. Motherboard BGA / GPU Reballing"
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Address / Location
              </label>
              <input
                type="text"
                value={techAddress}
                onChange={(e) => setTechAddress(e.target.value)}
                placeholder="e.g. Nehru Complex, Hisar"
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddTech(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded"
            >
              Save Technician
            </button>
          </div>
        </form>
      )}

      {/* Technician Roster Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {db.technicians.map((tech) => (
          <div
            key={tech.id}
            className="bg-white border border-[#E2E8F0] p-3.5 rounded-lg flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-900">{tech.name}</span>
                <span className="font-mono text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                  {tech.activeJobs} Active Jobs
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{tech.phone}</span>
                <span>·</span>
                <span className="truncate">{tech.address}</span>
              </div>
              <div className="text-[11px] text-slate-600 mt-1 font-medium italic">
                {tech.specialty}
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Total Sent: {tech.totalJobsSent}</span>
              <span className="font-mono">
                Pending Due: <strong className="text-red-700">{formatINR(tech.pendingDue)}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 border border-[#E2E8F0] rounded-lg">
        {/* Segmented Filter Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded">
          <button
            onClick={() => setFilterState('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              filterState === 'all'
                ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Logs ({outsideRepairs.length})
          </button>
          <button
            onClick={() => setFilterState('active')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              filterState === 'active'
                ? 'bg-white text-purple-900 shadow-2xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Currently Out ({outsideRepairs.filter(r => r.status === 'Sent To Outside Technician').length})
          </button>
          <button
            onClick={() => setFilterState('overdue')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              filterState === 'overdue'
                ? 'bg-red-700 text-white shadow-2xs font-semibold'
                : 'text-red-700 hover:bg-red-50'
            }`}
          >
            Overdue (
            {
              outsideRepairs.filter(
                r =>
                  r.status === 'Sent To Outside Technician' &&
                  r.outsideDispatch &&
                  new Date(r.outsideDispatch.expectedReturnDate).getTime() < nowMs
              ).length
            }
            )
          </button>
          <button
            onClick={() => setFilterState('returned')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              filterState === 'returned'
                ? 'bg-white text-emerald-900 shadow-2xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Returned Back
          </button>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Job ID, technician, phone, serial..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-purple-600 outline-none"
          />
        </div>
      </div>

      {/* Dispatched Devices Cards / Grid */}
      <div className="space-y-3">
        {filteredRepairs.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] p-8 text-center rounded-lg text-xs text-slate-500">
            No outside technician dispatch records found matching your filters.
          </div>
        ) : (
          filteredRepairs.map((repair) => {
            const dispatch = repair.outsideDispatch;
            const isCurrentlyOut = repair.status === 'Sent To Outside Technician';
            const daysOutside = dispatch
              ? calculateDaysDifference(dispatch.sentDate, dispatch.returnDetails?.returnDate)
              : 0;
            const isOverdue =
              isCurrentlyOut &&
              dispatch &&
              new Date(dispatch.expectedReturnDate).getTime() < nowMs;

            return (
              <div
                key={repair.id}
                className={`bg-white border rounded-lg p-4 transition-all shadow-2xs ${
                  isOverdue
                    ? 'border-2 border-[#DC2626] bg-red-50/15'
                    : isCurrentlyOut
                    ? 'border-purple-300'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Column: Device & Job Info */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {repair.id}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {repair.brand} {repair.model}
                      </h3>
                      <span className="font-mono text-xs text-slate-500">
                        SN: {repair.serialNumber}
                      </span>
                      {isOverdue && (
                        <span className="text-[10px] font-mono font-bold text-white bg-[#DC2626] px-2 py-0.5 rounded flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          OVERDUE BY {calculateDaysDifference(dispatch!.expectedReturnDate)} DAYS
                        </span>
                      )}
                      {!isCurrentlyOut && (
                        <span className="text-[10px] font-mono font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                          RETURNED &amp; {repair.status}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="font-medium text-slate-900">Fault Sent For:</span>{' '}
                      {dispatch?.faultDescription || repair.customerComplaint}
                    </div>

                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                      <span>Customer: <strong>{repair.customerName}</strong> ({repair.customerPhone})</span>
                      <span>·</span>
                      <span>Parts/Accessories Sent: <em>{dispatch?.partsSent || 'Unit only'}</em></span>
                    </div>
                  </div>

                  {/* Middle Column: Technician Metrics & Timeline */}
                  <div className="bg-[#F8FAFC] p-3 rounded border border-slate-200 text-xs space-y-1 min-w-[280px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Assigned Tech:</span>
                      <span className="font-semibold text-purple-900 flex items-center gap-1">
                        {dispatch?.technicianName || repair.assignedTechnician}
                      </span>
                    </div>

                    {dispatch?.technicianPhone && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Tech Phone:</span>
                        <a
                          href={`tel:${dispatch.technicianPhone}`}
                          className="font-mono text-blue-700 hover:underline flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" /> {dispatch.technicianPhone}
                        </a>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Date Sent:</span>
                      <span className="font-mono">
                        {dispatch ? formatDateTime(dispatch.sentDate) : 'N/A'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Promised Return:</span>
                      <span className={`font-mono font-semibold ${isOverdue ? 'text-red-700' : 'text-slate-800'}`}>
                        {dispatch ? formatDateTime(dispatch.expectedReturnDate) : 'N/A'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200">
                      <span className="text-slate-600 font-medium">Days Outside:</span>
                      <span className={`font-mono font-bold px-1.5 py-0.2 rounded ${
                        isOverdue ? 'bg-red-100 text-red-800' : 'bg-purple-100 text-purple-900'
                      }`}>
                        {daysOutside} Days
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Financials & Action Buttons */}
                  <div className="flex flex-col items-start lg:items-end justify-between gap-3 shrink-0">
                    <div className="text-left lg:text-right">
                      <div className="text-[11px] text-slate-500">Tech Charges:</div>
                      <div className="font-mono text-sm font-bold text-slate-900">
                        {dispatch?.returnDetails
                          ? formatINR(dispatch.returnDetails.finalTechnicianCharge)
                          : formatINR(dispatch?.estimatedCharges || 0)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {dispatch?.returnDetails ? 'Finalized Payout' : 'Estimated Cost'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full lg:w-auto">
                      <button
                        onClick={() => setSelectedRepairId(repair.id)}
                        className="px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 border border-slate-300 rounded transition-colors"
                      >
                        View Ticket
                      </button>

                      {isCurrentlyOut && (
                        <button
                          onClick={() => {
                            setDispatchJobTarget(repair);
                            setIsMarkReturnedOpen(true);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors shadow-2xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Mark Returned</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Return Details Summary Banner if Returned */}
                {dispatch?.returnDetails && (
                  <div className="mt-3 pt-3 border-t border-slate-200 bg-emerald-50/50 p-2.5 rounded text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        <strong>Work Done:</strong> {dispatch.returnDetails.workCompleted} ·{' '}
                        <strong>Parts Used:</strong> {dispatch.returnDetails.partsUsed || 'None'} ·{' '}
                        <strong>Condition:</strong> {dispatch.returnDetails.deviceCondition}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-emerald-800">
                      Returned on {formatDateTime(dispatch.returnDetails.returnDate)}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
