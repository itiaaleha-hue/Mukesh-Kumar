import React from 'react';
import {
  Bell,
  AlertTriangle,
  Clock,
  CreditCard,
  Boxes,
  ShieldAlert,
  Truck,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate, calculateDaysDifference } from '../../utils/formatters';

export const AlertsView: React.FC = () => {
  const {
    alerts,
    setSelectedRepairId,
    setSelectedDeviceId,
    setActiveTab,
    setIsMarkReturnedOpen,
    setDispatchJobTarget,
  } = useApp();

  const totalCriticalAlerts =
    alerts.overdueRepairs.length +
    alerts.overdueTechnicians.length +
    alerts.pendingCustomerPayments.length +
    alerts.lowStock.length +
    alerts.expiringWarranties.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-red-600" />
          <span>Operational Alerts &amp; Due Deadlines</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Priority notifications: delayed outside technicians, overdue customer deliveries, credit collections, and low stock warnings.
        </p>
      </div>

      {totalCriticalAlerts === 0 ? (
        <div className="bg-emerald-50 border border-emerald-300 p-8 text-center rounded-lg">
          <div className="text-emerald-900 font-bold text-sm">All Systems Clear</div>
          <div className="text-xs text-emerald-700 mt-1">
            No overdue technician devices, delayed deliveries, or critical stock alerts at this moment.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Overdue Technician Returns */}
          <div className="bg-white border-2 border-red-400 rounded-lg p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-red-100">
              <h2 className="text-sm font-semibold text-red-950 flex items-center gap-2">
                <Truck className="w-4 h-4 text-red-600" />
                <span>Overdue Outside Technicians ({alerts.overdueTechnicians.length})</span>
              </h2>
              <button
                onClick={() => setActiveTab('technicians')}
                className="text-xs text-red-700 font-semibold hover:underline"
              >
                Track All
              </button>
            </div>

            <div className="space-y-2">
              {alerts.overdueTechnicians.length === 0 ? (
                <div className="text-xs text-slate-400 py-3 text-center">
                  All outside technicians are on track.
                </div>
              ) : (
                alerts.overdueTechnicians.map((repair) => {
                  const dispatch = repair.outsideDispatch;
                  const daysLate = dispatch
                    ? calculateDaysDifference(dispatch.expectedReturnDate)
                    : 0;

                  return (
                    <div
                      key={repair.id}
                      className="p-3 bg-red-50/60 rounded border border-red-200 text-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-red-900">{repair.id}</span>
                          <span className="font-semibold text-slate-900">
                            {repair.brand} {repair.model}
                          </span>
                        </div>
                        <div className="text-slate-600 mt-0.5">
                          Tech: <strong>{dispatch?.technicianName}</strong> ({dispatch?.technicianPhone})
                        </div>
                        <div className="font-mono text-red-700 font-bold text-[11px] mt-0.5">
                          Promised: {formatDate(dispatch?.expectedReturnDate || '')} · {daysLate} days overdue!
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setDispatchJobTarget(repair);
                          setIsMarkReturnedOpen(true);
                        }}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded shadow-2xs whitespace-nowrap"
                      >
                        Mark Returned
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 2. Overdue Customer Repair Deliveries */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Overdue Repair Deliveries ({alerts.overdueRepairs.length})</span>
              </h2>
              <button
                onClick={() => setActiveTab('repairs')}
                className="text-xs text-blue-700 font-medium hover:underline"
              >
                Open Queue
              </button>
            </div>

            <div className="space-y-2">
              {alerts.overdueRepairs.length === 0 ? (
                <div className="text-xs text-slate-400 py-3 text-center">
                  No repair jobs past promised delivery date.
                </div>
              ) : (
                alerts.overdueRepairs.map((repair) => (
                  <div
                    key={repair.id}
                    onClick={() => {
                      setSelectedRepairId(repair.id);
                      setActiveTab('repairs');
                    }}
                    className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded border border-slate-200 cursor-pointer text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-900">{repair.id}</span>
                        <span className="font-semibold text-slate-900">
                          {repair.brand} {repair.model}
                        </span>
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        Customer: {repair.customerName} ({repair.customerPhone})
                      </div>
                      <div className="text-red-700 font-mono text-[11px] font-semibold mt-0.5">
                        Target Date: {formatDate(repair.expectedDeliveryDate)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] uppercase font-mono px-2 py-0.5 bg-amber-100 text-amber-900 rounded font-bold">
                        {repair.status}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 3. Pending Customer Balances */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-700" />
                <span>Pending Receivables ({alerts.pendingCustomerPayments.length})</span>
              </h2>
              <button
                onClick={() => setActiveTab('payments')}
                className="text-xs text-blue-700 font-medium hover:underline"
              >
                Collections
              </button>
            </div>

            <div className="space-y-2">
              {alerts.pendingCustomerPayments.slice(0, 5).map((p, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 rounded border border-slate-200 text-xs flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{p.customer.name}</div>
                    <div className="text-slate-500 text-[11px]">{p.reference}</div>
                    <div className="text-slate-500 font-mono text-[11px]">Tel: {p.customer.phone}</div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-bold text-red-700 text-sm">
                      {formatINR(p.balance)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Critical Stock Shortage */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Boxes className="w-4 h-4 text-amber-600" />
                <span>Low Inventory Stock ({alerts.lowStock.length})</span>
              </h2>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs text-blue-700 font-medium hover:underline"
              >
                Stock Reorder
              </button>
            </div>

            <div className="space-y-2">
              {alerts.lowStock.length === 0 ? (
                <div className="text-xs text-slate-400 py-3 text-center">
                  All parts and laptops have adequate shelf buffer.
                </div>
              ) : (
                alerts.lowStock.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-slate-50 rounded border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {item.brand} {item.model}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Category: {item.category} · Min Buffer: {item.minStockAlert}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">
                        {item.quantity} In Stock
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
