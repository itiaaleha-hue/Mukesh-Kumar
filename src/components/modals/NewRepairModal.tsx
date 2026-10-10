import React, { useState } from 'react';
import { X, Wrench, Plus, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RepairJob } from '../../types';

const COMMON_ACCESSORIES = [
  'Original Power Adapter / Charger',
  'Laptop Bag / Sleeve',
  'Power Cord Cable',
  'Wireless Mouse',
  'Hard Drive / SSD Caddy',
];

export const NewRepairModal: React.FC = () => {
  const {
    isNewRepairOpen,
    setIsNewRepairOpen,
    createRepairJob,
    setSelectedRepairId,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deviceType, setDeviceType] = useState<RepairJob['deviceType']>('Laptop');
  const [brand, setBrand] = useState('Lenovo');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [customerComplaint, setCustomerComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [physicalCondition, setPhysicalCondition] = useState('Good condition, minor scratches');
  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([
    'Original Power Adapter / Charger',
  ]);
  const [customAccessory, setCustomAccessory] = useState('');
  const [estimatedCost, setEstimatedCost] = useState<number>(1500);
  const [advancePayment, setAdvancePayment] = useState<number>(500);
  const [expectedDeliveryDays, setExpectedDeliveryDays] = useState<number>(3);
  const [warrantyDays, setWarrantyDays] = useState<number>(30);
  const [notes, setNotes] = useState('');

  if (!isNewRepairOpen) return null;

  const toggleAccessory = (acc: string) => {
    if (selectedAccessories.includes(acc)) {
      setSelectedAccessories(selectedAccessories.filter(a => a !== acc));
    } else {
      setSelectedAccessories([...selectedAccessories, acc]);
    }
  };

  const handleAddCustomAccessory = () => {
    if (customAccessory.trim() && !selectedAccessories.includes(customAccessory.trim())) {
      setSelectedAccessories([...selectedAccessories, customAccessory.trim()]);
      setCustomAccessory('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !brand.trim() || !model.trim()) return;

    const deliveryDate = new Date(Date.now() + expectedDeliveryDays * 86400000).toISOString();

    const created = createRepairJob({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deviceType,
      brand: brand.trim(),
      model: model.trim(),
      serialNumber: serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
      customerComplaint: customerComplaint.trim() || 'No power / general checkup',
      diagnosis: diagnosis.trim() || 'Initial bench assessment scheduled',
      physicalCondition,
      accessoriesReceived: selectedAccessories,
      estimatedCost: Number(estimatedCost) || 0,
      advancePayment: Number(advancePayment) || 0,
      expectedDeliveryDate: deliveryDate,
      warrantyDays: Number(warrantyDays) || 30,
      notes,
    });

    setIsNewRepairOpen(false);
    setSelectedRepairId(created.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-blue-700" />
            <h2 className="text-sm font-display font-bold text-slate-900">
              Create New Repair Job Sheet (Intake)
            </h2>
          </div>
          <button
            onClick={() => setIsNewRepairOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          {/* Customer Details */}
          <div>
            <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-2">
              Customer Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Customer Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rajesh Bishnoi"
                  className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Mobile Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 98123-45678"
                  className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Hardware & Serial */}
          <div>
            <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-2">
              Hardware Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Device Type *
                </label>
                <select
                  value={deviceType}
                  onChange={(e) => setDeviceType(e.target.value as any)}
                  className="w-full p-2 border border-slate-300 rounded outline-none"
                >
                  <option value="Laptop">Laptop</option>
                  <option value="MacBook">MacBook</option>
                  <option value="Desktop">Desktop Tower</option>
                  <option value="All-in-One">All-in-One PC</option>
                  <option value="Other">Other Device</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Brand / Make *
                </label>
                <input
                  type="text"
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Dell, HP, Lenovo, Apple, ASUS"
                  className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Model Number / Name *
                </label>
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. ThinkPad T490 or Inspiron 3511"
                  className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Hardware Serial Number / Service Tag
                </label>
                <input
                  type="text"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="e.g. PF2K89M0 or CN-0982-X"
                  className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Physical Intake Condition
                </label>
                <input
                  type="text"
                  value={physicalCondition}
                  onChange={(e) => setPhysicalCondition(e.target.value)}
                  placeholder="e.g. Left hinge crack, screen intact, missing 1 rubber foot"
                  className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Customer Complaint & Initial Diagnosis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Customer Problem / Complaint *
              </label>
              <textarea
                rows={2}
                required
                value={customerComplaint}
                onChange={(e) => setCustomerComplaint(e.target.value)}
                placeholder="e.g. No power on, charging light blinking, water spill, screen flickering..."
                className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Preliminary Bench Diagnosis
              </label>
              <textarea
                rows={2}
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Suspected 19V rail short circuit, faulty charging IC..."
                className="w-full p-2 border border-slate-300 rounded focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          {/* Accessories Received Checklist */}
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1.5">
              Accessories Handed Over by Customer
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_ACCESSORIES.map((acc) => {
                const isSelected = selectedAccessories.includes(acc);
                return (
                  <button
                    type="button"
                    key={acc}
                    onClick={() => toggleAccessory(acc)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border flex items-center gap-1 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-blue-700" />}
                    <span>{acc}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                value={customAccessory}
                onChange={(e) => setCustomAccessory(e.target.value)}
                placeholder="Add other accessory..."
                className="flex-1 p-1.5 border border-slate-300 rounded text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomAccessory}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded font-medium"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Estimates, Advance, and Delivery */}
          <div>
            <div className="font-mono text-[11px] uppercase font-bold text-slate-500 mb-2">
              Financials &amp; Timeline
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Estimated Cost (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(Number(e.target.value))}
                  className="w-full p-2 border border-slate-300 rounded font-mono font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Advance Payment (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={advancePayment}
                  onChange={(e) => setAdvancePayment(Number(e.target.value))}
                  className="w-full p-2 border border-slate-300 rounded font-mono font-bold text-emerald-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Remaining Due (₹)
                </label>
                <input
                  type="text"
                  readOnly
                  value={`₹${Math.max(0, estimatedCost - advancePayment).toLocaleString('en-IN')}`}
                  className="w-full p-2 border border-slate-200 bg-slate-100 rounded font-mono text-amber-800 font-bold outline-none cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Target Turnaround
                </label>
                <select
                  value={expectedDeliveryDays}
                  onChange={(e) => setExpectedDeliveryDays(Number(e.target.value))}
                  className="w-full p-2 border border-slate-300 rounded outline-none font-semibold text-slate-800"
                >
                  <option value={1}>1 Day (Express)</option>
                  <option value={2}>2 Days</option>
                  <option value={3}>3 Days (Standard)</option>
                  <option value={5}>5 Days (Chip Level)</option>
                  <option value={7}>7 Days (Part Import)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Workshop Notes */}
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
              Internal Workshop Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Customer urgently requested by Friday afternoon"
              className="w-full p-2 border border-slate-300 rounded outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsNewRepairOpen(false)}
              className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded shadow-xs"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create Job Ticket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
