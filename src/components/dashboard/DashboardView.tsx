import React from 'react';
import {
  Wrench,
  Boxes,
  Truck,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  CreditCard,
  Plus,
  ArrowRight,
  ExternalLink,
  DollarSign,
  Clock,
  UserPlus,
  PackagePlus,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate, calculateDaysDifference, getStatusStyle } from '../../utils/formatters';

export const DashboardView: React.FC = () => {
  const {
    db,
    alerts,
    setActiveTab,
    setSelectedRepairId,
    setSelectedDeviceId,
    setIsNewRepairOpen,
    setIsNewSaleOpen,
    setIsAddStockOpen,
    setIsAddCustomerOpen,
    setIsDispatchOpen,
  } = useApp();

  // Metrics calculation
  const totalStockCount = db.inventory.reduce((sum, item) => sum + item.quantity, 0);
  const totalLaptopsInStock = db.inventory
    .filter(i => i.category === 'Laptop')
    .reduce((sum, item) => sum + item.quantity, 0);

  const activeRepairs = db.repairs.filter(
    r => r.status !== 'Delivered' && r.status !== 'Cancelled'
  );

  const outsideTechRepairs = db.repairs.filter(
    r => r.status === 'Sent To Outside Technician'
  );

  const readyForDeliveryRepairs = db.repairs.filter(
    r => r.status === 'Ready For Delivery'
  );

  // Today's sales (checking local date match)
  const todayDatePrefix = new Date().toISOString().slice(0, 10);
  const todaySales = db.sales.filter(s => s.date.slice(0, 10) === todayDatePrefix);
  const todaySalesAmount = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);

  // Pending customer payments
  const totalPendingPayments = alerts.pendingCustomerPayments.reduce(
    (sum, p) => sum + p.balance,
    0
  );

  // Monthly sales & profit calculation
  const currentMonthPrefix = new Date().toISOString().slice(0, 7);
  const monthlySalesRecords = db.sales.filter(s => s.date.slice(0, 7) === currentMonthPrefix);
  const monthlySalesRevenue = monthlySalesRecords.reduce((sum, s) => sum + s.totalAmount, 0);

  // Completed repair revenue for this month
  const monthlyRepairPayments = db.payments
    .filter(p => (p.type === 'Customer Repair' || p.type === 'Customer Advance') && p.date.slice(0, 7) === currentMonthPrefix)
    .reduce((sum, p) => sum + p.amount, 0);

  // Monthly expenses
  const monthlyExpensesAmount = db.expenses
    .filter(e => e.date.slice(0, 7) === currentMonthPrefix)
    .reduce((sum, e) => sum + e.amount, 0);

  const monthlyGrossRevenue = monthlySalesRevenue + monthlyRepairPayments;
  const estimatedMonthlyProfit = Math.max(0, monthlyGrossRevenue - monthlyExpensesAmount);

  return (
    <div className="space-y-6">
      {/* Top Banner / Triage Notice if Overdue */}
      {alerts.overdueTechnicians.length > 0 && (
        <div className="bg-red-50 border-l-4 border-[#DC2626] p-3.5 rounded flex items-center justify-between text-xs text-red-900 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
            <div>
              <span className="font-bold">CRITICAL OUTSIDE DELAY:</span>{' '}
              {alerts.overdueTechnicians.length} device(s) are past their promised return deadline with outside technicians.
            </div>
          </div>
          <button
            onClick={() => setActiveTab('technicians')}
            className="font-semibold text-red-800 underline hover:text-red-950 flex items-center gap-1 shrink-0 ml-4"
          >
            Review Outside Tracker <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Action Ribbon */}
      <div className="bg-white border border-[#E2E8F0] p-3 rounded-lg shadow-2xs">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2">
          Workshop Quick Dispatch
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <button
            onClick={() => setIsNewRepairOpen(true)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Repair</span>
          </button>

          <button
            onClick={() => setIsNewSaleOpen(true)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-amber-700" />
            <span>New Sale</span>
          </button>

          <button
            onClick={() => setIsAddStockOpen(true)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded transition-colors"
          >
            <PackagePlus className="w-4 h-4 text-slate-600" />
            <span>Add Stock</span>
          </button>

          <button
            onClick={() => setIsAddCustomerOpen(true)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded transition-colors"
          >
            <UserPlus className="w-4 h-4 text-slate-600" />
            <span>Add Customer</span>
          </button>

          <button
            onClick={() => setIsDispatchOpen(true)}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-300 rounded transition-colors"
          >
            <Truck className="w-4 h-4 text-purple-700" />
            <span>Send to Tech</span>
          </button>
        </div>
      </div>

      {/* KPI Stat Grid (8 Cards matching the brief) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. Total Stock */}
        <div
          onClick={() => setActiveTab('inventory')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-blue-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Stock</span>
            <Boxes className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {totalStockCount}
            </span>
            <span className="text-xs text-slate-500 font-medium">units</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {totalLaptopsInStock} Complete Laptops · {totalStockCount - totalLaptopsInStock} Spare Parts
          </div>
        </div>

        {/* 2. Active Repairs */}
        <div
          onClick={() => setActiveTab('repairs')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-blue-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Active Repairs</span>
            <Wrench className="w-4 h-4 text-[#1E40AF]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {activeRepairs.length}
            </span>
            <span className="text-xs text-slate-500 font-medium">in queue</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Bench intake & diagnosis in progress
          </div>
        </div>

        {/* 3. Devices with Outside Tech */}
        <div
          onClick={() => setActiveTab('technicians')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-purple-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Outside Technicians</span>
            <Truck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-purple-900">
              {outsideTechRepairs.length}
            </span>
            <span className="text-xs text-purple-700 font-medium">dispatched</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {alerts.overdueTechnicians.length > 0 ? (
              <span className="text-red-600 font-semibold">{alerts.overdueTechnicians.length} Overdue Return!</span>
            ) : (
              'All within timeline'
            )}
          </div>
        </div>

        {/* 4. Ready For Delivery */}
        <div
          onClick={() => setActiveTab('repairs')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-emerald-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Ready for Delivery</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-emerald-800">
              {readyForDeliveryRepairs.length}
            </span>
            <span className="text-xs text-emerald-700 font-medium">on counter</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Awaiting customer collection
          </div>
        </div>

        {/* 5. Overdue Repairs */}
        <div
          onClick={() => setActiveTab('alerts')}
          className={`bg-white border p-4 rounded-lg cursor-pointer transition-colors shadow-2xs ${
            alerts.overdueRepairs.length > 0 ? 'border-red-300 bg-red-50/30' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Overdue Repairs</span>
            <AlertTriangle className={`w-4 h-4 ${alerts.overdueRepairs.length > 0 ? 'text-red-600' : 'text-slate-400'}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-2xl font-bold font-mono tabular-nums ${alerts.overdueRepairs.length > 0 ? 'text-red-700' : 'text-slate-900'}`}>
              {alerts.overdueRepairs.length}
            </span>
            <span className="text-xs text-slate-500 font-medium">jobs delayed</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Past promised delivery time
          </div>
        </div>

        {/* 6. Today's Sales */}
        <div
          onClick={() => setActiveTab('sales')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-amber-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Today's Sales</span>
            <ShoppingBag className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatINR(todaySalesAmount)}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {todaySales.length} invoice(s) generated today
          </div>
        </div>

        {/* 7. Pending Customer Payments */}
        <div
          onClick={() => setActiveTab('payments')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-red-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Pending Receivables</span>
            <CreditCard className="w-4 h-4 text-orange-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tabular-nums text-orange-800">
              {formatINR(totalPendingPayments)}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {alerts.pendingCustomerPayments.length} customers with balance
          </div>
        </div>

        {/* 8. Monthly Sales & Profit */}
        <div
          onClick={() => setActiveTab('reports')}
          className="bg-white border border-[#E2E8F0] p-4 rounded-lg cursor-pointer hover:border-emerald-400 transition-colors shadow-2xs"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Monthly Revenue & Est. Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-emerald-700">
              {formatINR(monthlyGrossRevenue)}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Net Profit: <span className="font-mono font-semibold text-slate-800">{formatINR(estimatedMonthlyProfit)}</span>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Live Active Repair Queue & Outside Tracker Ticker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Active Repairs List (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-[#F8FAFC]">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#1E40AF]" />
              <h2 className="text-sm font-display font-semibold text-slate-900">
                Active Workshop Repair Queue
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('repairs')}
              className="text-xs text-[#1E40AF] font-medium hover:underline flex items-center gap-1"
            >
              View Full Queue ({activeRepairs.length}) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {activeRepairs.slice(0, 5).map((repair) => {
              const style = getStatusStyle(repair.status);
              const daysIn = calculateDaysDifference(repair.receivedDate);
              const isOverdue = new Date(repair.expectedDeliveryDate).getTime() < Date.now();

              return (
                <div
                  key={repair.id}
                  onClick={() => {
                    setSelectedRepairId(repair.id);
                    setActiveTab('repairs');
                  }}
                  className={`p-3.5 hover:bg-slate-50 cursor-pointer border-l-4 ${style.stripe} transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-900">
                        {repair.id}
                      </span>
                      <span className="text-xs font-semibold text-slate-900">
                        {repair.brand} {repair.model}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        SN: {repair.serialNumber}
                      </span>
                      {isOverdue && (
                        <span className="text-[10px] font-mono font-bold text-red-700 bg-red-100 px-1.5 py-0.5 rounded">
                          OVERDUE
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600 line-clamp-1">
                      <span className="font-medium text-slate-800">Fault:</span> {repair.customerComplaint}
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>Customer: {repair.customerName}</span>
                      <span>·</span>
                      <span>Bench: {repair.currentLocation}</span>
                      <span>·</span>
                      <span className="font-mono">{daysIn}d in shop</span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0 gap-1">
                    <span
                      className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border uppercase ${style.bg}`}
                    >
                      {repair.status}
                    </span>
                    <div className="text-right">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {formatINR(repair.estimatedCost)}
                      </span>
                      {repair.remainingAmount > 0 && (
                        <div className="text-[10px] text-amber-700 font-mono">
                          Due: {formatINR(repair.remainingAmount)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Outside Technicians & Stock Alerts (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Outside Technician Status Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
            <div className="p-3.5 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-purple-700" />
                <h2 className="text-sm font-display font-semibold text-slate-900">
                  Outside Tech Dispatch
                </h2>
              </div>
              <button
                onClick={() => setActiveTab('technicians')}
                className="text-xs text-purple-700 font-medium hover:underline"
              >
                Track All
              </button>
            </div>

            <div className="p-3 divide-y divide-slate-100">
              {outsideTechRepairs.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  No devices currently with outside technicians.
                </div>
              ) : (
                outsideTechRepairs.map((r) => {
                  const dispatch = r.outsideDispatch;
                  const daysOut = dispatch
                    ? calculateDaysDifference(dispatch.sentDate)
                    : 0;
                  const isOverdue = dispatch
                    ? new Date(dispatch.expectedReturnDate).getTime() < Date.now()
                    : false;

                  return (
                    <div
                      key={r.id}
                      onClick={() => {
                        setSelectedRepairId(r.id);
                        setActiveTab('technicians');
                      }}
                      className="py-2.5 first:pt-0 last:pb-0 cursor-pointer hover:bg-slate-50 px-1 rounded transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-purple-900">{r.id}</span>
                        <span
                          className={`font-mono text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                            isOverdue
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {daysOut} Days Outside
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-1">
                        {r.brand} {r.model}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Tech: <span className="text-slate-800 font-medium">{r.assignedTechnician}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Low Stock Warning Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs">
            <div className="p-3.5 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-amber-600" />
                <h2 className="text-sm font-display font-semibold text-slate-900">
                  Critical Stock Alerts
                </h2>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs text-amber-800 font-medium hover:underline"
              >
                Stock Reorder
              </button>
            </div>

            <div className="p-3 divide-y divide-slate-100">
              {alerts.lowStock.length === 0 ? (
                <div className="text-xs text-slate-400 py-3 text-center">
                  All inventory items above threshold.
                </div>
              ) : (
                alerts.lowStock.slice(0, 3).map((item) => (
                  <div key={item.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-slate-900">{item.brand} {item.model}</div>
                      <div className="text-[10px] text-slate-500">
                        {item.category} · Min Alert: {item.minStockAlert}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded text-[11px]">
                        Only {item.quantity} left
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
