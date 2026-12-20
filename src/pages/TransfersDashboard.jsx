import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Plus, Truck, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, Modal, SectionHeader, StatCard } from '../components/ui';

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
    from_location: 'Green Valley Farm',
    to_location: 'FreshMandi Wholesale',
    dispatch_qty: 500,
    vehicle: 'UP-32-KT-4412',
    notes: '',
  });

  const transfers = state?.transfers || [];
  const pending = transfers.filter((t) => t.status === 'Pending').length;
  const mismatched = transfers.filter((t) => t.status === 'Mismatch Flagged').length;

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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <SectionHeader
        eyebrow="Transfers"
        title="Handovers"
        description="Dispatch produce and confirm received weight. Differences auto-flag alerts."
        actions={
          <button
            onClick={() => setDispatchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5c3a1e] px-4 py-2.5 text-sm font-bold text-[#faf4ec] hover:bg-[#432813]"
          >
            <Plus className="h-4 w-4" /> Dispatch
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Truck} label="Transfers" value={transfers.length} tone="brown" />
        <StatCard icon={CheckCircle2} label="Pending" value={pending} tone="sky" />
        <StatCard icon={AlertTriangle} label="Mismatches" value={mismatched} tone={mismatched ? 'amber' : 'emerald'} />
      </div>

      <Card className="overflow-hidden">
        <div className="divide-y divide-[#e8dccb]">
          {transfers.map((t) => {
            const sender = state.users.find((u) => u.user_id === t.sender_id);
            const receiver = state.users.find((u) => u.user_id === t.receiver_id);
            return (
              <div
                key={t.transfer_id}
                className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => navigate(`trace/${t.batch_id}`)}
                      className="font-mono text-xs font-bold text-[#7a4b25] hover:underline"
                    >
                      {t.batch_id}
                    </button>
                    <Badge label={t.status} />
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2b1e14]">
                      {sender?.org} <ArrowRight className="h-3 w-3 text-[#8a6a4b]" /> {receiver?.org}
                    </span>
                  </div>
                  <p className="text-xs text-[#6f5741]">
                    Sent <strong>{t.dispatch_qty} {t.unit}</strong> · Received{' '}
                    <strong>{t.received_qty !== null ? `${t.received_qty} ${t.unit}` : 'Pending'}</strong>
                    {t.mismatch_kg > 0 && (
                      <span className="ml-2 font-bold text-[#9a4b12]">
                        ({t.mismatch_kg} {t.unit} gap)
                      </span>
                    )}
                  </p>
                </div>

                {t.status === 'Pending' && (
                  <button
                    onClick={() => openConfirm(t)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#5c3a1e] px-3.5 py-2 text-xs font-bold text-[#faf4ec] hover:bg-[#432813]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Receipt
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Modal open={dispatchOpen} onClose={() => setDispatchOpen(false)} title="Dispatch Handover" maxWidth="max-w-md">
        <form onSubmit={handleDispatch} className="space-y-3.5">
          <label className="block text-xs font-semibold text-[#4b3523]">
            Batch
            <select
              value={form.batch_id}
              onChange={(e) => {
                const b = state.batches.find((x) => x.batch_id === e.target.value);
                setForm({ ...form, batch_id: e.target.value, dispatch_qty: b?.quantity || form.dispatch_qty });
              }}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            >
              {state.batches.map((b) => (
                <option key={b.batch_id} value={b.batch_id}>{b.batch_id} — {b.crop}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#4b3523]">
            Receiver
            <select
              value={form.receiver_id}
              onChange={(e) => setForm({ ...form, receiver_id: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            >
              {state.users
                .filter((u) => ['transporter', 'distributor', 'retailer'].includes(u.role))
                .map((u) => (
                  <option key={u.user_id} value={u.user_id}>{u.org} ({u.role})</option>
                ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#4b3523]">
            Dispatch Quantity
            <input
              type="number"
              min="1"
              required
              value={form.dispatch_qty}
              onChange={(e) => setForm({ ...form, dispatch_qty: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDispatchOpen(false)} className="rounded-xl border border-[#cbb49a] px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#5c3a1e] px-5 py-2 text-xs font-bold text-[#faf4ec]">Dispatch</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(confirmTarget)} onClose={() => setConfirmTarget(null)} title={`Confirm ${confirmTarget?.batch_id}`} maxWidth="max-w-sm">
        <div className="space-y-4">
          <label className="block text-xs font-semibold text-[#4b3523]">
            Received Quantity ({confirmTarget?.unit})
            <input
              type="number"
              min="0"
              value={recvQty}
              onChange={(e) => setRecvQty(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 font-mono text-base font-bold"
            />
          </label>
          {confirmTarget && Number(recvQty) !== Number(confirmTarget.dispatch_qty) && (
            <p className="rounded-xl bg-[#f6e2be] px-3 py-2 text-xs font-semibold text-[#6b410a]">
              Mismatch: {Math.abs(confirmTarget.dispatch_qty - Number(recvQty))} {confirmTarget.unit} will be flagged.
            </p>
          )}
          <input
            value={recvNotes}
            onChange={(e) => setRecvNotes(e.target.value)}
            placeholder="Optional note"
            className="w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-between gap-2">
            <button
              type="button"
              onClick={() => handleConfirm('reject')}
              className="inline-flex items-center gap-1 rounded-xl border border-[#dfb1aa] bg-[#f6deda] px-3 py-2 text-xs font-bold text-[#8c2d23]"
            >
              <XCircle className="h-3.5 w-3.5" /> Reject
            </button>
            <button
              type="button"
              onClick={() => handleConfirm('confirm')}
              className="inline-flex items-center gap-1 rounded-xl bg-[#5c3a1e] px-4 py-2 text-xs font-bold text-[#faf4ec]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
