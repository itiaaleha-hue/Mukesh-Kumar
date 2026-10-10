import { RepairStatus } from '../types';

export const formatINR = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

export const formatDateTime = (dateStr: string): string => {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

export const calculateDaysDifference = (fromDate: string, toDate?: string): number => {
  const start = new Date(fromDate).getTime();
  const end = toDate ? new Date(toDate).getTime() : Date.now();
  const diffDays = Math.floor((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
};

export const getStatusStyle = (status: RepairStatus) => {
  switch (status) {
    case 'Received':
      return {
        bg: 'bg-slate-100 text-slate-800 border-slate-300',
        dot: 'bg-slate-500',
        stripe: 'border-l-slate-400',
      };
    case 'Diagnosis':
      return {
        bg: 'bg-amber-50 text-amber-800 border-amber-300',
        dot: 'bg-amber-500',
        stripe: 'border-l-amber-500',
      };
    case 'Repair In Shop':
      return {
        bg: 'bg-blue-50 text-blue-800 border-blue-300',
        dot: 'bg-blue-600',
        stripe: 'border-l-blue-600',
      };
    case 'Waiting For Parts':
      return {
        bg: 'bg-orange-50 text-orange-800 border-orange-300',
        dot: 'bg-orange-500',
        stripe: 'border-l-orange-500',
      };
    case 'Sent To Outside Technician':
      return {
        bg: 'bg-purple-50 text-purple-800 border-purple-300',
        dot: 'bg-purple-600',
        stripe: 'border-l-purple-600',
      };
    case 'Returned':
      return {
        bg: 'bg-indigo-50 text-indigo-800 border-indigo-300',
        dot: 'bg-indigo-600',
        stripe: 'border-l-indigo-600',
      };
    case 'Testing':
      return {
        bg: 'bg-cyan-50 text-cyan-800 border-cyan-300',
        dot: 'bg-cyan-600',
        stripe: 'border-l-cyan-600',
      };
    case 'Ready For Delivery':
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        dot: 'bg-emerald-600',
        stripe: 'border-l-emerald-600',
      };
    case 'Delivered':
      return {
        bg: 'bg-teal-50 text-teal-800 border-teal-300',
        dot: 'bg-teal-600',
        stripe: 'border-l-teal-600',
      };
    case 'Cancelled':
      return {
        bg: 'bg-red-50 text-red-800 border-red-300',
        dot: 'bg-red-600',
        stripe: 'border-l-red-600',
      };
    default:
      return {
        bg: 'bg-slate-50 text-slate-700 border-slate-200',
        dot: 'bg-slate-400',
        stripe: 'border-l-slate-300',
      };
  }
};
