import React from 'react';
import { Search, Plus, Bell, RefreshCw, Wrench, ShieldAlert, Database, Mic } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Header: React.FC<{ onOpenSearch: () => void }> = ({ onOpenSearch }) => {
  const {
    activeTab,
    setActiveTab,
    setIsNewRepairOpen,
    setIsBackupModalOpen,
    setIsVoiceAssistantOpen,
    alerts,
    resetToSampleData,
  } = useApp();

  const totalAlerts =
    alerts.overdueRepairs.length +
    alerts.overdueTechnicians.length +
    alerts.lowStock.length +
    alerts.pendingCustomerPayments.length;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0] px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4">
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center gap-3">
        <a
          href="#dashboard"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('dashboard');
          }}
          className="text-lg font-bold tracking-tight text-[#0F172A] hover:text-[#1E40AF] transition-colors flex items-center gap-2"
        >
          <div className="w-8 h-8 rounded bg-[#1E40AF] flex items-center justify-center text-white font-bold text-sm">
            AL
          </div>
          <span className="font-display font-bold">Arora Laptop Hisar</span>
        </a>
        <span className="hidden md:inline text-xs text-slate-500 font-medium border-l border-slate-200 pl-3">
          Workshop & Retail OS
        </span>
      </div>

      {/* Zone 2: Global Search Bar & Operational Telemetry */}
      <div className="flex-1 max-w-xl mx-2 hidden sm:block">
        <button
          onClick={onOpenSearch}
          type="button"
          className="w-full flex items-center justify-between px-3.5 py-1.5 text-xs text-slate-500 bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:border-[#2563EB] hover:bg-white transition-all text-left"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Search Job ID, Serial No, Customer Phone, Model, Tech...</span>
          </span>
          <kbd className="hidden lg:inline-block font-mono text-[10px] bg-slate-200 px-1.5 py-0.5 rounded text-slate-600">
            Ctrl + K
          </kbd>
        </button>
      </div>

      {/* Zone 3: Actions & Alert Bell */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenSearch}
          className="sm:hidden p-2 text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100"
          title="Search"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Alerts Bell */}
        <button
          onClick={() => setActiveTab('alerts')}
          className="relative p-2 text-slate-600 hover:text-[#DC2626] rounded hover:bg-slate-100 transition-colors"
          title="Active Alerts"
        >
          <Bell className="w-4 h-4" />
          {totalAlerts > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DC2626]" />
          )}
        </button>

        {/* Voice Assistant Copilot button */}
        <button
          onClick={() => setIsVoiceAssistantOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors cursor-pointer"
          title="Open AI Voice Assistant (Alt+V)"
        >
          <Mic className="w-3.5 h-3.5 text-blue-700" />
          <span className="hidden sm:inline">Voice AI</span>
        </button>

        {/* Data Storage & Backup Center button */}
        <button
          onClick={() => setIsBackupModalOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-700 hover:text-blue-900 border border-slate-200 rounded hover:bg-blue-50/60 transition-colors cursor-pointer"
          title="Data Storage Audit & Backup"
        >
          <Database className="w-3.5 h-3.5 text-blue-700" />
          <span className="hidden sm:inline">Backup &amp; Data</span>
        </button>

        {/* Reset / Demo seed button */}
        <button
          onClick={() => {
            if (window.confirm('Reset workshop records to clean initial sample state?')) {
              resetToSampleData();
            }
          }}
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded hover:bg-slate-50 transition-colors cursor-pointer"
          title="Reload Sample Data"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reset Sample</span>
        </button>

        {/* Primary Action Button */}
        <button
          onClick={() => setIsNewRepairOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded transition-colors shadow-sm whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>New Repair</span>
        </button>
      </div>
    </header>
  );
};
