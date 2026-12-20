import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  Plus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, Modal, SectionHeader, StatCard } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function InspectorDashboard({ navigate }) {
  const { state, activeUser, addQualityCheck } = useStore();
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [form, setForm] = useState({
    result: 'Pass',
    moisture: '88%',
    brix: '5.0 °Bx',
    pesticide: 'Below MRL (Compliant)',
    temperature: '13 °C',
    visualGrade: 'Grade A — Clean & Firm',
    evidence_label: 'AgriSure Lab Report #AS-9021',
    evidence_uri: 'ipfs://QmQualityCertDemo2026.pdf',
    notes: '',
  });

  const batches = state?.batches || [];
  const checks = state?.qualityChecks || [];
  const inspectedIds = new Set(checks.map((c) => c.batch_id));
  const pendingBatches = batches.filter(
    (b) => !inspectedIds.has(b.batch_id) || b.status === 'Needs Review'
  );
  const withEvidence = checks.filter((c) => Boolean(c.evidence_uri)).length;

  const openInspect = (batchId) => {
    setSelectedBatchId(batchId);
    setForm((f) => ({
      ...f,
      evidence_label: `AgriSure Lab Report #AS-${Math.floor(1000 + Math.random() * 8999)}`,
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 pb-16">
      <SectionHeader
        eyebrow={`Inspector Workspace · ${activeUser?.org || 'AgriSure Quality Labs'}`}
        title="Quality Checks & Evidence"
        description="Record Pass, Fail, or Needs Review inspections with lab measurements and certificate evidence links. Full PDFs stay off-chain while their reference hash is anchored."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ClipboardCheck} label="Total Checks" value={checks.length} sub="Anchored with SHA-256" tone="sky" />
        <StatCard icon={AlertTriangle} label="Pending / Review" value={pendingBatches.length} sub="Batches needing action" tone="amber" />
        <StatCard icon={FileCheck2} label="With Evidence URI" value={`${checks.length ? Math.round((withEvidence / checks.length) * 100) : 0}%`} sub={`${withEvidence} of ${checks.length} checks`} tone="emerald" />
        <StatCard icon={CheckCircle2} label="Passed Lots" value={checks.filter((c) => c.result === 'Pass').length} sub="Cleared for dispatch" tone="indigo" />
      </div>

      {/* Pending Queue */}
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-extrabold text-[#142318]">
          Pending Inspections & Follow-ups
        </h2>
        <p className="text-xs text-stone-500">
          Select any batch to log an inspection and attach certificate evidence.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {pendingBatches.length > 0 ? (
            pendingBatches.map((b) => {
              const farm = state.farms.find((f) => f.farm_id === b.farm_id);
              return (
                <div
                  key={b.batch_id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-800">{b.batch_id}</span>
                      <Badge label={b.status} />
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-[#142318]">
                      {b.crop} ({b.quantity} {b.unit})
                    </p>
                    <p className="text-xs text-stone-500">
                      {farm ? `${farm.district}, ${farm.state}` : 'Origin'}
                    </p>
                  </div>
                  <button
                    onClick={() => openInspect(b.batch_id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Inspect
                  </button>
                </div>
              );
            })
          ) : (
            <p className="rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
              All batches have up-to-date inspections. You can still add a re-inspection below.
            </p>
          )}
        </div>

        {/* Allow re-inspecting any batch */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
          <span className="text-xs font-semibold text-stone-500">Add inspection for any batch:</span>
          {batches.map((b) => (
            <button
              key={b.batch_id}
              onClick={() => openInspect(b.batch_id)}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-stone-700 hover:border-sky-300 hover:bg-sky-50"
            >
              + {b.batch_id}
            </button>
          ))}
        </div>
      </Card>

      {/* Inspection History */}
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-extrabold text-[#142318]">
          Recorded Quality Inspections
        </h2>
        <div className="mt-4 space-y-3">
          {checks.map((c) => {
            const batch = batches.find((b) => b.batch_id === c.batch_id);
            return (
              <div key={c.check_id} className="rounded-xl border border-stone-200 p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`trace/${c.batch_id}`)}
                        className="font-mono font-bold text-emerald-700 hover:underline"
                      >
                        {c.batch_id}
                      </button>
                      <span className="font-semibold text-[#142318]">{batch?.crop}</span>
                      <Badge label={c.result} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      Inspected {formatDateTime(c.checked_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`trace/${c.batch_id}`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-50"
                  >
                    View Trace <ExternalLink className="h-3 w-3" />
                  </button>
                </div>

                <div className="mt-3 grid gap-2 rounded-lg bg-[#f6f8f4] p-3 sm:grid-cols-5">
                  {Object.entries(c.measurements || {}).map(([k, val]) => (
                    <div key={k}>
                      <p className="text-[10px] font-semibold uppercase text-stone-400">{k}</p>
                      <p className="font-semibold text-[#142318]">{val}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-stone-600">{c.notes || 'No inspector remarks.'}</p>
                  {c.evidence_uri ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-sky-800 border border-sky-200">
                      <FileCheck2 className="h-3 w-3" /> {c.evidence_label}
                    </span>
                  ) : (
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800 border border-amber-200">
                      Missing certificate evidence
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Inspection Modal */}
      <Modal
        open={Boolean(selectedBatchId)}
        onClose={() => setSelectedBatchId(null)}
        title={`Record Quality Check · ${selectedBatchId}`}
        subtitle="Creates an anchored audit event and updates batch trust labels."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {['Pass', 'Needs Review', 'Fail'].map((res) => (
              <button
                type="button"
                key={res}
                onClick={() => setForm({ ...form, result: res })}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  form.result === res
                    ? res === 'Pass'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : res === 'Fail'
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-amber-500 bg-amber-500 text-white'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                {res}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-stone-700">
              Moisture
              <input
                value={form.moisture}
                onChange={(e) => setForm({ ...form, moisture: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-stone-700">
              Storage Temp
              <input
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-stone-700">
              Pesticide Check
              <input
                value={form.pesticide}
                onChange={(e) => setForm({ ...form, pesticide: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-stone-700">
              Visual Grade
              <input
                value={form.visualGrade}
                onChange={(e) => setForm({ ...form, visualGrade: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-stone-700">
              Certificate Label
              <input
                value={form.evidence_label}
                onChange={(e) => setForm({ ...form, evidence_label: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-stone-700">
              Evidence URI (IPFS / Cloud)
              <input
                value={form.evidence_uri}
                onChange={(e) => setForm({ ...form, evidence_uri: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-stone-700">
            Inspector Remarks
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Summarize lab findings and dispatch recommendation."
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSelectedBatchId(null)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#166534] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532d]"
            >
              Submit & Anchor Hash
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
