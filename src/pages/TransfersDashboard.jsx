import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Plus,
  Truck,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, Modal, SectionHeader, StatCard } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function TransfersDashboard({ navigate }) {
  const { state, activeUser, createTransfer, confirmTransfer } = useStore();
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [recvQty, setRecvQty] = useState('');
  const [recvNotes, setRecvNotes] = useState('');

  const [form, setForm] = useState({
    batch_id: state?.batches[0]?.batch_id || 'FT-2026-004',
    sender_id: activeUser?.user_id || 'usr-transporter-1',
    receiver_id: 'usr-distributor-1',
    from_location: 'Green Valley Farm, Barabanki',
    to_location: 'FreshMandi Wholesale, Kanpur',
    dispatch_qty: 500,
    vehicle: 'UP-32-KT-4412 (Reefer 12°C)',
    notes: '',
  });

  const transfers = state?.transfers || [];
  const pending = transfers.filter((t) => t.status === 'Pending').length;
  const mismatched = transfers.filter((t) => t.status === 'Mismatch Flagged').length;
  const confirmed = transfers.filter((t) => t.status === 'Confirmed').length;

  const openConfirm = (trf) => {
    setConfirmTarget(trf);
    setRecvQty(String(trf.dispatch_qty));
    setRecvNotes('');
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    await createTransfer(form);
    setDispatchOpen(false);
  };

  const handleConfirm = async (action = 'confirm') => {
    if (!confirmTarget) return;
    await confirmTransfer({
      transfer_id: confirmTarget.transfer_id,
      received_qty: Number(recvQty),
      action,
      notes: recvNotes,
    });
    setConfirmTarget(null);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 pb-16">
      <SectionHeader
        eyebrow="Chain of Custody · Two-Sided Handover"
        title="Transfers, Dispatch & Mismatch Alerts"
        description="Both sender and receiver confirm every handover. If received weight differs from dispatched weight, FarmTrace automatically flags the exact mismatch and logs it to the audit trail."
        actions={
          <button
            onClick={() => setDispatchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#14532d]"
          >
            <Plus className="h-4 w-4" /> Dispatch Handover
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Truck} label="Total Transfers" value={transfers.length} sub="Recorded handovers" tone="indigo" />
        <StatCard icon={CheckCircle2} label="Confirmed" value={confirmed} sub="Sender + receiver verified" tone="emerald" />
        <StatCard icon={AlertTriangle} label="Mismatch Flagged" value={mismatched} sub="Quantity differences caught" tone={mismatched ? 'amber' : 'emerald'} />
        <StatCard icon={Truck} label="Pending Receipt" value={pending} sub="Awaiting 2nd signature" tone="sky" />
      </div>

      {/* Transfers List */}
      <div className="space-y-3">
        {transfers.map((t) => {
          const sender = state.users.find((u) => u.user_id === t.sender_id);
          const receiver = state.users.find((u) => u.user_id === t.receiver_id);
          const batch = state.batches.find((b) => b.batch_id === t.batch_id);
          return (
            <Card
              key={t.transfer_id}
              className={`p-5 ${
                t.status === 'Mismatch Flagged'
                  ? 'border-orange-300 bg-orange-50/30'
                  : t.status === 'Pending'
                  ? 'border-sky-200 bg-sky-50/20'
                  : ''
              }`}
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => navigate(`trace/${t.batch_id}`)}
                      className="font-mono text-xs font-bold text-emerald-700 hover:underline"
                    >
                      {t.batch_id}
                    </button>
                    <span className="text-sm font-bold text-[#142318]">{batch?.crop}</span>
                    <Badge label={t.status} />
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                      {t.stage}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
                    <span className="font-semibold text-[#142318]">{sender?.org || 'Sender'}</span>
                    <span className="text-stone-400">({t.from_location})</span>
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="font-semibold text-[#142318]">{receiver?.org || 'Receiver'}</span>
                    <span className="text-stone-400">({t.to_location})</span>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-600">
                    <span>
                      Dispatched: <strong className="font-mono text-[#142318]">{t.dispatch_qty} {t.unit}</strong>
                    </span>
                    <span>
                      Received:{' '}
                      <strong className="font-mono text-[#142318]">
                        {t.received_qty !== null ? `${t.received_qty} ${t.unit}` : 'Awaiting confirmation'}
                      </strong>
                    </span>
                    {t.mismatch_kg > 0 && (
                      <span className="font-bold text-orange-700">
                        ⚠ {t.mismatch_kg} {t.unit} difference flagged
                      </span>
                    )}
                    <span className="text-stone-400">Vehicle: {t.vehicle}</span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Dispatched {formatDateTime(t.dispatched_at)}
                    {t.received_at ? ` · Confirmed ${formatDateTime(t.received_at)}` : ''}
                  </p>
                  {t.notes && <p className="text-xs italic text-stone-600">{t.notes}</p>}
                </div>

                {t.status === 'Pending' && (
                  <button
                    onClick={() => openConfirm(t)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-800"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Receipt
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Dispatch Modal */}
      <Modal
        open={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        title="Initiate Handover Dispatch"
        subtitle="Starts a two-sided transfer awaiting receiver confirmation."
      >
        <form onSubmit={handleDispatch} className="space-y-4">
          <label className="block text-xs font-semibold text-stone-700">
            Batch
            <select
              value={form.batch_id}
              onChange={(e) => {
                const b = state.batches.find((x) => x.batch_id === e.target.value);
                setForm({
                  ...form,
                  batch_id: e.target.value,
                  dispatch_qty: b?.quantity || form.dispatch_qty,
                });
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {state.batches.map((b) => (
                <option key={b.batch_id} value={b.batch_id}>
                  {b.batch_id} — {b.crop} ({b.quantity} {b.unit})
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-stone-700">
              Sender
              <select
                value={form.sender_id}
                onChange={(e) => setForm({ ...form, sender_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {state.users
                  .filter((u) => u.role !== 'admin')
                  .map((u) => (
                    <option key={u.user_id} value={u.user_id}>
                      {u.org} ({u.role})
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Receiver
              <select
                value={form.receiver_id}
                onChange={(e) => setForm({ ...form, receiver_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {state.users
                  .filter((u) => ['transporter', 'distributor', 'retailer'].includes(u.role))
                  .map((u) => (
                    <option key={u.user_id} value={u.user_id}>
                      {u.org} ({u.role})
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-stone-700">
              From Location
              <input
                value={form.from_location}
                onChange={(e) => setForm({ ...form, from_location: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              To Location
              <input
                value={form.to_location}
                onChange={(e) => setForm({ ...form, to_location: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-stone-700">
              Dispatched Quantity
              <input
                type="number"
                min="1"
                required
                value={form.dispatch_qty}
                onChange={(e) => setForm({ ...form, dispatch_qty: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Vehicle / Shipment ID
              <input
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-stone-700">
            Seal / Dispatch Notes
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Tamper-evident seal #SE-209 intact"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDispatchOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#166534] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532d]"
            >
              Dispatch & Record Hash
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Receipt Modal */}
      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={`Confirm Receipt · ${confirmTarget?.batch_id}`}
        subtitle={`Dispatched: ${confirmTarget?.dispatch_qty} ${confirmTarget?.unit}. Entering a different weight will auto-flag a mismatch alert.`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <label className="block text-xs font-semibold text-stone-700">
            Actual Received Quantity ({confirmTarget?.unit})
            <input
              type="number"
              min="0"
              value={recvQty}
              onChange={(e) => setRecvQty(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-base font-bold text-[#142318]"
            />
          </label>

          {confirmTarget && Number(recvQty) !== Number(confirmTarget.dispatch_qty) && (
            <div className="flex items-start gap-2 rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
              <span>
                Mismatch detected: <strong>{Math.abs(confirmTarget.dispatch_qty - Number(recvQty))} {confirmTarget.unit}</strong> difference. Submitting will automatically raise an audit alert!
              </span>
            </div>
          )}

          <label className="block text-xs font-semibold text-stone-700">
            Weighbridge / Receipt Note
            <input
              value={recvNotes}
              onChange={(e) => setRecvNotes(e.target.value)}
              placeholder="e.g. 5 kg moisture shrinkage noted at gate"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </label>

          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleConfirm('reject')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <XCircle className="h-3.5 w-3.5" /> Reject Handover
            </button>
            <button
              type="button"
              onClick={() => handleConfirm('confirm')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532d]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Receipt
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
