import {useEffect, useMemo, useState} from 'react';
import {
  Cable,
  ChevronLeft,
  ChevronRight,
  CircuitBoard,
  Cpu,
  Gauge,
  Layers,
  Microchip,
  Package,
  Plus,
  Minus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import {SHOP_CATEGORIES, SHOP_ITEMS, ShopCategory, ShopItem} from '../data/shop';
import {Currency} from '../types';
import {formatMoney} from '../utils/format';

interface HardwareShopProps {
  currency: Currency;
  cart: Record<string, number>;
  onAddToCart: (item: ShopItem) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onOpenCart: () => void;
}

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

const PAGE_SIZE = 16;

const CATEGORY_ICON: Record<ShopCategory, typeof Cpu> = {
  'Arduino & Dev Boards': CircuitBoard,
  'MCU Modules': Cpu,
  'SBCs, Shields & Kits': Layers,
  'ICs & Microchips': Microchip,
  'Resistors & Passives': SlidersHorizontal,
  'Wires & Breadboards': Cable,
  'Sensors & Modules': Gauge,
  'Displays, Motors & Power': Package,
  'Tools & Consumables': Wrench,
};

const CATEGORY_ACCENT: Record<ShopCategory, string> = {
  'Arduino & Dev Boards': 'text-cyan-400 border-cyan-500/25 bg-cyan-500/10',
  'MCU Modules': 'text-indigo-300 border-indigo-500/25 bg-indigo-500/10',
  'SBCs, Shields & Kits': 'text-teal-300 border-teal-500/25 bg-teal-500/10',
  'ICs & Microchips': 'text-fuchsia-300 border-fuchsia-500/25 bg-fuchsia-500/10',
  'Resistors & Passives': 'text-amber-300 border-amber-500/25 bg-amber-500/10',
  'Wires & Breadboards': 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
  'Sensors & Modules': 'text-sky-400 border-sky-500/25 bg-sky-500/10',
  'Displays, Motors & Power': 'text-rose-300 border-rose-500/25 bg-rose-500/10',
  'Tools & Consumables': 'text-violet-300 border-violet-500/25 bg-violet-500/10',
};

export function HardwareShop({
  currency,
  cart,
  onAddToCart,
  onUpdateQty,
  onOpenCart,
}: HardwareShopProps) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState<'All' | ShopCategory>('All');
  const [sortBy, setSortBy] = useState<SortMode>('featured');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebounced(query.trim().toLowerCase());
      setPage(1);
    }, 150);
    return () => window.clearTimeout(t);
  }, [query]);

  const countsByCat = useMemo(() => {
    const m: Record<string, number> = {};
    for (const item of SHOP_ITEMS) {
      m[item.category] = (m[item.category] ?? 0) + 1;
    }
    return m;
  }, []);

  const filtered = useMemo(() => {
    const base = SHOP_ITEMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!debounced) return true;
      return `${item.sku} ${item.name} ${item.category} ${item.spec} ${item.pack} ${item.tag ?? ''}`
        .toLowerCase()
        .includes(debounced);
    });
    if (sortBy === 'price-asc') return [...base].sort((a, b) => a.priceInr - b.priceInr);
    if (sortBy === 'price-desc') return [...base].sort((a, b) => b.priceInr - a.priceInr);
    if (sortBy === 'name-asc') return [...base].sort((a, b) => a.name.localeCompare(b.name));
    return base;
  }, [category, debounced, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const totalCartUnits = useMemo(
    () => Object.values(cart).reduce((sum, q) => sum + q, 0),
    [cart]
  );

  return (
    <section
      id="shop"
      className="section-perf border-t border-sky-400/12 bg-[#070D19]/60 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              Direct Parts Store
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Hardware Shop — Boards, Wires, Resistors &amp; Modules
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Browse {SHOP_ITEMS.length} stocked items across full Arduino &amp; dev boards,
              Raspberry Pi &amp; SBCs, expansion shields, compact MCUs, resistor packs, breadboards,
              Dupont wires, sensors, servos, and bench tools.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-11 items-center gap-2.5 rounded-md bg-emerald-500 px-4 text-xs font-bold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-400"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Open Cart</span>
            <span className="rounded bg-slate-950/20 px-1.5 py-0.5 font-mono tabular-nums">
              {totalCartUnits}
            </span>
          </button>
        </div>

        {/* Search + Sort bar */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Arduino Uno, Mega, Raspberry Pi 5, shields, resistors (10k), Dupont wires…"
              className="h-11 w-full rounded-md border border-sky-400/20 bg-[#0F172A] pl-10 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear shop search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            aria-label="Sort shop parts"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortMode);
              setPage(1);
            }}
            className="h-11 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setPage(1);
            }}
            className={`h-9 rounded-md border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              category === 'All'
                ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                : 'border-sky-400/18 bg-[#0F172A] text-slate-300 hover:border-cyan-400/45 hover:text-white'
            }`}
          >
            All ({SHOP_ITEMS.length})
          </button>
          {SHOP_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`h-9 rounded-md border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                    : 'border-sky-400/18 bg-[#0F172A] text-slate-300 hover:border-cyan-400/45 hover:text-white'
                }`}
              >
                {cat} ({countsByCat[cat] ?? 0})
              </button>
            );
          })}
        </div>

        {/* Results Meta */}
        <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Showing {pageItems.length} of {filtered.length} parts
          </span>
          {totalPages > 1 && (
            <span className="font-mono tabular-nums">
              Page {safePage} / {totalPages}
            </span>
          )}
        </div>

        {/* Product Grid */}
        {pageItems.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-sky-400/20 bg-[#0F172A]/60 py-14 text-center">
            <p className="text-sm font-medium text-slate-300">No parts match your search.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="mt-3 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Reset shop filters
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pageItems.map((item) => {
              const Icon = CATEGORY_ICON[item.category];
              const qty = cart[item.id] ?? 0;
              return (
                <article
                  key={item.id}
                  className={`cad-panel-solid flex flex-col rounded-lg p-4 transition-colors hover:border-cyan-400/40 ${
                    qty > 0 ? 'border-emerald-500/45' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-md border ${CATEGORY_ACCENT[item.category]}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.tag && (
                        <span className="rounded border border-sky-400/20 bg-[#07101E] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                          {item.tag}
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-slate-500">{item.sku}</span>
                    </div>
                  </div>

                  <h3 className="mt-3 text-sm font-bold leading-snug text-white">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.spec}</p>

                  <div className="mt-auto pt-4">
                    <div className="mb-3 flex items-baseline justify-between gap-2 border-t border-sky-400/10 pt-3">
                      <span className="font-mono text-lg font-bold tabular-nums text-white">
                        {formatMoney(item.priceInr, item.priceUsd, currency)}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{item.pack}</span>
                    </div>

                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(item)}
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/12 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-slate-950"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add to Cart
                      </button>
                    ) : (
                      <div className="flex h-9 items-center justify-between rounded-md border border-emerald-500/50 bg-emerald-500/15 px-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-emerald-200 hover:bg-emerald-500/25"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono text-xs font-bold tabular-nums text-white">
                          {qty} in cart
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-emerald-200 hover:bg-emerald-500/25"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-7 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                document.getElementById('shop')?.scrollIntoView({behavior: 'smooth', block: 'start'});
              }}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-medium text-slate-200 disabled:opacity-35 hover:border-cyan-400/50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            {Array.from({length: totalPages}).map((_, i) => {
              const num = i + 1;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setPage(num);
                    document.getElementById('shop')?.scrollIntoView({behavior: 'smooth', block: 'start'});
                  }}
                  className={`h-9 w-9 rounded-md border font-mono text-xs font-semibold transition-colors ${
                    num === safePage
                      ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                      : 'border-sky-400/18 bg-[#0F172A] text-slate-300 hover:border-cyan-400/45'
                  }`}
                >
                  {num}
                </button>
              );
            })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                document.getElementById('shop')?.scrollIntoView({behavior: 'smooth', block: 'start'});
              }}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-medium text-slate-200 disabled:opacity-35 hover:border-cyan-400/50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
