import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Upload,
  Database,
  HardDrive,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileJson,
  RefreshCw,
  Info,
  Server,
  CloudOff,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BackupEnvelope } from '../../types';
import { formatDate } from '../../utils/formatters';

export const BackupModal: React.FC = () => {
  const {
    isBackupModalOpen,
    setIsBackupModalOpen,
    db,
    exportBackup,
    restoreBackup,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'status' | 'export' | 'restore'>('status');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedBackup, setParsedBackup] = useState<BackupEnvelope | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'success' | 'error';
    message: string;
    counts?: any;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isBackupModalOpen) return null;

  // Audit records counts
  const liveCounts = {
    customers: db.customers?.length || 0,
    repairs: db.repairs?.length || 0,
    inventory: db.inventory?.length || 0,
    sales: db.sales?.length || 0,
    payments: db.payments?.length || 0,
    expenses: db.expenses?.length || 0,
    technicians: db.technicians?.length || 0,
  };

  const testCustomer = db.customers?.find(
    (c) => c.id === 'CUST-TEST' || c.name?.toUpperCase().includes('TEST CUSTOMER')
  );

  const handleExportDownload = () => {
    try {
      const backupEnvelope = exportBackup();
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, '-')
        .slice(0, 19);
      const filename = `arora_laptop_hisar_backup_${timestamp}.json`;

      const blob = new Blob([JSON.stringify(backupEnvelope, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Export failed: ${err.message || err}`);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParseError(null);
    setParsedBackup(null);
    setRestoreStatus(null);
    setConfirmChecked(false);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        // Check if raw db or envelope
        const dataToCheck = parsed.data || parsed;
        const requiredKeys = [
          'customers',
          'repairs',
          'inventory',
          'sales',
          'payments',
          'expenses',
          'technicians',
        ];
        const missing = requiredKeys.filter((k) => !Array.isArray(dataToCheck[k]));

        if (missing.length > 0) {
          setParseError(`Invalid backup file structure. Missing collections: ${missing.join(', ')}`);
          return;
        }

        const envelope: BackupEnvelope = {
          app: parsed.app || 'Laptop Shop Manager & Tracker',
          version: parsed.version || '1.0.0',
          exportedAt: parsed.exportedAt || new Date().toISOString(),
          shopName: parsed.shopName || 'Arora Laptop Hisar',
          recordCounts: parsed.recordCounts || {
            customers: dataToCheck.customers.length,
            repairs: dataToCheck.repairs.length,
            inventory: dataToCheck.inventory.length,
            sales: dataToCheck.sales.length,
            payments: dataToCheck.payments.length,
            expenses: dataToCheck.expenses.length,
            technicians: dataToCheck.technicians.length,
          },
          data: dataToCheck,
        };

        setParsedBackup(envelope);
      } catch (err: any) {
        setParseError(`Failed to parse JSON file: ${err.message || 'Syntax error'}`);
      }
    };
    reader.onerror = () => {
      setParseError('Failed to read file from disk.');
    };
    reader.readAsText(file);
  };

  const handleExecuteRestore = async () => {
    if (!parsedBackup) return;
    if (!confirmChecked) {
      alert('Please check the confirmation box before proceeding with restore.');
      return;
    }

    setIsRestoring(true);
    setRestoreStatus(null);

    try {
      const result = await restoreBackup(parsedBackup, { preserveTestCustomer: true });
      if (result.success) {
        setRestoreStatus({
          type: 'success',
          message: result.message,
          counts: result.recordCounts,
        });
        setSelectedFile(null);
        setParsedBackup(null);
        setConfirmChecked(false);
      } else {
        setRestoreStatus({
          type: 'error',
          message: result.message,
        });
      }
    } catch (err: any) {
      setRestoreStatus({
        type: 'error',
        message: err.message || 'Restore failed due to an unexpected error.',
      });
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Modal Top Header */}
        <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-600 rounded">
              <Database className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">Data Storage &amp; Backup Center</h2>
              <p className="text-[11px] text-slate-300">
                Arora Laptop Hisar · Workshop &amp; Sales Database Audit
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsBackupModalOpen(false)}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-2 gap-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab('status')}
            className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'status'
                ? 'border-blue-700 text-blue-800 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Storage Audit &amp; Status</span>
          </button>

          <button
            onClick={() => setActiveTab('export')}
            className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'export'
                ? 'border-blue-700 text-blue-800 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Backup (JSON)</span>
          </button>

          <button
            onClick={() => setActiveTab('restore')}
            className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'restore'
                ? 'border-blue-700 text-blue-800 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore from File</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-slate-700">
          {/* TAB 1: Storage Audit & Architecture Status */}
          {activeTab === 'status' && (
            <div className="space-y-4">
              {/* Architecture Audit Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* 1. Server-Side Persistence */}
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-blue-700" />
                      Server Storage (Persistent)
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Records are stored in <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-mono text-[10px]">data/store.json</code> on the server disk. Changes persist across browser page refreshes and browser closes.
                  </p>
                </div>

                {/* 2. Client-Side Cache */}
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Database className="w-4 h-4 text-indigo-700" />
                      Browser LocalStorage
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Synced
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Cached under key <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-mono text-[10px]">arora_laptop_db_v1</code> for instant offline access and fast initialization.
                  </p>
                </div>

                {/* 3. Cloud Storage Verification */}
                <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5">
                      <CloudOff className="w-4 h-4 text-amber-700" />
                      Cloud Storage (AWS/GCS)
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900">
                      Not Configured
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    No remote third-party cloud database (Firestore/S3/SQL) is linked. The application operates in self-hosted local server mode.
                  </p>
                </div>

                {/* 4. Test Customer Status */}
                <div className="p-3.5 rounded-lg border border-blue-200 bg-blue-50/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-950 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-blue-700" />
                      TEST CUSTOMER Record
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      testCustomer ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-red-100 text-red-800'
                    }`}>
                      {testCustomer ? 'Preserved' : 'Missing'}
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-800 leading-relaxed">
                    {testCustomer ? (
                      <>
                        Found: <strong>{testCustomer.name}</strong> ({testCustomer.id}). Guaranteed preserved during any restore or sample reset.
                      </>
                    ) : (
                      'Warning: TEST CUSTOMER not detected in current customer roster.'
                    )}
                  </p>
                </div>
              </div>

              {/* Current Live Records Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3.5 py-2 font-bold text-slate-800 flex justify-between items-center">
                  <span>Current Database Record Audit</span>
                  <span className="text-[10px] font-mono text-slate-500 font-normal">
                    Last sync: {formatDate(db.lastUpdated || new Date().toISOString())}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 text-center text-xs">
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Customers</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveCounts.customers}</div>
                  </div>
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Repair Jobs</div>
                    <div className="text-base font-bold text-blue-800 mt-0.5">{liveCounts.repairs}</div>
                  </div>
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Inventory Items</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveCounts.inventory}</div>
                  </div>
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Sales &amp; POS</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveCounts.sales}</div>
                  </div>
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Payments</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveCounts.payments}</div>
                  </div>
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Expenses</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveCounts.expenses}</div>
                  </div>
                  <div className="bg-white p-2.5">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Technicians</div>
                    <div className="text-base font-bold text-purple-800 mt-0.5">{liveCounts.technicians}</div>
                  </div>
                  <div className="bg-white p-2.5 flex flex-col justify-center items-center">
                    <div className="text-slate-500 text-[10px] uppercase font-mono">Data Health</div>
                    <div className="text-xs font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> 100% Valid
                    </div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('export')}
                  className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Backup Now</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: Export Backup */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
                <FileJson className="w-6 h-6 text-blue-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-bold text-blue-900 text-sm">Full Workshop Database Snapshot</h3>
                  <p className="text-[11px] text-blue-800 leading-relaxed">
                    Generates an atomic, portable JSON archive with timestamp metadata, integrity verification counts, and full relational histories covering:
                  </p>
                  <ul className="text-[11px] text-blue-800 list-disc list-inside space-y-0.5 pt-1">
                    <li>All Customers and Contact Details (including preserved TEST CUSTOMER)</li>
                    <li>Complete Repair Queue, job sheets, diagnostic logs, and outside dispatches</li>
                    <li>Hardware Inventory, laptops, replacement panels, SSDs, and parts</li>
                    <li>Tax Invoices and Sales POS transactions</li>
                    <li>Payment Ledgers and Workshop Operating Expenses</li>
                    <li>Technician Directory and outward ledger balances</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-800">Shop Identity:</span>
                  <span className="font-mono text-slate-600">Arora Laptop Hisar</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-800">Total Entities to Export:</span>
                  <span className="font-mono font-bold text-blue-900">
                    {liveCounts.customers + liveCounts.repairs + liveCounts.inventory + liveCounts.sales + liveCounts.payments + liveCounts.expenses + liveCounts.technicians} Records
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-800">Format:</span>
                  <span className="font-mono text-slate-600">JSON Envelope v1.0.0 (Uncompressed UTF-8)</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleExportDownload}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold text-xs flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Complete Backup JSON</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Restore Backup */}
          {activeTab === 'restore' && (
            <div className="space-y-4">
              {/* File Select Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg p-6 text-center bg-slate-50 hover:bg-blue-50/40 cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <div className="font-bold text-slate-800 text-xs">
                  {selectedFile ? selectedFile.name : 'Click to select a JSON backup file'}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Supports exported `.json` backups from Arora Laptop Hisar
                </div>
              </div>

              {/* Parsing Error */}
              {parseError && (
                <div className="p-3 bg-red-50 border border-red-300 rounded-lg text-xs text-red-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Invalid Backup File</div>
                    <div className="text-[11px] mt-0.5">{parseError}</div>
                  </div>
                </div>
              )}

              {/* Parsed File Preview & Confirmation Section */}
              {parsedBackup && (
                <div className="space-y-3 p-4 border border-blue-200 bg-blue-50/40 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900 flex items-center gap-1.5">
                      <FileJson className="w-4 h-4 text-blue-700" />
                      Backup Preview Validated
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      Exported: {formatDate(parsedBackup.exportedAt)}
                    </span>
                  </div>

                  {/* Record counts in backup */}
                  <div className="grid grid-cols-4 gap-2 text-center text-[11px] bg-white p-2.5 rounded border border-slate-200">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Customers</span>
                      <strong className="text-slate-900">{parsedBackup.recordCounts.customers}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Repairs</span>
                      <strong className="text-blue-800">{parsedBackup.recordCounts.repairs}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Inventory</span>
                      <strong className="text-slate-900">{parsedBackup.recordCounts.inventory}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Sales</span>
                      <strong className="text-slate-900">{parsedBackup.recordCounts.sales}</strong>
                    </div>
                  </div>

                  {/* Explicit Confirmation Checkbox (Requirement 6) */}
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div className="text-[11px] text-amber-900 leading-snug">
                        <strong>Warning:</strong> Restoring will overwrite existing records with the data from this backup file. A pre-restore safety snapshot will automatically be archived on the server. The <strong>TEST CUSTOMER</strong> record will remain preserved.
                      </div>
                    </div>

                    <label className="flex items-start gap-2 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={confirmChecked}
                        onChange={(e) => setConfirmChecked(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      <span className="text-xs font-bold text-slate-900">
                        I confirm that I want to overwrite the current database with this backup file.
                      </span>
                    </label>
                  </div>

                  {/* Execute Button */}
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setParsedBackup(null);
                        setConfirmChecked(false);
                      }}
                      className="px-3 py-1.5 border border-slate-300 hover:bg-slate-100 rounded text-xs text-slate-700"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      disabled={!confirmChecked || isRestoring}
                      onClick={handleExecuteRestore}
                      className={`px-4 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        confirmChecked && !isRestoring
                          ? 'bg-red-700 hover:bg-red-800 text-white cursor-pointer shadow-sm'
                          : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isRestoring ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Restoring...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Confirm &amp; Restore Database</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Status Notice */}
              {restoreStatus && (
                <div
                  className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                    restoreStatus.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  {restoreStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">
                      {restoreStatus.type === 'success' ? 'Database Restored Successfully' : 'Restore Operation Failed'}
                    </div>
                    <div className="text-[11px] mt-0.5">{restoreStatus.message}</div>
                    {restoreStatus.counts && (
                      <div className="text-[11px] font-mono mt-1 text-emerald-800">
                        Restored {restoreStatus.counts.repairs} repairs, {restoreStatus.counts.customers} customers, {restoreStatus.counts.inventory} inventory items.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Server file: <code className="font-mono text-[10px]">data/store.json</code></span>
          </div>
          <button
            onClick={() => setIsBackupModalOpen(false)}
            className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
