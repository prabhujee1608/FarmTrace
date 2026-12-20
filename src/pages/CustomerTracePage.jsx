import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  Lock,
  MapPin,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Sprout,
  Store,
  Truck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import { Badge, Card } from '../components/ui';
import { QrLabelModal } from '../components/QrModal';
import { sha256Hex, shortHash } from '../utils/crypto';
import { formatCurrency, formatDate, formatDateTime, getPublicTraceUrl } from '../utils/format';
import { generateQrDataUrl } from '../utils/qr';

const PRICE_COLORS = ['#15803d', '#4f46e5', '#0d9488', '#d97706'];

export function CustomerTracePage({ batchId, navigate }) {
  const {
    state,
    recordTraceMetric,
    simulateTamper,
    restoreTamper,
  } = useStore();

  const [qrUrl, setQrUrl] = useState('');
  const [qrOpen, setQrOpen] = useState(false);
  const [verification, setVerification] = useState({});
  const [verifying, setVerifying] = useState(false);
  const [lookupMs, setLookupMs] = useState(null);

  const batch = useMemo(
    () =>
      state?.batches.find(
        (b) => b.batch_id.toUpperCase() === decodeURIComponent(batchId || '').toUpperCase()
      ),
    [state, batchId]
  );

  useEffect(() => {
    const t0 = performance.now();
    if (batch) {
      generateQrDataUrl(getPublicTraceUrl(batch.batch_id), 180).then((url) => {
        setQrUrl(url);
        const elapsed = Math.max(12, Math.round(performance.now() - t0));
        setLookupMs(elapsed);
        recordTraceMetric(elapsed);
      });
    }
    setVerification({});
  }, [batch?.batch_id]);

  if (!batch) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Card className="p-10">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#142318]">
            Batch "{batchId}" not found
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Try one of the registered demo batches below:
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {state?.batches.map((b) => (
              <button
                key={b.batch_id}
                onClick={() => navigate(`trace/${b.batch_id}`)}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-mono text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                {b.batch_id}
              </button>
            ))}
          </div>
          <button
            onClick={() => navigate('landing')}
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-stone-600 hover:text-[#142318]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </button>
        </Card>
      </div>
    );
  }

  const farm = state.farms.find((f) => f.farm_id === batch.farm_id);
  const farmer = state.users.find((u) => u.user_id === batch.farmer_id);
  const checks = state.qualityChecks.filter((q) => q.batch_id === batch.batch_id);
  const transfers = state.transfers
    .filter((t) => t.batch_id === batch.batch_id)
    .sort((a, b) => a.dispatched_at.localeCompare(b.dispatched_at));
  const prices = state.priceEvents
    .filter((p) => p.batch_id === batch.batch_id)
    .sort((a, b) => a.event_time.localeCompare(b.event_time));
  const auditEvents = state.auditEvents
    .filter((e) => e.batch_id === batch.batch_id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const hasInspection = checks.length > 0;
  const hasCertificate = checks.some((c) => Boolean(c.evidence_uri));
  const mismatchTransfers = transfers.filter((t) => t.status === 'Mismatch Flagged');
  const allVerified =
    Object.keys(verification).length > 0 &&
    Object.values(verification).every((v) => v.valid);
  const anyTampered = Object.values(verification).some((v) => !v.valid);

  const runVerification = async () => {
    setVerifying(true);
    const next = {};
    for (const evt of auditEvents) {
      const recomputed = await sha256Hex(evt.payload);
      next[evt.event_id] = {
        valid: recomputed === evt.record_hash,
        recomputed,
      };
    }
    setVerification(next);
    setVerifying(false);
  };

  const priceChartData = prices.map((p) => ({
    stage: p.stage.replace(' Price', '').replace(' Sale', ''),
    amount: p.amount,
    fullStage: p.stage,
  }));

  const getEventIcon = (type) => {
    if (type.includes('BATCH_CREATED')) return Sprout;
    if (type.includes('QUALITY')) return ClipboardCheck;
    if (type.includes('MISMATCH') || type.includes('REJECTED') || type.includes('RECALL')) return AlertTriangle;
    if (type.includes('RETAIL')) return Store;
    if (type.includes('TRANSFER')) return Truck;
    return FileCheck2;
  };

  const getEventColor = (type) => {
    if (type.includes('MISMATCH') || type.includes('REJECTED') || type.includes('RECALL')) {
      return 'bg-red-100 text-red-700 border-red-200';
    }
    if (type.includes('QUALITY')) return 'bg-sky-100 text-sky-700 border-sky-200';
    if (type.includes('PRICE')) return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-16">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 transition hover:text-[#142318]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Batches
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {lookupMs && (
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-800">
              Traced in {lookupMs} ms
            </span>
          )}
          <button
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print QR Label
          </button>
        </div>
      </div>

      {/* Recall Banner if Recalled */}
      {batch.recalled && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-500 bg-red-50 p-4 text-red-900">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
          <div>
            <p className="font-display text-base font-extrabold">
              ACTIVE RECALL NOTICE — Do not sell or consume this batch
            </p>
            <p className="mt-0.5 text-sm">{batch.recall_reason || 'Flagged for quality/safety review.'}</p>
          </div>
        </div>
      )}

      {/* Batch Hero Summary */}
      <Card className="overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <img
              src={batch.photo}
              alt={batch.crop}
              className="h-48 w-full rounded-2xl object-cover border border-stone-200 lg:h-full"
            />
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-lg bg-[#e9f2e6] px-2.5 py-1 font-mono text-xs font-bold text-[#14532d]">
                {batch.batch_id}
              </span>
              <Badge label={batch.status} />
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#142318] sm:text-3xl">
                {batch.crop}
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                Variety: <span className="font-semibold text-[#142318]">{batch.variety}</span> · Grade:{' '}
                <span className="font-semibold text-[#142318]">{batch.grade}</span> · Quantity:{' '}
                <span className="font-semibold text-[#142318]">
                  {batch.quantity} {batch.unit}
                </span>
              </p>
            </div>

            {/* Trust Labels (Explicitly honest per blueprint Section 11) */}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> Recorded
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  hasInspection
                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                    : 'border-stone-200 bg-stone-50 text-stone-500'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {hasInspection ? 'Inspected' : 'Pending Inspection'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  hasCertificate
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                    : 'border-stone-200 bg-stone-50 text-stone-500'
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                {hasCertificate ? 'Certificate Attached' : 'No Certificate Yet'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5" /> Hash Anchored
              </span>
            </div>

            {/* Public Origin (Personal contact kept off-chain!) */}
            <div className="grid gap-3 rounded-xl border border-stone-100 bg-[#f6f8f4] p-3.5 text-xs sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-semibold text-stone-500">Farm Origin (Public)</p>
                  <p className="font-bold text-[#142318]">
                    {farm ? `${farm.name} — ${farm.village}, ${farm.district}, ${farm.state}` : 'Verified Farm'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                <div>
                  <p className="font-semibold text-stone-500">Privacy Protected</p>
                  <p className="text-stone-700">
                    Producer: <span className="font-semibold">{farmer?.name || 'Verified'}</span> · Phone & private docs kept off-chain
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-[#f8fbf6] p-4 text-center lg:col-span-3">
            {qrUrl && (
              <img src={qrUrl} alt="Batch QR" className="h-36 w-36 rounded-xl border border-stone-200 bg-white p-1.5" />
            )}
            <p className="mt-2.5 text-xs font-bold text-[#142318]">Public Read-Only QR</p>
            <p className="mt-0.5 text-[11px] text-stone-500">
              Harvested {formatDate(batch.harvest_date)}
            </p>
          </div>
        </div>
      </Card>

      {/* Quantity Mismatch Alert if present */}
      {mismatchTransfers.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-orange-300 bg-orange-50 p-4 text-orange-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
          <div className="text-sm">
            <p className="font-bold">Quantity Mismatch Automatically Flagged</p>
            {mismatchTransfers.map((t) => (
              <p key={t.transfer_id} className="mt-1 text-xs text-orange-900">
                <span className="font-semibold">{t.stage}:</span> {t.dispatch_qty} {t.unit} dispatched →{' '}
                {t.received_qty} {t.unit} received (
                <span className="font-bold">{t.mismatch_kg} {t.unit} difference</span>). {t.notes}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Timeline + Hash Verifier */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#142318]">
                  Farm-to-Retail Timeline
                </h2>
                <p className="text-xs text-stone-500">
                  Every event is SHA-256 hashed and anchored to the audit ledger.
                </p>
              </div>
              <button
                onClick={runVerification}
                disabled={verifying}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#14532d] disabled:opacity-60"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {verifying ? 'Verifying…' : 'Verify Record Integrity'}
              </button>
            </div>

            {Object.keys(verification).length > 0 && (
              <div
                className={`mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                  anyTampered
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                }`}
              >
                {anyTampered ? (
                  <>
                    <ShieldX className="h-4 w-4 shrink-0" />
                    TAMPER DETECTED: One or more event hashes do not match their anchored SHA-256 proof!
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    All {auditEvents.length} SHA-256 record hashes match the anchored ledger proofs.
                  </>
                )}
              </div>
            )}

            <div className="relative space-y-4 before:absolute before:bottom-3 before:left-[19px] before:top-3 before:w-0.5 before:bg-[#dde5d8]">
              {auditEvents.map((evt) => {
                const Icon = getEventIcon(evt.event_type);
                const actor = state.users.find((u) => u.user_id === evt.actor_id);
                const v = verification[evt.event_id];
                const isTampered = Boolean(evt.payload?._tampered_demo);
                return (
                  <div key={evt.event_id} className="relative pl-12">
                    <div
                      className={`absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-xl border ${getEventColor(evt.event_type)}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div
                      className={`rounded-xl border p-3.5 transition ${
                        v && !v.valid
                          ? 'border-red-400 bg-red-50/70'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#142318]">{evt.summary}</p>
                          <p className="mt-0.5 text-[11px] text-stone-500">
                            {actor?.name || 'Participant'} ({actor?.org || 'Network'}) ·{' '}
                            {formatDateTime(evt.created_at)}
                          </p>
                        </div>
                        {v && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              v.valid
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-600 text-white'
                            }`}
                          >
                            {v.valid ? '✓ Hash Match' : '✕ Hash Mismatch'}
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f6f8f4] px-2.5 py-1.5 font-mono text-[10px] text-stone-600">
                        <span title={evt.record_hash}>
                          SHA-256: <strong className="text-[#142318]">{shortHash(evt.record_hash, 12, 8)}</strong>
                        </span>
                        <span title={evt.tx_hash} className="text-emerald-700">
                          TX: {shortHash(evt.tx_hash, 8, 6)}
                        </span>
                      </div>

                      {/* Optional tamper simulation demo button on the first event */}
                      {evt.event_id === auditEvents[0]?.event_id && (
                        <div className="mt-2 flex items-center justify-end gap-2">
                          {isTampered ? (
                            <button
                              onClick={() => restoreTamper(evt.event_id)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:underline"
                            >
                              <RotateCcw className="h-3 w-3" /> Restore Original Record
                            </button>
                          ) : (
                            <button
                              onClick={() => simulateTamper(evt.event_id)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 hover:underline"
                            >
                              <Sparkles className="h-3 w-3" /> Demo: Simulate Tampering
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Important Limitation Reminder */}
          <div className="rounded-xl border border-stone-200 bg-white p-4 text-xs text-stone-600">
            <strong className="text-[#142318]">Transparency note:</strong> Cryptographic proofs confirm that recorded history was not silently altered after submission. They do not replace physical lab tests or tamper-evident packaging seals.
          </div>
        </div>

        {/* Right Column: Quality Checks & Disclosed Price History */}
        <div className="space-y-6 lg:col-span-5">
          {/* Disclosed Price Milestones */}
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-[#142318]">
              Disclosed Price History
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Selected price milestones (₹/{batch.unit}) — private contracts stay off-chain.
            </p>

            {priceChartData.length > 0 ? (
              <>
                <div className="mt-4 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priceChartData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5ebe1" />
                      <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#57534e' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#57534e' }} axisLine={false} tickLine={false} unit="₹" />
                      <Tooltip
                        formatter={(val) => [`₹${val}/${batch.unit}`, 'Disclosed Price']}
                        contentStyle={{ borderRadius: 12, border: '1px solid #dde5d8', fontSize: 12 }}
                      />
                      <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={54}>
                        {priceChartData.map((_, i) => (
                          <Cell key={i} fill={PRICE_COLORS[i % PRICE_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 space-y-2">
                  {prices.map((p) => (
                    <div key={p.price_id} className="flex items-center justify-between rounded-xl bg-[#f6f8f4] px-3 py-2 text-xs">
                      <div>
                        <p className="font-bold text-[#142318]">{p.stage}</p>
                        <p className="text-[11px] text-stone-500">{p.note}</p>
                      </div>
                      <span className="font-display text-sm font-extrabold text-[#14532d]">
                        {formatCurrency(p.amount)}/{p.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-4 rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">
                No disclosed price milestones recorded for this batch yet.
              </p>
            )}
          </Card>

          {/* Quality Inspection Records */}
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-[#142318]">
              Quality Inspection Evidence
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Submitted by verified inspection labs.
            </p>

            {checks.length > 0 ? (
              <div className="mt-4 space-y-3">
                {checks.map((c) => {
                  const insp = state.users.find((u) => u.user_id === c.inspector_id);
                  return (
                    <div key={c.check_id} className="rounded-xl border border-stone-200 p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#142318]">{insp?.org || 'Inspection Lab'}</p>
                          <p className="text-[11px] text-stone-500">{formatDateTime(c.checked_at)}</p>
                        </div>
                        <Badge label={c.result} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-[#f6f8f4] p-2.5 text-[11px]">
                        {Object.entries(c.measurements || {}).map(([k, val]) => (
                          <div key={k}>
                            <span className="capitalize text-stone-500">{k}: </span>
                            <span className="font-semibold text-[#142318]">{val}</span>
                          </div>
                        ))}
                      </div>
                      {c.evidence_uri ? (
                        <div className="mt-2.5 flex items-center justify-between rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-900">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <FileCheck2 className="h-3.5 w-3.5" />
                            {c.evidence_label || 'Certificate Attached'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-sky-700">
                            {shortHash(c.evidence_uri, 12, 6)} <ExternalLink className="h-3 w-3" />
                          </span>
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] font-medium text-amber-700">
                          No certificate attached yet.
                        </p>
                      )}
                      {c.notes && <p className="mt-2 text-[11px] text-stone-600">{c.notes}</p>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">
                Awaiting quality inspection report.
              </p>
            )}
          </Card>

          {/* Handover Chain Summary */}
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-[#142318]">
              Chain of Custody
            </h2>
            <div className="mt-3 space-y-2.5">
              {transfers.length > 0 ? (
                transfers.map((t) => (
                  <div key={t.transfer_id} className="rounded-xl border border-stone-200 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#142318]">{t.stage}</span>
                      <Badge label={t.status} />
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500">
                      {t.from_location} → {t.to_location}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-stone-700">
                      Dispatched: <strong>{t.dispatch_qty} {t.unit}</strong> · Received:{' '}
                      <strong>
                        {t.received_qty !== null ? `${t.received_qty} ${t.unit}` : 'Pending'}
                      </strong>
                    </p>
                  </div>
                ))
              ) : (
                <p className="rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">
                  No transfers recorded yet.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <QrLabelModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        batch={batch}
        farm={farm}
        onOpenTrace={() => setQrOpen(false)}
      />
    </div>
  );
}
