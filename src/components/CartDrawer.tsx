import {useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {SHOP_ITEM_MAP, ShopItem} from '../data/shop';
import {Currency, ToastMessage} from '../types';
import {escapeCsvCell, formatMoney, triggerDownload} from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  currency: Currency;
  cart: Record<string, number>;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

const FREE_SHIP_INR = 1500;
const FREE_SHIP_USD = 20;
const SHIP_FEE_INR = 79;
const SHIP_FEE_USD = 4.99;

export function CartDrawer({
  open,
  currency,
  cart,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNotify,
}: CartDrawerProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [receipt, setReceipt] = useState<{
    orderId: string;
    itemCount: number;
    totalInr: number;
    totalUsd: number;
    createdAt: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setConfirmClear(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!confirmClear) return;
    const t = window.setTimeout(() => setConfirmClear(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirmClear]);

  const lines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = SHOP_ITEM_MAP[id];
        return item ? {item, qty} : null;
      })
      .filter((x): x is {item: ShopItem; qty: number} => x !== null);
  }, [cart]);

  const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);
  const subtotalInr = lines.reduce((sum, l) => sum + l.item.priceInr * l.qty, 0);
  const subtotalUsd = lines.reduce((sum, l) => sum + l.item.priceUsd * l.qty, 0);

  const freeShipUnlocked =
    lines.length > 0 &&
    (currency === 'INR' ? subtotalInr >= FREE_SHIP_INR : subtotalUsd >= FREE_SHIP_USD);

  const shipInr = lines.length === 0 || subtotalInr >= FREE_SHIP_INR ? 0 : SHIP_FEE_INR;
  const shipUsd = lines.length === 0 || subtotalUsd >= FREE_SHIP_USD ? 0 : SHIP_FEE_USD;
  const grandInr = subtotalInr + shipInr;
  const grandUsd = subtotalUsd + shipUsd;

  const progressPct =
    currency === 'INR'
      ? Math.min(100, (subtotalInr / FREE_SHIP_INR) * 100)
      : Math.min(100, (subtotalUsd / FREE_SHIP_USD) * 100);
  const remainInr = Math.max(0, FREE_SHIP_INR - subtotalInr);
  const remainUsd = Math.max(0, FREE_SHIP_USD - subtotalUsd);

  const handleCopyList = async () => {
    if (lines.length === 0) return;
    const text = [
      'SkillForge Shopping Cart',
      '------------------------',
      ...lines.map(
        ({item, qty}) =>
          `${qty}× ${item.name} [${item.sku}] — ${formatMoney(item.priceInr * qty, item.priceUsd * qty, currency)}`
      ),
      '------------------------',
      `Subtotal: ${formatMoney(subtotalInr, subtotalUsd, currency)}`,
      `Shipping: ${freeShipUnlocked ? 'FREE' : formatMoney(shipInr, shipUsd, currency)}`,
      `Est. Total: ${formatMoney(grandInr, grandUsd, currency)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Copied itemized cart list', 'cyan');
    } catch {
      onNotify('Clipboard unavailable in this browser context', 'amber');
    }
  };

  const handleExportCsv = () => {
    if (lines.length === 0) return;
    const header = ['SKU', 'Item', 'Category', 'Pack', 'Qty', 'Unit INR', 'Line INR', 'Unit USD', 'Line USD'];
    const rows = lines.map(({item, qty}) => [
      item.sku,
      item.name,
      item.category,
      item.pack,
      qty,
      item.priceInr,
      item.priceInr * qty,
      item.priceUsd.toFixed(2),
      (item.priceUsd * qty).toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
    triggerDownload(`skillforge-cart-${totalUnits}-items.csv`, csv, 'text/csv;charset=utf-8');
    onNotify('Exported cart as CSV', 'emerald');
  };

  const handlePlaceOrder = () => {
    if (lines.length === 0) return;
    const id = `SF-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    setReceipt({
      orderId: id,
      itemCount: totalUnits,
      totalInr: grandInr,
      totalUsd: grandUsd,
      createdAt: new Date().toLocaleString(),
    });
    onClearCart();
    onNotify(`Saved order estimate ${id}`, 'emerald');
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
      className="fixed inset-0 z-50 flex justify-end bg-[#03060D]/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-sky-400/20 bg-[#08101E] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sky-400/15 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">
              Shopping Cart{' '}
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                ({totalUnits} {totalUnits === 1 ? 'item' : 'items'})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              onClose();
            }}
            aria-label="Close shopping cart"
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping progress bar */}
        {lines.length > 0 && (
          <div className="border-b border-sky-400/12 bg-[#060C16] px-5 py-3 text-[11px]">
            <div className="flex items-center justify-between text-slate-300">
              <span>
                {freeShipUnlocked ? (
                  <span className="font-semibold text-emerald-400">
                    Free estimated shipping unlocked!
                  </span>
                ) : (
                  <>
                    Add{' '}
                    <strong className="font-mono text-cyan-300">
                      {formatMoney(remainInr, remainUsd, currency)}
                    </strong>{' '}
                    more for free shipping
                  </>
                )}
              </span>
              <span className="font-mono text-slate-500 tabular-nums">
                {Math.round(progressPct)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  freeShipUnlocked ? 'bg-emerald-400' : 'bg-cyan-400'
                }`}
                style={{width: `${progressPct}%`}}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {receipt ? (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h3 className="mt-3 text-base font-bold text-white">Order Estimate Saved!</h3>
              <p className="mt-1 font-mono text-xs text-emerald-300">Ref: {receipt.orderId}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {receipt.itemCount} items · Est. Total{' '}
                <strong className="font-mono text-white">
                  {formatMoney(receipt.totalInr, receipt.totalUsd, currency)}
                </strong>
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                Simulated checkout saved on {receipt.createdAt} — no payment was charged.
              </p>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  onClose();
                  document.getElementById('shop')?.scrollIntoView({behavior: 'smooth'});
                }}
                className="mt-5 h-9 rounded-md bg-emerald-500 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Continue Shopping
              </button>
            </div>
          ) : lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <ShoppingCart className="h-10 w-10 text-slate-700" />
              <p className="mt-3 text-sm font-semibold text-slate-300">Your cart is empty</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Add microcontrollers, resistors, Dupont wires, sensors, or tools from the Hardware
                Shop below the projects section.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  document.getElementById('shop')?.scrollIntoView({behavior: 'smooth'});
                }}
                className="mt-5 h-9 rounded-md bg-cyan-500 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Browse Hardware Shop
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {lines.map(({item, qty}) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-sky-400/15 bg-[#0F172A] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-bold text-white">{item.name}</h3>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {item.pack} · {item.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="inline-flex h-8 items-center rounded border border-sky-400/20 bg-[#07101E]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="inline-flex h-full w-8 items-center justify-center text-slate-300 hover:text-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[28px] text-center font-mono text-xs font-bold text-white tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="inline-flex h-full w-8 items-center justify-center text-slate-300 hover:text-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-bold tabular-nums text-cyan-300">
                      {formatMoney(item.priceInr * qty, item.priceUsd * qty, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer summary */}
        {lines.length > 0 && !receipt && (
          <div className="space-y-3 border-t border-sky-400/15 bg-[#060C16] px-5 py-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {formatMoney(subtotalInr, subtotalUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Est. Shipping</span>
                <span className={`font-mono tabular-nums ${freeShipUnlocked ? 'text-emerald-400 font-semibold' : 'text-slate-200'}`}>
                  {freeShipUnlocked ? 'FREE' : formatMoney(shipInr, shipUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-sky-400/12 pt-2 text-sm font-bold text-white">
                <span>Est. Total</span>
                <span className="font-mono tabular-nums text-emerald-400">
                  {formatMoney(grandInr, grandUsd, currency)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              className="h-10 w-full rounded-md bg-emerald-500 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              Checkout Order Estimate ({totalUnits})
            </button>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyList}
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-sky-400/20 bg-[#0F172A] px-2.5 text-[11px] font-medium text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-sky-400/20 bg-[#0F172A] px-2.5 text-[11px] font-medium text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
                >
                  <Download className="h-3 w-3" />
                  CSV
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  onClearCart();
                  setConfirmClear(false);
                }}
                className={`text-[11px] font-medium transition-colors ${
                  confirmClear ? 'text-rose-300' : 'text-slate-500 hover:text-rose-400'
                }`}
              >
                {confirmClear ? 'Click again to clear' : 'Clear cart'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
