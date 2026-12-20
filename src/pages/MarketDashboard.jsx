import React, { useState } from 'react';
import { CheckCircle2, IndianRupee, Plus, Store, TrendingUp } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Card, Modal, SectionHeader, StatCard } from '../components/ui';
import { formatCurrency, formatDateTime } from '../utils/format';

export function MarketDashboard({ navigate }) {
  const { state, addPriceEvent, confirmTransfer } = useStore();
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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <SectionHeader
        eyebrow="Distributor & Retail"
        title="Intake & Prices"
        description="Accept incoming lots and log disclosed price milestones."
        actions={
          <button
            onClick={() => setPriceOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5c3a1e] px-4 py-2.5 text-sm font-bold text-[#faf4ec] hover:bg-[#432813]"
          >
            <Plus className="h-4 w-4" /> Add Price
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={IndianRupee} label="Price Entries" value={prices.length} tone="brown" />
        <StatCard icon={Store} label="At Retail" value={state?.batches.filter((b) => b.status === 'At Retail').length || 0} tone="emerald" />
        <StatCard icon={TrendingUp} label="Incoming" value={pendingIncoming.length} tone="amber" />
      </div>

      {pendingIncoming.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 font-display text-base font-bold text-[#2b1e14]">Incoming Deliveries</h2>
          <div className="space-y-2">
            {pendingIncoming.map((t) => (
              <div key={t.transfer_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f1e5d5] px-4 py-3 text-xs">
                <span className="font-semibold text-[#2b1e14]">
                  <strong className="font-mono text-[#7a4b25]">{t.batch_id}</strong> · {t.dispatch_qty} {t.unit}
                </span>
                <button
                  onClick={() => confirmTransfer({ transfer_id: t.transfer_id, received_qty: t.dispatch_qty, action: 'confirm' })}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#5c3a1e] px-3 py-1.5 font-bold text-[#faf4ec]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">Disclosed Prices</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f1e5d5] text-[11px] uppercase tracking-wider text-[#6f5741]">
              <tr>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8dccb]">
              {prices.map((p) => (
                <tr key={p.price_id}>
                  <td className="px-5 py-3">
                    <button onClick={() => navigate(`trace/${p.batch_id}`)} className="font-mono font-bold text-[#7a4b25] hover:underline">
                      {p.batch_id}
                    </button>
                  </td>
                  <td className="px-5 py-3 font-medium text-[#2b1e14]">{p.stage}</td>
                  <td className="px-5 py-3 font-display text-sm font-extrabold text-[#5c3a1e]">
                    {formatCurrency(p.amount)}/{p.unit}
                  </td>
                  <td className="px-5 py-3 text-[#6f5741] whitespace-nowrap">{formatDateTime(p.event_time)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={priceOpen} onClose={() => setPriceOpen(false)} title="Record Price Milestone" maxWidth="max-w-sm">
        <form onSubmit={handlePriceSubmit} className="space-y-3.5">
          <label className="block text-xs font-semibold text-[#4b3523]">
            Batch
            <select
              value={form.batch_id}
              onChange={(e) => {
                const b = state.batches.find((x) => x.batch_id === e.target.value);
                setForm({ ...form, batch_id: e.target.value, unit: b?.unit || 'kg', quantity: b?.quantity || 0 });
              }}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            >
              {state.batches.map((b) => (
                <option key={b.batch_id} value={b.batch_id}>{b.batch_id} — {b.crop}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#4b3523]">
            Stage
            <select
              value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            >
              <option value="Farm-Gate Sale">Farm-Gate Sale</option>
              <option value="Wholesale Price">Wholesale Price</option>
              <option value="Retail Shelf Price">Retail Shelf Price</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#4b3523]">
              Amount (₹ per {form.unit})
              <input
                type="number"
                min="1"
                step="0.5"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 font-mono text-sm font-bold"
              />
            </label>
            <label className="block text-xs font-semibold text-[#4b3523]">
              Quantity ({form.unit})
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[#4b3523]">
            Disclosure Note
            <input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="e.g. Disclosed wholesale price"
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPriceOpen(false)} className="rounded-xl border border-[#cbb49a] px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#5c3a1e] px-5 py-2 text-xs font-bold text-[#faf4ec]">Save Price</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
