import React, { useState } from 'react';
import { X, Boxes, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InventoryItem } from '../../types';

export const AddStockModal: React.FC = () => {
  const { isAddStockOpen, setIsAddStockOpen, addInventoryItem } = useApp();

  const [category, setCategory] = useState<InventoryItem['category']>('Laptop');
  const [brand, setBrand] = useState('Lenovo');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  
  // Machine specs
  const [cpu, setCpu] = useState('Intel Core i5-1135G7');
  const [ram, setRam] = useState('16GB DDR4');
  const [storage, setStorage] = useState('512GB NVMe M.2 SSD');
  const [gpu, setGpu] = useState('Intel Iris Xe Graphics');
  const [condition, setCondition] = useState<any>('Refurbished Grade A');

  // Pricing & Quantities
  const [purchasePrice, setPurchasePrice] = useState<number>(18000);
  const [salePrice, setSalePrice] = useState<number>(24500);
  const [quantity, setQuantity] = useState<number>(1);
  const [minStockAlert, setMinStockAlert] = useState<number>(2);
  const [supplier, setSupplier] = useState('Nehru Place Wholesale Hub, New Delhi');
  const [warrantyPeriod, setWarrantyPeriod] = useState('6 Months Shop Warranty');
  const [notes, setNotes] = useState('');

  if (!isAddStockOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim()) return;

    addInventoryItem({
      category,
      brand: brand.trim(),
      model: model.trim(),
      serialNumber: serialNumber.trim() || undefined,
      specs:
        category === 'Laptop' || category === 'Desktop'
          ? {
              cpu,
              ram,
              storage,
              gpu,
              condition,
            }
          : undefined,
      purchasePrice: Number(purchasePrice) || 0,
      salePrice: Number(salePrice) || 0,
      quantity: Number(quantity) || 1,
      minStockAlert: Number(minStockAlert) || 2,
      supplier: supplier.trim(),
      warrantyPeriod: warrantyPeriod.trim(),
      photos: [],
      notes: notes.trim() || undefined,
    });

    setIsAddStockOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-purple-700" />
            <h2 className="text-sm font-display font-bold text-slate-900">
              Add New Inventory Stock / Component
            </h2>
          </div>
          <button
            onClick={() => setIsAddStockOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Stock Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full p-2 border border-slate-300 rounded outline-none font-semibold text-slate-800"
              >
                <option value="Laptop">Laptop (Complete Unit)</option>
                <option value="Desktop">Desktop Tower / AIO</option>
                <option value="RAM">RAM (SODIMM / Desktop)</option>
                <option value="SSD">SSD (M.2 NVMe / SATA)</option>
                <option value="HDD">HDD (Hard Disk Drive)</option>
                <option value="Charger">Charger / Adapter</option>
                <option value="Battery">Battery Replacement</option>
                <option value="Display">Display Screen Panel</option>
                <option value="Motherboard">Motherboard</option>
                <option value="Other Part">Other Spare Part</option>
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
                placeholder="e.g. Lenovo, Dell, Kingston, Crucial"
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Model / Capacity *
              </label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. ThinkPad T480 or NV2 512GB"
                className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
              Serial Number (Optional for individual laptops/drives)
            </label>
            <input
              type="text"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="e.g. PF1M92Q4"
              className="w-full p-2 border border-slate-300 rounded focus:border-purple-600 outline-none font-mono"
            />
          </div>

          {/* Machine Specs if Laptop or Desktop */}
          {(category === 'Laptop' || category === 'Desktop') && (
            <div className="p-3 bg-purple-50/50 border border-purple-200 rounded space-y-3">
              <div className="font-mono text-[10px] uppercase font-bold text-purple-900">
                Machine Hardware Specifications
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                    Processor (CPU)
                  </label>
                  <input
                    type="text"
                    value={cpu}
                    onChange={(e) => setCpu(e.target.value)}
                    placeholder="e.g. Core i5-8350U Quad Core"
                    className="w-full p-1.5 border border-slate-300 rounded bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                    Memory (RAM)
                  </label>
                  <input
                    type="text"
                    value={ram}
                    onChange={(e) => setRam(e.target.value)}
                    placeholder="e.g. 16GB DDR4 Dual Channel"
                    className="w-full p-1.5 border border-slate-300 rounded bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                    Storage (SSD/HDD)
                  </label>
                  <input
                    type="text"
                    value={storage}
                    onChange={(e) => setStorage(e.target.value)}
                    placeholder="e.g. 512GB NVMe M.2 SSD"
                    className="w-full p-1.5 border border-slate-300 rounded bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                    Graphics (GPU)
                  </label>
                  <input
                    type="text"
                    value={gpu}
                    onChange={(e) => setGpu(e.target.value)}
                    placeholder="e.g. Intel UHD 620 or RTX 3050"
                    className="w-full p-1.5 border border-slate-300 rounded bg-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                  Machine Cosmetic Condition
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full p-1.5 border border-slate-300 rounded bg-white outline-none font-medium"
                >
                  <option value="Refurbished Grade A">Refurbished Grade A (Flawless)</option>
                  <option value="Refurbished Grade B">Refurbished Grade B (Minor Scuffs)</option>
                  <option value="Brand New">Brand New (Box Pack)</option>
                  <option value="Used">Used / Pre-Owned</option>
                </select>
              </div>
            </div>
          )}

          {/* Pricing & Stock Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Purchase Cost (₹) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded font-mono outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Sale Price (₹) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded font-mono font-bold text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Units in Stock *
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded font-mono outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Min Stock Alert
              </label>
              <input
                type="number"
                min="1"
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded font-mono outline-none"
              />
            </div>
          </div>

          {/* Supplier & Warranty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Supplier / Source Vendor
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="e.g. Supreme Computers Delhi"
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Warranty Coverage
              </label>
              <input
                type="text"
                value={warrantyPeriod}
                onChange={(e) => setWarrantyPeriod(e.target.value)}
                placeholder="e.g. 6 Months Shop Warranty or 3 Years OEM"
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
              Internal Stock Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Tested 4h battery backup, includes original charger"
              className="w-full p-2 border border-slate-300 rounded outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAddStockOpen(false)}
              className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded shadow-xs"
            >
              Add to Inventory
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
