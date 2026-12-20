import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Sprout,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useStore } from '../context/StoreContext';
import { Badge, Card, MiniProgressRing, StatCard } from '../components/ui';
import { QrLabelModal } from '../components/QrModal';
import { formatDate } from '../utils/format';

/**
 * Computes a batch's end-to-end journey completion percentage (0..100).
 */
function getBatchProgress(batch, checks, transfers) {
  let score = 25; // Harvest registered
  if (checks.some((c) => c.batch_id === batch.batch_id)) score += 25;
  if (transfers.some((t) => t.batch_id === batch.batch_id)) score += 25;
  if (batch.status === 'At Retail') score += 25;
  else if (batch.status === 'At Distributor') score += 15;
  return score;
}

/**
 * Semi-circular segmented health/integrity gauge inspired by AgriVision.
 */
function IntegrityGauge({ score = 88 }) {
  const pct = Math.max(0, Math.min(100, score));
  const totalSegments = 16;
  const activeSegments = Math.round((pct / 100) * totalSegments);
  const cx = 120;
  const cy = 112;
  const r = 82;

  const getColor = (i) => {
    const ratio = i / (totalSegments - 1);
    if (ratio < 0.35) return '#ea6a38';
    if (ratio < 0.65) return '#eab32e';
    return '#2b9348';
  };

  return (
    <div className="relative mx-auto flex flex-col items-center">
      <svg viewBox="0 0 240 130" className="w-full max-w-[230px]">
        {Array.from({ length: totalSegments }).map((_, i) => {
          const startAngle = Math.PI + (i * Math.PI) / totalSegments + 0.035;
          const endAngle = Math.PI + ((i + 1) * Math.PI) / totalSegments - 0.035;
          const x1 = cx + r * Math.cos(startAngle);
          const y1 = cy + r * Math.sin(startAngle);
          const x2 = cx + r * Math.cos(endAngle);
          const y2 = cy + r * Math.sin(endAngle);
          const active = i < activeSegments;
          return (
            <path
              key={i}
              d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
              fill="none"
              stroke={active ? getColor(i) : '#e5dacb'}
              strokeWidth="18"
              strokeLinecap="butt"
            />
          );
        })}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          className="fill-[#231a13] font-display text-[36px] font-extrabold"
        >
          {pct}%
        </text>
        <text
          x={cx}
          y={cy + 2}
          textAnchor="middle"
          className="fill-[#7a6450] text-[12px] font-medium"
        >
          Integrity Index
        </text>
      </svg>
    </div>
  );
}

const PIN_POSITIONS = [
  { top: '26%', left: '34%' },
  { top: '44%', left: '54%' },
  { top: '28%', left: '72%' },
  { top: '62%', left: '26%' },
];

