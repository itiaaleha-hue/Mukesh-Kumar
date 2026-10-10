import React, { useState } from 'react';
import {
  LayoutDashboard,
  Wrench,
  Truck,
  Boxes,
  Menu,
  X,
  Cpu,
  Users,
  ShoppingCart,
  Receipt,
  IndianRupee,
  ReceiptText,
  ShieldCheck,
  BarChart3,
  Bell,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { GlobalSearchModal } from './components/GlobalSearchModal';

// Views
import { DashboardView } from './components/dashboard/DashboardView';
import { RepairManagementView } from './components/repairs/RepairManagementView';
import { OutsideTechTrackerView } from './components/technicians/OutsideTechTrackerView';
import { DeviceProfileView } from './components/devices/DeviceProfileView';
import { CustomerManagementView } from './components/customers/CustomerManagementView';
import { InventoryView } from './components/inventory/InventoryView';
import { SalesView } from './components/sales/SalesView';
import { InvoicesView } from './components/invoices/InvoicesView';
import { PaymentsView } from './components/payments/PaymentsView';
import { ExpensesView } from './components/expenses/ExpensesView';
import { WarrantyView } from './components/warranties/WarrantyView';
import { ReportsView } from './components/reports/ReportsView';
import { AlertsView } from './components/alerts/AlertsView';

// Modals
import { RepairDetailModal } from './components/repairs/RepairDetailModal';
import { InvoicePrintModal } from './components/invoices/InvoicePrintModal';
import { DispatchModal } from './components/technicians/DispatchModal';
import { MarkReturnedModal } from './components/technicians/MarkReturnedModal';
import { NewRepairModal } from './components/modals/NewRepairModal';
import { NewSaleModal } from './components/modals/NewSaleModal';
import { AddStockModal } from './components/modals/AddStockModal';
import { AddCustomerModal } from './components/modals/AddCustomerModal';
import { BackupModal } from './components/modals/BackupModal';
import { FloatingVoiceButton } from './components/assistant/FloatingVoiceButton';
import { VoiceAssistantModal } from './components/assistant/VoiceAssistantModal';

const ALL_MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'repairs', label: 'Repair Queue', icon: Wrench },
  { id: 'technicians', label: 'Outside Tech', icon: Truck },
  { id: 'device-profile', label: 'Device Profiles', icon: Cpu },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'sales', label: 'Sales POS', icon: ShoppingCart },
  { id: 'invoices', label: 'Invoices', icon: Receipt },
  { id: 'payments', label: 'Payments', icon: IndianRupee },
  { id: 'expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'warranties', label: 'Warranty', icon: ShieldCheck },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'alerts', label: 'Alerts', icon: Bell },
];

const MainLayout: React.FC = () => {
  const { activeTab, setActiveTab, alerts, db } = useApp();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'repairs':
        return <RepairManagementView />;
      case 'technicians':
        return <OutsideTechTrackerView />;
      case 'device-profile':
        return <DeviceProfileView />;
      case 'customers':
        return <CustomerManagementView />;
      case 'inventory':
        return <InventoryView />;
      case 'sales':
        return <SalesView />;
      case 'invoices':
        return <InvoicesView />;
      case 'payments':
        return <PaymentsView />;
      case 'expenses':
        return <ExpensesView />;
      case 'warranties':
        return <WarrantyView />;
      case 'reports':
        return <ReportsView />;
      case 'alerts':
        return <AlertsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans selection:bg-[#1E40AF] selection:text-white text-[#0F172A] pb-16 md:pb-0">
      {/* Top Header */}
      <Header onOpenSearch={() => setIsSearchOpen(true)} />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Operational Sidebar for Desktop & Tablets */}
        <div className="hidden md:block">
          <Sidebar />
        </div>

        {/* Viewport Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {renderActiveView()}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 flex items-center justify-around py-1.5 shadow-lg select-none">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center p-1.5 min-w-[56px] text-[10px] ${
            activeTab === 'dashboard' ? 'text-blue-800 font-bold' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          onClick={() => setActiveTab('repairs')}
          className={`flex flex-col items-center justify-center p-1.5 min-w-[56px] text-[10px] relative ${
            activeTab === 'repairs' ? 'text-blue-800 font-bold' : 'text-slate-500'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Repairs</span>
          {db.repairs.filter(r => r.status !== 'Delivered' && r.status !== 'Cancelled').length > 0 && (
            <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-blue-600" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('technicians')}
          className={`flex flex-col items-center justify-center p-1.5 min-w-[56px] text-[10px] relative ${
            activeTab === 'technicians' ? 'text-purple-800 font-bold' : 'text-slate-500'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Outside</span>
          {alerts.overdueTechnicians.length > 0 && (
            <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-red-600" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex flex-col items-center justify-center p-1.5 min-w-[56px] text-[10px] ${
            activeTab === 'inventory' ? 'text-blue-800 font-bold' : 'text-slate-500'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Stock</span>
        </button>

        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center p-1.5 min-w-[56px] text-[10px] text-slate-500"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Drawer for More Modules */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex flex-col justify-end md:hidden">
          <div className="bg-white rounded-t-xl p-4 max-h-[80vh] overflow-y-auto space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-bold text-sm text-slate-900">All Workshop Modules</span>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {ALL_MODULES.map((m) => {
                const Icon = m.icon;
                const isSelected = activeTab === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      setActiveTab(m.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-slate-600" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Global Modals & Drawers */}
      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <RepairDetailModal />
      <InvoicePrintModal />
      <DispatchModal />
      <MarkReturnedModal />
      <NewRepairModal />
      <NewSaleModal />
      <AddStockModal />
      <AddCustomerModal />
      <BackupModal />
      <FloatingVoiceButton />
      <VoiceAssistantModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}

