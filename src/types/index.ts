export type RepairStatus =
  | 'Received'
  | 'Diagnosis'
  | 'Repair In Shop'
  | 'Waiting For Parts'
  | 'Sent To Outside Technician'
  | 'Returned'
  | 'Testing'
  | 'Ready For Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  createdAt: string;
  notes?: string;
}

export interface HistoryEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  previousStatus?: string;
  newStatus?: string;
}

export interface OutsideDispatch {
  id: string;
  jobId: string;
  technicianName: string;
  technicianPhone: string;
  faultDescription: string;
  sentDate: string; // ISO string
  expectedReturnDate: string;
  partsSent: string;
  estimatedCharges: number;
  notes?: string;
  status: 'Sent' | 'Returned' | 'Overdue';
  returnDetails?: {
    returnDate: string;
    workCompleted: string;
    partsUsed: string;
    finalTechnicianCharge: number;
    deviceCondition: string;
    remainingProblem?: string;
    technicianNotes?: string;
  };
}

export interface RepairJob {
  id: string; // e.g. ALH-1042
  customerId: string;
  customerName: string;
  customerPhone: string;
  deviceType: 'Laptop' | 'Desktop' | 'MacBook' | 'All-in-One' | 'Other';
  brand: string;
  model: string;
  serialNumber: string;
  customerComplaint: string;
  diagnosis: string;
  physicalCondition: string;
  accessoriesReceived: string[]; // e.g. ["Original 65W Charger", "Laptop Bag", "Wireless Mouse"]
  photos: string[];
  estimatedCost: number;
  advancePayment: number;
  remainingAmount: number;
  receivedDate: string;
  expectedDeliveryDate: string;
  status: RepairStatus;
  currentLocation: 'Workshop Bench 1' | 'Workshop Bench 2' | 'Parts Rack' | 'Outside Technician' | 'Delivery Counter' | 'Delivered to Customer';
  notes?: string;
  outsideDispatch?: OutsideDispatch;
  assignedTechnician?: string;
  partsUsed: Array<{
    partId?: string;
    name: string;
    cost: number;
    quantity: number;
  }>;
  history: HistoryEvent[];
  warrantyDays?: number;
  deliveredDate?: string;
}

export interface InventoryItem {
  id: string;
  category: 'Laptop' | 'Desktop' | 'RAM' | 'SSD' | 'HDD' | 'Charger' | 'Battery' | 'Display' | 'Motherboard' | 'Keyboard' | 'Other Part';
  brand: string;
  model: string;
  serialNumber?: string;
  // Specifications for complete machines
  specs?: {
    cpu?: string;
    ram?: string;
    storage?: string;
    gpu?: string;
    condition?: 'Brand New' | 'Refurbished Grade A' | 'Refurbished Grade B' | 'Used';
  };
  purchasePrice: number;
  salePrice: number;
  quantity: number;
  minStockAlert: number;
  supplier: string;
  warrantyPeriod: string; // e.g. "6 Months Shop Warranty"
  photos: string[];
  createdAt: string;
  notes?: string;
}

export interface SaleRecord {
  id: string; // e.g. INV-2026-101
  invoiceNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  items: Array<{
    inventoryId?: string;
    name: string;
    serialNumber?: string;
    quantity: number;
    unitPrice: number;
    total: number;
    warranty: string;
  }>;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  amountReceived: number;
  balance: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  date: string;
  type: 'Customer Repair' | 'Customer Sale' | 'Technician Payout' | 'Supplier Payment' | 'Customer Advance';
  partyName: string;
  partyPhone?: string;
  referenceId: string; // Job ID, Invoice ID, or PO ID
  amount: number;
  method: PaymentMethod;
  status: 'Completed' | 'Pending' | 'Partial';
  notes?: string;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: 'Rent' | 'Electricity' | 'Parts Purchase' | 'Technician Charges' | 'Transport' | 'Tools & Consumables' | 'Tea & Refreshment' | 'Miscellaneous';
  amount: number;
  recipient: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface TechnicianContact {
  id: string;
  name: string;
  phone: string;
  specialty: string; // e.g., "Motherboard BGA & PCH Level", "Display Panel Re-bonding", "GPU Reballing"
  address: string;
  totalJobsSent: number;
  activeJobs: number;
  totalPaid: number;
  pendingDue: number;
}

export interface AppDatabase {
  customers: Customer[];
  repairs: RepairJob[];
  inventory: InventoryItem[];
  sales: SaleRecord[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  technicians: TechnicianContact[];
  lastUpdated: string;
}

export interface BackupEnvelope {
  app: string;
  version: string;
  exportedAt: string;
  shopName: string;
  shopAddress?: string;
  recordCounts: {
    customers: number;
    repairs: number;
    inventory: number;
    sales: number;
    payments: number;
    expenses: number;
    technicians: number;
  };
  data: AppDatabase;
}
