import React, { useState } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Laptop,
  HardDrive,
  Cpu,
  Monitor,
  Battery,
  Zap,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InventoryItem } from '../../types';
import { formatINR } from '../../utils/formatters';

const CATEGORIES = [
  'All',
  'Laptop',
  'RAM',
  'SSD',
  'HDD',
  'Charger',
  'Battery',
  'Display',
  'Desktop',
  'Other Part',
];

export const InventoryView: React.FC = () => {
  const { db, setIsAddStockOpen, setIsNewSaleOpen } = useApp();

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = db.inventory.filter((item) => {
    if (categoryFilter !== 'All' && item.category !== categoryFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchBrand = item.brand.toLowerCase().includes(q);
      const matchModel = item.model.toLowerCase().includes(q);
      const matchSerial = (item.serialNumber || '').toLowerCase().includes(q);
      const matchSupplier = (item.supplier || '').toLowerCase().includes(q);
      const matchSpecs = item.specs
        ? `${item.specs.cpu} ${item.specs.ram} ${item.specs.storage} ${item.specs.gpu}`
            .toLowerCase()
            .includes(q)
        : false;
      return matchBrand || matchModel || matchSerial || matchSupplier || matchSpecs;
    }
    return true;
  });

  const totalValue = db.inventory.reduce(
    (sum, item) => sum + item.purchasePrice * item.quantity,
    0
  );
  const potentialSaleValue = db.inventory.reduce(
    (sum, item) => sum + item.salePrice * item.quantity,
    0
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Boxes className="w-5 h-5 text-purple-700" />
            <span>Hardware Inventory &amp; Spare Parts</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Refurbished laptops, new machines, RAM, NVMe SSDs, display panels, adapters, and batteries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddStockOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock Item</span>
          </button>
        </div>
      </div>

      {/* Financial Valuation Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3.5 rounded-lg border border-[#E2E8F0] shadow-2xs">
        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Total Purchase Investment</div>
          <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
            {formatINR(totalValue)}
          </div>
          <div className="text-[10px] text-slate-400">Inventory cost on book</div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">Retail Realization Potential</div>
          <div className="text-lg font-mono font-bold text-emerald-800 mt-0.5">
            {formatINR(potentialSaleValue)}
          </div>
          <div className="text-[10px] text-emerald-600 font-medium">
            Est. Gross Margin: {formatINR(potentialSaleValue - totalValue)}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-slate-500">SKU Count &amp; Units</div>
          <div className="text-lg font-mono font-bold text-blue-900 mt-0.5">
            {db.inventory.length} SKUs · {db.inventory.reduce((sum, i) => sum + i.quantity, 0)} Units
          </div>
          <div className="text-[10px] text-amber-700">
            {db.inventory.filter(i => i.quantity <= i.minStockAlert).length} low stock warnings
          </div>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="bg-white p-3 border border-[#E2E8F0] rounded-lg space-y-3">
        {/* Category Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? db.inventory.length
                : db.inventory.filter(i => i.category === cat).length;
            const isSelected = categoryFilter === cat;

            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 font-medium rounded whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-purple-700 text-white shadow-2xs font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full tabular-nums ${
                    isSelected ? 'bg-purple-900 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative max-w-md pt-2 border-t border-slate-100">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by brand, model, serial, processor, supplier..."
            className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded focus:border-purple-600 outline-none"
          />
        </div>
      </div>

      {/* Inventory Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.length === 0 ? (
          <div className="col-span-full bg-white p-8 border border-slate-200 rounded-lg text-center text-xs text-slate-400">
            No inventory items found matching your filters.
          </div>
        ) : (
          filteredItems.map((item) => {
            const isLowStock = item.quantity <= item.minStockAlert;
            const margin = Math.round(
              ((item.salePrice - item.purchasePrice) / (item.salePrice || 1)) * 100
            );

            return (
              <div
                key={item.id}
                className={`bg-white border rounded-lg p-4 flex flex-col justify-between transition-shadow shadow-2xs hover:shadow-xs ${
                  isLowStock ? 'border-amber-300 bg-amber-50/15' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[11px] font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                      {item.category}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                        isLowStock
                          ? 'bg-red-100 text-red-800 border border-red-300'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.quantity} In Stock {isLowStock && '(!)'}
                    </span>
                  </div>

                  <h3 className="font-display font-semibold text-sm text-slate-900 mt-2">
                    {item.brand} {item.model}
                  </h3>

                  {item.serialNumber && (
                    <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                      SN: {item.serialNumber}
                    </div>
                  )}

                  {/* Machine Specifications if Laptop / Desktop */}
                  {item.specs && (
                    <div className="mt-2.5 p-2 bg-slate-50 rounded border border-slate-200 text-[11px] space-y-0.5">
                      {item.specs.condition && (
                        <div className="text-blue-900 font-semibold">{item.specs.condition}</div>
                      )}
                      {item.specs.cpu && <div>CPU: {item.specs.cpu}</div>}
                      {item.specs.ram && <div>RAM: {item.specs.ram}</div>}
                      {item.specs.storage && <div>SSD/HDD: {item.specs.storage}</div>}
                      {item.specs.gpu && <div>GPU: {item.specs.gpu}</div>}
                    </div>
                  )}

                  <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
                    <div>Supplier: {item.supplier || 'Nehru Place Wholesale'}</div>
                    <div>Warranty: {item.warrantyPeriod}</div>
                  </div>
                </div>

                {/* Pricing & Sell Action */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {formatINR(item.salePrice)}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">
                      Cost: {formatINR(item.purchasePrice)} · Margin: {margin}%
                    </div>
                  </div>

                  <button
                    onClick={() => setIsNewSaleOpen(true)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Sell Unit</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
