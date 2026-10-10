import React, { useState } from 'react';
import {
  Wrench,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Printer,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RepairJob, RepairStatus } from '../../types';
import {
  formatINR,
  formatDate,
  calculateDaysDifference,
  getStatusStyle,
} from '../../utils/formatters';

const STATUS_FILTERS: Array<{ id: string; label: string; countKey?: RepairStatus }> = [
  { id: 'all', label: 'All Jobs' },
  { id: 'Received', label: 'Received' },
  { id: 'Diagnosis', label: 'Diagnosis' },
  { id: 'Repair In Shop', label: 'Repair In Shop' },
  { id: 'Waiting For Parts', label: 'Waiting For Parts' },
  { id: 'Sent To Outside Technician', label: 'Outside Tech' },
  { id: 'Testing', label: 'Testing' },
  { id: 'Ready For Delivery', label: 'Ready For Delivery' },
  { id: 'Delivered', label: 'Delivered' },
];

export const RepairManagementView: React.FC = () => {
  const {
    db,
    selectedRepairId,
    setSelectedRepairId,
    setSelectedDeviceId,
    setActiveTab,
    setIsNewRepairOpen,
    updateRepairStatus,
    setDispatchJobTarget,
    setIsDispatchOpen,
    setIsMarkReturnedOpen,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date' | 'cost' | 'id'>('date');

  const filteredRepairs = db.repairs
    .filter((repair) => {
      if (statusFilter !== 'all' && repair.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = repair.id.toLowerCase().includes(q);
        const matchCustomer = repair.customerName.toLowerCase().includes(q);
        const matchPhone = repair.customerPhone.includes(q);
        const matchDevice = `${repair.brand} ${repair.model}`.toLowerCase().includes(q);
        const matchSerial = repair.serialNumber.toLowerCase().includes(q);
        const matchComplaint = repair.customerComplaint.toLowerCase().includes(q);
        return matchId || matchCustomer || matchPhone || matchDevice || matchSerial || matchComplaint;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'cost') return b.estimatedCost - a.estimatedCost;
      if (sortBy === 'id') return b.id.localeCompare(a.id);
      return new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime();
    });

  return (
    <div className="space-y-4">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#1E40AF]" />
            <span>Repair Management &amp; Queue</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active workbench tickets, diagnostics, parts tracking, and delivery handovers.
          </p>
        </div>

        <button
          onClick={() => setIsNewRepairOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Repair Job</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 border border-[#E2E8F0] rounded-lg space-y-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
          {STATUS_FILTERS.map((tab) => {
            const count =
              tab.id === 'all'
                ? db.repairs.length
                : db.repairs.filter(r => r.status === tab.id).length;
            const isSelected = statusFilter === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#1E40AF] text-white shadow-2xs font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full tabular-nums ${
                    isSelected ? 'bg-blue-800 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Job ID (#ALH-...), customer name, phone, serial..."
              className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-blue-600 outline-none"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 text-[11px]">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="p-1.5 border border-slate-300 rounded text-slate-700 outline-none"
            >
              <option value="date">Received Date (Newest)</option>
              <option value="cost">Estimated Cost (High to Low)</option>
              <option value="id">Job ID</option>
            </select>
          </div>
        </div>
      </div>

      {/* Repairs Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600 text-[11px] font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3">Job ID</th>
                <th className="py-2.5 px-3">Device &amp; Serial</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Complaint / Diagnosis</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Estimate &amp; Bal</th>
                <th className="py-2.5 px-3">Delivery Date</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRepairs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                    No repair tickets found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredRepairs.map((repair) => {
                  const style = getStatusStyle(repair.status);
                  const isOverdue =
                    repair.status !== 'Delivered' &&
                    repair.status !== 'Cancelled' &&
                    new Date(repair.expectedDeliveryDate).getTime() < Date.now();

                  return (
                    <tr
                      key={repair.id}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => setSelectedRepairId(repair.id)}
                    >
                      {/* Job ID */}
                      <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-blue-900">
                        {repair.id}
                      </td>

                      {/* Device & Serial */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {repair.brand} {repair.model}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          SN: {repair.serialNumber}
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{repair.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {repair.customerPhone}
                        </div>
                      </td>

                      {/* Complaint / Diagnosis */}
                      <td className="py-3 px-3 max-w-xs">
                        <div className="text-slate-800 line-clamp-1">{repair.customerComplaint}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1 italic">
                          Diag: {repair.diagnosis}
                        </div>
                      </td>

                      {/* Status Dropdown / Badge */}
                      <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={repair.status}
                          onChange={(e) => updateRepairStatus(repair.id, e.target.value as RepairStatus)}
                          className={`text-[11px] font-mono font-semibold px-2 py-1 rounded border uppercase ${style.bg} outline-none cursor-pointer`}
                        >
                          <option value="Received">Received</option>
                          <option value="Diagnosis">Diagnosis</option>
                          <option value="Repair In Shop">Repair In Shop</option>
                          <option value="Waiting For Parts">Waiting For Parts</option>
                          <option value="Sent To Outside Technician">Sent To Tech</option>
                          <option value="Returned">Returned</option>
                          <option value="Testing">Testing</option>
                          <option value="Ready For Delivery">Ready For Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      {/* Estimate & Balance */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {formatINR(repair.estimatedCost)}
                        </div>
                        {repair.remainingAmount > 0 ? (
                          <div className="text-[11px] font-mono text-amber-700">
                            Due: {formatINR(repair.remainingAmount)}
                          </div>
                        ) : (
                          <div className="text-[10px] text-emerald-700 font-mono">Cleared</div>
                        )}
                      </td>

                      {/* Expected Delivery Date */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className={`font-mono ${isOverdue ? 'text-red-700 font-bold' : 'text-slate-700'}`}>
                          {formatDate(repair.expectedDeliveryDate)}
                        </div>
                        {isOverdue && (
                          <span className="text-[9px] font-mono uppercase bg-red-100 text-red-800 font-bold px-1 py-0.2 rounded">
                            OVERDUE
                          </span>
                        )}
                      </td>

                      {/* Quick Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {repair.status === 'Sent To Outside Technician' ? (
                            <button
                              onClick={() => {
                                setDispatchJobTarget(repair);
                                setIsMarkReturnedOpen(true);
                              }}
                              className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded font-semibold text-[11px]"
                              title="Mark Returned from Tech"
                            >
                              Returned
                            </button>
                          ) : repair.status !== 'Delivered' && repair.status !== 'Cancelled' ? (
                            <button
                              onClick={() => {
                                setDispatchJobTarget(repair);
                                setIsDispatchOpen(true);
                              }}
                              className="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded text-[11px]"
                              title="Send to Outside Technician"
                            >
                              To Tech
                            </button>
                          ) : null}

                          <button
                            onClick={() => setSelectedRepairId(repair.id)}
                            className="p-1 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded"
                            title="Open Job Sheet"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
