import React, { useState } from 'react';
import { X, ShoppingBag, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod } from '../../types';
import { formatINR } from '../../utils/formatters';

export const NewSaleModal: React.FC = () => {
  const {
    db,
    isNewSaleOpen,
    setIsNewSaleOpen,
    createSale,
    setSelectedInvoice,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Items in the sale cart
  const [items, setItems] = useState<
    Array<{
      inventoryId?: string;
      name: string;
      serialNumber?: string;
      quantity: number;
      unitPrice: number;
      total: number;
      warranty: string;
    }>
  >([
    {
      name: '',
      quantity: 1,
      unitPrice: 0,
      total: 0,
      warranty: '6 Months Shop Warranty',
    },
  ]);

  const [discount, setDiscount] = useState<number>(0);
  const [amountReceived, setAmountReceived] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');

  if (!isNewSaleOpen) return null;

  const handleSelectItemFromInventory = (index: number, invId: string) => {
    const inv = db.inventory.find(i => i.id === invId);
    if (!inv) return;

    const newItems = [...items];
    newItems[index] = {
      inventoryId: inv.id,
      name: `${inv.brand} ${inv.model}`,
      serialNumber: inv.serialNumber,
      quantity: 1,
      unitPrice: inv.salePrice,
      total: inv.salePrice,
      warranty: inv.warrantyPeriod,
    };
    setItems(newItems);
  };

  const handleUpdateItem = (index: number, field: string, val: any) => {
    const newItems = [...items];
    const current = { ...newItems[index], [field]: val };
    current.total = current.quantity * current.unitPrice;
    newItems[index] = current;
    setItems(newItems);
  };

  const handleAddItemRow = () => {
    setItems([
      ...items,
      {
        name: '',
        quantity: 1,
        unitPrice: 0,
        total: 0,
        warranty: '6 Months Shop Warranty',
      },
    ]);
  };

  const handleRemoveItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const totalAmount = Math.max(0, subtotal - discount);
  const balance = Math.max(0, totalAmount - amountReceived);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || items.length === 0) return;

    const newSale = createSale({
      customerId: 'CUST-WALKIN',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items,
      subtotal,
      discount: Number(discount) || 0,
      tax: 0,
      totalAmount,
      amountReceived: Number(amountReceived) || 0,
      balance,
      paymentMethod,
      notes,
    });

    setIsNewSaleOpen(false);
    setSelectedInvoice(newSale);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-3xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-700" />
            <h2 className="text-sm font-display font-bold text-amber-950">
              New Retail Sale &amp; Invoice Generator
            </h2>
          </div>
          <button
            onClick={() => setIsNewSaleOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          {/* Customer Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Suresh Kumar Gupta"
                className="w-full p-2 border border-slate-300 rounded focus:border-amber-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Customer Phone *
              </label>
              <input
                type="text"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. 98960-91234"
                className="w-full p-2 border border-slate-300 rounded focus:border-amber-600 outline-none font-mono"
              />
            </div>
          </div>

          {/* Product Items Table */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[11px] uppercase font-bold text-slate-500">
                Products &amp; Components for Invoice
              </span>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="text-amber-800 hover:underline font-semibold flex items-center gap-1"
              >
                + Add Another Item
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  {/* Inventory Picker or Item Name */}
                  <div className="sm:col-span-4">
                    <label className="block text-[9px] font-mono uppercase text-slate-400 mb-0.5">
                      Select From Stock
                    </label>
                    <select
                      onChange={(e) => handleSelectItemFromInventory(idx, e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-[11px] outline-none"
                    >
                      <option value="">-- Choose Stock Item or Type Name --</option>
                      {db.inventory.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.brand} {inv.model} ({formatINR(inv.salePrice)}) [Qty: {inv.quantity}]
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      required
                      placeholder="Product / Service Description"
                      value={item.name}
                      onChange={(e) => handleUpdateItem(idx, 'name', e.target.value)}
                      className="w-full p-1.5 mt-1 border border-slate-300 rounded bg-white text-xs outline-none"
                    />
                  </div>

                  {/* Serial Number & Warranty */}
                  <div className="sm:col-span-3">
                    <label className="block text-[9px] font-mono uppercase text-slate-400 mb-0.5">
                      Serial Number
                    </label>
                    <input
                      type="text"
                      placeholder="Serial No (Optional)"
                      value={item.serialNumber || ''}
                      onChange={(e) => handleUpdateItem(idx, 'serialNumber', e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs font-mono outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Warranty"
                      value={item.warranty}
                      onChange={(e) => handleUpdateItem(idx, 'warranty', e.target.value)}
                      className="w-full p-1.5 mt-1 border border-slate-300 rounded bg-white text-[11px] outline-none"
                    />
                  </div>

                  {/* Quantity & Unit Price */}
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] font-mono uppercase text-slate-400 mb-0.5">
                      Qty &amp; Unit Price
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.quantity}
                        onChange={(e) => handleUpdateItem(idx, 'quantity', Number(e.target.value))}
                        className="w-12 p-1.5 border border-slate-300 rounded bg-white text-center font-mono outline-none"
                      />
                      <input
                        type="number"
                        min="0"
                        required
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateItem(idx, 'unitPrice', Number(e.target.value))}
                        className="w-full p-1.5 border border-slate-300 rounded bg-white text-right font-mono outline-none font-bold"
                      />
                    </div>
                  </div>

                  {/* Line Total & Remove */}
                  <div className="sm:col-span-3 flex items-center justify-between pl-2">
                    <div className="text-right flex-1">
                      <div className="text-[9px] font-mono uppercase text-slate-400">Total</div>
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {formatINR(item.total)}
                      </div>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(idx)}
                        className="p-1 text-slate-400 hover:text-red-700 ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing, Discount, and Payments */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Subtotal
              </label>
              <div className="font-mono text-base font-bold text-slate-900 p-1.5">
                {formatINR(subtotal)}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Discount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded bg-white font-mono outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Amount Received (₹) *
              </label>
              <input
                type="number"
                min="0"
                value={amountReceived}
                onChange={(e) => setAmountReceived(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded bg-white font-mono font-bold text-emerald-800 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Balance Due (₹)
              </label>
              <div
                className={`font-mono text-base font-bold p-1.5 ${
                  balance > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {formatINR(balance)}
              </div>
            </div>
          </div>

          {/* Payment Method & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full p-2 border border-slate-300 rounded outline-none"
              >
                <option value="UPI">UPI (Google Pay / PhonePe / QR)</option>
                <option value="Cash">Cash at Counter</option>
                <option value="Card">Card Swipe</option>
                <option value="Bank Transfer">NEFT / IMPS Bank Transfer</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                Invoice Remarks
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Sold with laptop backpack and cord"
                className="w-full p-2 border border-slate-300 rounded outline-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsNewSaleOpen(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-semibold text-slate-900 bg-amber-400 hover:bg-amber-500 rounded shadow-xs"
            >
              Generate Tax Invoice ({formatINR(totalAmount)})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
