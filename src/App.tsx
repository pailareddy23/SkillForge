import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowUp} from 'lucide-react';
import {Header} from './components/Header';
import {HeroSection} from './components/HeroSection';
import {SiliconFundamentals} from './components/SiliconFundamentals';
import {ChipPipeline} from './components/ChipPipeline';
import {LogicGateLab} from './components/LogicGateLab';
import {RegisterLab} from './components/RegisterLab';
import {BoardFinder} from './components/BoardFinder';
import {BenchTools} from './components/BenchTools';
import {CodeManual} from './components/CodeManual';
import {SkillQuiz} from './components/SkillQuiz';
import {ProjectBuilder} from './components/ProjectBuilder';
import {WiringStudio} from './components/WiringStudio';
import {InventoryMatcher} from './components/InventoryMatcher';
import {BuildNotebook} from './components/BuildNotebook';
import {HardwareShop} from './components/HardwareShop';
import {FeedbackBox} from './components/FeedbackBox';
import {ProjectModal, TabKey} from './components/ProjectModal';
import {CompareModal} from './components/CompareModal';
import {WishlistDrawer} from './components/WishlistDrawer';
import {CartDrawer} from './components/CartDrawer';
import {CommandPalette} from './components/CommandPalette';
import {ToastStack} from './components/Toast';
import {BOARDS, BOARD_MAP} from './data/boards';
import {PROJECT_MAP, PROJECTS} from './data/projects';
import {SHOP_ITEMS, SHOP_ITEM_MAP, ShopItem} from './data/shop';
import {BoardProfile, BomItem, Currency, Project, ToastMessage, WishlistState} from './types';
import {normalizePartKey} from './utils/format';

const STORAGE_KEY = 'skillforge_wishlist_v1';
const CURRENCY_KEY = 'skillforge_currency_v1';
const COMPLETED_KEY = 'skillforge_completed_v1';
const CART_KEY = 'skillforge_cart_v1';

function loadCart(): Record<string, number> {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function loadCompleted(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const EMPTY_WISHLIST: WishlistState = {
  projectIds: [],
  boardIds: [],
  customItems: [],
  boughtKeys: [],
};

function loadWishlist(): WishlistState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_WISHLIST;
    const parsed = JSON.parse(raw) as Partial<WishlistState>;
    return {
      projectIds: Array.isArray(parsed.projectIds) ? parsed.projectIds : [],
      boardIds: Array.isArray(parsed.boardIds) ? parsed.boardIds : [],
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
      boughtKeys: Array.isArray(parsed.boughtKeys) ? parsed.boughtKeys : [],
    };
  } catch {
    return EMPTY_WISHLIST;
  }
}

function loadCurrency(): Currency {
  try {
    const c = localStorage.getItem(CURRENCY_KEY);
    return c === 'USD' ? 'USD' : 'INR';
  } catch {
    return 'INR';
  }
}

