import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Blocks,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Store,
  Truck,
  UserCog,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card } from '../components/ui';
import { formatCurrency, formatDate, getPublicTraceUrl } from '../utils/format';
import { generateQrDataUrl } from '../utils/qr';

const WORKFLOW_STEPS = [
  { step: '01', title: 'Admin verifies', desc: 'Approve farmer, inspector, transporter & retail IDs' },
  { step: '02', title: 'Harvest registered', desc: 'Crop, farm origin, quantity & optional photo logged' },
  { step: '03', title: 'Batch ID & QR', desc: 'Unique FT-2026 ID linked to public read-only page' },
  { step: '04', title: 'Quality check', desc: 'Pass / Fail / Review with lab evidence URI' },
  { step: '05', title: '2-sided handover', desc: 'Sender & receiver confirm; mismatches auto-flagged' },
  { step: '06', title: 'Price milestones', desc: 'Disclosed farm-gate → wholesale → retail prices' },
  { step: '07', title: 'Retail intake', desc: 'Store confirms arrival & prints shelf QR label' },
  { step: '08', title: 'Customer scan', desc: 'Verify origin, timeline & SHA-256 record hashes' },
];

export function LandingPage({ navigate }) {
  const { state, setActiveUserId } = useStore();
  const [query, setQuery] = useState('FT-2026-001');
  const [demoQr, setDemoQr] = useState('');

  const featured = state?.batches.find((b) => b.batch_id === 'FT-2026-001') || state?.batches[0];
  const featuredFarm = state?.farms.find((f) => f.farm_id === featured?.farm_id);
  const featuredPrices = state?.priceEvents.filter((p) => p.batch_id === featured?.batch_id) || [];
  const mismatchCount = state?.transfers.filter((t) => t.status === 'Mismatch Flagged').length || 0;
  const verifiedChecks = state?.qualityChecks.filter((q) => Boolean(q.evidence_uri)).length || 0;

  useEffect(() => {
    if (!featured) return;
    generateQrDataUrl(getPublicTraceUrl(featured.batch_id), 160).then(setDemoQr);
  }, [featured]);

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`trace/${encodeURIComponent(cleaned)}`);
  };

  const launchRole = (userId, route) => {
    if (userId) setActiveUserId(userId);
    navigate(route);
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#dde5d8] bg-gradient-to-br from-[#0f2f1c] via-[#144326] to-[#1b5e34] text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#bbf7d0_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1 text-xs font-semibold text-emerald-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              Agricultural Supply-Chain Transparency
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              From farm gate to retail shelf —{' '}
              <span className="text-[#86efac]">every batch verifiable.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              FarmTrace gives every produce batch a unique ID, scannable QR code, quality inspection evidence, two-sided handover verification, disclosed price milestones, and tamper-evident SHA-256 event proofs.
            </p>

            {/* Quick Batch Search */}
            <form
              onSubmit={handleLookup}
              className="mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-sm sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter Batch ID (e.g. FT-2026-001)"
                  className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 font-mono text-sm font-semibold text-[#142318] placeholder:font-sans placeholder:font-normal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4ade80] px-5 py-2.5 text-sm font-bold text-[#0f2f1c] transition hover:bg-[#86efac]"
              >
                <QrCode className="h-4 w-4" />
                Trace Batch
              </button>
            </form>

            {/* Quick stats row */}
            <div className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6 text-emerald-50">
              <div>
                <p className="font-display text-2xl font-extrabold">{state?.batches.length || 0}</p>
                <p className="text-xs text-emerald-200/80">Active batches</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold">{state?.auditEvents.length || 0}</p>
                <p className="text-xs text-emerald-200/80">Hashed events</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold">{mismatchCount}</p>
                <p className="text-xs text-emerald-200/80">Mismatch alerts</p>
              </div>
            </div>
          </div>

          {/* Right Live Batch Preview Card */}
          <div className="lg:col-span-5">
            {featured && (
              <div className="rounded-3xl border border-white/20 bg-white p-5 text-[#142318] shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Live Demo Scenario · Scan or Open
                    </span>
                    <h2 className="mt-1 font-mono text-xl font-extrabold">{featured.batch_id}</h2>
                    <p className="text-sm font-semibold text-stone-700">
                      {featured.crop} · {featured.quantity} {featured.unit}
                    </p>
                  </div>
                  <Badge label={featured.status} />
                </div>

                <div className="mt-4 flex items-center gap-4 rounded-2xl bg-[#f4f7f1] p-3.5">
                  {demoQr ? (
                    <img
                      src={demoQr}
                      alt="FT-2026-001 QR Code"
                      className="h-24 w-24 shrink-0 rounded-xl border border-stone-200 bg-white p-1"
                    />
                  ) : (
                    <div className="h-24 w-24 shrink-0 rounded-xl bg-stone-200" />
                  )}
                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold text-[#142318]">
                      Origin: {featuredFarm ? `${featuredFarm.district}, ${featuredFarm.state}` : 'UP'}
                    </p>
                    <p className="text-stone-600">
                      Harvested: {formatDate(featured.harvest_date)}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" /> Inspected
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                        <ShieldCheck className="h-3 w-3" /> Cert Attached
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                        <AlertTriangle className="h-3 w-3" /> 5 kg Flag
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price progression */}
                {featuredPrices.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {featuredPrices.slice(0, 3).map((pe) => (
                      <div key={pe.price_id} className="rounded-xl border border-stone-100 bg-stone-50 p-2.5 text-center">
                        <p className="text-[10px] font-semibold text-stone-500">
                          {pe.stage.replace(' Price', '').replace(' Sale', '')}
                        </p>
                        <p className="mt-0.5 font-display text-base font-extrabold text-[#14532d]">
                          {formatCurrency(pe.amount)}/{pe.unit}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => navigate(`trace/${featured.batch_id}`)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#166534] py-3 text-sm font-bold text-white transition hover:bg-[#14532d]"
                >
                  Open Public Traceability Page
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Honest Transparency Notice */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                Built on honest trust labels — not hype
              </p>
              <p className="text-xs leading-relaxed text-amber-900/90">
                Blockchain makes submitted records tamper-evident, but cannot guarantee physical crop authenticity by itself. FarmTrace keeps personal contact data off-chain and distinguishes <span className="font-semibold">Recorded</span>, <span className="font-semibold">Inspected</span>, and <span className="font-semibold">Certificate Attached</span> states.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('ledger')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
          >
            <Blocks className="h-3.5 w-3.5" />
            On-Chain vs Off-Chain
          </button>
        </div>
      </section>

      {/* Role Dashboards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
            Interactive Demo Workspaces
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#142318] sm:text-3xl">
            Step through every role in the supply chain
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Farmer Dashboard',
              desc: 'Register harvest batches, generate printable QR labels, save offline drafts, or use Hindi voice entry.',
              icon: Sprout,
              tone: 'bg-emerald-100 text-emerald-800',
              tag: 'Voice + Offline',
              action: () => launchRole('usr-farmer-1', 'farmer'),
            },
            {
              title: 'Quality Inspector',
              desc: 'Review pending batches, enter moisture/pesticide/brix checks, and attach lab certificates.',
              icon: ClipboardCheck,
              tone: 'bg-sky-100 text-sky-800',
              tag: `${verifiedChecks} with evidence`,
              action: () => launchRole('usr-inspector-1', 'inspector'),
            },
            {
              title: 'Transfer & Handover',
              desc: 'Initiate dispatch and perform two-sided confirmation. Quantity mismatches trigger instant alerts.',
              icon: Truck,
              tone: 'bg-amber-100 text-amber-800',
              tag: `${mismatchCount} flagged`,
              action: () => launchRole('usr-transporter-1', 'transfers'),
            },
            {
              title: 'Distributor & Retailer',
              desc: 'Accept or reject incoming deliveries and record disclosed farm-gate, wholesale & retail prices.',
              icon: Store,
              tone: 'bg-indigo-100 text-indigo-800',
              tag: 'Price transparency',
              action: () => launchRole('usr-distributor-1', 'market'),
            },
            {
              title: 'Admin, Alerts & Recall',
              desc: 'Verify participant accounts, review exceptions, issue recalls, and inspect hackathon KPI metrics.',
              icon: UserCog,
              tone: 'bg-slate-200 text-slate-800',
              tag: 'Recall trace',
              action: () => launchRole('usr-admin-1', 'admin'),
            },
            {
              title: 'Customer QR Page',
              desc: 'No login required. View batch origin, timeline, price breakdown & live SHA-256 hash verification.',
              icon: QrCode,
              tone: 'bg-lime-100 text-lime-800',
              tag: 'Public read-only',
              action: () => navigate('trace/FT-2026-001'),
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Card
                key={card.title}
                className="group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
                      {card.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#142318]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                    {card.desc}
                  </p>
                </div>
                <button
                  onClick={card.action}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#166534] transition group-hover:gap-2.5"
                >
                  Open workspace
                  <ArrowRight className="h-4 w-4" />
                </button>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 8-Step Workflow */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <Card className="p-6 sm:p-8 bg-agri-grid">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                End-to-End Workflow
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#142318]">
                How a batch moves from seed to shelf
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
              <Mic className="h-3.5 w-3.5" /> Supports Hindi voice & offline drafts
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-xl border border-[#dde5d8] bg-white p-4 shadow-xs"
              >
                <span className="font-mono text-xs font-bold text-emerald-700">{s.step}</span>
                <h3 className="mt-1 font-display text-sm font-bold text-[#142318]">
                  {s.title}
                </h3>
                <p className="mt-1 text-xs text-stone-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* All Sample Batches Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-[#142318]">
            Registered Produce Batches
          </h2>
          <span className="text-xs font-semibold text-stone-500">
            Click any batch to inspect its public QR journey
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {state?.batches.map((b) => {
            const farm = state.farms.find((f) => f.farm_id === b.farm_id);
            return (
              <Card
                key={b.batch_id}
                className="overflow-hidden transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md cursor-pointer"
              >
                <button
                  onClick={() => navigate(`trace/${b.batch_id}`)}
                  className="w-full text-left"
                >
                  <div className="relative h-32 w-full overflow-hidden bg-stone-100">
                    <img src={b.photo} alt={b.crop} className="h-full w-full object-cover" />
                    <div className="absolute right-2.5 top-2.5">
                      <Badge label={b.status} />
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-xs font-bold text-emerald-700">{b.batch_id}</p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#142318]">
                      {b.crop}
                    </h3>
                    <p className="mt-1 text-xs text-stone-500">
                      {b.quantity} {b.unit} · {farm ? `${farm.district}, ${farm.state}` : 'India'}
                    </p>
                  </div>
                </button>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
