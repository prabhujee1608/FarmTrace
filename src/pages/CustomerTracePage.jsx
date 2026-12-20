import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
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
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../context/StoreContext';
import { Badge, Card } from '../components/ui';
import { QrLabelModal } from '../components/QrModal';
import { sha256Hex, shortHash } from '../utils/crypto';
import { formatCurrency, formatDate, formatDateTime, getPublicTraceUrl } from '../utils/format';
import { generateQrDataUrl } from '../utils/qr';

const PRICE_COLORS = ['#6b4423', '#9a6432', '#c78c4e', '#2f5d3a'];

export function CustomerTracePage({ batchId, navigate }) {
  const { state, recordTraceMetric, simulateTamper, restoreTamper } = useStore();
  const [qrUrl, setQrUrl] = useState('');
  const [qrOpen, setQrOpen] = useState(false);
  const [verification, setVerification] = useState({});
  const [verifying, setVerifying] = useState(false);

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
      generateQrDataUrl(getPublicTraceUrl(batch.batch_id), 160).then((url) => {
        setQrUrl(url);
        recordTraceMetric(Math.max(12, Math.round(performance.now() - t0)));
      });
    }
    setVerification({});
  }, [batch?.batch_id]);

  if (!batch) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#9a5b13]" />
          <h1 className="mt-3 font-display text-xl font-bold text-[#2b1e14]">
            Batch "{batchId}" not found
          </h1>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {state?.batches.map((b) => (
              <button
                key={b.batch_id}
                onClick={() => navigate(`trace/${b.batch_id}`)}
                className="rounded-xl border border-[#cbb49a] bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#5c3a1e]"
              >
                {b.batch_id}
              </button>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  const farm = state.farms.find((f) => f.farm_id === batch.farm_id);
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

  const mismatchTransfers = transfers.filter((t) => t.status === 'Mismatch Flagged');
  const anyTampered = Object.values(verification).some((v) => !v.valid);

  const runVerification = async () => {
    setVerifying(true);
    const next = {};
    for (const evt of auditEvents) {
      const recomputed = await sha256Hex(evt.payload);
      next[evt.event_id] = { valid: recomputed === evt.record_hash };
    }
    setVerification(next);
    setVerifying(false);
  };

  const priceChartData = prices.map((p) => ({
    stage: p.stage.replace(' Price', '').replace(' Sale', ''),
    amount: p.amount,
  }));

  const getEventIcon = (type) => {
    if (type.includes('BATCH_CREATED')) return Sprout;
    if (type.includes('QUALITY')) return ClipboardCheck;
    if (type.includes('MISMATCH') || type.includes('REJECTED') || type.includes('RECALL')) return AlertTriangle;
    if (type.includes('RETAIL')) return Store;
    if (type.includes('TRANSFER')) return Truck;
    return FileCheck2;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b4431] hover:text-[#2b1e14]"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <button
          onClick={() => setQrOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#cbb49a] bg-[#faf4ec] px-3.5 py-2 text-xs font-bold text-[#4b3523] hover:bg-[#efe2d1]"
        >
          <Printer className="h-3.5 w-3.5" /> Print QR
        </button>
      </div>

      {batch.recalled && (
        <div className="flex items-center gap-3 rounded-2xl border-2 border-[#8c2d23] bg-[#f6deda] p-4 text-sm font-bold text-[#6e221a]">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          ACTIVE RECALL: {batch.recall_reason || 'Do not consume or sell this batch.'}
        </div>
      )}

      {/* Simple Summary Card */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img
              src={batch.photo}
              alt={batch.crop}
              className="h-20 w-20 shrink-0 rounded-2xl object-cover border border-[#d6c3ad]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#7a4b25]">{batch.batch_id}</span>
                <Badge label={batch.status} />
              </div>
              <h1 className="mt-1 font-display text-2xl font-extrabold text-[#2b1e14]">
                {batch.crop}
              </h1>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#6f5741]">
                <MapPin className="h-3.5 w-3.5 text-[#7a4b25]" />
                {farm ? `${farm.district}, ${farm.state}` : 'Verified Farm'} · {batch.quantity} {batch.unit} · {formatDate(batch.harvest_date)}
              </p>
              {/* Explicit Trust Labels (Blueprint Section 11) */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#cce0cc] bg-[#e6f1e6] px-2.5 py-0.5 text-[10px] font-bold text-[#1f7a45]">
                  <CheckCircle2 className="h-3 w-3" /> Recorded
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    checks.length > 0
                      ? 'border-[#c8dee8] bg-[#e4eff4] text-[#22647e]'
                      : 'border-[#d9cbb9] bg-[#f4ece0] text-[#755e49]'
                  }`}
                >
                  <ClipboardCheck className="h-3 w-3" />
                  {checks.length > 0 ? 'Inspected' : 'Pending Inspection'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    checks.some((c) => Boolean(c.evidence_uri))
                      ? 'border-[#d6c9e4] bg-[#ece6f3] text-[#513c7a]'
                      : 'border-[#d9cbb9] bg-[#f4ece0] text-[#755e49]'
                  }`}
                >
                  <FileCheck2 className="h-3 w-3" />
                  {checks.some((c) => Boolean(c.evidence_uri)) ? 'Certificate Attached' : 'No Certificate'}
                </span>
              </div>
            </div>
          </div>
          {qrUrl && (
            <img src={qrUrl} alt="Batch QR" className="h-20 w-20 shrink-0 rounded-xl border border-[#d6c3ad] bg-white p-1" />
          )}
        </div>
      </Card>

      {mismatchTransfers.length > 0 && (
        <div className="rounded-2xl border border-[#cf9c52] bg-[#f6e8cf] px-4 py-3 text-xs font-semibold text-[#6b410a]">
          ⚠ Weight mismatch flagged:{' '}
          {mismatchTransfers.map((t) => `${t.dispatch_qty} ${t.unit} sent → ${t.received_qty} ${t.unit} received (${t.mismatch_kg} ${t.unit} gap)`).join(' · ')}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Timeline */}
        <Card className="p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[#2b1e14]">Journey Timeline</h2>
            <button
              onClick={runVerification}
              disabled={verifying}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5c3a1e] px-3 py-1.5 text-xs font-bold text-[#faf4ec] hover:bg-[#432813]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {verifying ? 'Checking…' : 'Verify Hashes'}
            </button>
          </div>

          {Object.keys(verification).length > 0 && (
            <div
              className={`mb-4 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                anyTampered ? 'bg-[#f6deda] text-[#8c2d23]' : 'bg-[#e3eee1] text-[#285935]'
              }`}
            >
              {anyTampered ? <ShieldX className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              {anyTampered ? 'Tampering detected in event hash!' : `All ${auditEvents.length} SHA-256 hashes verified.`}
            </div>
          )}

          <div className="space-y-3">
            {auditEvents.map((evt) => {
              const Icon = getEventIcon(evt.event_type);
              const actor = state.users.find((u) => u.user_id === evt.actor_id);
              const v = verification[evt.event_id];
              const isTampered = Boolean(evt.payload?._tampered_demo);
              return (
                <div
                  key={evt.event_id}
                  className={`flex gap-3 rounded-xl border p-3.5 ${
                    v && !v.valid ? 'border-[#8c2d23] bg-[#f6deda]/60' : 'border-[#e2d3bf] bg-white'
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#efe2d1] text-[#6b4423]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#2b1e14]">{evt.summary}</p>
                      {v && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${v.valid ? 'bg-[#e3eee1] text-[#285935]' : 'bg-[#8c2d23] text-white'}`}>
                          {v.valid ? '✓ Valid' : '✕ Mismatch'}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#7a6149]">
                      {actor ? `${actor.name} (${actor.org}) · ` : ''}
                      {formatDateTime(evt.created_at)} · SHA-256: <span className="font-mono">{shortHash(evt.record_hash, 8, 6)}</span>
                    </p>
                    {evt.event_id === auditEvents[0]?.event_id && (
                      <button
                        onClick={() => (isTampered ? restoreTamper(evt.event_id) : simulateTamper(evt.event_id))}
                        className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#7a4b25] hover:underline"
                      >
                        {isTampered ? <RotateCcw className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                        {isTampered ? 'Restore Record' : 'Demo: Test Tamper'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Prices + Quality */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-[#2b1e14]">Price History</h2>
            {priceChartData.length > 0 ? (
              <>
                <div className="mt-3 h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priceChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2d3bf" />
                      <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#6f5741' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#6f5741' }} axisLine={false} tickLine={false} unit="₹" />
                      <Tooltip formatter={(val) => [`₹${val}/${batch.unit}`, 'Price']} />
                      <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={48}>
                        {priceChartData.map((_, i) => (
                          <Cell key={i} fill={PRICE_COLORS[i % PRICE_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 space-y-1.5">
                  {prices.map((p) => (
                    <div key={p.price_id} className="flex justify-between rounded-lg bg-[#f1e5d5] px-3 py-1.5 text-xs">
                      <span className="font-medium text-[#4b3523]">{p.stage}</span>
                      <span className="font-bold text-[#2b1e14]">{formatCurrency(p.amount)}/{p.unit}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-xs text-[#6f5741]">No prices disclosed yet.</p>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-[#2b1e14]">Quality Checks</h2>
            <div className="mt-3 space-y-2.5">
              {checks.length > 0 ? (
                checks.map((c) => (
                  <div key={c.check_id} className="rounded-xl border border-[#e2d3bf] bg-white p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#2b1e14]">{c.evidence_label || 'Inspection'}</span>
                      <Badge label={c.result} />
                    </div>
                    <p className="mt-1 text-[11px] text-[#6f5741]">{c.notes}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#6f5741]">Awaiting inspection.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <div className="rounded-xl border border-[#d9cbb9] bg-[#f4ece0] px-4 py-3 text-xs text-[#5b4634]">
        <strong className="text-[#231a13]">Important note:</strong> A hash proof prevents silent editing after submission, but does not by itself prove physical crop authenticity. Private contact details stay off-chain; lab checks and tamper-evident QR seals remain essential.
      </div>

      <QrLabelModal open={qrOpen} onClose={() => setQrOpen(false)} batch={batch} farm={farm} onOpenTrace={() => setQrOpen(false)} />
    </div>
  );
}
