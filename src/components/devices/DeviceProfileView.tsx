import React, { useState, useMemo } from 'react';
import {
  Cpu,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  User,
  Wrench,
  Truck,
  IndianRupee,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, formatDate, formatDateTime } from '../../utils/formatters';

const TIMELINE_STEPS = [
  'Received',
  'Diagnosis',
  'Repair In Shop',
  'Sent To Outside Technician',
  'Returned',
  'Testing',
  'Ready For Delivery',
  'Delivered',
];

export const DeviceProfileView: React.FC = () => {
  const { db, selectedDeviceId, setSelectedDeviceId, setSelectedRepairId, setActiveTab } = useApp();

  const [serialQuery, setSerialQuery] = useState('');

  // Extract unique serial numbers from repairs and inventory
  const allDevices = useMemo(() => {
    const map = new Map<string, { serial: string; brand: string; model: string; source: 'repair' | 'inventory' }>();

    db.repairs.forEach((r) => {
      if (r.serialNumber) {
        map.set(r.serialNumber, {
          serial: r.serialNumber,
          brand: r.brand,
          model: r.model,
          source: 'repair',
        });
      }
    });

    db.inventory.forEach((i) => {
      if (i.serialNumber) {
        map.set(i.serialNumber, {
          serial: i.serialNumber,
          brand: i.brand,
          model: i.model,
          source: 'inventory',
        });
      }
    });

    return Array.from(map.values());
  }, [db.repairs, db.inventory]);

  // Active serial to display
  const activeSerial = selectedDeviceId || allDevices[0]?.serial;

  // Find all repairs with this serial number
  const relatedRepairs = db.repairs.filter(r => r.serialNumber === activeSerial);
  const latestRepair = relatedRepairs[0]; // newest repair

  // Find inventory item if it's a stocked machine
  const inventoryMatch = db.inventory.find(i => i.serialNumber === activeSerial);

  // Associated customer
  const customer = latestRepair
    ? db.customers.find(c => c.id === latestRepair.customerId) || {
        name: latestRepair.customerName,
        phone: latestRepair.customerPhone,
      }
    : null;

  // Associated payments
  const relatedPayments = db.payments.filter(
    p => relatedRepairs.some(r => r.id === p.referenceId)
  );

  // Associated parts used across all repairs
  const allPartsUsed = relatedRepairs.flatMap(r => r.partsUsed);

  // Timeline progress index
  const currentStatusIndex = latestRepair
    ? TIMELINE_STEPS.indexOf(latestRepair.status)
    : -1;

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-700" />
            <span>Permanent Device Lifetime Profile</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Hardware serial lifecycle tracking: warranty, parts history, bench dispatches, and diagnostics.
          </p>
        </div>

        {/* Quick Device Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-mono text-slate-500">Select Serial:</label>
          <select
            value={activeSerial || ''}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="p-1.5 border border-slate-300 rounded text-xs font-mono font-semibold text-slate-900 bg-white"
          >
            {allDevices.map((d) => (
              <option key={d.serial} value={d.serial}>
                {d.brand} {d.model} ({d.serial})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Profile Card */}
      {latestRepair || inventoryMatch ? (
        <div className="space-y-6">
          {/* Top Hardware Banner */}
          <div className="bg-white border border-[#E2E8F0] p-5 rounded-lg shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    SN: {activeSerial}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    Type: {latestRepair?.deviceType || inventoryMatch?.category}
                  </span>
                </div>
                <h2 className="text-lg font-display font-bold text-slate-900">
                  {latestRepair?.brand || inventoryMatch?.brand}{' '}
                  {latestRepair?.model || inventoryMatch?.model}
                </h2>
                <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                  {customer && (
                    <span>
                      Registered Owner: <strong>{customer.name}</strong> ({customer.phone})
                    </span>
                  )}
                  <span>·</span>
                  <span>
                    Current Location:{' '}
                    <strong className="text-blue-900">
                      {latestRepair?.currentLocation || 'In Stock Shelf'}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-start md:items-end justify-between gap-1 text-right">
                <div className="text-[11px] font-mono uppercase text-slate-500">
                  Current Status
                </div>
                <div className="text-xs font-mono font-bold px-3 py-1 bg-blue-50 text-blue-800 border border-blue-300 rounded uppercase">
                  {latestRepair?.status || 'In Stock'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Total Workshop Encounters: {relatedRepairs.length}
                </div>
              </div>
            </div>

            {/* Visual 8-Step Timeline from Prompt:
                Received → Diagnosis → Repair → Technician → Returned → Testing → Ready → Delivered */}
            <div className="pt-5">
              <div className="text-[11px] font-mono text-slate-500 uppercase tracking-wider mb-3">
                Lifecycle Progression Tracker
              </div>
              <div className="overflow-x-auto pb-2">
                <div className="flex items-center min-w-[700px] justify-between relative">
                  {/* Connecting line */}
                  <div className="absolute top-3 left-4 right-4 h-0.5 bg-slate-200 -z-0" />

                  {TIMELINE_STEPS.map((step, idx) => {
                    const isCompleted = currentStatusIndex >= idx;
                    const isCurrent = currentStatusIndex === idx;

                    return (
                      <div key={step} className="flex flex-col items-center relative z-10">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono transition-all ${
                            isCurrent
                              ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                              : isCompleted
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border-2 border-slate-300 text-slate-400'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <span
                          className={`text-[10px] mt-1.5 font-medium text-center whitespace-nowrap ${
                            isCurrent
                              ? 'text-blue-900 font-bold'
                              : isCompleted
                              ? 'text-slate-800'
                              : 'text-slate-400'
                          }`}
                        >
                          {step.replace('Sent To Outside Technician', 'Technician').replace('Repair In Shop', 'Repair')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Details 3-Column Layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Complete Repair History */}
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-blue-700" />
                  <span>Repair History ({relatedRepairs.length})</span>
                </h3>
              </div>
              <div className="space-y-2">
                {relatedRepairs.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      setSelectedRepairId(r.id);
                      setActiveTab('repairs');
                    }}
                    className="p-2.5 rounded border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 cursor-pointer text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-blue-900">{r.id}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {formatDate(r.receivedDate)}
                      </span>
                    </div>
                    <div className="text-slate-700 mt-1 line-clamp-2">{r.customerComplaint}</div>
                    <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                      <span>Status: {r.status}</span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatINR(r.estimatedCost)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Parts & Components Lifetime History */}
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-700" />
                  <span>Parts &amp; Upgrades Replaced</span>
                </h3>
              </div>
              <div className="space-y-1.5">
                {allPartsUsed.length === 0 ? (
                  <div className="text-xs text-slate-400 py-4 text-center">
                    No hardware parts replacement logged.
                  </div>
                ) : (
                  allPartsUsed.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-slate-50 rounded border border-slate-200 text-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{p.name}</div>
                        <div className="text-[10px] text-slate-500">Qty: {p.quantity}</div>
                      </div>
                      <div className="font-mono font-semibold text-slate-800">
                        {formatINR(p.cost * p.quantity)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Outside Technician & Payment History */}
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-700" />
                  <span>Technician &amp; Financials</span>
                </h3>
              </div>

              {latestRepair?.outsideDispatch && (
                <div className="p-2.5 bg-purple-50 rounded border border-purple-200 text-xs space-y-1">
                  <div className="font-semibold text-purple-900">Outside Dispatch Record</div>
                  <div className="text-[11px] text-slate-700">
                    Tech: {latestRepair.outsideDispatch.technicianName}
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Fault: {latestRepair.outsideDispatch.faultDescription}
                  </div>
                  <div className="text-[11px] font-mono text-purple-800">
                    Charges: {formatINR(latestRepair.outsideDispatch.estimatedCharges)}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-slate-500 uppercase">
                  Payments Received
                </div>
                {relatedPayments.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">No payment transactions.</div>
                ) : (
                  relatedPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="p-2 bg-slate-50 rounded text-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-800">{pay.type}</div>
                        <div className="text-[10px] text-slate-400">{formatDate(pay.date)}</div>
                      </div>
                      <div className="font-mono font-bold text-emerald-800">
                        {formatINR(pay.amount)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 p-8 text-center rounded-lg text-xs text-slate-500">
          No device selected. Choose a serial number above or search for a device.
        </div>
      )}
    </div>
  );
};