export default function App() {
  const [currency, setCurrency] = useState<Currency>(loadCurrency);
  const [wishlist, setWishlist] = useState<WishlistState>(loadWishlist);
  const [completedIds, setCompletedIds] = useState<string[]>(loadCompleted);
  const [activeSection, setActiveSection] = useState('silicon');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectModalTab, setProjectModalTab] = useState<TabKey>('bom');
  const openProject = useCallback((project: Project, tab: TabKey = 'bom') => {
    setProjectModalTab(tab);
    setSelectedProject(project);
  }, []);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>(loadCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [boardSelection, setBoardSelection] = useState<{id: string; seq: number} | null>(null);
  const [showTop, setShowTop] = useState(false);

  const [compareBoardIds, setCompareBoardIds] = useState<string[]>([]);
  const [compareProjectIds, setCompareProjectIds] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState<'boards' | 'projects' | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(1);
  const boardSeq = useRef(1);
  const projectSearchRef = useRef<HTMLInputElement | null>(null);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'cyan') => {
      const id = toastSeq.current++;
      setToasts((prev) => [...prev.slice(-3), {id, text, tone}]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  // Persist wishlist & currency
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore quota failures
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_KEY, currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore
    }
  }, [completedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // Live scroll-spy navigation
  useEffect(() => {
    const sectionIds = ['silicon', 'logic-lab', 'boards', 'manual', 'projects', 'shop'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4]}
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Global keyboard shortcut: '/' focuses project search
  const focusProjectSearch = useCallback(() => {
    const section = document.getElementById('projects');
    if (section) section.scrollIntoView({behavior: 'smooth', block: 'start'});
    window.setTimeout(() => {
      projectSearchRef.current?.focus();
    }, 220);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (e.key !== '/') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      focusProjectSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusProjectSearch]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
  }, []);

  const handleSelectBoardFromPalette = useCallback((board: BoardProfile) => {
    setBoardSelection({id: board.id, seq: boardSeq.current++});
    window.setTimeout(() => {
      const el = document.getElementById('boards');
      if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 40);
    notify(`Focused ${board.shortName}`, 'cyan');
  }, [notify]);

  const handlePickRandomProject = useCallback(() => {
    const pick = PROJECTS[Math.floor(Math.random() * PROJECTS.length)];
    if (pick) {
      setSelectedProject(pick);
      notify(`Loaded random build: ${pick.id}`, 'emerald');
    }
  }, [notify]);

  const toggleProjectWishlist = (projectId: string) => {
    const proj = PROJECT_MAP[projectId];
    setWishlist((prev) => {
      const exists = prev.projectIds.includes(projectId);
      if (exists) {
        notify(`Removed ${proj?.title ?? projectId} from wishlist`, 'rose');
        return {...prev, projectIds: prev.projectIds.filter((id) => id !== projectId)};
      }
      notify(`Saved ${proj?.title ?? projectId} to wishlist`, 'emerald');
      return {...prev, projectIds: [...prev.projectIds, projectId]};
    });
  };

  const toggleBoardWishlist = (boardId: string) => {
    const board = BOARD_MAP[boardId];
    setWishlist((prev) => {
      const exists = prev.boardIds.includes(boardId);
      if (exists) {
        notify(`Removed ${board?.shortName ?? boardId} from wishlist`, 'rose');
        return {...prev, boardIds: prev.boardIds.filter((id) => id !== boardId)};
      }
      notify(`Saved ${board?.shortName ?? boardId} to wishlist`, 'emerald');
      return {...prev, boardIds: [...prev.boardIds, boardId]};
    });
  };

  const handleAddMissingItems = (project: Project, items: BomItem[]) => {
    setWishlist((prev) => {
      // Avoid duplicating if the full project itself is already wishlisted
      if (prev.projectIds.includes(project.id)) {
        notify(`${project.id} is already merged in your shopping list`, 'amber');
        return prev;
      }
      const nextCustom = items.map((item) => ({
        key: `${project.id}-${normalizePartKey(item.name)}`,
        name: item.name,
        group: item.group,
        qty: item.qty,
        unit: item.unit,
        priceInr: item.priceInr,
        priceUsd: item.priceUsd,
        sourceTitle: `${project.id} (missing)`,
      }));
      notify(`Added ${items.length} missing items from ${project.id} to shopping list`, 'emerald');
      return {...prev, customItems: [...prev.customItems, ...nextCustom]};
    });
  };

  const toggleCompareBoard = (boardId: string) => {
    setCompareBoardIds((prev) => {
      if (prev.includes(boardId)) return prev.filter((id) => id !== boardId);
      if (prev.length >= 2) {
        notify('Comparing latest 2 boards (replaced oldest)', 'cyan');
        return [prev[1], boardId];
      }
      const next = [...prev, boardId];
      if (next.length === 2) setCompareMode('boards');
      return next;
    });
  };

  const toggleCompareProject = (projectId: string) => {
    setCompareProjectIds((prev) => {
      if (prev.includes(projectId)) return prev.filter((id) => id !== projectId);
      if (prev.length >= 3) {
        notify('You can compare up to 3 projects at once', 'amber');
        return prev;
      }
      return [...prev, projectId];
    });
  };

  const toggleProjectCompleted = (projectId: string) => {
    const proj = PROJECT_MAP[projectId];
    setCompletedIds((prev) => {
      const done = prev.includes(projectId);
      if (done) {
        notify(`Unmarked ${proj?.title ?? projectId}`, 'cyan');
        return prev.filter((id) => id !== projectId);
      }
      notify(`Marked ${proj?.title ?? projectId} as built!`, 'emerald');
      return [...prev, projectId];
    });
  };

  const handleAddToCart = useCallback(
    (item: ShopItem) => {
      setCart((prev) => ({...prev, [item.id]: (prev[item.id] ?? 0) + 1}));
      notify(`Added ${item.name} to cart`, 'emerald');
    },
    [notify]
  );

  const handleAddBoardToCart = useCallback(
    (boardId: string) => {
      const shopItem = SHOP_ITEM_MAP[`board-${boardId}`];
      if (!shopItem) return;
      handleAddToCart(shopItem);
    },
    [handleAddToCart]
  );

  const handleAddItemsToCart = useCallback(
    (items: ShopItem[]) => {
      if (items.length === 0) return;
      setCart((prev) => {
        const next = {...prev};
        for (const it of items) {
          next[it.id] = (next[it.id] ?? 0) + 1;
        }
        return next;
      });
      notify(`Added ${items.length} item${items.length === 1 ? '' : 's'} to cart`, 'emerald');
    },
    [notify]
  );

  const handleAddProjectKitToCart = useCallback(
    (proj: Project) => {
      const items: ShopItem[] = [];
      const boardItem = SHOP_ITEM_MAP[`board-${proj.boardId}`];
      if (boardItem) items.push(boardItem);
      const bbItem = SHOP_ITEM_MAP['bb-830'];
      if (bbItem) items.push(bbItem);
      const wireItem = SHOP_ITEM_MAP['wire-kit-120'];
      if (wireItem) items.push(wireItem);
      const resItem = SHOP_ITEM_MAP['res-kit-600'];
      if (resItem) items.push(resItem);
      // Match primary sensor/actuator against catalog by keyword
      const targetText = `${proj.sensorLabel} ${proj.actuatorLabel}`.toLowerCase();
      for (const candidate of Object.values(SHOP_ITEM_MAP)) {
        if (items.length >= 6) break;
        if (candidate.category === 'Sensors & Modules' || candidate.category === 'Displays, Motors & Power') {
          const token = candidate.name.toLowerCase().split(/[\s(]/)[0];
          if (token.length >= 4 && targetText.includes(token) && !items.some((x) => x.id === candidate.id)) {
            items.push(candidate);
          }
        }
      }
      handleAddItemsToCart(items);
    },
    [handleAddItemsToCart]
  );

  const handleUpdateCartQty = useCallback((itemId: string, delta: number) => {
    setCart((prev) => {
      const nextQty = (prev[itemId] ?? 0) + delta;
      if (nextQty <= 0) {
        const next = {...prev};
        delete next[itemId];
        return next;
      }
      return {...prev, [itemId]: nextQty};
    });
  }, []);

  const handleRemoveCartItem = useCallback(
    (itemId: string) => {
      setCart((prev) => {
        const next = {...prev};
        delete next[itemId];
        return next;
      });
      notify('Removed item from cart', 'rose');
    },
    [notify]
  );

  const cartItemCount = Object.values(cart).reduce((sum, q) => sum + q, 0);

  const wishlistBadgeCount =
    wishlist.projectIds.length +
    wishlist.boardIds.length +
    (wishlist.customItems.length > 0 ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#060B14] text-slate-100">
      <Header
        activeSection={activeSection}
        currency={currency}
        onToggleCurrency={(c) => {
          setCurrency(c);
          notify(`Currency switched to ${c === 'INR' ? '₹ INR' : '$ USD'}`, 'cyan');
        }}
        wishlistCount={wishlistBadgeCount}
        cartCount={cartItemCount}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <main>
        <HeroSection onFocusSearch={focusProjectSearch} />
        <SiliconFundamentals />
        <ChipPipeline />
        <LogicGateLab onNotify={notify} />
        <RegisterLab onNotify={notify} />
        <BoardFinder
          currency={currency}
          savedBoardIds={wishlist.boardIds}
          onToggleBoardWishlist={toggleBoardWishlist}
          onAddBoardToCart={handleAddBoardToCart}
          compareBoardIds={compareBoardIds}
          onToggleCompareBoard={toggleCompareBoard}
          onOpenBoardCompare={() => setCompareMode('boards')}
          onOpenProject={setSelectedProject}
          externalSelection={boardSelection}
        />
        <BenchTools />
        <WiringStudio onAddItemsToCart={handleAddItemsToCart} onNotify={notify} />
        <CodeManual onNotify={notify} />
        <SkillQuiz />
        <ProjectBuilder
          currency={currency}
          searchInputRef={projectSearchRef}
          savedProjectIds={wishlist.projectIds}
          completedProjectIds={completedIds}
          onToggleProjectWishlist={toggleProjectWishlist}
          onToggleProjectCompleted={toggleProjectCompleted}
          compareProjectIds={compareProjectIds}
          onToggleCompareProject={toggleCompareProject}
          onOpenProjectCompare={() => setCompareMode('projects')}
          onClearCompareProjects={() => setCompareProjectIds([])}
          onOpenProject={openProject}
          onNotify={notify}
        />
        <InventoryMatcher
          currency={currency}
          onOpenProject={openProject}
          onAddItemsToCart={handleAddItemsToCart}
          onNotify={notify}
        />
        <BuildNotebook onOpenProject={openProject} onNotify={notify} />
        <HardwareShop
          currency={currency}
          cart={cart}
          onAddToCart={handleAddToCart}
          onUpdateQty={handleUpdateCartQty}
          onOpenCart={() => setCartOpen(true)}
        />
        <FeedbackBox onNotify={notify} />
      </main>

      <footer className="border-t border-sky-400/12 bg-[#050911] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1.25fr_2fr]">
            <div>
              <div className="text-base font-bold tracking-tight text-slate-100">
                SkillForge
              </div>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
                Interactive semiconductor and hardware engineering studio — from silicon physics and
                digital logic to pinouts, complete builds, 3D models, and parts shopping.
              </p>
              <div className="mt-4 flex flex-wrap gap-4 font-mono text-[11px] tabular-nums text-slate-400">
                <span>
                  <strong className="text-slate-200">{BOARDS.length}</strong> Boards
                </span>
                <span>
                  <strong className="text-slate-200">{PROJECTS.length}</strong> Builds
                </span>
                <span>
                  <strong className="text-slate-200">{SHOP_ITEMS.length}</strong> Shop SKUs
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  Boards
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-400">
                  <li>
                    <a href="#boards" className="transition-colors hover:text-slate-100">
                      {BOARDS.length} MCUs &amp; Dev Boards
                    </a>
                  </li>
                  <li>
                    <a href="#silicon" className="transition-colors hover:text-slate-100">
                      Silicon Fundamentals
                    </a>
                  </li>
                  <li>
                    <a href="#logic-lab" className="transition-colors hover:text-slate-100">
                      Logic Gate Lab
                    </a>
                  </li>
                  <li>
                    <a href="#register-lab" className="transition-colors hover:text-slate-100">
                      Registers &amp; ALU
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  Manuals
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-400">
                  <li>
                    <a href="#manual" className="transition-colors hover:text-slate-100">
                      Code &amp; Pin Manual
                    </a>
                  </li>
                  <li>
                    <a href="#wiring-studio" className="transition-colors hover:text-slate-100">
                      Wiring Studio
                    </a>
                  </li>
                  <li>
                    <a href="#tools" className="transition-colors hover:text-slate-100">
                      Bench Tools &amp; Scope
                    </a>
                  </li>
                  <li>
                    <a href="#quiz" className="transition-colors hover:text-slate-100">
                      Engineering Quiz
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  Projects
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-400">
                  <li>
                    <a href="#projects" className="transition-colors hover:text-slate-100">
                      {PROJECTS.length} Hardware Builds
                    </a>
                  </li>
                  <li>
                    <a href="#inventory" className="transition-colors hover:text-slate-100">
                      My Lab Drawer
                    </a>
                  </li>
                  <li>
                    <a href="#notebook" className="transition-colors hover:text-slate-100">
                      Build Notebook
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handlePickRandomProject}
                      className="text-left transition-colors hover:text-slate-100"
                    >
                      Random 3D Build
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      className="text-left transition-colors hover:text-slate-100"
                    >
                      Quick Search (⌘K)
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  Shop
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-400">
                  <li>
                    <a href="#shop" className="transition-colors hover:text-slate-100">
                      Parts &amp; Boards Shop
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="text-left transition-colors hover:text-slate-100"
                    >
                      Shopping Cart
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setWishlistOpen(true)}
                      className="text-left transition-colors hover:text-slate-100"
                    >
                      Saved BOM Wishlist
                    </button>
                  </li>
                  <li>
                    <a href="#feedback" className="transition-colors hover:text-slate-100">
                      Feedback &amp; Requests
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-sky-400/12 pt-6 text-xs text-slate-400">
            <div>
              <span className="font-semibold text-slate-200">SkillForge</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>Interactive Semiconductor &amp; Hardware Engineering Studio</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-slate-300">
              <span>
                Creator — <span className="font-semibold text-cyan-300">P.Sai Rakshith Reddy</span>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                Helped by — <span className="font-semibold text-slate-100">Varshini</span>
              </span>
            </div>
          </div>
        </div>
      </footer>

      <ProjectModal
        project={selectedProject}
        currency={currency}
        initialTab={projectModalTab}
        isSaved={selectedProject ? wishlist.projectIds.includes(selectedProject.id) : false}
        isCompleted={selectedProject ? completedIds.includes(selectedProject.id) : false}
        onToggleWishlist={toggleProjectWishlist}
        onToggleCompleted={toggleProjectCompleted}
        onAddMissingItems={handleAddMissingItems}
        onAddProjectKitToCart={handleAddProjectKitToCart}
        onClose={() => setSelectedProject(null)}
        onNotify={notify}
      />

      <CompareModal
        mode={compareMode}
        ids={compareMode === 'boards' ? compareBoardIds : compareProjectIds}
        currency={currency}
        onClose={() => setCompareMode(null)}
        onRemoveId={(id) => {
          if (compareMode === 'boards') {
            setCompareBoardIds((prev) => {
              const next = prev.filter((x) => x !== id);
              if (next.length === 0) setCompareMode(null);
              return next;
            });
          } else {
            setCompareProjectIds((prev) => {
              const next = prev.filter((x) => x !== id);
              if (next.length === 0) setCompareMode(null);
              return next;
            });
          }
        }}
      />

      <WishlistDrawer
        open={wishlistOpen}
        currency={currency}
        wishlist={wishlist}
        onClose={() => setWishlistOpen(false)}
        onRemoveProject={toggleProjectWishlist}
        onRemoveBoard={toggleBoardWishlist}
        onClearCustomItems={() => {
          setWishlist((prev) => ({...prev, customItems: []}));
          notify('Cleared added missing-item entries', 'cyan');
        }}
        onToggleBought={(key) =>
          setWishlist((prev) => ({
            ...prev,
            boughtKeys: prev.boughtKeys.includes(key)
              ? prev.boughtKeys.filter((k) => k !== key)
              : [...prev.boughtKeys, key],
          }))
        }
        onClearBought={() => setWishlist((prev) => ({...prev, boughtKeys: []}))}
        onOpenProject={setSelectedProject}
        onNotify={notify}
      />

      <CartDrawer
        open={cartOpen}
        currency={currency}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => {
          setCart({});
        }}
        onNotify={notify}
      />

      <CommandPalette
        open={paletteOpen}
        currency={currency}
        onClose={() => setPaletteOpen(false)}
        onSelectProject={setSelectedProject}
        onSelectBoard={handleSelectBoardFromPalette}
        onJumpSection={jumpToSection}
        onToggleCurrency={() => {
          setCurrency((prev) => {
            const next = prev === 'INR' ? 'USD' : 'INR';
            notify(`Currency switched to ${next === 'INR' ? '₹ INR' : '$ USD'}`, 'cyan');
            return next;
          });
        }}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onPickRandomProject={handlePickRandomProject}
      />

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
          aria-label="Scroll back to top"
          className="fixed bottom-5 right-5 z-30 inline-flex h-10 w-10 items-center justify-center rounded-md border border-cyan-400/35 bg-[#0A1322]/92 text-cyan-300 shadow-lg backdrop-blur-sm transition-colors hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-white"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}
