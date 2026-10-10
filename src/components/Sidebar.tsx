import React from 'react';
import {
  LayoutDashboard,
  Wrench,
  Truck,
  Cpu,
  Users,
  Boxes,
  ShoppingCart,
  Receipt,
  IndianRupee,
  ReceiptText,
  ShieldCheck,
  BarChart3,
  Bell,
  Database,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, db, alerts, setIsBackupModalOpen } = useApp();

  const activeRepairsCount = db.repairs.filter(
    r => r.status !== 'Delivered' && r.status !== 'Cancelled'
  ).length;

  const outsideTechCount = db.repairs.filter(
    r => r.status === 'Sent To Outside Technician'
  ).length;

  const overdueCount = alerts.overdueRepairs.length + alerts.overdueTechnicians.length;

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'repairs',
      label: 'Repair Queue',
      icon: Wrench,
      badge: activeRepairsCount > 0 ? activeRepairsCount : undefined,
    },
    {
      id: 'technicians',
      label: 'Outside Tech Tracker',
      icon: Truck,
      badge: outsideTechCount > 0 ? outsideTechCount : undefined,
      badgeColor: alerts.overdueTechnicians.length > 0 ? 'bg-[#DC2626] text-white' : undefined,
    },
    {
      id: 'device-profile',
      label: 'Device Profiles',
      icon: Cpu,
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: Users,
    },
    {
      id: 'inventory',
      label: 'Inventory & Stock',
      icon: Boxes,
      badge: alerts.lowStock.length > 0 ? `${alerts.lowStock.length} Low` : undefined,
      badgeColor: 'bg-amber-100 text-amber-900 border border-amber-300',
    },
    {
      id: 'sales',
      label: 'Sales & POS',
      icon: ShoppingCart,
    },
    {
      id: 'invoices',
      label: 'Invoices & Billing',
      icon: Receipt,
    },
    {
      id: 'payments',
      label: 'Payments & Ledgers',
      icon: IndianRupee,
    },
    {
      id: 'expenses',
      label: 'Shop Expenses',
      icon: ReceiptText,
    },
    {
      id: 'warranties',
      label: 'Warranty Tracker',
      icon: ShieldCheck,
    },
    {
      id: 'reports',
      label: 'Business Reports',
      icon: BarChart3,
    },
    {
      id: 'alerts',
      label: 'Alerts & Due Dates',
      icon: Bell,
      badge: overdueCount > 0 ? overdueCount : undefined,
      badgeColor: 'bg-[#DC2626] text-white',
    },
  ];

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col h-[calc(100vh-53px)] select-none">
      {/* Workshop Location Bar */}
      <div className="p-3 border-b border-slate-100 bg-[#F8FAFC]">
        <div className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
          Station / Counter
        </div>
        <div className="text-xs font-semibold text-slate-800 flex items-center justify-between mt-0.5">
          <span>Hisar Main Workshop #14</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" title="Online" />
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded transition-colors text-left ${
                isActive
                  ? 'bg-[#1E40AF] text-white shadow-xs font-semibold'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`ml-2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                    item.badgeColor
                      ? item.badgeColor
                      : isActive
                      ? 'bg-blue-800 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Backup & Storage Center Button */}
      <div className="p-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setIsBackupModalOpen(true)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-900 border border-slate-200 rounded transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-blue-700" />
            <span>Data &amp; Backup Center</span>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500" title="Disk Synced" />
        </button>
      </div>

      {/* Quick Info Footer */}
      <div className="p-3 border-t border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
        <div className="font-semibold text-slate-700">Arora Laptop Hisar</div>
        <div className="text-[10px] leading-tight text-slate-400 mt-0.5">
          Computer Market, Bus Stand · Tel: 98960-12345
        </div>
      </div>
    </aside>
  );
};
