import React, { useState } from 'react';
import {
  Bell,
  Blocks,
  ChevronDown,
  ClipboardCheck,
  CloudOff,
  LayoutGrid,
  Menu,
  QrCode,
  Search,
  ShieldAlert,
  Sprout,
  Store,
  Truck,
  UserCog,
  Wifi,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ROLE_META } from '../utils/format';

const SIDEBAR_GROUPS = [
  {
    items: [
      { id: 'landing', label: 'Dashboard', icon: LayoutGrid },
      { id: 'farmer', label: 'Harvest Batches', icon: Sprout },
      { id: 'inspector', label: 'Quality Checks', icon: ClipboardCheck },
      { id: 'transfers', label: 'Transfers', icon: Truck },
      { id: 'market', label: 'Market & Prices', icon: Store },
      { id: 'trace/FT-2026-001', label: 'QR Trace Page', icon: QrCode },
    ],
  },
  {
    title: 'Governance',
    items: [
      { id: 'admin', label: 'Alerts & Recall', icon: ShieldAlert },
      { id: 'ledger', label: 'On-Chain Proof', icon: Blocks },
      { id: 'admin-users', target: 'admin', label: 'Participants', icon: UserCog },
    ],
  },
];

export function AppShell({ route, navigate, children }) {
  const { state, activeUser, setActiveUserId, offlineMode, setOfflineMode } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [search, setSearch] = useState('');

  const roleMeta = activeUser ? ROLE_META[activeUser.role] : ROLE_META.customer;
  const offlineCount = state?.offlineQueue?.length || 0;
  const alertCount =
    (state?.transfers.filter((t) => t.status === 'Mismatch Flagged').length || 0) +
    (state?.qualityChecks.filter((c) => c.result === 'Needs Review' || c.result === 'Fail').length || 0);

  const initials = (activeUser?.name || 'FT')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim().toUpperCase();
    if (!q) return;
    navigate(`trace/${encodeURIComponent(q)}`);
    setSearch('');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5">
          <button
            onClick={() => {
              navigate('landing');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1f7a45] to-[#14532d] text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-xl font-extrabold tracking-tight text-[#231a13]">
                Farm<span className="text-[#1f7a45]">Trace</span>
              </span>
            </div>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-[#755e49] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="mt-1 space-y-5 px-3">
          {SIDEBAR_GROUPS.map((group, gi) => (
            <div key={gi} className="space-y-1">
              {group.title && (
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8d7660]">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const target = item.target || item.id;
                const Icon = item.icon;
                const active =
                  (item.id === 'landing' && (route === 'landing' || route === '')) ||
                  (item.id.startsWith('trace/') && route.startsWith('trace/')) ||
                  (item.id !== 'admin-users' && route === item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      navigate(target);
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition ${
                      active
                        ? 'bg-[#e3eee1] text-[#176135]'
                        : 'text-[#5b4634] hover:bg-[#ede3d5] hover:text-[#231a13]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      {item.label}
                    </span>
                    {item.id === 'admin' && alertCount > 0 && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#d6453a] px-1.5 text-[10px] font-bold text-white">
                        {alertCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Profile / Role Switcher (AgFarm style) */}
      <div className="relative border-t border-[#e0d4c3] p-3">
        <button
          onClick={() => setRoleOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2.5 rounded-xl p-2 text-left transition hover:bg-[#ede3d5]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5c3a1e] text-xs font-bold text-[#faf4ec]">
              {initials}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-[#231a13]">
                {activeUser?.name || 'Guest'}
              </p>
              <p className="truncate text-[11px] text-[#755e49]">{roleMeta.short}</p>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#7a6149]" />
        </button>

        {roleOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setRoleOpen(false)} />
            <div className="absolute bottom-16 left-3 right-3 z-50 rounded-2xl border border-[#d6c3ad] bg-[#fcfaf6] p-2 shadow-xl animate-fade-up">
              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8d7660]">
                Switch Demo Role
              </p>
              <div className="max-h-60 overflow-y-auto space-y-0.5">
                {state?.users.map((u) => {
                  const rm = ROLE_META[u.role];
                  const selected = u.user_id === activeUser?.user_id;
                  return (
                    <button
                      key={u.user_id}
                      onClick={() => {
                        setActiveUserId(u.user_id);
                        setRoleOpen(false);
                        setSidebarOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition ${
                        selected ? 'bg-[#e3eee1] text-[#176135]' : 'hover:bg-[#f1e7da] text-[#231a13]'
                      }`}
                    >
                      <span className="truncate font-semibold">{u.name}</span>
                      <span
                        className={`ml-2 shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                          u.verification_status === 'Verified'
                            ? 'bg-[#e3eee1] text-[#1f7a45]'
                            : u.verification_status === 'Suspended'
                            ? 'bg-[#f9e1de] text-[#8c2d23]'
                            : 'bg-[#f9ecd3] text-[#8a5214]'
                        }`}
                      >
                        {rm.short} · {u.verification_status === 'Verified' ? '✓' : u.verification_status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#ebe2d5] text-[#231a13]">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-[#dcd0bf] bg-[#f7f1e8] lg:block no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-[#23160c]/45" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-64 border-r border-[#dcd0bf] bg-[#f7f1e8] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Search & Status Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#ddd1c1] bg-[#faf5ee]/92 px-4 py-3 backdrop-blur-md sm:px-6 no-print">
          <div className="flex flex-1 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#d6c3ad] bg-[#fcfaf6] p-2 text-[#4d3929] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearch} className="relative w-full max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8d7660]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search batch ID (e.g. FT-2026-001)…"
                className="w-full rounded-full border border-[#d9cbb9] bg-[#fcfaf6] py-2 pl-10 pr-4 text-xs font-medium text-[#231a13] placeholder:text-[#967f68] focus:border-[#1f7a45] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            {/* Offline Toggle */}
            <button
              onClick={() => setOfflineMode(!offlineMode)}
              className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                offlineMode
                  ? 'border-[#d6a04f] bg-[#f7e5c3] text-[#7a4b0b]'
                  : 'border-[#d9cbb9] bg-[#fcfaf6] text-[#5b4634] hover:bg-[#efe6d9]'
              }`}
              title="Toggle offline draft mode"
            >
              {offlineMode ? <CloudOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5 text-[#1f7a45]" />}
              <span className="hidden sm:inline">{offlineMode ? 'Offline' : 'Online'}</span>
              {offlineCount > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#a26212] px-1 text-[10px] font-bold text-white">
                  {offlineCount}
                </span>
              )}
            </button>

            {/* Alerts Bell */}
            <button
              onClick={() => navigate('admin')}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#d9cbb9] bg-[#fcfaf6] text-[#5b4634] transition hover:bg-[#efe6d9]"
              title="View alerts & recalls"
            >
              <Bell className="h-4 w-4" />
              {alertCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#d6453a] px-1 text-[10px] font-bold text-white">
                  {alertCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1">
          {activeUser && activeUser.verification_status !== 'Verified' && (
            <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#e0b872] bg-[#f9ecd3] px-4 py-2.5 text-xs font-semibold text-[#6b410a] sm:mx-6 no-print">
              <span>
                RBAC Notice: <strong>{activeUser.name}</strong> is currently{' '}
                <strong>{activeUser.verification_status}</strong>. Admin verification is required before official records are approved.
              </span>
              <button
                onClick={() => navigate('admin')}
                className="shrink-0 rounded-lg bg-[#6b4423] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#523217]"
              >
                Open Admin
              </button>
            </div>
          )}
          {children}
        </main>

        <footer className="border-t border-[#ddd1c1] bg-[#f4ece0] px-6 py-4 text-center text-[11px] text-[#755e49] sm:flex sm:items-center sm:justify-between no-print">
          <span className="font-semibold text-[#3f2f22]">FarmTrace · Supply-Chain Transparency</span>
          <span>Demo data · Private contacts kept off-chain · SHA-256 verified</span>
        </footer>
      </div>
    </div>
  );
}
