import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, FileCheck2, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, Modal, SectionHeader, StatCard } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function InspectorDashboard({ navigate }) {
  const { state, addQualityCheck } = useStore();
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [form, setForm] = useState({
    result: 'Pass',
    moisture: '88%',
    pesticide: 'Below MRL',
    temperature: '13 °C',
    visualGrade: 'Grade A',
    evidence_label: 'Lab Report #AS-9021',
    evidence_uri: 'ipfs://QmQualityCertDemo2026.pdf',
    notes: '',
  });

  const batches = state?.batches || [];
  const checks = state?.qualityChecks || [];
  const inspectedIds = new Set(checks.map((c) => c.batch_id));
  const pendingBatches = batches.filter(
    (b) => !inspectedIds.has(b.batch_id) || b.status === 'Needs Review'
  );

  const openInspect = (batchId) => {
    setSelectedBatchId(batchId);
    setForm((f) => ({
      ...f,
      evidence_label: `Lab Report #AS-${Math.floor(1000 + Math.random() * 8999)}`,
      evidence_uri: `ipfs://QmCert${batchId.replaceAll('-', '')}.pdf`,
      notes: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await addQualityCheck({ batch_id: selectedBatchId, ...form });
    setSelectedBatchId(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <SectionHeader
        eyebrow="Quality Inspector"
        title="Inspections"
        description="Record Pass, Needs Review, or Fail results with certificate evidence."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={AlertTriangle} label="Pending" value={pendingBatches.length} tone="amber" />
        <StatCard icon={ClipboardCheck} label="Total Checks" value={checks.length} tone="brown" />
        <StatCard icon={CheckCircle2} label="Passed" value={checks.filter((c) => c.result === 'Pass').length} tone="emerald" />
      </div>

      {/* Pending List */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">Needs Inspection</h2>
        </div>
        <div className="divide-y divide-[#e8dccb]">
          {pendingBatches.length > 0 ? (
            pendingBatches.map((b) => (
              <div key={b.batch_id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#7a4b25]">{b.batch_id}</span>
                    <span className="text-sm font-bold text-[#2b1e14]">{b.crop}</span>
                    <Badge label={b.status} />
                  </div>
                  <p className="text-xs text-[#6f5741]">{b.quantity} {b.unit}</p>
                </div>
                <button
                  onClick={() => openInspect(b.batch_id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#5c3a1e] px-3.5 py-2 text-xs font-bold text-[#faf4ec] hover:bg-[#432813]"
                >
                  <Plus className="h-3.5 w-3.5" /> Inspect
                </button>
              </div>
            ))
          ) : (
            <p className="px-5 py-6 text-center text-xs text-[#6f5741]">
              All batches inspected. Click a batch below to re-inspect.
            </p>
          )}
        </div>
      </Card>

      {/* Past Checks */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">Completed Checks</h2>
        </div>
        <div className="divide-y divide-[#e8dccb]">
          {checks.map((c) => (
            <div key={c.check_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`trace/${c.batch_id}`)}
                    className="font-mono font-bold text-[#7a4b25] hover:underline"
                  >
                    {c.batch_id}
                  </button>
                  <Badge label={c.result} />
                </div>
                <p className="mt-0.5 text-[#6f5741]">
                  {formatDateTime(c.checked_at)} · {c.notes || 'Recorded'}
                </p>
              </div>
              {c.evidence_uri ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#e9f0f3] px-2.5 py-1 text-[11px] font-semibold text-[#24596f]">
                  <FileCheck2 className="h-3.5 w-3.5" /> {c.evidence_label}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-[#8a5214]">No certificate</span>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={Boolean(selectedBatchId)}
        onClose={() => setSelectedBatchId(null)}
        title={`Inspect ${selectedBatchId}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {['Pass', 'Needs Review', 'Fail'].map((res) => (
              <button
                type="button"
                key={res}
                onClick={() => setForm({ ...form, result: res })}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  form.result === res
                    ? 'border-[#5c3a1e] bg-[#5c3a1e] text-[#faf4ec]'
                    : 'border-[#cbb49a] bg-white text-[#4b3523]'
                }`}
              >
                {res}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[#4b3523]">
              Moisture
              <input
                value={form.moisture}
                onChange={(e) => setForm({ ...form, moisture: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-[#4b3523]">
              Temp
              <input
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#4b3523]">
              Certificate Label
              <input
                value={form.evidence_label}
                onChange={(e) => setForm({ ...form, evidence_label: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-[#4b3523]">
              Evidence URI (IPFS / Cloud)
              <input
                value={form.evidence_uri}
                onChange={(e) => setForm({ ...form, evidence_uri: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 font-mono text-xs"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#4b3523]">
            Notes
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSelectedBatchId(null)}
              className="rounded-xl border border-[#cbb49a] px-4 py-2 text-xs font-semibold text-[#4b3523]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5c3a1e] px-5 py-2 text-xs font-bold text-[#faf4ec] hover:bg-[#432813]"
            >
              Save Result
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
