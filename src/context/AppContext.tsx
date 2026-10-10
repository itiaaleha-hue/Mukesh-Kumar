import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  AppDatabase,
  BackupEnvelope,
  RepairJob,
  RepairStatus,
  Customer,
  InventoryItem,
  SaleRecord,
  PaymentRecord,
  ExpenseRecord,
  TechnicianContact,
  OutsideDispatch,
  HistoryEvent,
} from '../types';
import { initialData } from '../data/sampleData';

const LOCAL_STORAGE_KEY = 'arora_laptop_db_v1';

interface AppContextType {
  db: AppDatabase;
  loading: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedRepairId: string | null;
  setSelectedRepairId: (id: string | null) => void;
  selectedDeviceId: string | null;
  setSelectedDeviceId: (serialOrJobId: string | null) => void;
  selectedInvoice: SaleRecord | null;
  setSelectedInvoice: (invoice: SaleRecord | null) => void;
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;
  
  // Quick Actions modal states
  isNewRepairOpen: boolean;
  setIsNewRepairOpen: (open: boolean) => void;
  isNewSaleOpen: boolean;
  setIsNewSaleOpen: (open: boolean) => void;
  isAddStockOpen: boolean;
  setIsAddStockOpen: (open: boolean) => void;
  isAddCustomerOpen: boolean;
  setIsAddCustomerOpen: (open: boolean) => void;
  isDispatchOpen: boolean;
  setIsDispatchOpen: (open: boolean) => void;
  isMarkReturnedOpen: boolean;
  setIsMarkReturnedOpen: (open: boolean) => void;
  isBackupModalOpen: boolean;
  setIsBackupModalOpen: (open: boolean) => void;
  isVoiceAssistantOpen: boolean;
  setIsVoiceAssistantOpen: (open: boolean) => void;
  dispatchJobTarget: RepairJob | null;
  setDispatchJobTarget: (job: RepairJob | null) => void;

  // Voice Assistant Action Execution
  executeAssistantAction: (action: any) => Promise<{ success: boolean; message: string; id?: string }>;

  // Backup & Restore
  exportBackup: () => BackupEnvelope;
  restoreBackup: (
    backupData: any,
    options?: { preserveTestCustomer?: boolean }
  ) => Promise<{ success: boolean; message: string; recordCounts?: any }>;

