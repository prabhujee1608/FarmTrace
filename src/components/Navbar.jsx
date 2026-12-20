import React, { useState } from 'react';
import {
  Blocks,
  ChevronDown,
  ClipboardCheck,
  CloudOff,
  Home,
  Menu,
  QrCode,
  ShieldCheck,
  Sprout,
  Store,
  Truck,
  UserCog,
  Wifi,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ROLE_META } from '../utils/format';

const NAV_ITEMS = [
  { id: 'landing', label: 'Home', icon: Home },
  { id: 'farmer', label: 'Farmer', icon: Sprout, roles: ['farmer', 'admin'] },
  { id: 'inspector', label: 'Inspector', icon: ClipboardCheck, roles: ['inspector', 'admin'] },
  { id: 'transfers', label: 'Transfers', icon: Truck },
  { id: 'market', label: 'Distributor / Retail', icon: Store },
  { id: 'admin', label: 'Admin & Recall', icon: UserCog },
  { id: 'ledger', label: 'On-Chain Proof', icon: Blocks },
];

export function Navbar({ route, navigate }) {
  const { state, activeUser, setActiveUserId, offlineMode, setOfflineMode } = useStore();
  const [roleOpen, setRoleOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const roleMeta = activeUser ? ROLE_META[activeUser.role] : ROLE_META.customer;
  const offlineCount = state?.offlineQueue?.length || 0;

  return (
    <header className="sticky top-0 z-40 border-b border-[#dde5d8] bg-white/90 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => navigate('landing')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#14532d] to-[#16a34a] text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#142318]">
              Farm<span className="text-[#166534]">Trace</span>
            </span>
            <p className="hidden text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-500 sm:block">
              Supply-Chain Transparency
            </p>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = route === id;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#e9f2e6] text-[#14532d]'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-[#142318]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Public QR Button */}
          <button
            onClick={() => navigate('trace/FT-2026-001')}
            className="hidden items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:inline-flex"
            title="Open public customer QR trace page"
          >
            <QrCode className="h-3.5 w-3.5" />
            QR Demo
          </button>

          {/* Offline Mode Toggle */}
          <button
            onClick={() => setOfflineMode(!offlineMode)}
            className={`relative inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              offlineMode
                ? 'border-amber-300 bg-amber-100 text-amber-900'
                : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
            }`}
            title={
              offlineMode
                ? 'Offline mode active: new batches save as local drafts'
                : 'Online: click to simulate rural offline mode'
            }
          >
            {offlineMode ? (
              <CloudOff className="h-3.5 w-3.5 text-amber-700" />
            ) : (
              <Wifi className="h-3.5 w-3.5 text-emerald-600" />
            )}
            <span className="hidden xl:inline">
              {offlineMode ? 'Offline' : 'Online'}
            </span>
            {offlineCount > 0 && (
              <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white">
                {offlineCount}
              </span>
            )}
          </button>

          {/* Role Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setRoleOpen((o) => !o)}
              className="flex items-center gap-2 rounded-xl border border-[#dce4d8] bg-white px-2.5 py-1.5 text-left transition hover:bg-stone-50"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${roleMeta.dot}`} />
              <div className="hidden leading-tight sm:block">
                <p className="text-[11px] font-bold text-[#142318]">
                  {activeUser?.name || 'Guest'}
                </p>
                <p className="text-[10px] font-medium text-stone-500">
                  {roleMeta.short}
                  {activeUser?.verification_status === 'Verified' ? ' · Verified' : ' · Pending'}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
            </button>

            {roleOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setRoleOpen(false)}
                />
                <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-[#dce4d8] bg-white p-2 shadow-xl animate-fade-up">
                  <div className="px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Switch Demo Role (RBAC)
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Simulate any verified participant for the live demo.
                    </p>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-1">
                    {state?.users.map((u) => {
                      const rm = ROLE_META[u.role];
                      const selected = u.user_id === activeUser?.user_id;
                      return (
                        <button
                          key={u.user_id}
                          onClick={() => {
                            setActiveUserId(u.user_id);
                            setRoleOpen(false);
                            if (u.role === 'farmer') navigate('farmer');
                            else if (u.role === 'inspector') navigate('inspector');
                            else if (u.role === 'transporter') navigate('transfers');
                            else if (u.role === 'distributor' || u.role === 'retailer') navigate('market');
                            else if (u.role === 'admin') navigate('admin');
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                            selected
                              ? 'bg-emerald-50 ring-1 ring-emerald-200'
                              : 'hover:bg-stone-50'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className={`h-2 w-2 rounded-full ${rm.dot}`} />
                              <span className="text-xs font-bold text-[#142318]">
                                {u.name}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-500">
                              {rm.short} · {u.org}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              u.verification_status === 'Verified'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {u.verification_status === 'Verified' ? (
                              <span className="inline-flex items-center gap-0.5">
                                <ShieldCheck className="h-2.5 w-2.5" /> OK
                              </span>
                            ) : (
                              'Pending'
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex rounded-xl border border-stone-200 p-2 text-stone-700 lg:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#dde5d8] bg-white px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = route === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    navigate(id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                    active
                      ? 'bg-[#e9f2e6] text-[#14532d]'
                      : 'bg-stone-50 text-stone-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
            <button
              onClick={() => {
                navigate('trace/FT-2026-001');
                setMobileOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white"
            >
              <QrCode className="h-4 w-4" />
              Scan QR Demo
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