export function LandingPage({ navigate }) {
  const { state, activeUser } = useStore();
  const batches = state?.batches || [];
  const checks = state?.qualityChecks || [];
  const transfers = state?.transfers || [];
  const users = state?.users || [];
  const farms = state?.farms || [];

  const [selectedId, setSelectedId] = useState(batches[0]?.batch_id || 'FT-2026-001');
  const [qrBatch, setQrBatch] = useState(null);

  const selectedBatch = batches.find((b) => b.batch_id === selectedId) || batches[0];
  const selectedFarm = farms.find((f) => f.farm_id === selectedBatch?.farm_id);
  const selectedProgress = selectedBatch
    ? getBatchProgress(selectedBatch, checks, transfers)
    : 0;
  const selectedMismatch = transfers.find(
    (t) => t.batch_id === selectedBatch?.batch_id && t.status === 'Mismatch Flagged'
  );

  // Metrics
  const verifiedChecks = checks.filter((c) => Boolean(c.evidence_uri)).length;
  const evidenceRate = checks.length ? Math.round((verifiedChecks / checks.length) * 100) : 0;
  const mismatches = transfers.filter((t) => t.status === 'Mismatch Flagged');
  const reviewChecks = checks.filter((c) => c.result === 'Needs Review' || c.result === 'Fail');
  const confirmedHandovers = transfers.filter((t) => t.received_qty !== null).length;
  const verifiedUsers = users.filter((u) => u.verification_status === 'Verified').length;
  const totalKg = batches.reduce((acc, b) => acc + Number(b.quantity || 0), 0);

  const healthyCount = batches.filter((b) => ['At Retail', 'Inspected', 'At Distributor'].includes(b.status)).length;
  const transitCount = batches.filter((b) => ['In Transit', 'Harvested'].includes(b.status)).length;
  const alertBatchCount = batches.filter((b) => ['Needs Review', 'Failed', 'Recalled'].includes(b.status)).length;

  const integrityScore = useMemo(() => {
    const base = 70 + Math.round(evidenceRate * 0.25) - mismatches.length * 4 - reviewChecks.length * 3;
    return Math.max(40, Math.min(99, base));
  }, [evidenceRate, mismatches.length, reviewChecks.length]);

  const donutData = [
    { name: 'Verified / Ready', value: healthyCount, color: '#2b9348' },
    { name: 'In Progress', value: transitCount, color: '#eab32e' },
    { name: 'Needs Attention', value: alertBatchCount, color: '#dc4f43' },
  ].filter((d) => d.value > 0);

  const firstName = (activeUser?.name || 'Farmer').split(' ')[0];

  const getToneDot = (status) => {
    if (['At Retail', 'Inspected', 'At Distributor'].includes(status)) return 'bg-[#2b9348]';
    if (['In Transit', 'Harvested'].includes(status)) return 'bg-[#eab32e]';
    return 'bg-[#dc4f43]';
  };

  const getRingColor = (status) => {
    if (['Needs Review', 'Failed', 'Recalled'].includes(status)) return '#dc4f43';
    if (['In Transit', 'Harvested'].includes(status)) return '#d99b1e';
    return '#1f7a45';
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 px-4 py-6 sm:px-6 pb-12">
      {/* AgFarm Greeting Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#231a13] sm:text-[26px]">
            Hey {firstName} 👋, welcome back!
          </h1>
          <p className="text-xs text-[#755e49]">
            Live overview of your agricultural supply-chain batches, quality checks & tamper-evident proofs.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('trace/FT-2026-001')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c3ad] bg-[#fcfaf6] px-4 py-2 text-xs font-semibold text-[#4d3929] transition hover:bg-[#efe4d6]"
          >
            <QrCode className="h-3.5 w-3.5 text-[#1f7a45]" />
            Scan QR Demo
          </button>
          <button
            onClick={() => navigate('farmer')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a45] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#176135]"
          >
            <Plus className="h-4 w-4" />
            Add Batch
          </button>
        </div>
      </div>

      {/* AgFarm 2×4 Compact Metric Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Sprout} label="Active Batches" value={batches.length} tone="green" />
        <StatCard icon={ClipboardCheck} label="Quality Checks" value={checks.length} tone="sky" />
        <StatCard icon={AlertTriangle} label="Flagged Alerts" value={mismatches.length + reviewChecks.length} tone="amber" />
        <StatCard icon={Clock} label="QR Trace Time" value={`${state?.lastTraceMs || 142} ms`} tone="brown" />
        <StatCard icon={Truck} label="2-Sided Handovers" value={confirmedHandovers} tone="indigo" />
        <StatCard icon={FileCheck2} label="Evidence Rate" value={`${evidenceRate}%`} tone="green" />
        <StatCard icon={Users} label="Verified Partners" value={`${verifiedUsers}/${users.length}`} tone="brown" />
        <StatCard icon={Store} label="Total Harvest" value={`${totalKg.toLocaleString('en-IN')} kg`} tone="emerald" />
      </div>

      {/* AgriVision Signature 3-Column Bento Showcase */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Interactive Batch Zones + Insight Card */}
        <div className="flex flex-col gap-3 lg:col-span-3">
          {batches.slice(0, 3).map((b) => {
            const active = b.batch_id === selectedBatch?.batch_id;
            const prog = getBatchProgress(b, checks, transfers);
            return (
              <button
                key={b.batch_id}
                onClick={() => setSelectedId(b.batch_id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#1f7a45] bg-[#fcfaf6] ring-2 ring-[#1f7a45]/15 shadow-sm'
                    : 'border-[#ddd1c1] bg-[#fcfaf6] hover:border-[#bba58c]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#231a13]">{b.batch_id}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5b4634]">
                      <span className={`h-2 w-2 rounded-full ${getToneDot(b.status)}`} />
                      {b.status}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#f0e5d7] px-2 py-0.5 font-mono text-[11px] font-bold text-[#5c3a1e]">
                    {prog}%
                  </span>
                </div>
                <p className="mt-2 truncate text-xs text-[#755e49]">
                  {b.crop} · {b.quantity} {b.unit}
                </p>
              </button>
            );
          })}

          {/* Insight Callout (AgriVision style) */}
          <Card className="flex flex-1 flex-col justify-between bg-gradient-to-br from-[#fcfaf6] to-[#f1e7d9] p-4">
            <div>
              <p className="font-display text-sm font-bold text-[#231a13]">Traceability Insight</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6b5540]">
                {mismatches.length > 0
                  ? `${mismatches.length} weight mismatch flagged on ${mismatches[0].batch_id} (${mismatches[0].mismatch_kg} ${mismatches[0].unit} gap). Review handover proof.`
                  : 'All active batch handovers match dispatched quantities. Ready for customer QR verification.'}
              </p>
            </div>
            <button
              onClick={() => navigate(`trace/${mismatches[0]?.batch_id || selectedBatch?.batch_id}`)}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1f7a45] py-2 text-xs font-bold text-white transition hover:bg-[#176135]"
            >
              Inspect Batch <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </Card>
        </div>

        {/* Center: Photorealistic Aerial Farm Spotlight (AgriVision centerpiece!) */}
        <div className="relative min-h-[360px] overflow-hidden rounded-3xl border border-[#cfc0ab] shadow-md lg:col-span-6">
          <img
            src="/farm-aerial.jpg"
            alt="Monitored agricultural supply-chain farm zones"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1f160f]/65 via-transparent to-[#1f160f]/20" />

          {/* Floating clickable batch pins */}
          {batches.slice(0, 4).map((b, i) => {
            const pos = PIN_POSITIONS[i % PIN_POSITIONS.length];
            const isSel = b.batch_id === selectedBatch?.batch_id;
            return (
              <button
                key={b.batch_id}
                onClick={() => setSelectedId(b.batch_id)}
                style={{ top: pos.top, left: pos.left }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 font-mono text-[11px] font-bold backdrop-blur-md transition ${
                  isSel
                    ? 'scale-105 bg-[#fcfaf6] text-[#176135] shadow-lg ring-2 ring-[#1f7a45]'
                    : 'bg-[#231a13]/65 text-white hover:bg-[#231a13]/85'
                }`}
              >
                <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${getToneDot(b.status)}`} />
                {b.batch_id}
              </button>
            );
          })}

          {/* Glassmorphic Active Batch Overlay Card (AgriVision style) */}
          {selectedBatch && (
            <div className="absolute bottom-4 left-4 right-4 mx-auto max-w-sm rounded-2xl border border-white/25 bg-[#231a13]/78 p-4 text-white shadow-2xl backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#f2d09c]">
                    <MapPin className="h-3.5 w-3.5" />
                    {selectedBatch.batch_id} · {selectedBatch.crop}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#e5d9c9]">
                    {selectedFarm ? `${selectedFarm.district}, ${selectedFarm.state}` : 'Verified Farm'} ·{' '}
                    {selectedMismatch ? `${selectedMismatch.mismatch_kg} kg gap flagged` : selectedBatch.status}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-[#8be09e]">{selectedProgress}%</span>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[10px] text-[#e5d9c9]">
                  <span>Supply-chain completion</span>
                  <span>{formatDate(selectedBatch.harvest_date)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#58c474] to-[#eab32e]"
                    style={{ width: `${selectedProgress}%` }}
                  />
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <button
                  onClick={() => navigate(`trace/${selectedBatch.batch_id}`)}
                  className="rounded-xl bg-[#1f7a45] py-2 text-xs font-bold text-white transition hover:bg-[#176135]"
                >
                  Open QR Trace
                </button>
                <button
                  onClick={() => setQrBatch(selectedBatch)}
                  className="rounded-xl bg-[#fcfaf6] py-2 text-xs font-bold text-[#231a13] transition hover:bg-[#efe4d6]"
                >
                  Print QR Label
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Summary Gauge (AgriVision) + Donut (AgFarm) */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <Card className="p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-[#231a13]">Summary</h2>
            <div className="mt-1">
              <IntegrityGauge score={integrityScore} />
            </div>
            <div className="mt-2 space-y-2 border-t border-[#e5dacb] pt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#6b5540]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1f7a45]" /> Hashed Events
                </span>
                <span className="font-bold text-[#231a13]">{state?.auditEvents.length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#6b5540]">
                  <FileCheck2 className="h-3.5 w-3.5 text-[#22647e]" /> QC Evidence
                </span>
                <span className="font-bold text-[#231a13]">{evidenceRate}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#6b5540]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#6b4423]" /> Handovers Done
                </span>
                <span className="font-bold text-[#231a13]">
                  {confirmedHandovers}/{transfers.length}
                </span>
              </div>
            </div>
          </Card>

          <Card className="flex-1 p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-[#231a13]">Batch Health</h2>
            <div className="mt-2 h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    innerRadius="56%"
                    outerRadius="88%"
                    paddingAngle={4}
                    stroke="none"
                  >
                    {donutData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-1.5 text-xs">
              {donutData.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#5b4634]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                    {d.name}
                  </span>
                  <span className="font-bold text-[#231a13]">{d.value}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom 2-Column Section (AgFarm Field Status + Alerts/Schedule) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#e5dacb] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#231a13]">Batch Status</h2>
            <button
              onClick={() => navigate('farmer')}
              className="rounded-full border border-[#d6c3ad] px-3 py-1 text-[11px] font-semibold text-[#5b4634] hover:bg-[#efe4d6]"
            >
              Manage All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4ece0] text-[11px] font-semibold uppercase tracking-wider text-[#755e49]">
                <tr>
                  <th className="px-5 py-3">Batch</th>
                  <th className="px-5 py-3">Crop</th>
                  <th className="px-5 py-3">Progress</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8dccb]">
                {batches.map((b) => {
                  const prog = getBatchProgress(b, checks, transfers);
                  return (
                    <tr
                      key={b.batch_id}
                      onClick={() => navigate(`trace/${b.batch_id}`)}
                      className="cursor-pointer transition hover:bg-[#f4ece0]/65"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={b.photo}
                            alt={b.crop}
                            className="h-9 w-9 rounded-lg object-cover border border-[#d6c3ad]"
                          />
                          <span className="font-mono font-bold text-[#5c3a1e]">{b.batch_id}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 font-medium text-[#231a13]">{b.crop}</td>
                      <td className="px-5 py-3">
                        <MiniProgressRing value={prog} color={getRingColor(b.status)} />
                      </td>
                      <td className="px-5 py-3 font-mono text-[#5b4634]">
                        {b.quantity} {b.unit}
                      </td>
                      <td className="px-5 py-3">
                        <Badge label={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right: Quick Alerts & Schedule */}
        <Card className="p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#231a13]">Supply Alerts</h2>
            <button
              onClick={() => navigate('admin')}
              className="text-xs font-semibold text-[#1f7a45] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {mismatches.map((t) => (
              <button
                key={t.transfer_id}
                onClick={() => navigate(`trace/${t.batch_id}`)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#edd4a6] bg-[#f9ecd3]/65 px-3.5 py-3 text-left text-xs transition hover:bg-[#f9ecd3]"
              >
                <div>
                  <p className="font-bold text-[#6b410a]">Weight Mismatch</p>
                  <p className="text-[11px] text-[#7a5a26]">
                    {t.batch_id} · {t.mismatch_kg} {t.unit} difference
                  </p>
                </div>
                <span className="font-bold text-[#8a5214]">→</span>
              </button>
            ))}
            {reviewChecks.map((c) => (
              <button
                key={c.check_id}
                onClick={() => navigate(`trace/${c.batch_id}`)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#ecc2bc] bg-[#f9e1de]/65 px-3.5 py-3 text-left text-xs transition hover:bg-[#f9e1de]"
              >
                <div>
                  <p className="font-bold text-[#8c2d23]">Inspection {c.result}</p>
                  <p className="text-[11px] text-[#7c3e36]">{c.batch_id} needs review</p>
                </div>
                <span className="font-bold text-[#8c2d23]">→</span>
              </button>
            ))}
            <div className="flex items-center justify-between rounded-xl border border-[#e2d3bf] bg-[#f4ece0] px-3.5 py-3 text-xs">
              <div>
                <p className="font-bold text-[#231a13]">On-Chain Anchor</p>
                <p className="text-[11px] text-[#755e49]">Polygon Amoy (Simulated)</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e3eee1] px-2 py-0.5 text-[10px] font-bold text-[#1f7a45]">
                ✓ Active
              </span>
            </div>
          </div>
        </Card>
      </div>

      <QrLabelModal
        open={Boolean(qrBatch)}
        onClose={() => setQrBatch(null)}
        batch={qrBatch}
        farm={farms.find((f) => f.farm_id === qrBatch?.farm_id)}
        onOpenTrace={(id) => navigate(`trace/${id}`)}
      />
    </div>
  );
}