  // CRUD actions
  createRepairJob: (data: Partial<RepairJob>) => RepairJob;
  updateRepairJob: (job: RepairJob, changeLog?: string) => void;
  updateRepairStatus: (jobId: string, status: RepairStatus, note?: string) => void;
  dispatchToTechnician: (jobId: string, dispatch: Omit<OutsideDispatch, 'id' | 'jobId' | 'status'>) => void;
  markReturnedFromTechnician: (
    jobId: string,
    returnDetails: NonNullable<OutsideDispatch['returnDetails']>,
    nextStatus?: RepairStatus
  ) => void;
  createSale: (saleData: Omit<SaleRecord, 'id' | 'invoiceNumber' | 'date'>) => SaleRecord;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'createdAt'>) => void;
  updateInventoryItem: (item: InventoryItem) => void;
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (customer: Customer) => void;
  addPayment: (payment: Omit<PaymentRecord, 'id' | 'date'>) => void;
  addExpense: (expense: Omit<ExpenseRecord, 'id' | 'date'>) => void;
  addTechnician: (tech: Omit<TechnicianContact, 'id' | 'totalJobsSent' | 'activeJobs' | 'totalPaid' | 'pendingDue'>) => void;
  resetToSampleData: () => Promise<void>;
  
  // Alerts and Stats
  alerts: {
    overdueRepairs: RepairJob[];
    overdueTechnicians: RepairJob[];
    pendingCustomerPayments: Array<{ customer: Customer; balance: number; reference: string }>;
    expiringWarranties: Array<{ type: 'repair' | 'sale'; name: string; expiryDate: string; daysLeft: number; ref: string }>;
    lowStock: InventoryItem[];
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => {
    try {
      const local = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (local) {
        return JSON.parse(local);
      }
    } catch (e) {
      console.error('Failed reading localStorage:', e);
    }
    return initialData;
  });

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedRepairId, setSelectedRepairId] = useState<string | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<SaleRecord | null>(null);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Modals
  const [isNewRepairOpen, setIsNewRepairOpen] = useState(false);
  const [isNewSaleOpen, setIsNewSaleOpen] = useState(false);
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);
  const [isMarkReturnedOpen, setIsMarkReturnedOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [dispatchJobTarget, setDispatchJobTarget] = useState<RepairJob | null>(null);

  // Sync to Backend & LocalStorage
  const syncDatabase = useCallback(async (newDb: AppDatabase) => {
    setDb(newDb);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newDb));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }

    try {
      await fetch('/api/db/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDb),
      });
    } catch (err) {
      // offline or dev reload, handled gracefully
      console.warn('API sync deferred or failed:', err);
    }
  }, []);

  // Initial load from server if available
  useEffect(() => {
    let mounted = true;
    async function fetchFromBackend() {
      try {
        const res = await fetch('/api/db');
        if (res.ok) {
          const data = await res.json();
          if (mounted && data && data.repairs) {
            setDb(data);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
          }
        }
      } catch (err) {
        console.log('Using local client database state:', err);
      }
    }
    fetchFromBackend();
    return () => {
      mounted = false;
    };
  }, []);

  // CRUD Implementations
  const createRepairJob = useCallback((data: Partial<RepairJob>): RepairJob => {
    const nextNum = db.repairs.length + 1041;
    const newId = `ALH-${nextNum}`;
    const now = new Date().toISOString();

    // Check or add customer
    let cust = db.customers.find(
      c => (data.customerPhone && c.phone === data.customerPhone) || (data.customerId && c.id === data.customerId)
    );

    let customerId = cust?.id;
    let newCustomers = [...db.customers];

    if (!cust && data.customerName && data.customerPhone) {
      customerId = `CUST-${String(db.customers.length + 1).padStart(3, '0')}`;
      cust = {
        id: customerId,
        name: data.customerName,
        phone: data.customerPhone,
        createdAt: now,
      };
      newCustomers.push(cust);
    }

    const estimatedCost = Number(data.estimatedCost) || 0;
    const advancePayment = Number(data.advancePayment) || 0;
    const remainingAmount = Math.max(0, estimatedCost - advancePayment);

    const initialHistory: HistoryEvent = {
      id: `HIST-${Date.now()}`,
      timestamp: now,
      actor: 'Sunil Arora (Shop Owner)',
      action: 'Job Sheet Created',
      details: `Received ${data.brand || ''} ${data.model || 'Device'}. Serial: ${data.serialNumber || 'N/A'}. Advance ₹${advancePayment.toLocaleString('en-IN')}`,
      newStatus: data.status || 'Received',
    };

    const newJob: RepairJob = {
      id: newId,
      customerId: customerId || 'CUST-WALKIN',
      customerName: data.customerName || 'Walk-in Customer',
      customerPhone: data.customerPhone || '',
      deviceType: data.deviceType || 'Laptop',
      brand: data.brand || '',
      model: data.model || '',
      serialNumber: data.serialNumber || `SN-${Date.now().toString().slice(-6)}`,
      customerComplaint: data.customerComplaint || '',
      diagnosis: data.diagnosis || 'Initial bench assessment scheduled',
      physicalCondition: data.physicalCondition || 'Normal workshop intake wear',
      accessoriesReceived: data.accessoriesReceived || [],
      photos: data.photos || [],
      estimatedCost,
      advancePayment,
      remainingAmount,
      receivedDate: data.receivedDate || now,
      expectedDeliveryDate: data.expectedDeliveryDate || new Date(Date.now() + 86400000 * 3).toISOString(),
      status: data.status || 'Received',
      currentLocation: data.currentLocation || 'Workshop Bench 1',
      notes: data.notes || '',
      partsUsed: data.partsUsed || [],
      history: [initialHistory],
      warrantyDays: data.warrantyDays || 30,
    };

    let newPayments = [...db.payments];
    if (advancePayment > 0) {
      newPayments.push({
        id: `PAY-${Date.now()}`,
        date: now,
        type: 'Customer Advance',
        partyName: newJob.customerName,
        partyPhone: newJob.customerPhone,
        referenceId: newJob.id,
        amount: advancePayment,
        method: 'Cash',
        status: 'Completed',
        notes: `Advance for repair ${newJob.id}`,
      });
    }

    const updatedDb: AppDatabase = {
      ...db,
      customers: newCustomers,
      repairs: [newJob, ...db.repairs],
      payments: newPayments,
    };

    syncDatabase(updatedDb);
    return newJob;
  }, [db, syncDatabase]);

  const updateRepairJob = useCallback((updatedJob: RepairJob, changeLog?: string) => {
    const now = new Date().toISOString();
    const est = Number(updatedJob.estimatedCost) || 0;
    const adv = Number(updatedJob.advancePayment) || 0;
    updatedJob.remainingAmount = Math.max(0, est - adv);

    if (changeLog) {
      const historyEntry: HistoryEvent = {
        id: `HIST-${Date.now()}`,
        timestamp: now,
        actor: 'Workshop Manager',
        action: 'Job Updated',
        details: changeLog,
        newStatus: updatedJob.status,
      };
      updatedJob.history = [historyEntry, ...updatedJob.history];
    }

    const newRepairs = db.repairs.map(r => (r.id === updatedJob.id ? updatedJob : r));
    syncDatabase({ ...db, repairs: newRepairs });
  }, [db, syncDatabase]);

  const updateRepairStatus = useCallback((jobId: string, status: RepairStatus, note?: string) => {
    const job = db.repairs.find(r => r.id === jobId);
    if (!job) return;

    const now = new Date().toISOString();
    const prevStatus = job.status;

    let newLocation = job.currentLocation;
    if (status === 'Sent To Outside Technician') newLocation = 'Outside Technician';
    else if (status === 'Ready For Delivery') newLocation = 'Delivery Counter';
    else if (status === 'Delivered') newLocation = 'Delivered to Customer';
    else if (status === 'Diagnosis' || status === 'Repair In Shop' || status === 'Testing') newLocation = 'Workshop Bench 1';

    const historyEntry: HistoryEvent = {
      id: `HIST-${Date.now()}`,
      timestamp: now,
      actor: 'Workshop Station',
      action: `Status Changed to ${status}`,
      details: note || `Job transitioned from ${prevStatus} to ${status}.`,
      previousStatus: prevStatus,
      newStatus: status,
    };

    const updatedJob: RepairJob = {
      ...job,
      status,
      currentLocation: newLocation,
      history: [historyEntry, ...job.history],
      deliveredDate: status === 'Delivered' ? now : job.deliveredDate,
    };

    const newRepairs = db.repairs.map(r => (r.id === jobId ? updatedJob : r));
    syncDatabase({ ...db, repairs: newRepairs });
  }, [db, syncDatabase]);

  const dispatchToTechnician = useCallback((
    jobId: string,
    dispatchData: Omit<OutsideDispatch, 'id' | 'jobId' | 'status'>
  ) => {
    const job = db.repairs.find(r => r.id === jobId);
    if (!job) return;

    const now = new Date().toISOString();
    const dispatchId = `DISP-${Date.now().toString().slice(-4)}`;

    const dispatch: OutsideDispatch = {
      ...dispatchData,
      id: dispatchId,
      jobId,
      status: 'Sent',
    };

    const historyEntry: HistoryEvent = {
      id: `HIST-${Date.now()}`,
      timestamp: now,
      actor: 'Sunil Arora',
      action: 'Dispatched to Outside Technician',
      details: `Sent to ${dispatchData.technicianName} (${dispatchData.technicianPhone}). Expected return: ${new Date(dispatchData.expectedReturnDate).toLocaleDateString('en-IN')}. Fault: ${dispatchData.faultDescription}`,
      previousStatus: job.status,
      newStatus: 'Sent To Outside Technician',
    };

    const updatedJob: RepairJob = {
      ...job,
      status: 'Sent To Outside Technician',
      currentLocation: 'Outside Technician',
      assignedTechnician: dispatchData.technicianName,
      outsideDispatch: dispatch,
      history: [historyEntry, ...job.history],
    };

    // Update technician stats
    const updatedTechnicians = db.technicians.map(t => {
      if (t.name === dispatchData.technicianName || t.phone === dispatchData.technicianPhone) {
        return {
          ...t,
          totalJobsSent: t.totalJobsSent + 1,
          activeJobs: t.activeJobs + 1,
        };
      }
      return t;
    });

    const newRepairs = db.repairs.map(r => (r.id === jobId ? updatedJob : r));
    syncDatabase({
      ...db,
      repairs: newRepairs,
      technicians: updatedTechnicians,
    });
  }, [db, syncDatabase]);

  const markReturnedFromTechnician = useCallback((
    jobId: string,
    returnDetails: NonNullable<OutsideDispatch['returnDetails']>,
    nextStatus: RepairStatus = 'Testing'
  ) => {
    const job = db.repairs.find(r => r.id === jobId);
    if (!job) return;

    const now = new Date().toISOString();
    const dispatch = job.outsideDispatch;

    const updatedDispatch: OutsideDispatch = dispatch
      ? {
          ...dispatch,
          status: 'Returned',
          returnDetails,
        }
      : {
          id: `DISP-${Date.now()}`,
          jobId,
          technicianName: job.assignedTechnician || 'Outside Specialist',
          technicianPhone: '',
          faultDescription: 'Chip level service',
          sentDate: now,
          expectedReturnDate: now,
          partsSent: 'Mainboard',
          estimatedCharges: returnDetails.finalTechnicianCharge,
          status: 'Returned',
          returnDetails,
        };

    const historyEntry: HistoryEvent = {
      id: `HIST-${Date.now()}`,
      timestamp: now,
      actor: 'Intake Inspector',
      action: 'Returned from Outside Technician',
      details: `Received back from ${updatedDispatch.technicianName}. Work done: ${returnDetails.workCompleted}. Parts: ${returnDetails.partsUsed || 'None'}. Final charge: ₹${returnDetails.finalTechnicianCharge.toLocaleString('en-IN')}. Condition: ${returnDetails.deviceCondition}`,
      previousStatus: job.status,
      newStatus: nextStatus,
    };

    // If new parts were used, optionally add to partsUsed
    let partsUsed = [...job.partsUsed];
    if (returnDetails.partsUsed && returnDetails.partsUsed.trim() !== '') {
      partsUsed.push({
        name: `Tech Part: ${returnDetails.partsUsed}`,
        cost: returnDetails.finalTechnicianCharge,
        quantity: 1,
      });
    }

    const updatedJob: RepairJob = {
      ...job,
      status: nextStatus,
      currentLocation: nextStatus === 'Ready For Delivery' ? 'Delivery Counter' : 'Workshop Bench 2',
      outsideDispatch: updatedDispatch,
      partsUsed,
      history: [historyEntry, ...job.history],
      notes: `${job.notes ? job.notes + ' | ' : ''}Returned: ${returnDetails.workCompleted}`,
    };

    // Update technician stats & add expense for tech payout if charge > 0
    let updatedTechnicians = [...db.technicians];
    let updatedExpenses = [...db.expenses];

    if (updatedDispatch.technicianName) {
      updatedTechnicians = updatedTechnicians.map(t => {
        if (t.name === updatedDispatch.technicianName) {
          return {
            ...t,
            activeJobs: Math.max(0, t.activeJobs - 1),
            pendingDue: t.pendingDue + returnDetails.finalTechnicianCharge,
          };
        }
        return t;
      });
    }

    if (returnDetails.finalTechnicianCharge > 0) {
      updatedExpenses.push({
        id: `EXP-${Date.now()}`,
        date: now,
        category: 'Technician Charges',
        amount: returnDetails.finalTechnicianCharge,
        recipient: updatedDispatch.technicianName,
        paymentMethod: 'UPI',
        notes: `Repair charges for ${job.id} (${job.brand} ${job.model})`,
      });
    }

    const newRepairs = db.repairs.map(r => (r.id === jobId ? updatedJob : r));
    syncDatabase({
      ...db,
      repairs: newRepairs,
      technicians: updatedTechnicians,
      expenses: updatedExpenses,
    });
  }, [db, syncDatabase]);

  const createSale = useCallback((
    saleData: Omit<SaleRecord, 'id' | 'invoiceNumber' | 'date'>
  ): SaleRecord => {
    const nextNum = db.sales.length + 91;
    const invoiceNumber = `INV-2026-${String(nextNum).padStart(3, '0')}`;
    const now = new Date().toISOString();

    const newSale: SaleRecord = {
      ...saleData,
      id: invoiceNumber,
      invoiceNumber,
      date: now,
    };

    // Automatically decrement inventory
    let updatedInventory = [...db.inventory];
    saleData.items.forEach(saleItem => {
      if (saleItem.inventoryId) {
        updatedInventory = updatedInventory.map(inv => {
          if (inv.id === saleItem.inventoryId) {
            return {
              ...inv,
              quantity: Math.max(0, inv.quantity - saleItem.quantity),
            };
          }
          return inv;
        });
      }
    });

    // Record payment if amountReceived > 0
    let updatedPayments = [...db.payments];
    if (saleData.amountReceived > 0) {
      updatedPayments.push({
        id: `PAY-${Date.now()}`,
        date: now,
        type: 'Customer Sale',
        partyName: saleData.customerName,
        partyPhone: saleData.customerPhone,
        referenceId: invoiceNumber,
        amount: saleData.amountReceived,
        method: saleData.paymentMethod,
        status: saleData.balance <= 0 ? 'Completed' : 'Partial',
        notes: `Payment for Sale Invoice ${invoiceNumber}`,
      });
    }

    // Check customer existence
    let updatedCustomers = [...db.customers];
    const existingCust = updatedCustomers.find(c => c.phone === saleData.customerPhone);
    if (!existingCust && saleData.customerName && saleData.customerPhone) {
      updatedCustomers.push({
        id: `CUST-${String(updatedCustomers.length + 1).padStart(3, '0')}`,
        name: saleData.customerName,
        phone: saleData.customerPhone,
        createdAt: now,
      });
    }

    const newDb: AppDatabase = {
      ...db,
      sales: [newSale, ...db.sales],
      inventory: updatedInventory,
      payments: updatedPayments,
      customers: updatedCustomers,
    };

    syncDatabase(newDb);
    return newSale;
  }, [db, syncDatabase]);

  const addInventoryItem = useCallback((
    itemData: Omit<InventoryItem, 'id' | 'createdAt'>
  ) => {
    const id = `INV-${itemData.category.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const newItem: InventoryItem = {
      ...itemData,
      id,
      createdAt: new Date().toISOString(),
    };
    syncDatabase({ ...db, inventory: [newItem, ...db.inventory] });
  }, [db, syncDatabase]);

  const updateInventoryItem = useCallback((item: InventoryItem) => {
    const updated = db.inventory.map(i => (i.id === item.id ? item : i));
    syncDatabase({ ...db, inventory: updated });
  }, [db, syncDatabase]);

  const addCustomer = useCallback((
    customerData: Omit<Customer, 'id' | 'createdAt'>
  ): Customer => {
    const id = `CUST-${String(db.customers.length + 1).padStart(3, '0')}`;
    const newCust: Customer = {
      ...customerData,
      id,
      createdAt: new Date().toISOString(),
    };
    syncDatabase({ ...db, customers: [newCust, ...db.customers] });
    return newCust;
  }, [db, syncDatabase]);

  const updateCustomer = useCallback((customer: Customer) => {
    const updated = db.customers.map(c => (c.id === customer.id ? customer : c));
    syncDatabase({ ...db, customers: updated });
  }, [db, syncDatabase]);

  const addPayment = useCallback((
    paymentData: Omit<PaymentRecord, 'id' | 'date'>
  ) => {
    const id = `PAY-${Date.now().toString().slice(-6)}`;
    const newPayment: PaymentRecord = {
      ...paymentData,
      id,
      date: new Date().toISOString(),
    };

    // If it relates to a repair, adjust the remaining amount
    let updatedRepairs = [...db.repairs];
    if (paymentData.type === 'Customer Repair' || paymentData.type === 'Customer Advance') {
      updatedRepairs = updatedRepairs.map(r => {
        if (r.id === paymentData.referenceId) {
          const newRemaining = Math.max(0, r.remainingAmount - paymentData.amount);
          const historyEntry: HistoryEvent = {
            id: `HIST-${Date.now()}`,
            timestamp: newPayment.date,
            actor: 'Cash Counter',
            action: 'Payment Received',
            details: `Received ₹${paymentData.amount.toLocaleString('en-IN')} via ${paymentData.method}. Balance left: ₹${newRemaining.toLocaleString('en-IN')}`,
          };
          return {
            ...r,
            advancePayment: r.advancePayment + paymentData.amount,
            remainingAmount: newRemaining,
            history: [historyEntry, ...r.history],
          };
        }
        return r;
      });
    }

    // If it relates to technician payout, reduce pendingDue
    let updatedTechnicians = [...db.technicians];
    if (paymentData.type === 'Technician Payout') {
      updatedTechnicians = updatedTechnicians.map(t => {
        if (t.name === paymentData.partyName) {
          return {
            ...t,
            totalPaid: t.totalPaid + paymentData.amount,
            pendingDue: Math.max(0, t.pendingDue - paymentData.amount),
          };
        }
        return t;
      });
    }

    syncDatabase({
      ...db,
      payments: [newPayment, ...db.payments],
      repairs: updatedRepairs,
      technicians: updatedTechnicians,
    });
  }, [db, syncDatabase]);

  const addExpense = useCallback((
    expenseData: Omit<ExpenseRecord, 'id' | 'date'>
  ) => {
    const id = `EXP-${Date.now().toString().slice(-6)}`;
    const newExpense: ExpenseRecord = {
      ...expenseData,
      id,
      date: new Date().toISOString(),
    };
    syncDatabase({ ...db, expenses: [newExpense, ...db.expenses] });
  }, [db, syncDatabase]);

  const addTechnician = useCallback((
    techData: Omit<TechnicianContact, 'id' | 'totalJobsSent' | 'activeJobs' | 'totalPaid' | 'pendingDue'>
  ) => {
    const id = `TECH-${String(db.technicians.length + 1).padStart(3, '0')}`;
    const newTech: TechnicianContact = {
      ...techData,
      id,
      totalJobsSent: 0,
      activeJobs: 0,
      totalPaid: 0,
      pendingDue: 0,
    };
    syncDatabase({ ...db, technicians: [...db.technicians, newTech] });
  }, [db, syncDatabase]);

  const resetToSampleData = useCallback(async () => {
    try {
      await fetch('/api/db/reset', { method: 'POST' });
    } catch (e) {
      console.warn('Backend reset call error:', e);
    }
    syncDatabase(initialData);
  }, [syncDatabase]);

  const executeAssistantAction = useCallback(
    async (action: any): Promise<{ success: boolean; message: string; id?: string }> => {
      if (!action || action.type === 'NONE') {
        return { success: true, message: 'No action required.' };
      }

      if (action.type === 'NAVIGATE') {
        if (action.targetTab) {
          setActiveTab(action.targetTab);
        }
        if (action.targetId) {
          if (action.targetTab === 'repairs') setSelectedRepairId(action.targetId);
          if (action.targetTab === 'device-profile') setSelectedDeviceId(action.targetId);
          if (action.targetTab === 'invoices') {
            const sale = db.sales.find((s) => s.invoiceNumber === action.targetId || s.id === action.targetId);
            if (sale) setSelectedInvoice(sale);
          }
        }
        return { success: true, message: `Navigated to ${action.targetTab}` };
      }

      if (action.type === 'SEARCH') {
        if (action.searchQuery) {
          setGlobalSearchQuery(action.searchQuery);
        }
        return { success: true, message: `Searching for: ${action.searchQuery}` };
      }

      if (action.type === 'PRINT_INVOICE') {
        const invNum = action.targetId || action.payload?.invoiceNumber;
        const targetSale = db.sales.find(
          (s) => s.invoiceNumber === invNum || s.id === invNum
        );
        if (targetSale) {
          setSelectedInvoice(targetSale);
          setTimeout(() => {
            const printBtn = document.getElementById('print-tax-invoice-btn');
            if (printBtn) {
              printBtn.click();
            }
          }, 350);
          return {
            success: true,
            message: `Opened invoice ${targetSale.invoiceNumber} and initiated print dialog.`,
            id: targetSale.invoiceNumber,
          };
        }
        return { success: false, message: `Invoice ${invNum || 'specified'} could not be found.` };
      }

      if (action.type === 'PROPOSE_CREATE_REPAIR') {
        const p = action.payload || {};
        const newJob = createRepairJob({
          customerName: p.customerName || 'Walk-in Customer',
          customerPhone: p.customerPhone || '',
          deviceType: p.deviceType || 'Laptop',
          brand: p.brand || 'Laptop',
          model: p.model || 'Standard',
          serialNumber: p.serialNumber,
          customerComplaint: p.customerComplaint || 'General diagnostic & testing',
          diagnosis: p.diagnosis || 'Intake assessment',
          physicalCondition: p.physicalCondition || 'Normal workshop intake wear',
          estimatedCost: Number(p.estimatedCost) || 0,
          advancePayment: Number(p.advancePayment) || 0,
          notes: p.notes || 'Created via Shop Assistant AI Voice Agent',
        });
        return {
          success: true,
          message: `Repair job created successfully! Job ID: ${newJob.id}`,
          id: newJob.id,
        };
      }

      if (action.type === 'PROPOSE_CREATE_SALE') {
        const p = action.payload || {};
        const newSale = createSale({
          customerId: p.customerId || 'CUST-WALKIN',
          customerName: p.customerName || 'Walk-in Customer',
          customerPhone: p.customerPhone || '',
          items: p.items || [
            {
              name: p.productName || 'Sale Item',
              serialNumber: p.serialNumber,
              unitPrice: Number(p.totalAmount || p.salePrice || 0),
              quantity: Number(p.quantity || 1),
              total: Number(p.totalAmount || p.salePrice || 0),
              warranty: p.warranty || '3 Months Shop Warranty',
            },
          ],
          subtotal: Number(p.subtotal || p.totalAmount || p.salePrice || 0),
          discount: Number(p.discount || 0),
          tax: 0,
          totalAmount: Number(p.totalAmount || p.salePrice || 0),
          amountReceived: Number(p.amountReceived || p.totalAmount || 0),
          balance: Math.max(
            0,
            Number(p.totalAmount || p.salePrice || 0) - Number(p.amountReceived || p.totalAmount || 0)
          ),
          paymentMethod: p.paymentMethod || 'Cash',
          notes: p.notes || 'Recorded via Shop Assistant AI Voice Agent',
        });
        return {
          success: true,
          message: `Sale recorded successfully! Invoice Number: ${newSale.invoiceNumber}`,
          id: newSale.invoiceNumber,
        };
      }

      if (action.type === 'PROPOSE_CREATE_EXPENSE') {
        const p = action.payload || {};
        addExpense({
          category: p.category || 'Miscellaneous',
          amount: Number(p.amount) || 0,
          recipient: p.recipient || 'Workshop Counter',
          paymentMethod: p.paymentMethod || 'Cash',
          notes: p.notes || 'Recorded via Shop Assistant AI Voice Agent',
        });
        return {
          success: true,
          message: `Expense of ₹${Number(p.amount || 0).toLocaleString('en-IN')} recorded successfully.`,
        };
      }

      if (action.type === 'PROPOSE_UPDATE_STATUS') {
        const p = action.payload || {};
        if (p.jobId && p.newStatus) {
          updateRepairStatus(
            p.jobId,
            p.newStatus,
            p.note || 'Status updated via Shop Assistant AI Voice Agent'
          );
          return {
            success: true,
            message: `Job ${p.jobId} status updated to '${p.newStatus}'.`,
            id: p.jobId,
          };
        }
        return { success: false, message: 'Missing Job ID or target status.' };
      }

      if (action.type === 'PROPOSE_TECH_RETURN') {
        const p = action.payload || {};
        if (p.jobId) {
          markReturnedFromTechnician(
            p.jobId,
            {
              returnDate: new Date().toISOString(),
              workCompleted: p.workCompleted || 'Specialist chip repair completed',
              partsUsed: p.partsUsed || 'Motherboard component',
              finalTechnicianCharge: Number(p.finalTechnicianCharge) || 0,
              deviceCondition: p.deviceCondition || 'Working & tested',
              remainingProblem: p.remainingProblem || 'None',
              technicianNotes: p.technicianNotes || 'Recorded via Shop Assistant AI Voice Agent',
            },
            'Returned'
          );
          return {
            success: true,
            message: `Job ${p.jobId} successfully marked returned from outside technician and moved to Testing queue.`,
            id: p.jobId,
          };
        }
        return { success: false, message: 'Missing Job ID.' };
      }

      return { success: false, message: `Unsupported action type: ${action.type}` };
    },
    [
      db,
      setActiveTab,
      setSelectedRepairId,
      setSelectedDeviceId,
      setSelectedInvoice,
      setGlobalSearchQuery,
      createRepairJob,
      createSale,
      addExpense,
      updateRepairStatus,
      markReturnedFromTechnician,
    ]
  );

  const exportBackup = useCallback((): BackupEnvelope => {
    const backup: BackupEnvelope = {
      app: 'Laptop Shop Manager & Tracker - Arora Laptop Hisar',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      shopName: 'Arora Laptop Hisar',
      shopAddress: 'Shop No. 14, Computer Market, Near Old Bus Stand, Hisar, Haryana - 125001',
      recordCounts: {
        customers: db.customers?.length || 0,
        repairs: db.repairs?.length || 0,
        inventory: db.inventory?.length || 0,
        sales: db.sales?.length || 0,
        payments: db.payments?.length || 0,
        expenses: db.expenses?.length || 0,
        technicians: db.technicians?.length || 0,
      },
      data: db,
    };
    return backup;
  }, [db]);

  const restoreBackup = useCallback(
    async (
      backupData: any,
      options: { preserveTestCustomer?: boolean } = { preserveTestCustomer: true }
    ): Promise<{ success: boolean; message: string; recordCounts?: any }> => {
      try {
        const incomingDb: AppDatabase = backupData.data || backupData;
        const requiredKeys: (keyof AppDatabase)[] = [
          'customers',
          'repairs',
          'inventory',
          'sales',
          'payments',
          'expenses',
          'technicians',
        ];
        const missingKeys = requiredKeys.filter((k) => !Array.isArray(incomingDb[k]));
        if (missingKeys.length > 0) {
          return {
            success: false,
            message: `Invalid backup file: Missing array collections: ${missingKeys.join(', ')}`,
          };
        }

        // Strict preservation of TEST CUSTOMER
        let targetCustomers = [...incomingDb.customers];
        if (options.preserveTestCustomer !== false) {
          const currentTestCust =
            db.customers?.find(
              (c) => c.id === 'CUST-TEST' || c.name?.toUpperCase().includes('TEST CUSTOMER')
            ) ||
            initialData.customers.find(
              (c) => c.id === 'CUST-TEST' || c.name?.toUpperCase().includes('TEST CUSTOMER')
            );

          if (
            currentTestCust &&
            !targetCustomers.some(
              (c) => c.id === currentTestCust.id || c.name?.toUpperCase().includes('TEST CUSTOMER')
            )
          ) {
            targetCustomers.push(currentTestCust);
          }
        }

        const validatedDb: AppDatabase = {
          lastUpdated: new Date().toISOString(),
          customers: targetCustomers,
          repairs: incomingDb.repairs,
          inventory: incomingDb.inventory,
          sales: incomingDb.sales,
          payments: incomingDb.payments,
          expenses: incomingDb.expenses,
          technicians: incomingDb.technicians,
        };

        // Attempt server-side snapshot & disk write
        let serverWriteSuccess = false;
        try {
          const res = await fetch('/api/backup/restore', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(validatedDb),
          });
          if (res.ok) {
            serverWriteSuccess = true;
          }
        } catch (serverErr) {
          console.warn('Backend restore endpoint call error:', serverErr);
        }

        // Sync local client state & localStorage
        syncDatabase(validatedDb);

        return {
          success: true,
          message: serverWriteSuccess
            ? 'Complete backup restored successfully to server store.json and local storage. Pre-restore snapshot created.'
            : 'Complete backup restored to local application storage.',
          recordCounts: {
            customers: validatedDb.customers.length,
            repairs: validatedDb.repairs.length,
            inventory: validatedDb.inventory.length,
            sales: validatedDb.sales.length,
            payments: validatedDb.payments.length,
            expenses: validatedDb.expenses.length,
            technicians: validatedDb.technicians.length,
          },
        };
      } catch (err: any) {
        console.error('Error during restoreBackup execution:', err);
        return {
          success: false,
          message: err?.message || 'Unexpected failure while parsing or restoring backup.',
        };
      }
    },
    [db, syncDatabase]
  );

  // Compute Alerts and Warnings
  const nowMs = Date.now();
  const alerts = {
    // Overdue Repairs (expected delivery date passed and not delivered/cancelled)
    overdueRepairs: db.repairs.filter(r => {
      if (r.status === 'Delivered' || r.status === 'Cancelled') return false;
      return new Date(r.expectedDeliveryDate).getTime() < nowMs;
    }),

    // Overdue Technician Devices
    overdueTechnicians: db.repairs.filter(r => {
      if (r.status !== 'Sent To Outside Technician' || !r.outsideDispatch) return false;
      return new Date(r.outsideDispatch.expectedReturnDate).getTime() < nowMs;
    }),

    // Pending Customer Payments
    pendingCustomerPayments: [
      // From Repairs
      ...db.repairs
        .filter(r => r.remainingAmount > 0 && r.status !== 'Cancelled')
        .map(r => {
          const cust = db.customers.find(c => c.id === r.customerId) || {
            id: r.customerId,
            name: r.customerName,
            phone: r.customerPhone,
            createdAt: r.receivedDate,
          };
          return {
            customer: cust,
            balance: r.remainingAmount,
            reference: `Repair ${r.id} (${r.brand} ${r.model})`,
          };
        }),
      // From Sales
      ...db.sales
        .filter(s => s.balance > 0)
        .map(s => {
          const cust = db.customers.find(c => c.id === s.customerId) || {
            id: s.customerId,
            name: s.customerName,
            phone: s.customerPhone,
            createdAt: s.date,
          };
          return {
            customer: cust,
            balance: s.balance,
            reference: `Invoice ${s.invoiceNumber}`,
          };
        }),
    ],

    // Expiring Warranties (within 30 days)
    expiringWarranties: [
      ...db.repairs
        .filter(r => r.status === 'Delivered' && r.deliveredDate && r.warrantyDays)
        .map(r => {
          const deliveredAt = new Date(r.deliveredDate!).getTime();
          const expiresAt = deliveredAt + (r.warrantyDays || 30) * 86400000;
          const daysLeft = Math.ceil((expiresAt - nowMs) / 86400000);
          return {
            type: 'repair' as const,
            name: `${r.customerName} - ${r.brand} ${r.model}`,
            expiryDate: new Date(expiresAt).toISOString(),
            daysLeft,
            ref: r.id,
          };
        })
        .filter(w => w.daysLeft <= 30),
    ],

    // Low stock parts or laptops
    lowStock: db.inventory.filter(i => i.quantity <= i.minStockAlert),
  };

  return (
    <AppContext.Provider
      value={{
        db,
        loading,
        activeTab,
        setActiveTab,
        selectedRepairId,
        setSelectedRepairId,
        selectedDeviceId,
        setSelectedDeviceId,
        selectedInvoice,
        setSelectedInvoice,
        globalSearchQuery,
        setGlobalSearchQuery,
        isNewRepairOpen,
        setIsNewRepairOpen,
        isNewSaleOpen,
        setIsNewSaleOpen,
        isAddStockOpen,
        setIsAddStockOpen,
        isAddCustomerOpen,
        setIsAddCustomerOpen,
        isDispatchOpen,
        setIsDispatchOpen,
        isMarkReturnedOpen,
        setIsMarkReturnedOpen,
        isBackupModalOpen,
        setIsBackupModalOpen,
        isVoiceAssistantOpen,
        setIsVoiceAssistantOpen,
        dispatchJobTarget,
        setDispatchJobTarget,
        executeAssistantAction,
        exportBackup,
        restoreBackup,
        createRepairJob,
        updateRepairJob,
        updateRepairStatus,
        dispatchToTechnician,
        markReturnedFromTechnician,
        createSale,
        addInventoryItem,
        updateInventoryItem,
        addCustomer,
        updateCustomer,
        addPayment,
        addExpense,
        addTechnician,
        resetToSampleData,
        alerts,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
