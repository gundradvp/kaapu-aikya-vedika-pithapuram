import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Award,
  Calendar,
  ChevronDown,
  Download,
  FileText,
  Gift,
  IndianRupee,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  BILL_DONATIONS_2026,
  DIGNITARIES,
  EVENT_INFO,
  EXPENSES_LIST,
  IN_KIND_DONATIONS,
  PAMPHLET_CASH_DONORS,
  PAMPHLET_SUMMARY,
  SAREE_DONATIONS,
} from './data/donationsData';
import { DonorList } from './components/DonorList';
import { KpiCard } from './components/KpiCard';
import { downloadCSV, formatINR } from './utils/format';
import { matchesBilingualQuery } from './utils/teluguSearch';

const ADMIN_PASSCODES = new Set(['kai2026', '9848161448']);
const OVERRIDES_KEY = 'kai_name_overrides_v1';
const ADMIN_SESSION_KEY = 'kai_admin_logged_in';

interface NameOverrides {
  bills2026: Record<number, string>;
  donors2025: Record<number, string>;
}

type YearView = '2026' | '2025' | 'compare';
type SubTab2026 = 'bills' | 'event';
type SubTab2025 = 'donors' | 'expenses';
type SortField = 'amount-desc' | 'amount-asc' | 'bill-desc' | 'bill-asc' | 'name';

