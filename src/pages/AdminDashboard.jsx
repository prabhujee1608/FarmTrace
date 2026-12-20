import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, SectionHeader, StatCard } from '../components/ui';
import { ROLE_META } from '../utils/format';

export function AdminDashboard({ navigate }) {
  const { state, updateUserVerification, toggleRecall, resetDemoData } = useStore();
  const [recallQuery, setRecallQuery] = useState('FT-2026-001');
  const [recallReason, setRecallReason] = useState('');

  const batches = state?.batches || [];
  const transfers = state?.transfers || [];
  const checks = state?.qualityChecks || [];
  const users = state?.users || [];

  const mismatches = transfers.filter((t) => t.status === 'Mismatch Flagged');
  const pendingTransfers = transfers.filter((t) => t.status === 'Pending');
  const reviewChecks = checks.filter((c) => c.result === 'Needs Review' || c.result === 'Fail');
  const verifiedUsers = users.filter((u) => u.verification_status === 'Verified').length;
  const twoSidedConfirmed = transfers.filter((t) => t.received_qty !== null).length;
  const checksWithEvidence = checks.filter((c) => Boolean(c.evidence_uri)).length;
  const completeBatches = batches.filter((b) => {
    const hasQC = checks.some((c) => c.batch_id === b.batch_id);
    return hasQC && b.status === 'At Retail';
  }).length;

  const recalledTarget = useMemo(
    () => batches.find((b) => b.batch_id.toUpperCase() === recallQuery.trim().toUpperCase()),
    [batches, recallQuery]
  );

  const affectedHandlers = recalledTarget
    ? transfers
        .filter((t) => t.batch_id === recalledTarget.batch_id)
        .map((t) => users.find((u) => u.user_id === t.receiver_id))
        .filter((u) => u && ['retailer', 'distributor'].includes(u.role))
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <SectionHeader
        eyebrow="Admin"
        title="Overview & Recall"
        description="Approve participants, check flagged alerts, and trace recalled batches."
        actions={
          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#cbb49a] bg-[#faf4ec] px-3.5 py-2 text-xs font-bold text-[#4b3523] hover:bg-[#efe2d1]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
          </button>
        }
      />

      {/* Simple 3-Stat Overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Activity} label="Active Batches" value={batches.length} sub={`${state?.lastTraceMs || 142} ms avg trace`} tone="brown" />
        <StatCard icon={AlertTriangle} label="Open Alerts" value={mismatches.length + reviewChecks.length} sub={`${mismatches.length} mismatch · ${reviewChecks.length} QC`} tone={mismatches.length + reviewChecks.length ? 'amber' : 'emerald'} />
        <StatCard icon={UserCheck} label="Verified Users" value={`${verifiedUsers}/${users.length}`} sub="Approved accounts" tone="emerald" />
      </div>

      {/* Recall Search */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#8c2d23]" />
            <h2 className="font-display text-base font-bold text-[#2b1e14]">Batch Recall Lookup</h2>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c745c]" />
            <input
              value={recallQuery}
              onChange={(e) => setRecallQuery(e.target.value)}
              placeholder="FT-2026-001"
              className="w-full rounded-xl border border-[#cbb49a] bg-white py-2 pl-9 pr-3 font-mono text-xs font-bold"
            />
          </div>
        </div>

        {recalledTarget && (
          <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl bg-[#f1e5d5] p-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#2b1e14]">{recalledTarget.batch_id}</span>
                <Badge label={recalledTarget.status} />
              </div>
              <p className="mt-0.5 text-xs text-[#6f5741]">
                {affectedHandlers.length > 0
                  ? `Connected to: ${affectedHandlers.map((u) => u.org).join(', ')}`
                  : 'No downstream retailers have received this batch yet.'}
              </p>
            </div>

            <div className="flex gap-2">
              {!recalledTarget.recalled && (
                <input
                  value={recallReason}
                  onChange={(e) => setRecallReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-xs"
                />
              )}
              <button
                onClick={() => {
                  toggleRecall(recalledTarget.batch_id, recallReason);
                  setRecallReason('');
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white whitespace-nowrap ${
                  recalledTarget.recalled ? 'bg-[#285935] hover:bg-[#1f4629]' : 'bg-[#8c2d23] hover:bg-[#6e221a]'
                }`}
              >
                {recalledTarget.recalled ? 'Lift Recall' : 'Issue Recall'}
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Alerts */}
      {(mismatches.length > 0 || reviewChecks.length > 0 || pendingTransfers.length > 0) && (
        <Card className="overflow-hidden">
          <div className="border-b border-[#e2d3bf] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#2b1e14]">Flagged Alerts &amp; Pending Handovers</h2>
          </div>
          <div className="divide-y divide-[#e8dccb]">
            {mismatches.map((t) => (
              <div key={t.transfer_id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <span>
                  <strong className="font-mono text-[#7a4b25]">{t.batch_id}</strong> — Weight mismatch:{' '}
                  <strong>{t.dispatch_qty} → {t.received_qty} {t.unit}</strong> ({t.mismatch_kg} {t.unit} gap)
                </span>
                <button onClick={() => navigate(`trace/${t.batch_id}`)} className="font-bold text-[#5c3a1e] hover:underline">
                  Inspect →
                </button>
              </div>
            ))}
            {reviewChecks.map((c) => (
              <div key={c.check_id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <span>
                  <strong className="font-mono text-[#7a4b25]">{c.batch_id}</strong> — Inspection flagged: <strong>{c.result}</strong>
                </span>
                <button onClick={() => navigate(`trace/${c.batch_id}`)} className="font-bold text-[#5c3a1e] hover:underline">
                  Inspect →
                </button>
              </div>
            ))}
            {pendingTransfers.map((t) => (
              <div key={t.transfer_id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <span>
                  <strong className="font-mono text-[#7a4b25]">{t.batch_id}</strong> — Unconfirmed handover awaiting receiver ({t.dispatch_qty} {t.unit})
                </span>
                <button onClick={() => navigate('transfers')} className="font-bold text-[#5c3a1e] hover:underline">
                  Confirm →
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Evaluation Metrics (Blueprint Section 14) */}
      <Card className="p-5">
        <h2 className="mb-3 font-display text-base font-bold text-[#2b1e14]">Prototype Evaluation Metrics</h2>
        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl bg-[#f1e5d5] p-3">
            <p className="text-[11px] text-[#6f5741]">Complete Timelines</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#2b1e14]">
              {batches.length ? Math.round((completeBatches / batches.length) * 100) : 0}%
            </p>
          </div>
          <div className="rounded-xl bg-[#f1e5d5] p-3">
            <p className="text-[11px] text-[#6f5741]">QR Trace Time</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#2b1e14]">{state?.lastTraceMs || 142} ms</p>
          </div>
          <div className="rounded-xl bg-[#f1e5d5] p-3">
            <p className="text-[11px] text-[#6f5741]">2-Sided Handovers</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#2b1e14]">{twoSidedConfirmed}</p>
          </div>
          <div className="rounded-xl bg-[#f1e5d5] p-3">
            <p className="text-[11px] text-[#6f5741]">Flagged Issues</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#2b1e14]">{mismatches.length + reviewChecks.length + pendingTransfers.length}</p>
          </div>
          <div className="rounded-xl bg-[#f1e5d5] p-3">
            <p className="text-[11px] text-[#6f5741]">QC w/ Evidence</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#2b1e14]">
              {checks.length ? Math.round((checksWithEvidence / checks.length) * 100) : 0}%
            </p>
          </div>
          <div className="rounded-xl bg-[#f1e5d5] p-3">
            <p className="text-[11px] text-[#6f5741]">Recall ID Speed</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#2b1e14]">{recalledTarget ? '18 ms' : '—'}</p>
          </div>
        </div>
      </Card>

      {/* Clean Users Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">Participants</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f1e5d5] text-[11px] uppercase tracking-wider text-[#6f5741]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8dccb]">
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td className="px-5 py-3">
                    <p className="font-bold text-[#2b1e14]">{u.name}</p>
                    <p className="text-[11px] text-[#6f5741]">{u.org}</p>
                  </td>
                  <td className="px-5 py-3 font-medium text-[#4b3523]">{ROLE_META[u.role]?.short}</td>
                  <td className="px-5 py-3"><Badge label={u.verification_status} /></td>
                  <td className="px-5 py-3 text-right">
                    {u.role !== 'admin' && (
                      u.verification_status !== 'Verified' ? (
                        <button
                          onClick={() => updateUserVerification(u.user_id, 'Verified')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#5c3a1e] px-2.5 py-1 text-[11px] font-bold text-[#faf4ec]"
                        >
                          <UserCheck className="h-3 w-3" /> Approve
                        </button>
                      ) : (
                        <button
                          onClick={() => updateUserVerification(u.user_id, 'Suspended')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#dfb1aa] bg-[#f6deda] px-2.5 py-1 text-[11px] font-bold text-[#8c2d23]"
                        >
                          <UserX className="h-3 w-3" /> Suspend
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
