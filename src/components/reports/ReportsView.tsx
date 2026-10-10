import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  TrendingUp,
  Wrench,
  ShoppingCart,
  ReceiptText,
  Truck,
  IndianRupee,
  Package,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../utils/formatters';

export const ReportsView: React.FC = () => {
  const { db } = useApp();
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const currentMonthStr = now.toISOString().slice(0, 7);
  const currentYearStr = String(now.getFullYear());

  const sevenDaysAgoMs = now.getTime() - 7 * 86400000;

  // Filter checker
  const isDateInTimeframe = (dateStr: string) => {
    const d = new Date(dateStr);
    if (timeframe === 'daily') {
      return dateStr.slice(0, 10) === todayStr;
    }
    if (timeframe === 'weekly') {
      return d.getTime() >= sevenDaysAgoMs;
    }
    if (timeframe === 'monthly') {
      return dateStr.slice(0, 7) === currentMonthStr;
    }
    if (timeframe === 'yearly') {
      return dateStr.slice(0, 4) === currentYearStr;
    }
    return true;
  };

  // 1. Sales revenue & units
  const salesInPeriod = db.sales.filter(s => isDateInTimeframe(s.date));
  const totalSalesRevenue = salesInPeriod.reduce((sum, s) => sum + s.totalAmount, 0);
  const unitsSold = salesInPeriod.reduce((sum, s) => sum + s.items.reduce((acc, i) => acc + i.quantity, 0), 0);

  // 2. Repair revenue (customer repair payments received in this period)
  const repairPaymentsInPeriod = db.payments
    .filter(p => (p.type === 'Customer Repair' || p.type === 'Customer Advance') && isDateInTimeframe(p.date));
  const totalRepairRevenue = repairPaymentsInPeriod.reduce((sum, p) => sum + p.amount, 0);

  // Delivered repairs count in period
  const repairsCompletedInPeriod = db.repairs.filter(
    r => r.status === 'Delivered' && r.deliveredDate && isDateInTimeframe(r.deliveredDate)
  );

  // 3. Operating Expenses
  const expensesInPeriod = db.expenses.filter(e => isDateInTimeframe(e.date));
  const totalExpenses = expensesInPeriod.reduce((sum, e) => sum + e.amount, 0);

  // 4. Technician Charges (from expenses or tech payouts)
  const techCharges = db.expenses
    .filter(e => e.category === 'Technician Charges' && isDateInTimeframe(e.date))
    .reduce((sum, e) => sum + e.amount, 0);

  // 5. Parts & inventory purchase costs
  const partsPurchaseCosts = db.expenses
    .filter(e => e.category === 'Parts Purchase' && isDateInTimeframe(e.date))
    .reduce((sum, e) => sum + e.amount, 0);

  // Financial aggregates
  const totalGrossRevenue = totalSalesRevenue + totalRepairRevenue;
  const netEstimatedProfit = Math.max(0, totalGrossRevenue - totalExpenses);

  return (
    <div className="space-y-6">
      {/* Header & Timeframe Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-700" />
            <span>Business Performance &amp; Profit Reports</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Workshop income, counter sales, operating costs, technician bills, and net profit ledger.
          </p>
        </div>

        {/* Timeframe Selector */}
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-300 rounded text-xs self-start sm:self-auto">
          <button
            onClick={() => setTimeframe('daily')}
            className={`px-3 py-1.5 font-medium rounded transition-colors ${
              timeframe === 'daily'
                ? 'bg-blue-800 text-white font-semibold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Daily (Today)
          </button>
          <button
            onClick={() => setTimeframe('weekly')}
            className={`px-3 py-1.5 font-medium rounded transition-colors ${
              timeframe === 'weekly'
                ? 'bg-blue-800 text-white font-semibold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Weekly (7 Days)
          </button>
          <button
            onClick={() => setTimeframe('monthly')}
            className={`px-3 py-1.5 font-medium rounded transition-colors ${
              timeframe === 'monthly'
                ? 'bg-blue-800 text-white font-semibold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Monthly (This Month)
          </button>
          <button
            onClick={() => setTimeframe('yearly')}
            className={`px-3 py-1.5 font-medium rounded transition-colors ${
              timeframe === 'yearly'
                ? 'bg-blue-800 text-white font-semibold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Yearly (2026)
          </button>
        </div>
      </div>

      {/* Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Gross Revenue */}
        <div className="bg-white border border-[#E2E8F0] p-4 rounded-lg shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Total Gross Revenue</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
            {formatINR(totalGrossRevenue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Sales: {formatINR(totalSalesRevenue)} · Repairs: {formatINR(totalRepairRevenue)}
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-emerald-50/60 border border-emerald-300 p-4 rounded-lg shadow-2xs">
          <div className="text-xs text-emerald-800 font-medium flex items-center justify-between">
            <span>Net Operating Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-mono font-bold text-emerald-900 mt-1">
            {formatINR(netEstimatedProfit)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">
            Margin: {totalGrossRevenue > 0 ? Math.round((netEstimatedProfit / totalGrossRevenue) * 100) : 0}% of turnover
          </div>
        </div>

        {/* Operating Expenses */}
        <div className="bg-white border border-[#E2E8F0] p-4 rounded-lg shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Operating Expenses</div>
          <div className="text-2xl font-mono font-bold text-red-700 mt-1">
            {formatINR(totalExpenses)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tech Payouts: {formatINR(techCharges)}
          </div>
        </div>

        {/* Volume Output */}
        <div className="bg-white border border-[#E2E8F0] p-4 rounded-lg shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Volume &amp; Units</div>
          <div className="text-2xl font-mono font-bold text-blue-900 mt-1">
            {repairsCompletedInPeriod.length + unitsSold} Units
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {repairsCompletedInPeriod.length} Repaired · {unitsSold} Retail Sold
          </div>
        </div>
      </div>

      {/* Breakdown Tables & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Streams Breakdown */}
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-display font-semibold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-amber-600" />
            <span>Revenue Inflow Breakdown</span>
          </h2>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 rounded border border-slate-100 flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900">Retail Hardware &amp; Upgrades</div>
                <div className="text-[11px] text-slate-500">{salesInPeriod.length} sales invoices</div>
              </div>
              <div className="font-mono text-sm font-bold text-slate-900">
                {formatINR(totalSalesRevenue)}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-100 flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900">Workshop Repair Services &amp; Labor</div>
                <div className="text-[11px] text-slate-500">{repairPaymentsInPeriod.length} service receipts</div>
              </div>
              <div className="font-mono text-sm font-bold text-slate-900">
                {formatINR(totalRepairRevenue)}
              </div>
            </div>

            <div className="p-3 bg-emerald-50 rounded border border-emerald-200 flex items-center justify-between font-bold">
              <span className="text-emerald-950">Combined Gross Inflow</span>
              <span className="font-mono text-base text-emerald-900">{formatINR(totalGrossRevenue)}</span>
            </div>
          </div>
        </div>

        {/* Expense Outflow Breakdown */}
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-display font-semibold text-slate-900 flex items-center gap-2">
            <ReceiptText className="w-4 h-4 text-red-600" />
            <span>Operational Outflow Breakdown</span>
          </h2>

          <div className="space-y-2 text-xs">
            {expensesInPeriod.length === 0 ? (
              <div className="text-slate-400 py-6 text-center">
                No expense vouchers recorded in this period.
              </div>
            ) : (
              expensesInPeriod.map((exp) => (
                <div
                  key={exp.id}
                  className="p-2.5 bg-slate-50 rounded border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium text-slate-900">{exp.category}</div>
                    <div className="text-[11px] text-slate-500">Payee: {exp.recipient}</div>
                  </div>
                  <div className="font-mono font-bold text-red-700">
                    - {formatINR(exp.amount)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
