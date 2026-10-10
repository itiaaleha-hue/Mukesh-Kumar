import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, Clock, Search, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate, calculateDaysDifference } from '../../utils/formatters';

export const WarrantyView: React.FC = () => {
  const { db, setSelectedRepairId, setSelectedDeviceId, setActiveTab } = useApp();
  const [filter, setFilter] = useState<'all' | 'expiring' | 'active' | 'expired'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const nowMs = Date.now();

  // Aggregate warranty items from both delivered repairs and sold items
  const warrantyItems: Array<{
    id: string;
    source: 'Repair Service' | 'Retail Sale';
    customerName: string;
    customerPhone: string;
    deviceName: string;
    serialNumber: string;
    startDate: string;
    endDate: string;
    daysRemaining: number;
    terms: string;
    status: 'Expiring Soon' | 'Active' | 'Expired';
    refId: string;
  }> = [];

  // 1. From Delivered Repairs
  db.repairs
    .filter(r => r.status === 'Delivered' && r.deliveredDate)
    .forEach((r) => {
      const start = new Date(r.deliveredDate!).getTime();
      const durationMs = (r.warrantyDays || 30) * 86400000;
      const end = start + durationMs;
      const daysRemaining = Math.ceil((end - nowMs) / 86400000);

      let status: 'Expiring Soon' | 'Active' | 'Expired' = 'Active';
      if (daysRemaining < 0) status = 'Expired';
      else if (daysRemaining <= 30) status = 'Expiring Soon';

      warrantyItems.push({
        id: `WAR-REP-${r.id}`,
        source: 'Repair Service',
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        deviceName: `${r.brand} ${r.model}`,
        serialNumber: r.serialNumber,
        startDate: r.deliveredDate!,
        endDate: new Date(end).toISOString(),
        daysRemaining,
        terms: `${r.warrantyDays || 30} Days Workshop Repair Warranty`,
        status,
        refId: r.id,
      });
    });

  // 2. From Sales
  db.sales.forEach((s) => {
    s.items.forEach((item, idx) => {
      // Default to 180 days (6 months) or check warranty string
      const start = new Date(s.date).getTime();
      const days = item.warranty.includes('1 Year') || item.warranty.includes('3 Years') ? 365 : 180;
      const end = start + days * 86400000;
      const daysRemaining = Math.ceil((end - nowMs) / 86400000);

      let status: 'Expiring Soon' | 'Active' | 'Expired' = 'Active';
      if (daysRemaining < 0) status = 'Expired';
      else if (daysRemaining <= 30) status = 'Expiring Soon';

      warrantyItems.push({
        id: `WAR-SALE-${s.id}-${idx}`,
        source: 'Retail Sale',
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        deviceName: item.name,
        serialNumber: item.serialNumber || 'N/A',
        startDate: s.date,
        endDate: new Date(end).toISOString(),
        daysRemaining,
        terms: item.warranty,
        status,
        refId: s.invoiceNumber,
      });
    });
  });

  const filteredItems = warrantyItems.filter((item) => {
    if (filter === 'expiring' && item.status !== 'Expiring Soon') return false;
    if (filter === 'active' && item.status !== 'Active') return false;
    if (filter === 'expired' && item.status !== 'Expired') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.customerName.toLowerCase().includes(q) ||
        item.customerPhone.includes(q) ||
        item.deviceName.toLowerCase().includes(q) ||
        item.serialNumber.toLowerCase().includes(q) ||
        item.refId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const expiringCount = warrantyItems.filter(w => w.status === 'Expiring Soon').length;
  const activeCount = warrantyItems.filter(w => w.status === 'Active').length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <span>Warranty Registry &amp; Expiry Tracker</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active guarantees, expiring coverage windows, and serial validation for bench repairs and sold hardware.
          </p>
        </div>
      </div>

      {/* KPI banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3.5 rounded-lg border border-[#E2E8F0] shadow-2xs">
        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Expiring Within 30 Days</div>
          <div className="text-lg font-mono font-bold text-amber-700 mt-0.5">
            {expiringCount} Devices
          </div>
          <div className="text-[10px] text-amber-600 font-medium">Warranty ending soon</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Active Guarantees</div>
          <div className="text-lg font-mono font-bold text-emerald-800 mt-0.5">
            {activeCount} Units
          </div>
          <div className="text-[10px] text-slate-400">Under valid workshop / OEM policy</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Total Tracked Products</div>
          <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
            {warrantyItems.length} Records
          </div>
          <div className="text-[10px] text-slate-400">Delivered repairs and sales</div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-3 border border-[#E2E8F0] rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors ${
              filter === 'all'
                ? 'bg-emerald-700 text-white font-semibold shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Guarantees ({warrantyItems.length})
          </button>
          <button
            onClick={() => setFilter('expiring')}
            className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors ${
              filter === 'expiring'
                ? 'bg-amber-600 text-white font-semibold shadow-2xs'
                : 'text-amber-800 hover:bg-amber-50'
            }`}
          >
            Expiring Soon ({expiringCount})
          </button>
          <button
            onClick={() => setFilter('active')}
            className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors ${
              filter === 'active'
                ? 'bg-emerald-700 text-white font-semibold shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Active Valid ({activeCount})
          </button>
          <button
            onClick={() => setFilter('expired')}
            className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors ${
              filter === 'expired'
                ? 'bg-slate-700 text-white font-semibold shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Expired
          </button>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search serial number, customer, model..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-emerald-600 outline-none"
          />
        </div>
      </div>

      {/* Warranties Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className={`bg-white border rounded-lg p-4 shadow-2xs flex flex-col justify-between ${
              item.status === 'Expiring Soon'
                ? 'border-amber-300 bg-amber-50/15'
                : item.status === 'Active'
                ? 'border-slate-200'
                : 'border-slate-200 opacity-80'
            }`}
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[10px] uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  {item.source}
                </span>
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                    item.status === 'Expiring Soon'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : item.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {item.status === 'Expired'
                    ? 'EXPIRED'
                    : item.status === 'Expiring Soon'
                    ? `${item.daysRemaining}d Left (Expiring)`
                    : `${item.daysRemaining}d Remaining`}
                </span>
              </div>

              <h3 className="font-semibold text-slate-900 text-sm mt-2">{item.deviceName}</h3>
              <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                SN: {item.serialNumber} · Ref: {item.refId}
              </div>

              <div className="mt-3 p-2 bg-slate-50 rounded border border-slate-100 text-xs text-slate-700 space-y-1">
                <div>
                  Customer: <strong>{item.customerName}</strong> ({item.customerPhone})
                </div>
                <div className="text-[11px] text-slate-500">Policy: {item.terms}</div>
                <div className="text-[11px] font-mono text-slate-500">
                  Coverage: {formatDate(item.startDate)} - {formatDate(item.endDate)}
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => {
                  setSelectedDeviceId(item.serialNumber);
                  setActiveTab('device-profile');
                }}
                className="text-xs text-blue-700 font-semibold hover:underline"
              >
                View Device Lifecycle →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
