import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Sprout } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { CustomerTracePage } from './pages/CustomerTracePage';
import { FarmerDashboard } from './pages/FarmerDashboard';
import { InspectorDashboard } from './pages/InspectorDashboard';
import { TransfersDashboard } from './pages/TransfersDashboard';
import { MarketDashboard } from './pages/MarketDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { LedgerPage } from './pages/LedgerPage';

function parseRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return hash || 'landing';
}

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;
  const styles = {
    success: 'bg-[#14532d] text-white border-emerald-700',
    warning: 'bg-amber-600 text-white border-amber-700',
    error: 'bg-red-600 text-white border-red-700',
    info: 'bg-slate-800 text-white border-slate-900',
  };
  const Icon =
    toast.tone === 'warning' || toast.tone === 'error'
      ? AlertTriangle
      : toast.tone === 'info'
      ? Info
      : CheckCircle2;
  return (
    <div className="fixed bottom-5 right-5 z-50 no-print animate-fade-up">
      <div
        className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl ${styles[toast.tone] || styles.success}`}
        role="status"
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

function Shell() {
  const { loading } = useStore();
  const [route, setRoute] = useState(parseRoute);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute());
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextRoute) => {
    const clean = nextRoute.replace(/^#\/?/, '');
    window.location.hash = clean;
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f6f8f4] text-[#14532d]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#166534] text-white shadow-md animate-pulse">
          <Sprout className="h-6 w-6" />
        </div>
        <p className="font-display text-sm font-bold tracking-wide">
          Initializing FarmTrace & computing SHA-256 proofs…
        </p>
      </div>
    );
  }

  let content = null;
  if (route.startsWith('trace/')) {
    const batchId = route.slice('trace/'.length);
    content = <CustomerTracePage batchId={batchId} navigate={navigate} />;
  } else if (route === 'farmer') {
    content = <FarmerDashboard navigate={navigate} />;
  } else if (route === 'inspector') {
    content = <InspectorDashboard navigate={navigate} />;
  } else if (route === 'transfers') {
    content = <TransfersDashboard navigate={navigate} />;
  } else if (route === 'market') {
    content = <MarketDashboard navigate={navigate} />;
  } else if (route === 'admin') {
    content = <AdminDashboard navigate={navigate} />;
  } else if (route === 'ledger') {
    content = <LedgerPage navigate={navigate} />;
  } else {
    content = <LandingPage navigate={navigate} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f8f4]">
      <Navbar route={route} navigate={navigate} />
      <main className="flex-1">{content}</main>
      <footer className="border-t border-[#dde5d8] bg-white py-6 text-center text-xs text-stone-500 no-print">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p className="font-semibold text-[#142318]">
            FarmTrace · Agricultural Supply-Chain Transparency Prototype
          </p>
          <p>
            Sample demo figures · Personal contact details kept off-chain · SHA-256 hashes verified client-side
          </p>
        </div>
      </footer>
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