export function App() {
  const [selectedYear, setSelectedYear] = useState<YearView>('2026');
  const [tab2026, setTab2026] = useState<SubTab2026>('bills');
  const [tab2025, setTab2025] = useState<SubTab2025>('donors');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('amount-desc');
  const [tierFilter, setTierFilter] = useState<'all' | 'major' | 'standard' | 'supporter'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminError, setAdminError] = useState('');

  const [nameOverrides, setNameOverrides] = useState<NameOverrides>(() => {
    try {
      const raw = localStorage.getItem(OVERRIDES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bills2026: parsed.bills2026 || {},
          donors2025: parsed.donors2025 || {},
        };
      }
    } catch {}
    return { bills2026: {}, donors2025: {} };
  });

  const saveOverrides = (next: NameOverrides) => {
    setNameOverrides(next);
    try {
      localStorage.setItem(OVERRIDES_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleEdit2026Name = (billNo: string | number, newName: string) => {
    saveOverrides({
      ...nameOverrides,
      bills2026: { ...nameOverrides.bills2026, [Number(billNo)]: newName },
    });
  };

  const handleEdit2025Name = (id: string | number, newName: string) => {
    saveOverrides({
      ...nameOverrides,
      donors2025: { ...nameOverrides.donors2025, [Number(id)]: newName },
    });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (ADMIN_PASSCODES.has(adminPasscode.trim())) {
      setIsAdmin(true);
      try {
        localStorage.setItem(ADMIN_SESSION_KEY, '1');
      } catch {}
      setAdminModalOpen(false);
      setAdminPasscode('');
      setAdminError('');
    } else {
      setAdminError('Incorrect passcode. Try kai2026 or 9848161448.');
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    try {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {}
  };

  const handleResetOverrides = () => {
    saveOverrides({ bills2026: {}, donors2025: {} });
  };

  const overrideCount =
    Object.keys(nameOverrides.bills2026).length + Object.keys(nameOverrides.donors2025).length;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const billTotal2026 = useMemo(
    () => BILL_DONATIONS_2026.reduce((sum, item) => sum + item.amount, 0),
    []
  );

  const belowThousand2026Sum = useMemo(
    () => BILL_DONATIONS_2026.filter((b) => b.amount < 1000).reduce((sum, b) => sum + b.amount, 0),
    []
  );

  const bills2026WithEdits = useMemo(
    () =>
      BILL_DONATIONS_2026.map((b) => ({
        ...b,
        name: nameOverrides.bills2026[b.billNo] ?? b.name,
      })),
    [nameOverrides.bills2026]
  );

  const donors2025WithEdits = useMemo(
    () =>
      PAMPHLET_CASH_DONORS.map((d) => ({
        ...d,
        name: nameOverrides.donors2025[d.id] ?? d.name,
      })),
    [nameOverrides.donors2025]
  );

  const filteredBills2026 = useMemo(() => {
    let list = bills2026WithEdits.filter((b) => {
      const matchesTier =
        tierFilter === 'all' ||
        (tierFilter === 'major' && b.amount >= 10000) ||
        (tierFilter === 'standard' && b.amount >= 1000 && b.amount < 10000) ||
        (tierFilter === 'supporter' && b.amount < 1000);
      const matchesSearch =
        matchesBilingualQuery(b.name, normalizedQuery) ||
        String(b.billNo).includes(normalizedQuery) ||
        String(b.amount).includes(normalizedQuery);
      return matchesTier && matchesSearch;
    });
    if (sortBy === 'amount-desc') list = [...list].sort((a, b) => b.amount - a.amount || b.billNo - a.billNo);
    else if (sortBy === 'amount-asc') list = [...list].sort((a, b) => a.amount - b.amount || a.billNo - b.billNo);
    else if (sortBy === 'bill-desc') list = [...list].sort((a, b) => b.billNo - a.billNo);
    else if (sortBy === 'bill-asc') list = [...list].sort((a, b) => a.billNo - b.billNo);
    else if (sortBy === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'te'));
    return list;
  }, [bills2026WithEdits, normalizedQuery, sortBy, tierFilter]);

  const filteredBillsSum2026 = useMemo(
    () => filteredBills2026.reduce((s, b) => s + b.amount, 0),
    [filteredBills2026]
  );

  const filteredDonors2025 = useMemo(() => {
    let list = donors2025WithEdits.filter((d) => {
      const matchesTier = tierFilter === 'all' || d.tier === tierFilter;
      const matchesSearch =
        matchesBilingualQuery(d.name, normalizedQuery) ||
        String(d.amount).includes(normalizedQuery);
      return matchesTier && matchesSearch;
    });
    if (sortBy === 'amount-desc') list = [...list].sort((a, b) => b.amount - a.amount);
    else if (sortBy === 'amount-asc') list = [...list].sort((a, b) => a.amount - b.amount);
    else if (sortBy === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'te'));
    return list;
  }, [donors2025WithEdits, normalizedQuery, sortBy, tierFilter]);

  const filteredDonorsSum2025 = useMemo(
    () => filteredDonors2025.reduce((s, d) => s + d.amount, 0),
    [filteredDonors2025]
  );

  const filteredExpenses2025 = useMemo(() => {
    let list = EXPENSES_LIST.filter(
      (e) =>
        matchesBilingualQuery(e.category, normalizedQuery) ||
        e.categoryEn.toLowerCase().includes(normalizedQuery) ||
        String(e.amount).includes(normalizedQuery)
    );
    if (sortBy === 'amount-asc') list = [...list].sort((a, b) => a.amount - b.amount);
    else if (sortBy === 'amount-desc') list = [...list].sort((a, b) => b.amount - a.amount);
    else if (sortBy === 'name') list = [...list].sort((a, b) => a.category.localeCompare(b.category, 'te'));
    return list;
  }, [normalizedQuery, sortBy]);

  const filteredExpensesSum2025 = useMemo(
    () => filteredExpenses2025.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses2025]
  );

  // Combined search results for Compare view
  const combinedMatches = useMemo(() => {
    if (!normalizedQuery) return { bills2026: [], donors2025: [] };
    return {
      bills2026: bills2026WithEdits.filter(
        (b) => matchesBilingualQuery(b.name, normalizedQuery) || String(b.billNo).includes(normalizedQuery)
      ),
      donors2025: donors2025WithEdits.filter((d) =>
        matchesBilingualQuery(d.name, normalizedQuery)
      ),
    };
  }, [bills2026WithEdits, donors2025WithEdits, normalizedQuery]);

  const handleYearChange = (year: YearView) => {
    setSelectedYear(year);
    setSearchQuery('');
    setSortBy('amount-desc');
    setTierFilter('all');
  };

  const handleExportCSV = () => {
    if (selectedYear === '2026' && tab2026 === 'bills') {
      downloadCSV(
        'kaapu-aikya-vedika-2026-chandalu.csv',
        ['Bill No', 'Donor Name', 'Amount (INR)'],
        filteredBills2026.map((b) => [b.billNo, b.name, b.amount])
      );
    } else if (selectedYear === '2025' && tab2025 === 'donors') {
      downloadCSV(
        'kaapu-aikya-vedika-2025-chandalu.csv',
        ['S.No', 'Donor Name', 'Tier', 'Amount (INR)'],
        filteredDonors2025.map((d, i) => [i + 1, d.name, d.tier, d.amount])
      );
    } else if (selectedYear === '2025' && tab2025 === 'expenses') {
      downloadCSV(
        'kaapu-aikya-vedika-2025-kharchulu.csv',
        ['S.No', 'Category (Telugu)', 'Category (English)', 'Amount (INR)'],
        filteredExpenses2025.map((e, i) => [i + 1, e.category, e.categoryEn, e.amount])
      );
    }
  };

  const showToolbar =
    (selectedYear === '2026' && tab2026 === 'bills') ||
    selectedYear === '2025';

  return (
    <div className="min-h-dvh flex flex-col bg-[#faf7f2] text-stone-900">
      {/* Top Heritage Banner with Hamburger + Year Dropdown */}
      <header className="sticky top-0 z-30 border-b border-emerald-900/15 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-white shadow-md">
        <div
          className="mx-auto max-w-6xl px-3 py-2.5 sm:px-6 sm:py-3"
          style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top, 0px))' }}
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="no-print sm:hidden inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200 ring-1 ring-amber-300/30">
                    Reg. {EVENT_INFO.regNo}
                  </span>
                  <span className="truncate text-[11px] font-medium text-emerald-200">
                    {EVENT_INFO.constituencyTe}
                  </span>
                </div>
                <h1 className="mt-0.5 truncate text-base font-extrabold tracking-tight text-white sm:text-2xl">
                  {EVENT_INFO.organizationTe}{' '}
                  <span className="hidden sm:inline font-semibold text-emerald-200/90 text-base">
                    ({EVENT_INFO.organizationEn})
                  </span>
                </h1>
              </div>
            </div>

            <div className="no-print flex shrink-0 items-center gap-2">
              {/* Year Dropdown */}
              <div className="relative">
                <select
                  aria-label="Select Year"
                  value={selectedYear}
                  onChange={(e) => handleYearChange(e.target.value as YearView)}
                  className="appearance-none rounded-xl bg-amber-400/20 py-2 pl-3 pr-8 text-xs font-extrabold text-amber-100 ring-1 ring-amber-300/40 transition hover:bg-amber-400/30 focus:outline-none focus:ring-2 focus:ring-amber-300 sm:text-sm"
                >
                  <option value="2026" className="text-stone-900">
                    2026 (Current)
                  </option>
                  <option value="2025" className="text-stone-900">
                    2025 (Report)
                  </option>
                  <option value="compare" className="text-stone-900">
                    2025 vs 2026
                  </option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-200"
                  aria-hidden="true"
                />
              </div>

              <a
                href={`tel:${EVENT_INFO.contactPhone}`}
                className="touch-target hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <Phone className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>{EVENT_INFO.contactPhone}</span>
              </a>
              <button
                type="button"
                onClick={() => (isAdmin ? handleAdminLogout() : setAdminModalOpen(true))}
                aria-label={isAdmin ? 'Admin logged in, click to logout' : 'Admin login'}
                className={`touch-target hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ring-1 transition ${
                  isAdmin
                    ? 'bg-amber-400/25 text-amber-100 ring-amber-300/50 hover:bg-amber-400/35'
                    : 'bg-white/10 text-white ring-white/20 hover:bg-white/20'
                }`}
              >
                {isAdmin ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Admin</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Admin</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print report"
                className="touch-target hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Hamburger Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <nav
            id="mobile-nav-drawer"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
            style={{
              paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
            }}
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-4 pb-3">
              <div>
                <p className="text-sm font-extrabold text-emerald-950">{EVENT_INFO.organizationTe}</p>
                <p className="text-[11px] font-medium text-stone-500">
                  {EVENT_INFO.constituencyTe} • {selectedYear === 'compare' ? '2025 vs 2026' : selectedYear}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {/* Year Picker in Drawer */}
              <div>
                <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Select Year / View
                </p>
                <div className="mt-2 space-y-1">
                  {(
                    [
                      { id: '2026', label: '2026 — Current Year', sub: 'Bills 1751–1849 & Event' },
                      { id: '2025', label: '2025 — Annual Report', sub: 'Chandalu & Kharchulu' },
                      { id: 'compare', label: '2025 vs 2026 Compare', sub: 'Cross-year donor lookup' },
                    ] as const
                  ).map((yr) => (
                    <button
                      key={yr.id}
                      type="button"
                      onClick={() => {
                        handleYearChange(yr.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                        selectedYear === yr.id
                          ? 'bg-emerald-900 text-white'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <span className="block text-sm font-bold">{yr.label}</span>
                      <span
                        className={`block text-[11px] ${
                          selectedYear === yr.id ? 'text-emerald-200' : 'text-stone-500'
                        }`}
                      >
                        {yr.sub}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sections for Selected Year */}
              {selectedYear === '2026' && (
                <div>
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    2026 Sections
                  </p>
                  <div className="mt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTab2026('bills');
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                        tab2026 === 'bills'
                          ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <span>2026 చందాల నివేదిక</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">
                        {BILL_DONATIONS_2026.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTab2026('event');
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                        tab2026 === 'event'
                          ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <span>2026 కార్యక్రమం & అతిథులు</span>
                    </button>
                  </div>
                </div>
              )}

              {selectedYear === '2025' && (
                <div>
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    2025 Sections
                  </p>
                  <div className="mt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTab2025('donors');
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                        tab2025 === 'donors'
                          ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <span>2025 చందాల నివేదిక</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">
                        {PAMPHLET_CASH_DONORS.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTab2025('expenses');
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                        tab2025 === 'expenses'
                          ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <span>2025 ఖర్చులు (Expenses)</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">
                        {EXPENSES_LIST.length}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div>
                <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Quick Actions
                </p>
                <div className="mt-2 space-y-1">
                  {showToolbar && (
                    <button
                      type="button"
                      onClick={() => {
                        handleExportCSV();
                        setMobileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      <Download className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      <span>Export Current List (CSV)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setTimeout(() => window.print(), 100);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    <Printer className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>Export to PDF / Print</span>
                  </button>
                  <a
                    href={`tel:${EVENT_INFO.contactPhone}`}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    <Phone className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <span>Call {EVENT_INFO.contactPhone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (isAdmin) handleAdminLogout();
                      else setAdminModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    {isAdmin ? (
                      <>
                        <LogOut className="h-4 w-4 text-rose-600" aria-hidden="true" />
                        <span>Logout Admin Mode</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                        <span>Admin Login (Edit Names)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </nav>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-6 sm:py-6">

        {/* YEAR-SPECIFIC KPI SUMMARY */}
        {selectedYear === '2026' && (
          <section aria-label="2026 Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
            <KpiCard
              labelTe="2026 చందాల మొత్తం"
              labelEn="2026 Chandalu (Bills 1751–1849)"
              value={formatINR(billTotal2026)}
              subtext={`${BILL_DONATIONS_2026.length} Bills recorded`}
              icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
              tone="emerald"
            />
            <KpiCard
              labelTe="2025 మిగులు నిల్వ"
              labelEn="2025 Surplus Carried"
              value={formatINR(PAMPHLET_SUMMARY.balance)}
              subtext="From 2025 Chandala Nivedika"
              icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
              tone="amber"
            />
            <KpiCard
              labelTe="2026 కార్యక్రమం తేది"
              labelEn="12th Vana Samaradhana"
              value="06-12-2026"
              subtext="Sunday • 11:00 AM, Pithapuram"
              icon={<Calendar className="h-4 w-4" aria-hidden="true" />}
              tone="slate"
            />
          </section>
        )}

        {selectedYear === '2025' && (
          <section aria-label="2025 Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
            <KpiCard
              labelTe="2025 చందాల నివేదిక"
              labelEn="2025 Chandalu (Cash)"
              value={formatINR(PAMPHLET_SUMMARY.totalIncome)}
              subtext={`${PAMPHLET_CASH_DONORS.length} Cash donors + In-Kind`}
              icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
              tone="emerald"
            />
            <KpiCard
              labelTe="2025 మొత్తం ఖర్చులు"
              labelEn="2025 Kharchulu (Expenses)"
              value={formatINR(PAMPHLET_SUMMARY.totalExpense)}
              subtext={`${EXPENSES_LIST.length} Expense heads`}
              icon={<TrendingDown className="h-4 w-4" aria-hidden="true" />}
              tone="rose"
            />
            <KpiCard
              labelTe="2025 మిగులు నిల్వ"
              labelEn="2025 Net Balance"
              value={formatINR(PAMPHLET_SUMMARY.balance)}
              subtext="2025 Income − Expenses"
              icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
              tone="amber"
            />
          </section>
        )}

        {/* SUB-TABS FOR 2026 */}
        {selectedYear === '2026' && (
          <div className="no-print mt-5 border-b border-stone-200 bg-white/80 backdrop-blur rounded-t-2xl px-2 pt-1">
            <div role="tablist" aria-label="2026 Sections" className="tablist-scroll gap-1">
              <button
                type="button"
                role="tab"
                id="tab-2026-bills"
                aria-selected={tab2026 === 'bills'}
                onClick={() => {
                  setTab2026('bills');
                  setSearchQuery('');
                  setSortBy('amount-desc');
                }}
                className={`flex items-center gap-2 whitespace-nowrap px-3.5 py-3 text-left text-sm font-semibold transition-colors ${
                  tab2026 === 'bills' ? 'text-emerald-900' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>
                  <span className="block leading-tight">2026 చందాల నివేదిక</span>
                  <span className="block text-[11px] font-medium text-stone-500">2026 Bills Ledger</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    tab2026 === 'bills' ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {BILL_DONATIONS_2026.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-2026-event"
                aria-selected={tab2026 === 'event'}
                onClick={() => setTab2026('event')}
                className={`flex items-center gap-2 whitespace-nowrap px-3.5 py-3 text-left text-sm font-semibold transition-colors ${
                  tab2026 === 'event' ? 'text-emerald-900' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>
                  <span className="block leading-tight">2026 కార్యక్రమం & అతిథులు</span>
                  <span className="block text-[11px] font-medium text-stone-500">Event & Guests (06 Dec)</span>
                </span>
              </button>
            </div>
          </div>
        )}

        {/* SUB-TABS FOR 2025 */}
        {selectedYear === '2025' && (
          <div className="no-print mt-5 border-b border-stone-200 bg-white/80 backdrop-blur rounded-t-2xl px-2 pt-1">
            <div role="tablist" aria-label="2025 Sections" className="tablist-scroll gap-1">
              <button
                type="button"
                role="tab"
                id="tab-2025-donors"
                aria-selected={tab2025 === 'donors'}
                onClick={() => {
                  setTab2025('donors');
                  setSearchQuery('');
                  setSortBy('amount-desc');
                }}
                className={`flex items-center gap-2 whitespace-nowrap px-3.5 py-3 text-left text-sm font-semibold transition-colors ${
                  tab2025 === 'donors' ? 'text-emerald-900' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>
                  <span className="block leading-tight">2025 చందాల నివేదిక</span>
                  <span className="block text-[11px] font-medium text-stone-500">Cash, In-Kind & Sarees</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    tab2025 === 'donors' ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {PAMPHLET_CASH_DONORS.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-2025-expenses"
                aria-selected={tab2025 === 'expenses'}
                onClick={() => {
                  setTab2025('expenses');
                  setSearchQuery('');
                  setSortBy('amount-desc');
                }}
                className={`flex items-center gap-2 whitespace-nowrap px-3.5 py-3 text-left text-sm font-semibold transition-colors ${
                  tab2025 === 'expenses' ? 'text-emerald-900' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>
                  <span className="block leading-tight">2025 ఖర్చులు</span>
                  <span className="block text-[11px] font-medium text-stone-500">2025 Expenses</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    tab2025 === 'expenses' ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {EXPENSES_LIST.length}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Search & Filter Toolbar */}
        {showToolbar && (
          <div className="no-print flex flex-col gap-2.5 border-x border-b border-stone-200 bg-white px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  selectedYear === '2026'
                    ? 'తెలుగు లేదా English లో వెతకండి (e.g. burra, velaga, 1752)...'
                    : tab2025 === 'donors'
                      ? 'తెలుగు లేదా English లో వెతకండి (e.g. anubabu, srinivas)...'
                      : 'ఖర్చు వివరం వెతకండి (Search 2025 expense item)...'
                }
                aria-label="Search records"
                className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2 pl-9 pr-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 hover:text-stone-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {((selectedYear === '2026' && tab2026 === 'bills') ||
                (selectedYear === '2025' && tab2025 === 'donors')) && (
                <select
                  aria-label="Filter by donor tier"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value as typeof tierFilter)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="all">
                    All Donors (
                    {selectedYear === '2026'
                      ? BILL_DONATIONS_2026.length
                      : PAMPHLET_CASH_DONORS.length}
                    )
                  </option>
                  <option value="major">₹10,000+ Major Donors</option>
                  <option value="standard">₹1,000 – ₹9,999</option>
                  <option value="supporter">
                    Below ₹1,000 (
                    {formatINR(
                      selectedYear === '2026'
                        ? belowThousand2026Sum
                        : PAMPHLET_SUMMARY.belowThousandTotal
                    )}
                    )
                  </option>
                </select>
              )}

              <div className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1">
                <ArrowUpDown className="h-3.5 w-3.5 text-stone-500" aria-hidden="true" />
                <select
                  aria-label="Sort records"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortField)}
                  className="bg-transparent py-1 text-xs font-semibold text-stone-700 focus:outline-none"
                >
                  <option value="amount-desc">Amount: High → Low</option>
                  <option value="amount-asc">Amount: Low → High</option>
                  {selectedYear === '2026' && (
                    <>
                      <option value="bill-desc">Bill No: High → Low</option>
                      <option value="bill-asc">Bill No: Low → High</option>
                    </>
                  )}
                  <option value="name">Name (A–Z / అ–హ)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Export list to PDF"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 shadow-sm transition hover:bg-emerald-50"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>PDF</span>
              </button>
            </div>
          </div>
        )}

        {/* 2026 -> BILLS LEDGER (same pattern as 2025 Chandala Nivedika) */}
        {selectedYear === '2026' && tab2026 === 'bills' && (
          <section role="tabpanel" aria-labelledby="tab-2026-bills" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
              <div>
                <h2 className="text-base font-bold text-emerald-950">
                  2026 కార్తిక వన సమారాధన — చందాల నివేదిక (బిల్ నెం. 1751 – 1849)
                </h2>
                <p className="text-xs text-emerald-800">
                  Showing {filteredBills2026.length} of {BILL_DONATIONS_2026.length} donors • Filtered Sum:{' '}
                  <strong>{formatINR(filteredBillsSum2026)}</strong> (2026 Cash Total:{' '}
                  <strong>{formatINR(billTotal2026)}</strong>)
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-900 border border-emerald-300">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Below ₹1,000 Subtotal: {formatINR(belowThousand2026Sum)}
              </span>
            </div>

            <DonorList
              items={filteredBills2026.map((b) => ({
                id: b.billNo,
                billNo: b.billNo,
                name: b.name,
                amount: b.amount,
              }))}
              caption="2026 Donations List from Bill 1751 to 1849"
              emptyMessage={`No matching 2026 donors found for "${searchQuery}".`}
              accent="emerald"
              isAdmin={isAdmin}
              onEditName={handleEdit2026Name}
            />
          </section>
        )}

        {/* 2026 -> EVENT & GUESTS */}
        {selectedYear === '2026' && tab2026 === 'event' && (
          <section role="tabpanel" aria-labelledby="tab-2026-event" className="mt-4 space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-5 text-white shadow-md sm:p-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200 ring-1 ring-amber-300/30">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{EVENT_INFO.dateTe} • {EVENT_INFO.dateEn}</span>
              </div>
              <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">{EVENT_INFO.eventTitleTe}</h2>
              <p className="text-sm font-medium text-emerald-100">{EVENT_INFO.eventTitleEn}</p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-300">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    <span>వేదిక (Venue)</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">{EVENT_INFO.venueTe}</p>
                  <p className="mt-1 text-xs text-emerald-100/90">{EVENT_INFO.venueEn}</p>
                </div>
                <div className="rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-300">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>ఆహ్వానించువారు (Host & Contact)</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">{EVENT_INFO.presidentTe}</p>
                  <p className="text-xs text-emerald-100/90">{EVENT_INFO.associationFullTe}</p>
                  <p className="mt-2 text-xs font-semibold text-amber-200">{EVENT_INFO.timeTe}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-600" aria-hidden="true" />
                <h3 className="text-base font-bold text-stone-900">
                  విశిష్ట అతిథులు & ప్రజా ప్రతినిధులు (Chief Guest & Dignitaries)
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DIGNITARIES.map((person, index) => (
                  <div
                    key={index}
                    className={`rounded-2xl border p-4 shadow-sm ${
                      person.isChiefGuest
                        ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-white sm:col-span-2 lg:col-span-3'
                        : 'border-stone-200 bg-white'
                    }`}
                  >
                    {person.isChiefGuest && (
                      <span className="mb-2 inline-flex items-center rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        విశిష్ట అతిథి • Chief Guest
                      </span>
                    )}
                    <p className="text-base font-extrabold text-stone-900">{person.name}</p>
                    <p className="mt-1 text-xs font-medium text-emerald-900">{person.role}</p>
                    <p className="mt-0.5 text-xs text-stone-500">{person.roleEn}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 2025 -> CHANDALA NIVEDIKA */}
        {selectedYear === '2025' && tab2025 === 'donors' && (
          <section role="tabpanel" aria-labelledby="tab-2025-donors" className="mt-4 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
              <div>
                <h2 className="text-base font-bold text-amber-950">
                  2025 కార్తిక వన సమారాధన — చందాల నివేదిక (నగదు దాతలు)
                </h2>
                <p className="text-xs text-amber-900">
                  Showing {filteredDonors2025.length} donors • Filtered Sum:{' '}
                  <strong>{formatINR(filteredDonorsSum2025)}</strong> (2025 Cash Total:{' '}
                  <strong>{formatINR(PAMPHLET_SUMMARY.totalIncome)}</strong>)
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-900 border border-amber-300">
                Below ₹1,000 Subtotal: {formatINR(PAMPHLET_SUMMARY.belowThousandTotal)}
              </span>
            </div>

            <DonorList
              items={filteredDonors2025.map((d) => ({
                id: d.id,
                name: d.name,
                amount: d.amount,
              }))}
              caption="2025 Cash Donors List"
              emptyMessage="No matching 2025 donors found."
              accent="amber"
              isAdmin={isAdmin}
              onEditName={handleEdit2025Name}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                  <Gift className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">2025 వస్తురూపేణా ఇచ్చిన దాతలు</h3>
                    <p className="text-xs text-stone-500">In-Kind & Material Contributions</p>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-stone-100 text-sm">
                  {IN_KIND_DONATIONS.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                      <span className="font-semibold text-stone-900">{item.donor}</span>
                      <span className="text-right text-xs font-medium text-emerald-800">
                        <span className="block font-bold">{item.item}</span>
                        <span className="text-stone-500">{item.itemEn}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                  <Sparkles className="h-5 w-5 text-amber-600" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">2025 చీరల దాతలు</h3>
                    <p className="text-xs text-stone-500">Saree & Gift Donors ({SAREE_DONATIONS.length})</p>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-stone-100 text-sm">
                  {SAREE_DONATIONS.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="font-medium text-stone-900">
                        {s.id}. {s.donor}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 border border-amber-200">
                        {s.item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* 2025 -> EXPENSES */}
        {selectedYear === '2025' && tab2025 === 'expenses' && (
          <section role="tabpanel" aria-labelledby="tab-2025-expenses" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3">
              <div>
                <h2 className="text-base font-bold text-rose-950">
                  2025 కార్తిక వన సమారాధన — ఖర్చుల వివరాలు
                </h2>
                <p className="text-xs text-rose-900">
                  Showing {filteredExpenses2025.length} of {EXPENSES_LIST.length} items • Filtered Total:{' '}
                  <strong>{formatINR(filteredExpensesSum2025)}</strong> (2025 Grand Total:{' '}
                  <strong>{formatINR(PAMPHLET_SUMMARY.totalExpense)}</strong>)
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredExpenses2025.map((exp) => {
                const pct = Math.round((exp.amount / PAMPHLET_SUMMARY.totalExpense) * 1000) / 10;
                return (
                  <div
                    key={exp.id}
                    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900">{exp.category}</p>
                        <p className="text-xs text-stone-500">{exp.categoryEn}</p>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold tabular-nums text-rose-800">
                        {formatINR(exp.amount)}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-amber-500"
                          style={{ width: `${Math.min(100, Math.max(3, pct * 3))}%` }}
                        />
                      </div>
                      <p className="mt-1 text-right text-[11px] font-medium text-stone-500">
                        {pct}% of 2025 expenses
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* COMPARE 2025 vs 2026 */}
        {selectedYear === 'compare' && (
          <section aria-label="2025 vs 2026 Comparison" className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {/* 2025 Card */}
              <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                    2025 Year (Completed)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleYearChange('2025')}
                    className="text-xs font-bold text-emerald-800 underline"
                  >
                    View 2025 Details →
                  </button>
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between border-b border-stone-100 pb-2">
                    <dt className="text-stone-600">చందాలు (Cash Chandalu)</dt>
                    <dd className="font-extrabold text-emerald-900">{formatINR(PAMPHLET_SUMMARY.totalIncome)}</dd>
                  </div>
                  <div className="flex justify-between border-b border-stone-100 pb-2">
                    <dt className="text-stone-600">ఖర్చులు (Expenses)</dt>
                    <dd className="font-extrabold text-rose-800">{formatINR(PAMPHLET_SUMMARY.totalExpense)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="font-semibold text-stone-800">మిగులు (Surplus Balance)</dt>
                    <dd className="font-extrabold text-amber-800">{formatINR(PAMPHLET_SUMMARY.balance)}</dd>
                  </div>
                </dl>
              </div>

              {/* 2026 Card */}
              <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-900">
                    2026 Year (Current)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleYearChange('2026')}
                    className="text-xs font-bold text-emerald-800 underline"
                  >
                    View 2026 Bills →
                  </button>
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between border-b border-stone-100 pb-2">
                    <dt className="text-stone-600">చందాలు (Bills 1751–1849)</dt>
                    <dd className="font-extrabold text-emerald-900">{formatINR(billTotal2026)}</dd>
                  </div>
                  <div className="flex justify-between border-b border-stone-100 pb-2">
                    <dt className="text-stone-600">2-Year Combined Chandalu</dt>
                    <dd className="font-extrabold text-stone-900">
                      {formatINR(PAMPHLET_SUMMARY.totalIncome + billTotal2026)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="font-semibold text-stone-800">ఖర్చులు (2026 Expenses)</dt>
                    <dd className="text-xs font-semibold text-stone-500">To be updated after 06-12-2026</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Unified Cross-Year Donor Search */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-5 w-5 text-emerald-800" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Cross-Year Donor Lookup (2025 & 2026)
                  </h2>
                  <p className="text-xs text-stone-500">
                    Search any donor name to check their contribution across both 2025 and 2026
                  </p>
                </div>
              </div>

              <div className="relative mt-3">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="పేరు టైప్ చేయండి (Type a donor name to compare 2025 vs 2026)..."
                  aria-label="Cross-year donor search"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 pl-9 pr-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 hover:text-stone-700"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {normalizedQuery && (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                      2025 Chandalu Matches ({combinedMatches.donors2025.length})
                    </h3>
                    <ul className="mt-2 divide-y divide-amber-200/60 text-sm">
                      {combinedMatches.donors2025.map((d) => (
                        <li key={d.id} className="flex justify-between gap-2 py-2">
                          <span className="font-medium text-stone-900">{d.name}</span>
                          <span className="font-bold text-amber-900">{formatINR(d.amount)}</span>
                        </li>
                      ))}
                      {combinedMatches.donors2025.length === 0 && (
                        <li className="py-2 text-xs text-stone-500">No matches in 2025</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                      2026 Bills Matches ({combinedMatches.bills2026.length})
                    </h3>
                    <ul className="mt-2 divide-y divide-emerald-200/60 text-sm">
                      {combinedMatches.bills2026.map((b) => (
                        <li key={b.billNo} className="flex justify-between gap-2 py-2">
                          <span className="font-medium text-stone-900">
                            <span className="mr-1.5 font-mono text-xs text-emerald-800">#{b.billNo}</span>
                            {b.name}
                          </span>
                          <span className="font-bold text-emerald-900">{formatINR(b.amount)}</span>
                        </li>
                      ))}
                      {combinedMatches.bills2026.length === 0 && (
                        <li className="py-2 text-xs text-stone-500">No matches in 2026</li>
                      )}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Admin Banner when logged in */}
      {isAdmin && (
        <div className="no-print mx-auto w-full max-w-6xl px-3 pt-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>Admin Mode Active — Tap Edit (✏️) on any donor to update their name.</span>
            </div>
            <div className="flex items-center gap-2">
              {overrideCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetOverrides}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset {overrideCount} Edit(s)</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleAdminLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-800 px-2.5 py-1 font-semibold text-white hover:bg-amber-900"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Login Modal */}
      {adminModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAdminModalOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-emerald-800" aria-hidden="true" />
                <h2 id="admin-modal-title" className="text-base font-extrabold text-stone-900">
                  Admin Login
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                aria-label="Close login modal"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-stone-600">
              Enter the committee passcode to edit donor names in 2025 &amp; 2026 lists.
            </p>
            <form onSubmit={handleAdminLogin} className="mt-4 space-y-3">
              <input
                type="password"
                value={adminPasscode}
                onChange={(e) => {
                  setAdminPasscode(e.target.value);
                  setAdminError('');
                }}
                placeholder="Enter passcode..."
                aria-label="Admin passcode"
                autoFocus
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
              {adminError && <p className="text-xs font-semibold text-rose-700">{adminError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  Unlock Edit Mode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer
        className="border-t border-stone-200 bg-white px-4 py-4 text-center text-xs text-stone-500"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <p className="font-semibold text-stone-700">
          {EVENT_INFO.associationFullTe} • {EVENT_INFO.subgroupsTe}
        </p>
        <p className="mt-1">
          సంప్రదించవలసిన ఫోన్ నెం:{' '}
          <a href={`tel:${EVENT_INFO.contactPhone}`} className="font-bold text-emerald-800 underline">
            {EVENT_INFO.contactPhone}
          </a>
        </p>
      </footer>
    </div>
  );
}

export default App;
