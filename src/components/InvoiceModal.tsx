import React, { useEffect, useState } from 'react';
import { X, Printer, Receipt } from 'lucide-react';
import { Order } from '../types';
import { numberToIndianWords } from '../utils/numberToWords';
import { api } from '../utils/api';

interface InvoiceModalProps {
  order: Order | null;
  onClose: () => void;
}

/**
 * Flipkart-style GST tax invoice. Prices on the storefront are MRP-inclusive,
 * so the taxable value is back-calculated from the paid amount and the
 * embedded GST is shown as a CGST + SGST breakup (5% apparel slab).
 */
const GST_RATE = 5;

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose }) => {
  const [storeInfo, setStoreInfo] = useState<{
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    gstNumber?: string;
  }>({});

  useEffect(() => {
    let alive = true;
    api.getStoreInfo().then((info) => {
      if (alive) setStoreInfo(info || {});
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const invoiceDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const invoiceTime = new Date(order.createdAt).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const storeName = (storeInfo.name || 'Apna Bazar').toUpperCase();
  const storeAddress =
    storeInfo.address || 'Dadu Complex, Near Shitla Mandir, Baharagora, Jharkhand - 832101';
  const storePhone = storeInfo.phone || '+91 9999999999';
  const storeEmail = storeInfo.email || 'support@apnabazar.in';
  const storeGstin = storeInfo.gstNumber || '';

  const itemTotal = Number(order.itemTotal) || order.items.reduce((sum, it) => sum + (it.unitPrice || it.product.price) * it.quantity, 0);
  const couponDiscount = Number(order.discount) || 0;
  const deliveryFee = Number(order.deliveryFee) || 0;
  const coinsDiscount = Number(order.coinsDiscount) || (order.abCoinsUsed ? Math.floor(order.abCoinsUsed / 2) : 0);
  const netPayable = Number(order.totalAmount) || 0;
  const totalItemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const wordsAmount = numberToIndianWords(Math.round(netPayable));

  const lines = order.items.map((it) => {
    const unitPaid = it.unitPrice || it.product.price;
    const net = unitPaid * it.quantity;
    const mrpUnit =
      it.originalUnitPrice ||
      it.product.originalPrice ||
      unitPaid;
    const gross = mrpUnit * it.quantity;
    // Coupon discount is prorated by line value so the invoice always ties out.
    const couponShare = itemTotal > 0 ? (couponDiscount * net) / itemTotal : 0;
    const taxable = Math.max(0, net - couponShare);
    const tax = (taxable * GST_RATE) / (100 + GST_RATE);
    const total = taxable; // MRP-inclusive: tax is already inside the price
    return {
      it,
      gross,
      couponShare,
      taxable,
      tax,
      total,
      mrpUnit,
      unitPaid,
    };
  });

  const sumGross = lines.reduce((s, l) => s + l.gross, 0);
  const sumCoupon = lines.reduce((s, l) => s + l.couponShare, 0);
  const sumTaxable = lines.reduce((s, l) => s + l.taxable, 0);
  const sumTax = lines.reduce((s, l) => s + l.tax, 0);
  const cgst = sumTax / 2;
  const sgst = sumTax / 2;

  const paymentLabel = (() => {
    if (order.paymentMethod === 'ab_coins') return 'AB Coins (Wallet)';
    if (order.paymentMethod === 'cod') return 'Cash on Delivery';
    if (order.paymentMethod === 'upi') return 'UPI';
    if (order.paymentMethod === 'card') return 'Card';
    return (order.paymentMethod || 'COD').toUpperCase();
  })();

  const statusLabel = (() => {
    const raw = String(order.orderStatus || 'placed');
    if (raw === 'delivered') return 'Delivered';
    if (raw === 'shipped') return 'Shipped';
    if (raw === 'out_for_delivery') return 'Out for Delivery';
    if (raw === 'confirmed') return 'Confirmed';
    return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  })();

  const money = (n: number) =>
    `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:block print:static print:inset-auto animate-fadeIn">
      <div
        className="bg-slate-100 w-[calc(100vw-1.5rem)] sm:w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-300 overflow-hidden my-auto max-h-[92dvh] flex flex-col print:max-h-none print:w-full print:max-w-none print:border-none print:shadow-none print:rounded-none print:my-0 print:bg-white print:block"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar (hidden on print) */}
        <div className="bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-md shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 font-black flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-black">Tax Invoice</h3>
              <p className="text-[11px] text-slate-400 font-mono">INV-{order.id.toUpperCase()}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 sm:px-3.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
              title="Print or Save as PDF"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print Invoice</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-3 sm:p-6 flex-1 bg-slate-100/90 print:p-0 print:bg-white print:overflow-visible">
          {/* A4 tax invoice paper */}
          <div
            id="invoice-print-area"
            className="invoice-paper bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-slate-300 text-[11px] leading-snug text-slate-800 print:border-none print:shadow-none print:rounded-none print:p-0"
          >
            {/* Title row */}
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-300">
              <div>
                <h1 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight">Tax Invoice</h1>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {totalItemCount} item{totalItemCount === 1 ? '' : 's'} • Order #{order.id}
                </p>
              </div>
              <div className="text-right">
                {/* Barcode-style order strip */}
                <div className="barcode-strip" aria-hidden="true" />
                <p className="font-mono text-[10px] tracking-widest text-slate-600 mt-1">{order.id.toUpperCase()}</p>
              </div>
            </div>

            {/* Sold By / Billing / Shipping (Flipkart three-column block) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-b border-slate-300">
              <div>
                <p className="invoice-label">Sold By</p>
                <p className="font-black text-slate-950 uppercase">{storeName}</p>
                <p className="text-slate-600">{storeAddress}</p>
                <p className="text-slate-600">Phone: {storePhone}</p>
                <p className="text-slate-600">Email: {storeEmail}</p>
                <p className="text-slate-700 font-semibold">
                  GSTIN: <span className="font-mono">{storeGstin || '—'}</span>
                </p>
              </div>

              <div>
                <p className="invoice-label">Billing Address</p>
                <p className="font-bold text-slate-900">{order.address?.fullName || 'Valued Customer'}</p>
                <p className="text-slate-600">{order.address?.streetAddress}</p>
                {order.address?.landmark && <p className="text-slate-500">Landmark: {order.address.landmark}</p>}
                <p className="text-slate-600">
                  {order.address?.city}, {order.address?.state || 'Jharkhand'} - {order.address?.pincode}
                </p>
                <p className="text-slate-700 font-semibold">Mobile: {order.address?.phoneNumber || '—'}</p>
              </div>

              <div>
                <p className="invoice-label">Shipping Address</p>
                <p className="font-bold text-slate-900">{order.address?.fullName || 'Valued Customer'}</p>
                <p className="text-slate-600">{order.address?.streetAddress}</p>
                <p className="text-slate-600">
                  {order.address?.city}, {order.address?.state || 'Jharkhand'} - {order.address?.pincode}
                </p>
                <p className="text-slate-700 font-semibold">Mobile: {order.address?.phoneNumber || '—'}</p>
              </div>
            </div>

            {/* Invoice meta row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2.5 text-[10px] border-b border-slate-300">
              <div>
                <span className="invoice-label block">Invoice No.</span>
                <span className="font-mono font-bold text-slate-900">INV-{order.id.toUpperCase()}</span>
              </div>
              <div>
                <span className="invoice-label block">Invoice Date</span>
                <span className="font-semibold text-slate-900">{invoiceDate}, {invoiceTime}</span>
              </div>
              <div>
                <span className="invoice-label block">Payment Mode</span>
                <span className="font-semibold text-slate-900">{paymentLabel}</span>
              </div>
              <div>
                <span className="invoice-label block">Order Status</span>
                <span className="font-semibold text-emerald-700">{statusLabel}</span>
              </div>
            </div>

            {/* Item table */}
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-[10px] sm:text-[11px] min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-y border-slate-400 text-slate-700 font-black uppercase">
                    <th className="py-2 px-1 w-7">#</th>
                    <th className="py-2 px-1">Description</th>
                    <th className="py-2 px-1 text-center w-10">Qty</th>
                    <th className="py-2 px-1 text-right">Gross Amount</th>
                    <th className="py-2 px-1 text-right">Discount</th>
                    <th className="py-2 px-1 text-right">Taxable Value</th>
                    <th className="py-2 px-1 text-center">GST ({GST_RATE}%)</th>
                    <th className="py-2 px-1 text-right">Tax Amount</th>
                    <th className="py-2 px-1 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, idx) => {
                    const { it } = line;
                    return (
                      <tr key={idx} className="border-b border-slate-200 align-top">
                        <td className="py-2 px-1 text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-2 px-1">
                          <p className="font-bold text-slate-900">{it.product.name}</p>
                          <p className="text-[9px] text-slate-500">
                            {it.selectedSize ? `Size: ${it.selectedSize}` : 'Size: Standard'}
                            {it.selectedColor ? ` • Colour: ${it.selectedColor}` : ''}
                            {' • HSN: 61091000'}
                          </p>
                        </td>
                        <td className="py-2 px-1 text-center font-bold text-slate-900">{it.quantity}</td>
                        <td className="py-2 px-1 text-right text-slate-700">{money(line.gross)}</td>
                        <td className="py-2 px-1 text-right text-slate-700">
                          {line.couponShare > 0 ? `-${money(line.couponShare)}` : '—'}
                        </td>
                        <td className="py-2 px-1 text-right text-slate-700">{money(line.taxable)}</td>
                        <td className="py-2 px-1 text-center text-slate-700">{GST_RATE}%</td>
                        <td className="py-2 px-1 text-right text-slate-700">{money(line.tax)}</td>
                        <td className="py-2 px-1 text-right font-black text-slate-950">{money(line.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-y border-slate-400 font-black text-slate-900">
                    <td colSpan={3} className="py-2 px-1 text-right uppercase text-[10px]">Total</td>
                    <td className="py-2 px-1 text-right">{money(sumGross)}</td>
                    <td className="py-2 px-1 text-right">{sumCoupon > 0 ? `-${money(sumCoupon)}` : '—'}</td>
                    <td className="py-2 px-1 text-right">{money(sumTaxable)}</td>
                    <td className="py-2 px-1" />
                    <td className="py-2 px-1 text-right">{money(sumTax)}</td>
                    <td className="py-2 px-1 text-right">{money(sumTaxable)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* GST breakup + charges summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-3 border-t border-slate-300">
              <div>
                <p className="invoice-label mb-1">Tax Breakup</p>
                <table className="w-full text-[10px] border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600">
                      <th className="text-left px-1.5 py-1 border border-slate-300 font-bold">Tax Type</th>
                      <th className="text-center px-1.5 py-1 border border-slate-300 font-bold">Rate</th>
                      <th className="text-right px-1.5 py-1 border border-slate-300 font-bold">Taxable</th>
                      <th className="text-right px-1.5 py-1 border border-slate-300 font-bold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="px-1.5 py-1 border border-slate-300">CGST</td>
                      <td className="px-1.5 py-1 border border-slate-300 text-center">{(GST_RATE / 2).toFixed(1)}%</td>
                      <td className="px-1.5 py-1 border border-slate-300 text-right">{money(sumTaxable / 2)}</td>
                      <td className="px-1.5 py-1 border border-slate-300 text-right">{money(cgst)}</td>
                    </tr>
                    <tr>
                      <td className="px-1.5 py-1 border border-slate-300">SGST</td>
                      <td className="px-1.5 py-1 border border-slate-300 text-center">{(GST_RATE / 2).toFixed(1)}%</td>
                      <td className="px-1.5 py-1 border border-slate-300 text-right">{money(sumTaxable / 2)}</td>
                      <td className="px-1.5 py-1 border border-slate-300 text-right">{money(sgst)}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="text-[10px] text-slate-500 mt-1.5">
                  Amount in words: <span className="font-semibold text-slate-800">{wordsAmount}</span>
                </p>
              </div>

              <div className="text-[11px]">
                <p className="invoice-label mb-1">Payment Summary</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Item Total ({totalItemCount} item{totalItemCount === 1 ? '' : 's'})</span>
                    <span>{money(itemTotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Coupon Discount{order.appliedCoupon ? ` (${order.appliedCoupon})` : ''}</span>
                      <span>-{money(couponDiscount)}</span>
                    </div>
                  )}
                  {coinsDiscount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>AB Coins Redeemed</span>
                      <span>-{money(coinsDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Charges</span>
                    <span>{deliveryFee === 0 ? 'FREE' : money(deliveryFee)}</span>
                  </div>
                  {Number(order.tipAmount) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery Tip</span>
                      <span>{money(Number(order.tipAmount))}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-slate-950 text-sm pt-1.5 mt-1 border-t border-slate-400">
                    <span>Total Payable</span>
                    <span>{money(netPayable)}</span>
                  </div>
                  <p className="text-[9px] text-slate-500">
                    (Includes GST of {money(sumTax)} already embedded in the price)
                  </p>
                </div>
              </div>
            </div>

            {/* Declaration + signature (Flipkart style) */}
            <div className="mt-4 pt-3 border-t border-slate-300 flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="text-[9px] text-slate-500 max-w-md space-y-0.5">
                <p className="font-bold text-slate-700 uppercase text-[9px]">Declaration</p>
                <p>
                  We declare that this invoice shows the actual price of the goods described and that all
                  particulars are true and correct. Goods once sold can be returned or exchanged within
                  5 days of delivery in original condition with tags.
                </p>
                <p>This is a computer-generated invoice and does not require a physical signature.</p>
                {order.otp && (
                  <p className="text-slate-600 font-semibold">
                    Delivery OTP: <span className="font-mono bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">{order.otp}</span>
                  </p>
                )}
              </div>
              <div className="text-center sm:text-right shrink-0">
                <div className="inline-block border border-slate-300 rounded-md px-4 py-2">
                  <p className="text-[9px] uppercase text-slate-400 font-bold">For {storeName}</p>
                  <p className="font-black text-[11px] text-slate-900 tracking-wider mt-2">Authorised Signatory</p>
                </div>
                <p className="text-[9px] text-slate-400 mt-1">Subject to Baharagora jurisdiction</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
