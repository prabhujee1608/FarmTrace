import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Plus,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, Modal, SectionHeader, StatCard } from '../components/ui';
import { formatCurrency, formatDateTime } from '../utils/format';

export function MarketDashboard({ navigate }) {
  const { state, activeUser, addPriceEvent, confirmTransfer } = useStore();
  const [priceOpen, setPriceOpen] = useState(false);
  const [form, setForm] = useState({
    batch_id: state?.batches[0]?.batch_id || 'FT-2026-001',
    stage: 'Wholesale Price',
    amount: 28,
    unit: 'kg',
    quantity: 495,
    note: '',
  });

  const prices = state?.priceEvents || [];
  const pendingIncoming = state?.transfers.filter((t) => t.status === 'Pending') || [];

  const handlePriceSubmit = async (e) => {
    e.preventDefault();
    await addPriceEvent(form);
    setPriceOpen(false);
    setForm((f) => ({ ...f, note: '' }));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 pb-16">
      <SectionHeader
        eyebrow={`Distributor & Retailer · ${activeUser?.org || 'FreshMandi Wholesale'}`}
        title="Intake & Disclosed Price Milestones"
        description="Accept or reject incoming shipments and publish selected price milestones (farm-gate → wholesale → retail) without exposing confidential private contracts."
        actions={
          <button
            onClick={() => setPriceOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#14532d]"
          >
            <Plus className="h-4 w-4" /> Record Price Milestone
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={IndianRupee} label="Price Milestones" value={prices.length} sub="Disclosed on trace pages" tone="emerald" />
        <StatCard icon={Store} label="Batches at Retail" value={state?.batches.filter((b) => b.status === 'At Retail').length || 0} sub="Store intake confirmed" tone="indigo" />
        <StatCard icon={TrendingUp} label="Incoming Deliveries" value={pendingIncoming.length} sub="Awaiting acceptance" tone="amber" />
      </div>

      {/* Incoming pending deliveries */}
      {pendingIncoming.length > 0 && (
        <Card className="border-sky-200 bg-sky-50/40 p-5">
          <h2 className="font-display text-base font-extrabold text-[#142318]">
            Incoming Batches Awaiting Intake
          </h2>
          <div className="mt-3 space-y-2.5">
            {pendingIncoming.map((t) => {
              const batch = state.batches.find((b) => b.batch_id === t.batch_id);
              return (
                <div
                  key={t.transfer_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-white p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#142318]">
                      <span className="font-mono text-emerald-700">{t.batch_id}</span> · {batch?.crop} ({t.dispatch_qty} {t.unit})
                    </p>
                    <p className="text-stone-500">{t.from_location} → {t.to_location}</p>
                  </div>
                  <button
                    onClick={() =>
                      confirmTransfer({
                        transfer_id: t.transfer_id,
                        received_qty: t.dispatch_qty,
                        action: 'confirm',
                        notes: 'Accepted in full at intake.',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accept Full Lot ({t.dispatch_qty} {t.unit})
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Price History Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-stone-100 px-5 py-4">
          <h2 className="font-display text-lg font-extrabold text-[#142318]">
            Disclosed Price Ledger
          </h2>
          <p className="text-xs text-stone-500">
            Visible to consumers scanning the product QR label.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f6f8f4] text-[11px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3">Milestone Stage</th>
                <th className="px-5 py-3">Disclosed Price</th>
                <th className="px-5 py-3">Quantity</th>
                <th className="px-5 py-3">Note</th>
                <th className="px-5 py-3">Recorded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {prices.map((p) => {
                const batch = state.batches.find((b) => b.batch_id === p.batch_id);
                return (
                  <tr key={p.price_id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3">
                      <button
                        onClick={() => navigate(`trace/${p.batch_id}`)}
                        className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 hover:underline"
                      >
                        {p.batch_id} <ExternalLink className="h-3 w-3" />
                      </button>
                      <p className="text-[11px] text-stone-500">{batch?.crop}</p>
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#142318]">{p.stage}</td>
                    <td className="px-5 py-3 font-display text-sm font-extrabold text-[#14532d]">
                      {formatCurrency(p.amount)}/{p.unit}
                    </td>
                    <td className="px-5 py-3 font-mono text-stone-600">{p.quantity} {p.unit}</td>
                    <td className="px-5 py-3 text-stone-600">{p.note}</td>
                    <td className="px-5 py-3 text-stone-500 whitespace-nowrap">{formatDateTime(p.event_time)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Price Milestone Modal */}
      <Modal
        open={priceOpen}
        onClose={() => setPriceOpen(false)}
        title="Record Disclosed Price Milestone"
        subtitle="Publishes a transparent price snapshot without exposing private contract terms."
        maxWidth="max-w-md"
      >
        <form onSubmit={handlePriceSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-stone-700">
            Batch
            <select
              value={form.batch_id}
              onChange={(e) => {
                const b = state.batches.find((x) => x.batch_id === e.target.value);
                setForm({ ...form, batch_id: e.target.value, unit: b?.unit || 'kg', quantity: b?.quantity || 0 });
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {state.batches.map((b) => (
                <option key={b.batch_id} value={b.batch_id}>
                  {b.batch_id} — {b.crop}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-stone-700">
            Stage
            <select
              value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value })}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="Farm-Gate Sale">Farm-Gate Sale</option>
              <option value="Wholesale Price">Wholesale Price</option>
              <option value="Distributor Markup">Distributor Price</option>
              <option value="Retail Shelf Price">Retail Shelf Price</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-stone-700">
              Price (₹ per {form.unit})
              <input
                type="number"
                min="1"
                step="0.5"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm font-bold"
              />
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Quantity ({form.unit})
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-stone-700">
            Disclosure Note
            <input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="e.g. Includes cold transport & grading fee."
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPriceOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#166534] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532d]"
            >
              Publish Price & Hash
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
