import {useEffect, useState} from 'react';
import {Heart, Search, ShoppingCart} from 'lucide-react';
import {Currency} from '../types';

interface HeaderProps {
  activeSection: string;
  currency: Currency;
  onToggleCurrency: (c: Currency) => void;
  wishlistCount: number;
  cartCount: number;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenPalette: () => void;
}

const NAV_ITEMS = [
  {id: 'silicon', label: 'Silicon'},
  {id: 'logic-lab', label: 'Logic Lab'},
  {id: 'boards', label: 'Boards'},
  {id: 'manual', label: 'Manual'},
  {id: 'projects', label: 'Projects'},
  {id: 'shop', label: 'Shop'},
];

export function Header({
  activeSection,
  currency,
  onToggleCurrency,
  wishlistCount,
  cartCount,
  onOpenWishlist,
  onOpenCart,
  onOpenPalette,
}: HeaderProps) {
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-sky-400/15 bg-[#060B14]/88 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        <a
          href="#top"
          className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 transition-colors hover:text-cyan-400"
        >
          SkillForge
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-cyan-400'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px bg-cyan-400 transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Open quick command palette (Ctrl+K)"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-sky-400/20 bg-slate-900/90 px-2.5 text-xs text-slate-300 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            <Search className="h-3.5 w-3.5 text-cyan-400" />
            <kbd className="hidden rounded border border-sky-400/15 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 lg:inline">
              Ctrl+K
            </kbd>
          </button>

          <div
            role="group"
            aria-label="Currency selector"
            className="flex items-center rounded-md border border-sky-400/20 bg-slate-900/90 p-0.5 text-xs font-mono"
          >
            <button
              type="button"
              onClick={() => onToggleCurrency('INR')}
              className={`rounded px-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                currency === 'INR'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-pressed={currency === 'INR'}
            >
              ₹ INR
            </button>
            <button
              type="button"
              onClick={() => onToggleCurrency('USD')}
              className={`rounded px-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                currency === 'USD'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-pressed={currency === 'USD'}
            >
              $ USD
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenWishlist}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-200 whitespace-nowrap shrink-0 transition-colors hover:bg-rose-500/20 hover:text-white"
            aria-label={`Open wishlist and shopping list (${wishlistCount} saved)`}
          >
            <Heart className="h-3.5 w-3.5 text-rose-400" />
            <span className="hidden lg:inline">Wishlist</span>
            <span className="font-mono tabular-nums text-rose-300">
              {wishlistCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-200 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-500 hover:text-slate-950"
            aria-label={`Open shopping cart (${cartCount} items)`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="font-mono tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Live scroll progress hairline */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-[width] duration-75"
          style={{width: `${scrollPct}%`}}
        />
      </div>
    </header>
  );
}
